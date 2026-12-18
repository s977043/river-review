# プラグインから QA の証拠を監査する（Experimental）

自分で実行した QA の結果を JSON の証拠にまとめ、River Review に監査させる手順です。インストールした Claude Code / Codex プラグインから、同梱の CLI（`river run`）を実行します。フラグの受理条件と挙動の正本は [Runner CLI リファレンス](../../reference/runner-cli-reference.md#qa-evidence) です。

## 前提

- Experimental の機能であり、予告なく形式を変えることがある（ADR-017）
- 初版では、どの受け入れ条件（AC）も verified にならない。AC の母集団を渡す経路が無く、QA の実行者と監査の独立性が常に `unknown` だからである。得られるのは、証拠の不足・矛盾・古い revision の指摘と残余リスクである。完了判定は `COMPLETE` と `INCOMPLETE` のどちらにもならず、`UNVERIFIED` などになる
- 証拠が参照する artifact（ログなど）を読むのは macOS 11 以降だけである。他の OS では参照が解決されず（unresolved）、その AC は verified に数えない
- Node 22 で動作を確認している。node_modules は不要である
- GitHub Action では使えない。Action は `river run` を実行するが、QA の入力（`--qa-evidence` / `--qa-audit-output` / `--entry`）を渡さない

## プラグインを更新する

QA を実行できるのは、ランチャー `scripts/plugin-river.mjs` を同梱した版からです。変換スクリプト `bundles/qa-evidence-from-junit/index.mjs` と `/river-review:qa` は、それらを同梱した版から使えます。古い版を入れている場合は、[更新・無効化・アンインストール](./update-and-uninstall.md) の手順で更新してください。

## 証拠 JSON の最小例

形式は `schemas/qa-evidence.schema.json` です（プラグインにも同梱しています）。次の例は監査で受理されます（`accepted: true`）。`subjectRevision` には、レビュー対象の作業ツリーの `git rev-parse HEAD` を入れます。

```json
{
  "schemaVersion": "1",
  "target": {
    "repository": "owner/name",
    "subjectRevision": "<git rev-parse HEAD の 40 桁>",
    "acceptanceCriteria": [{ "id": "AC-1" }]
  },
  "verification": [{ "acId": "AC-1", "status": "PASS" }]
}
```

欄は 2 種類に分かれます。

| 種類                           | 欄                                                                                                                                                                             | 欠けたとき                                                                                           |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| 必須                           | `schemaVersion`、`target`（`repository` / `subjectRevision` / `acceptanceCriteria[].id`）、`verification[]`（`acId` / `status`）                                               | 証拠全体を拒否する（`accepted: false`、`QA_EVIDENCE_MALFORMED`）                                     |
| 欠けると unverified に数える欄 | `acceptanceCriteria[].expected`（`value` / `source`）、`verification[].basis`、`verification[].attempts`、`execution.runner`、`environment.os`、`artifacts.refs[].sha256` など | 受理はするが、その AC を unverified に数え、理由コード（`QA_EXECUTION_RUNNER_MISSING` など）を付ける |

すべての欄の定義は `docs/development/qa-evidence-contract.md` が正本です。

### 雛形と JUnit XML から作る

証拠は変換スクリプトで作れます。プラグインには、node_modules なしで動くよう 1 ファイルにまとめた版を `bundles/qa-evidence-from-junit/index.mjs` として同梱しています。River Review のリポジトリを clone していれば、`scripts/qa-evidence-from-junit.mjs` も同じ引数で使えます。

変換器は、`map.json` で指定した照合項目が 1 件以上あり、すべて不一致の場合に標準エラーへ警告を出します。変換に成功すれば終了コードは 0 です。まず `testcase` の `name` か、`suite > test name` の形式で照合してください。`classname` は使いません。

ある AC の照合項目がすべて外れた場合は、次の JUnit 変換コマンドに `--show-match-examples` を加えてください。レポート先頭のテスト名を最大 3 件、証拠の `gaps` に記録します。長い名前は省略されます。未照合のテスト名も保存されるため、機密情報を含む場合は指定しないでください。

下の `--runner unittest --os windows` は Windows で unittest を実行した場合の例です。変換器にはテスト実行時の記録で確認できる項目だけを渡します。`--runner` と `--os` は個別に省略でき、変換環境からは推測されません。これらのオプションは JUnit 変換専用です。

```bash
# 雛形: 各 AC を NOT_RUN にした証拠
node "<plugin root>/bundles/qa-evidence-from-junit/index.mjs" --skeleton --repository owner/name \
  --revision "$(git rev-parse HEAD)" --ac AC-1 --ac AC-2 --output ./qa-evidence.json

# JUnit XML から: map.json は {"AC-1": ["suite > test name"], "AC-2": [{"glob": "login > *"}]}
node "<plugin root>/bundles/qa-evidence-from-junit/index.mjs" --map ./map.json --junit junit.xml \
  --runner unittest --os windows \
  --repository owner/name --revision "$(git rev-parse HEAD)" --output ./qa-evidence.json
```

- AC とテストの対応は `map.json` だけで決まる。対応表が挙げたテストのうち JUnit から欠けたものは `NOT_RUN`、skipped は `SKIP`、failure と error は `FAIL` になる
- 期待値と `basis` は根拠がある場合だけ追記する。`--runner` は `execution.runner` に、`--os` は `environment.os` に記録される
- `--junit` のパスは、そのまま artifact のパスになる。リポジトリの外にあるファイルは `--artifact-root artifacts --artifact-path <相対パス>` で指定する
- 試行（`attempts`）の開始時刻は `testsuite` の `timestamp` から取る。node:test の JUnit reporter は `timestamp` を書かないので、テストを実行する直前の時刻を `--started-at "$(date -u +%Y-%m-%dT%H:%M:%SZ)"` のようにタイムゾーン付きの RFC 3339 で渡す。渡さなければ試行は書かれず、gaps にその理由が残る
- 実行コマンドと終了コードも JUnit に無い。テストを実行したコマンドを `--command "npm test"`、その実行全体の終了コードを `--exit-code "$status"` で渡すと、すべての試行に書かれる。負の値は `--exit-code=-1` の形で渡す。`-` で始まるコマンドも同じく `--command=-x` の形で渡す（`--command -x` は引数の解釈で使用法の誤りになる）。渡さなければ `command` が書かれず `exitCode` が `null` のままになり、その AC を unverified に数える（`QA_EXECUTION_COMMAND_MISSING`、`QA_EXECUTION_EXIT_CODE_UNKNOWN`）。`--command` の値はそのまま証拠に書かれるので、トークンなどを含めない
- `--command` の値はすべての試行に複製される。1 件が 8,192 字以内でも、AC の数 × コマンドの長さで証拠全体が 1 MiB を超えると、変換は `QA_EVIDENCE_TOO_LARGE` で失敗し終了コード 1 になる。長いコマンドはファイルにして artifact に置く
- 終了コードは実行全体の 1 つの値で、AC ごとの値ではない。失敗したテストがあれば 0 以外になり、`PASS` の AC とは食い違う。変換器はどちらも書き換えず、監査がその AC を `QA_EXECUTION_EXIT_CODE_MISMATCH` で数えない

## `/river-review:qa` でまとめて実行する（Claude Code）

Claude Code では、証拠の作成から監査・完了判定・要約までを 1 つのコマンドで実行できます。テストは先に自分で実行し、JUnit XML を用意しておきます（コマンドはテストを実行しません）。

```text
/river-review:qa --junit junit.xml --map map.json --tasks tasks.md --started-at 2026-12-11T01:02:03Z
```

- `--entry review-qa-only` を付けるとコードレビューを行わない。既定は `review-qa`
- `--started-at` を省くと、JUnit に `timestamp` が無いテストの試行（`attempts`）は書かれない。コマンドが時刻を補うことはない
- `--command 'npm test'` と `--exit-code 0` を付けると、その値を変換スクリプトへ渡す。省けば渡さず、推測で補うこともない。`--command` の値は記録するだけで実行しない。意味と注意点（秘密値を含めない、`-` で始まる値は `--command=<値>` の形で渡すなど）は[雛形と JUnit XML から作る](#雛形と-junit-xml-から作る)と同じである
- `--exit-code` には、パイプ越しではないテストコマンド自身の終了コードを数値で渡す。スラッシュコマンドの引数では `$status` などの変数は展開されない
- `--repository owner/name` を省くと、`git remote get-url origin` から求める。求められなければ尋ねる
- JUnit XML がリポジトリの外にあるときは、そのディレクトリを `--qa-artifacts` として監査に渡す。リポジトリを含むディレクトリ（`../junit.xml` など）は使えないので、専用のディレクトリに置く
- 出力は `.river/qa/<UTC の時刻>/` に `qa-evidence.json`・`qa-audit.json`・`qa-completion.json` として書く。証拠には `--command` の値がそのまま入るので、`.river/qa/` はコミットしない
- 結果は AC ごとの状態・完了判定・次の行動として日本語で要約される

Codex にはスラッシュコマンドが配布されません。Codex では次の手順をエージェントに依頼してください。

## 実行する

`<plugin root>` は、プラグインがインストールされたディレクトリです。エージェントに実行を頼む場合は、river-review スキルが自分の SKILL.md と同じ手順で plugin root を求めます。レビュー対象のリポジトリで次を実行します。

```bash
node "<plugin root>/scripts/plugin-river.mjs" run . \
  --qa-evidence ./qa-evidence.json \
  --qa-audit-output ./qa-audit.json \
  --entry review-qa \
  --artifact tasks=./tasks.md \
  --qa-completion-output ./qa-completion.json
```

- `--entry review-qa` は変更のレビューと QA の判定を行う。`--entry review-qa-only` はコードレビューを行わず、`--output json` を受け付けない
- `--artifact tasks=<file>` を渡さないと、QA Flow は必須入力の不足で止まり、完了判定を出さない（stderr に理由が出る）。tasks のファイルは GFM のタスク行（`- [ ]` / `- [x]`）で書く
- 証拠を `--artifact-root artifacts` で作ったときは、JUnit XML のあるディレクトリを `--qa-artifacts <dir>` で渡す。渡さないと、その参照は解決されない（`QA_ARTIFACT_UNRESOLVED`）
- `--qa-audit-output` と `--qa-completion-output` には、まだ存在しないパスを指定する
- ランチャーは、同梱の CLI bundle に plugin root を `RIVER_REPO_ROOT` として渡して実行するだけである

## 出力を読む

### 監査結果（`--qa-audit-output`）

- `accepted`: 証拠が全体として受理されたか。`false` のときは `rejectReasons` と `violations` に理由が入る
- `criteria[]`: AC ごとの `status` と `verified`（初版では常に `false`）、`reasonCodes`（unverified に数えた理由）
- `globalReasonCodes`: 証拠全体に掛かる理由（`QA_AC_POPULATION_UNKNOWN` など）
- `skillFindings`: `qaEvidence` を読む skill が証拠を読み終えたときだけ加わる所見である。`--dry-run` など LLM を呼ばない実行では欄自体が無い

監査結果を書いた行の後に、stderr へ要約が出ます。検出した理由コードの上位 5 件（件数と AC の id）と、理由コードごとの次の行動です。全件は監査結果のファイルにあります。

```text
QA evidence audit findings (top 5 of 9 reason codes):
  QA_TARGET_REVISION_UNOBSERVED [uncount]: 2 AC (AC-1, AC-2)
  QA_VERIFICATION_FLAKY [uncount]: 1 AC (AC-1)
  ...
QA evidence audit next steps:
  QA_TARGET_REVISION_UNOBSERVED: Commit or revert the tracked changes (revision.changedFiles in the audit) and re-run QA.
  ...
```

### 完了判定（stderr と `--qa-completion-output`）

stderr に次の形の行が出ます。

```text
QA completion (review-qa): UNVERIFIED (scope task; ACCEPTANCE_CRITERION_UNVERIFIED, UNSUPPORTED_COMPLETION_CLAIM, EVIDENCE_SOURCE_UNAVAILABLE)
QA completion (review-qa): assessment written: ./qa-completion.json
```

`--qa-completion-output` のファイルには、状態（`state`）・理由コード・tasks の件数・裏付けの無い完了の主張（`unsupportedClaims`）を JSON で書きます。チェック済みのタスク行は、それだけでは完了の裏付けにならず、`unsupportedClaims` に記録されます。

監査結果と完了判定は、レビューの指摘・score・gate・終了コードを変えません（ADR-017 D2）。
