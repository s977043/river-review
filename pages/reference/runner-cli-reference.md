# Runner CLI リファレンス

> **スコープ注意**: このページは `river run` の `--reviewers` フラグ・[`--plan-feedback` フラグ](#plan-feedback)・[`--qa-evidence` フラグ](#qa-evidence)、`src/cli.mjs` の[終了コード](#exit-codes)（`--base` / `--entry` の受理範囲を含む）、検証コマンドを扱います。
>
> - `river run` のその他の主なフラグ（`--phase` / `--planner` / `--dry-run` / `--output` / `--max-cost` / `--debug` / `--estimate` など）は **[stable-interfaces.md](./stable-interfaces.md)** を参照してください。そこに載っていないフラグも含めた一覧は `river --help` で確認してください。
> - `--fail-on` / `--warn-on` / `--advisory-only` / `--gate` が終了コードに与える影響は、このページの[終了コード](#exit-codes)を参照してください。
> - W-check で使用する `river review exec` のフラグ（`--artifact`, `--ensemble`, `--phase`）は **[W-check ガイド](../guides/w-check.md)** および **[cli-review-exec-spec.md](./cli-review-exec-spec.md)** を参照してください。

Runner CLI を使用して、River Review のエージェントとスキルをローカルまたは CI で検証します。
軽量な Python ランナーが `schemas/output.schema.json` に従う構造化されたレビュー結果を出力します。
Python の例を実行する前に、`pip install jsonschema` で必要な依存関係をインストールしてください。

## `--reviewers` フラグ

`river run` の `--reviewers` フラグにはロール名のリスト（カンマ区切り）または特殊キーワード `auto` を指定できます。

明示指定に未知のロール名が1つでも含まれる場合、レビューを開始せずエラーにします。

### `auto` キーワード

`--reviewers auto` を指定すると、diff の内容を解析してレビュアーロールを自動選択します。`bug-hunter` は常に含まれ、以下のシグナルに基づいて追加ロールが加わります。

| シグナル                                                                                                                                                                                                                                                                                                                                                                               | 追加されるロール      |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| config / schema / migration / infra ファイルが変更されている、またはリスク評価済みファイルが存在する                                                                                                                                                                                                                                                                                   | `security-scanner`    |
| test ファイルが変更されている、または app ファイルが 3 件以上ある                                                                                                                                                                                                                                                                                                                      | `test-gap`            |
| package manifest / lockfile（`package.json` / `package-lock.json` / `pnpm-lock.yaml` / `yarn.lock`）が変更されている                                                                                                                                                                                                                                                                   | `dependency-reviewer` |
| UI / コンポーネント / スタイル / テンプレート（`.tsx` / `.jsx` / `.css` / `.scss` / `.sass` / `.less` / `.vue` / `.svelte` / `.blade.php` / `.html` / `.twig` / `.erb` / `.hbs` / `.mjml`。拡張子の大文字小文字は区別しない）が変更されている。test ファイルは数えない。`docs/` / `pages/` と `.md` / `.mdx` に分類されるファイルは、`.tsx` / `.jsx` / `.vue` / `.svelte` だけを数える | `frontend-reviewer`   |
| `.github/workflows/` 配下のワークフローが変更されている                                                                                                                                                                                                                                                                                                                                | `ci-cd-reviewer`      |

シグナルが何もない場合は `bug-hunter` のみが使われます。

JSON 出力の `autoSelectedRoles` フィールドで選択されたロールを確認できます。

```json
{
  "autoSelectedRoles": ["bug-hunter", "security-scanner"]
}
```

### 大きな diff の分割と findings の重複排除

複数のロール（`auto` を含む）でレビューする場合、大きな diff は自動的にチャンクに分割され、ロール × チャンクで並列実行されます。各実行から得られた findings は、最終 ID を割り当てる前にチャンク・ロール間で重複排除されます（実装: `src/lib/reviewer-orchestrator.mjs` の `splitDiffIntoChunks` / `deduplicateFindings`）。このため、同一箇所の重複指摘は 1 件に統合されます。

### 進捗出力とロール単位タイムアウト

並列ロール実行では、ロールの開始・完了・失敗を 1 行ずつ **stderr** に出力します。成果物は stdout に出るため、進捗行が JSON / YAML / Markdown を汚すことはありません。

```text
Reviewer bug-hunter: start
Reviewer security-scanner: start
Reviewer bug-hunter: done in 6.2s (3 findings)
Reviewer security-scanner: timeout after 120.0s (other chunks/roles continue)
Reviewers: 1/2 roles succeeded, 0 failed, 120.0s total (timed out: security-scanner)
```

関連するフラグと環境変数は次のとおりです。

| 名前                     | 種別   | 既定値                                | 説明                                                                                                                                           |
| ------------------------ | ------ | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `--quiet`                | flag   | `false`                               | 上記のロール進捗行だけを抑止する。`river run` が出す他のログ（実行ヘッダーや `Run saved:` など）には作用しない                                 |
| `RIVER_REVIEWER_TIMEOUT` | env    | 未設定                                | ロール 1 件あたりの上限ミリ秒。`1`〜`3600000` の整数のみ受理し、範囲外・非整数は警告のうえ無視する（`review.orchestrator.timeoutMs` より優先） |
| `review.orchestrator.*`  | config | `timeoutMs` 未設定 / `progress: true` | `.river-review.json` 側の同等設定。詳細は [コンフィグ / スキーマ概要](./config-schema.md) を参照                                               |

ロール単位のタイムアウトは既定で無効（無制限）です。**既定のままなら待ち時間は従来と変わりません**。この PR で変わるのは観測性だけであり、上限を明示的に設定した場合にのみ打ち切りが働きます。

タイムアウトは fail-soft であり、上限に達したロールを失敗として記録したうえで、残りのロールの findings で処理を続行します。全体を中断しません。**成功ロールが 1 件も無い場合は「レビュー未実行」として扱い**、gate は GO になりません（`decision` は `human-review-required`、`--gate` の終了コードは 0 以外）。

打ち切りの事実は次の場所から観測できます。

| 経路                                 | 見える場所                                                                                                |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| `--output json`                      | top-level の `timedOutRoles`（打ち切られたロール名の配列。1 件も無ければキー自体が出ない）                |
| run record（`--save` / CI 自動保存） | `reviewDebug.timeoutMs` / `reviewDebug.timedOutRoles` / `reviewDebug.durationMs`                          |
| ライブラリとして呼ぶ場合             | `reviewerResults[].timedOut` / `reviewerResults[].durationMs`、および `debug.*`（上記 run record と同じ） |

`--output yaml` と `--output html` には打ち切り情報を載せていません。機械可読な判定には JSON 出力を使ってください。

> **注意**: タイムアウトはオーケストレーション層の待ち時間を打ち切るだけであり、進行中の LLM 呼び出しを cancel しません。放置されたリクエストは `src/lib/llm-pipeline.mjs` 側の上限（1 回 15 秒 + 上限付きリトライ、最大およそ 45 秒）が尽きるまで走り続けるため、`timeout` 行を出した後もプロセスはその間だけ生存します。真のキャンセルには `generateReview()` への `AbortSignal` 導入が必要であり、本 PR のスコープ外です。

## `--plan-feedback` フラグ {#plan-feedback}

PlanGate のレビュー質問への回答（review-only の JSON）を、`river run --output html` のレポートに表示専用の節として追加します。回答は承認ではありません。findings・gate・判定・カバレッジは変わりません。契約と信頼境界の詳細は `docs/review/interactive-plan-feedback.md` にあります。

```sh
river run . --dry-run --output html \
  --plan-feedback /local/downloads/TASK-0001-review-feedback.json \
  --plan-feedback-workdir /local/project/docs/working/TASK-0001 \
  --plan-feedback-task TASK-0001 > review.html
```

| フラグ                          | 値                                                                  |
| ------------------------------- | ------------------------------------------------------------------- |
| `--plan-feedback <file>`        | PlanGate が出力した review-only の回答 JSON                         |
| `--plan-feedback-workdir <dir>` | `plan.md` と `review-questions.json` を置いた PlanGate のタスク dir |
| `--plan-feedback-task <TASK>`   | `TASK-` に数字 4 桁を続けたタスク ID（例: `TASK-0001`）             |

### 受理条件

- 3 つのフラグを揃えて指定する（1 つでも欠けると usage error）
- `river run` かつ `--output html` のときだけ受理する（`--output json` や `doctor` では usage error）
- `--estimate` とは併用できない（見積りは HTML を生成しないため。#2626）

### 入力の検証

レビューを始める前に、次の検証を通らない入力は拒否します（`src/lib/plan-feedback-projection.mjs`）。

- workdir は実ディレクトリである（symlink は拒否）
- `plan.md` / `review-questions.json` / 回答 JSON は通常ファイルである（symlink は拒否）
- サイズ上限は `plan.md` が 10 MiB、`review-questions.json` が 128 KiB、回答 JSON が 512 KiB である
- JSON は UTF-8 として厳密に解釈し、重複キーを拒否する
- `review-questions.json` は `version: 1` で、質問は 1〜50 件である
- 回答 JSON の `taskId` は `--plan-feedback-task` と一致し、`feedback_only: true` / `approval_granted: false` である
- 回答 JSON に記録された `plan.md` と `review-questions.json` の SHA-256 が、workdir のファイルと一致する（不一致は `STALE`）
- 回答は質問と 1 対 1 で対応し、状態は `answered` / `deferred` / `unanswered` のいずれかである

### 終了コード

| コード | 条件                                                                                                                                                  |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `1`    | 受理条件に反する指定（usage error）。stderr に理由と使い方の案内を出し、stdout には何も出しません                                                     |
| `2`    | 入力の検証に失敗した（ファイル欠落・symlink・サイズ超過・`STALE` など）。`Error: invalid source-matched plan feedback: ...` を出し、HTML は出しません |

検証を通った後の終了コードは、フラグを付けない `river run` と同じです。

## `--qa-evidence` フラグ（Beta） {#qa-evidence}

利用者が自分で実行した QA の証拠（`schemas/qa-evidence.schema.json` の形式の JSON）を受け取り、決定論の検証モジュール（`src/lib/qa-evidence.mjs` の `auditQaEvidence`）で監査した結果をファイルへ書き出します。方針は ADR-017、各欄の扱いは `docs/development/qa-evidence-contract.md` が正本です。フラグと証拠の形式は Beta で、マイナーバージョンで変わることがあります。`--qa-audit-output` のファイルの形式は Experimental で、予告なく変わることがあります。

```sh
river run . --output json \
  --qa-evidence ./qa-evidence.json \
  --qa-artifacts ./ci-artifacts \
  --qa-audit-output ./qa-audit.json > review.json
```

| フラグ                     | 値                                                                                               |
| -------------------------- | ------------------------------------------------------------------------------------------------ |
| `--qa-evidence <file>`     | QA 証拠の JSON                                                                                   |
| `--qa-artifacts <dir>`     | 証拠の `artifacts.refs[].root: artifacts` が指すディレクトリ。省略すると、その参照は解決されない |
| `--qa-audit-output <file>` | 監査結果の JSON の書き出し先。新規作成だけで、既存のファイルは上書きしない                       |

3 つのパスは、いずれも CLI を起動した作業ディレクトリ（cwd）を基準に解決する。対象リポジトリのパス（`river run <path>`）は基準にならない。

### 受理条件

- `river run` だけが受理する（他の面では usage error）
- `--qa-evidence` と `--qa-audit-output` は揃えて指定する。`--qa-artifacts` は `--qa-evidence` と一緒のときだけ指定できる
- `--estimate` とは併用できない（`--plan-feedback` と同じ扱い。#2626）
- `--qa-audit-output` には、まだ存在しないパスを指定する。既存のパス（symlink を含む）、`--qa-evidence` のファイル自身、`--qa-artifacts` の配下、親ディレクトリが無いパスは拒否する

### 挙動

- QA の 3 フラグを指定しない実行は、従来どおりである
- 監査結果と、`qaEvidence` を読む skill の所見は、レビューの指摘（issues）・score・判定・gate・終了コードの入力にならない（ADR-017 D2）
- 証拠ファイルを読めない場合と、`--qa-audit-output` の事前検証に通らない場合は、HEAD の観測とレビューの前に exit 1 で止まる（fail-fast）
- 事前検証の後の実際の書き込みに失敗した場合（権限・容量・検証後に同名のパスができた競合など）も exit 1 で、レビューの前に止まる。ただし HEAD の観測の後になり得る
- 監査結果は `--output` の成果物に載せず、`--qa-audit-output` のファイルにだけ書く。`--output json` の成果物は `schemas/output.schema.json` に従い、定義に無い欄を持てないため
- 照合に使う HEAD は `git rev-parse HEAD` である。`dirty` と変わったファイルの一覧は、追跡中のファイルだけで判定する（`git status --porcelain --untracked-files=no` 相当）。未追跡のファイルは `dirty` にしない。レビュー側の判定は変えない
- AC の母集団は渡さず、独立性は `unknown` のままである。そのため初版では、どの AC も verified にならない
- 証拠が監査で受理された（`accepted: true`）ときだけ、入力コンテキスト `qaEvidence` が available になる。`inputContext` に `qaEvidence` を宣言した skill（`qa-evidence-consistency` など）が計画で選ばれると、レビューのプロンプトに証拠の本体が渡る。渡すのは監査結果に含まれる redaction 後の写し（restricted の artifact はパスを除いたもの）と、監査結果の残りの欄だけで、`--qa-audit-output` のファイルに無い値は渡さない。`qaEvidence` を宣言した skill が選ばれない実行では、プロンプトは変わらない
- 証拠の文字列には常に redaction を掛ける。設定 `security.redact` のうち、検出を減らすもの（`enabled: false`、`allowlist`、`categories.highEntropy: false`、既定の 4.5 より高い `entropyThreshold`）は QA 証拠には効かない。設定はレビュー対象の作業ツリーから読むため、変更自身が redaction を切ったり弱めたりできないようにする。4.5 より低い `entropyThreshold` は反映する
- 対象が `QA-EVIDENCE` で始まる所見（`QA-EVIDENCE:<AC id>:0` / `QA-EVIDENCE:0`）は、レビューの指摘から取り除き、Finding Critic・score・gate にも渡さない。代わりに `--qa-audit-output` のファイルの `skillFindings` 欄へ書く。根拠には差分のほか、渡した証拠の public な artifact のパスを引用できる
- `skillFindings` は配列で、要素は `target`（AC の id。証拠全体なら `null`）・`severity`・`confidence`・`title`・`message`・`evidence`・`suggestion` を持つ。文字列は redaction 後の値だけを書く
- 監査結果のファイルは、レビューの前に新規作成（既存のパスは上書きしない）で書き、レビューの後に `skillFindings` を加えたファイルで置き換える。どちらも同じディレクトリの一時ファイルへ全体を書き終えてから出力先のパスへ移すので、出力先のパスに書きかけの JSON は現れない。置き換えはパスが最初に作ったファイルを指したままの場合だけ行い、別のファイルへ差し替わっていれば失敗として扱う。`skillFindings` を書くのは、`qaEvidence` を読む skill に証拠を渡し、レビューのすべての LLM 呼び出しが完了した場合だけである。LLM を実行しなかった場合に加え、通信・応答・解析の失敗やタイムアウトが 1 件でもあれば（`--reviewers` の一部のロールだけの失敗を含む）書かない。欄が無いことは、証拠を読み終えた skill が無かったことを表し、`skillFindings: []` は読み終えて所見が 0 件だったことを表す。置き換えに失敗した場合は、レビュー前の監査結果を残し、レビュー結果を出力せずに exit 1 で止まる
- 拒否された証拠（`accepted: false`）と、QA の 3 フラグを指定しない実行では、`qaEvidence` は available にならない。`--context qaEvidence` は警告を出して取り除き、環境変数 `RIVER_AVAILABLE_CONTEXTS` の `qaEvidence` は無視する
- 初版で artifact を読むのは macOS 11 以降だけである。他の OS では、証拠の artifact の参照は解決されない（unresolved）
- GitHub Action からはまだ配線していない。QA の 3 フラグを渡せるのは `river run` だけである
- `river review exec --plan <file>` は、保存済みの計画が `inputContext` に `qaEvidence` を要求する skill を選んでいると、再生の前に exit 1 で止まる。再生には監査した証拠が無く、skill に本体を渡せないためである。選んだ id の metadata が無く、読み込みに失敗した skill ファイルがある場合も、`inputContext` を確かめられないので同じく止まる。どの skill を選んだかは再生と同じ規則で読み、計画の形式の誤りは従来どおり exit 3 になる。`--dry-run` の echo は対象外である
- 変更が無い（`No changes to review`）場合も、監査結果を書き出す
- JSON として解釈できない・上限（1 MiB）を超える証拠は、終了コードを変えずに、監査結果の側で拒否として記録する
- 監査で証拠が全体として拒否された場合（`accepted: false`）も、監査結果は書き出し、レビューは続け、終了コードは QA を指定しない場合と同じになる

### QA の entry（`--entry`、Beta） {#qa-entry}

`--entry` に QA の entry（`review-qa-only` / `review-qa`）を渡すと、監査結果を書き出した後にその QA Flow を observe mode で実行する。QA の完了判定（`evaluate-completion`）の結果は stderr に出す（ADR-017 D6）。この経路は `river run` にあり、CLI のほか、インストールしたプラグインからも同梱のランチャーで実行できる（[プラグインから QA の証拠を監査する](../guides/plugin/qa-evidence.md)）。GitHub Action は `river run` を実行するが、QA の入力（`--qa-evidence` / `--qa-audit-output` / `--entry`）を渡さないので、Action では使えない。Action の `entry` input を指定したときは `river review plan --plan-only` を実行する。

```sh
river run . --output json \
  --qa-evidence ./qa-evidence.json \
  --qa-audit-output ./qa-audit.json \
  --entry review-qa \
  --artifact tasks=./tasks.md \
  --qa-completion-output ./qa-completion.json > review.json
```

| フラグ                          | 値                                                                                                                     |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `--entry <name>`                | QA の entry。`river run` では `review-qa-only` と `review-qa` だけを受理する                                           |
| `--artifact tasks=<file>`       | Flow の必須入力 `tasks`（タスク記録）。`river run` の対象パスを基準に解決する。通常のファイルでなければ供給されない    |
| `--qa-completion-output <file>` | 完了判定（completion assessment）の JSON の書き出し先。判定が生成されたときだけ作成する。ファイルの形式は Experimental |

- `--entry` は、`--qa-evidence` および `--qa-audit-output` を指定したときだけ使える。QA 以外の entry は usage error で、`river review exec --entry` を案内する
- `--qa-completion-output` は `--entry` と一緒のときだけ指定できる。まだ存在しないパスを指定する。次のパスは、監査とレビューの前に exit 1 で拒否する
  - 既存のパス（symlink を含む）
  - `--qa-evidence` のファイル
  - `--qa-audit-output` のファイル（大文字小文字だけが違うパスを含む）
  - `--qa-artifacts` の配下
  - 親ディレクトリが無いパスと、親が通常のファイルであるパス（`ENOTDIR` のまま表示する）
- 書き込みの直前にも同じ検査をやり直す。通らなければ書き出さず、理由を stderr に出す
- Review + QA（`review-qa`）では、レビュー・`--output` の出力・監査結果のファイル・終了コードは、`--entry` を付けない実行と同じである。QA Flow の実行と出力の失敗は stderr に報告するだけで、終了コードを変えない
- QA Only（`review-qa-only`）はコードレビューを行わない。skill を選ばず、レビューもしない。stdout には何も出さない。stderr には `Review skipped: review-qa-only runs no code review (QA Only).` を出す。監査結果は書き出し、終了コードは 0 である。次のフラグはレビューだけが読むので、併用すると usage error（exit 1）になる: `--fail-on`・`--estimate`・`--max-cost`・`--skill-set`・`--output json`
- Flow に渡す入力は、実行が裏付けられるものだけである。`qa-evidence` は `--qa-evidence` のパス、`tasks` は `--artifact tasks=<file>`、`diff` は Flow が宣言する場合のレビュー対象のファイルである
- 完了判定の capability は QA の Flow（`qa-only-review` / `qa-review`）にだけ渡す。レビュー専用の Flow には渡さない
- completion-judge の task の部分は、タスク記録の GFM のタスク行（`- [ ]` / `- [x]`）から作る（書式は `docs/development/qa-evidence-contract.md` §8.3.2）。チェック済みのタスクはすべて裏付けの無い完了の主張（`UNSUPPORTED_COMPLETION_CLAIM`）として記録するので、タスク記録だけで `COMPLETE` にはならない。CLI の経路は AC の母集団を確定しないので、判定は `UNVERIFIED` になる。タスクの本文は、証拠の文字列と同じ redaction を通してから出力する。そのため `unsupportedClaims` の `ref` は、元の行と違う文字列（`<REDACTED:…>` や、重複を避ける `(2)` などの番号）になることがある
- 判定を作れたときは `QA completion (<entry>): <state> (scope task; <reasonCodes>)` を出し、`--qa-completion-output` に書き出す。作れなかったときは `QA completion (<entry>): assessment not generated: <理由>` を出し、`--qa-completion-output` は書き出さない。理由は、`tasks` を供給できず Flow が止まった、タスク行が 0 件、チェック済みのタスクの参照が重複した、などである
- 案内として、監査を通った証拠に `PASS` の AC があれば `PASS:` 行を、tasks にあって証拠に無い AC の ID があれば `QA tasks:` 行を stderr に出す。`PASS:` 行は監査の要約の一部なので、`--entry` が無くても出る。どちらも判定・AC の母集団・終了コードを変えない。`QA tasks:` が読むのは tasks のタスク行（`- [ ]` / `- [x]`）だけで、証拠の ID と同じ接頭辞の ID だけを比べる（`AC-7.a` は拡張子とみなして `AC-7` として比べる）。行が出なくても漏れが無いことは示さない（比べ方の詳細は QA 証拠ガイドの「案内の行」）
- 変更が無い場合、PR ラベルでレビューを省略した場合、`--max-cost` で中断した場合も、QA Flow を実行する。監査結果を書き出す前に exit 1 で止まった実行では実行しない

### 終了コード

| コード | 条件                                                                                                                                                                                                                                                          |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `1`    | 受理条件に反する指定（usage error）、`--qa-evidence` のファイルを読めない、`--qa-audit-output` または `--qa-completion-output` を受け付けない、`--qa-audit-output` に書き込めない。いずれもレビュー前に止まる（書き込みの失敗だけは HEAD の観測後になり得る） |

## コマンド

- Agents: `npm run agents:validate` (または `node scripts/validate-agents.mjs`)
- Skills: `npm run skills:validate` (または `node scripts/validate-skills.mjs`)
- 構造化出力 (Python): `python scripts/rr_runner.py --input tests/fixtures/structured-output/sample_llm_response.json`

## 終了コード {#exit-codes}

### `river run` / `src/cli.mjs`

| コード | 意味                                                                                                                                                |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `0`    | 正常終了                                                                                                                                            |
| `1`    | 実行エラー・スキーマエラー・引数エラー（不明コマンド / オプション値の欠落・不正値を含む）、`--fail-on` の閾値以上の finding、`--gate` の NO_GO 判定 |
| `2`    | `--warn-on` の閾値以上で `--fail-on` の閾値未満の finding、[`--plan-feedback`](#plan-feedback) の入力検証の失敗                                     |
| `3`    | `--gate` の ESCALATE 判定、`review` ハンドラの設定エラー、`review` の未実装サブコマンド                                                             |

finding と gate 判定による終了コードは、`river run` と `river review` で `--fail-on` / `--warn-on` / `--gate` のいずれかを指定したときだけ `0` 以外になります。指定しなければ、finding があっても `0` です。

- `--fail-on` と `--warn-on` は片方だけでも働き、指定しなかった側は既定の閾値を使う（`--fail-on` は `critical`、`--warn-on` は `major`）。たとえば `--warn-on minor` だけを指定しても、critical の finding があれば exit 1 である
- `--gate` は gate 判定を終了コードへ写す。GO / GO_WITH_OBSERVATION は `0`、NO_GO と判定が無い場合は `1`、ESCALATE は `3` である。たとえば finding の無い `--dry-run` の run は NO_GO（`NOT_EXECUTED`）なので exit 1 になる
- `--gate` を `--fail-on` / `--warn-on` と併用したときは、`3` > `1` > `2` > `0` の順で厳しい方を返す（数値の大小ではない）
- `--advisory-only` は `--fail-on` / `--warn-on` による終了コードを `0` にする。`--gate` との併用は矛盾するため exit 1 である

引数エラー（usage error）の exit code は #1709 で exit 1 + stderr 要約へ統一されました。不明コマンドとオプション値の欠落・不正値は Slice 2 で統一済みです。未知オプション・余剰 positional・残っていた値欠落経路（例: `--from` / `--cases`）も Slice 3 で統一されました。help 全文の stdout 出力と exit 0 の組み合わせは、明示的な `--help` と引数なし起動だけが維持します。

`river review` のサブコマンド欠落・未知サブコマンドも #1755 で exit 1 へ移しました。exit 3 が残るのは、引数の書き方ではなく次の 3 系統です。

- `--gate` の ESCALATE 判定
- `review` ハンドラが検出する設定エラー（`--output html` など）
- `review` の未実装経路（`river review verify` と、`--plan-only` を付けない `river review plan` は「Phase 3 では未実装」として exit 3 を返す）

この統一により、オプション名の typo・余剰 positional・値の欠落は `$?` の exit 1 として検知できます。**値の妥当性**は、次のオプションについて parse 層で検証します。

- 列挙値: `--phase` / `--severity` / `--planner` / `--depth` / `--output` / `--format` / `--fail-on` / `--warn-on` / `--source` / `--fingerprint-algo`
- 数値: `--pr` / `--threshold` / `--min` / `--max-cost`
- 日付: `--expires` / `--month`

usage error のときにデータ書き込み（feedback / suppression のエントリ追加など）が先行することはありません。

#### `--base` の受理範囲と移行手順 {#base-acceptance-scope}

`--base <ref>` を受理するのは、実際に差分を読む次の 5 面だけです（#2065）。他の面へ渡すと parse 層の usage error として exit 1 になります。

- `river run`
- `river skills`（サブコマンドを付けない形）
- `river review plan` / `river review exec` / `river review route`

対象外の面（`doctor` / `runs` / `eval` / `feedback` / `suppression` / `skills` のサブコマンド / `review verify` など）では、値が解決できる ref であっても受理しません。値の解決を試みる前に落ちるため、拒否の理由は「その面が差分をレビューしない」ことであり、ref の妥当性ではありません。`review` / `evolve` / `skills` ではサブコマンドをオプションの前後どちらに書いても判定は変わりません（#2081）。`runs` / `feedback` / `suppression` は後置のサブコマンドを解決しないため、サブコマンドをオプションより前に書いてください。

値そのものの検証は parse 層ではなくハンドラ層で行い、受理する 5 面が同じ解決経路を共有します。いずれも前後の空白は除去され、`git rev-parse` によって解決可否が検査されます（#2051 / #2057）。

- 空白のみの値と、解決できない ref は exit 1 の usage error にあたる
- merge base が HEAD になる ref は exit 1 とせず、stderr の警告として告知する。共有履歴が無い場合と、HEAD より先へ進んでいる場合とで文言を分ける（#2067）。ref の解決と merge base の探索は `origin/<ref>` → `<ref>` の同じ候補順を歩くが述語が違うため別候補に着地しうる。その場合の文言の分岐は merge base が出た候補で判定する（#2071）。ただし base 自身と merge base が同じ commit を指す `--base HEAD` では警告を出さない
- `--base` 未指定のときの基準は面ごとに異なる。`river run` / `river skills` は自動検出したデフォルトブランチを基準とし、この検査の対象外である。`river review plan` は git を実行せず、`diff` artifact だけが差分の供給元となる（[CLI review plan 仕様](./cli-review-plan-spec.md)を参照）

`river skills` は以前 `--base` を受理しながら値を読まず、常に自動検出のデフォルトブランチとの差分をレビューしていました（#2051）。値を読むようになったため、`--base` を渡していた呼び出し側ではレビュー対象ファイルと findings が変わります。従来と同じ範囲を維持したい場合は `--base` を外してください。`river run` は値を読んでいたものの解決可否を検査せず、解決できない ref を無警告で HEAD へ落としていました（#2057）。従来 exit 0 で通っていた typo は exit 1 になります。

`--base` を読まない面は、以前この flag を受理して値を捨てていました（#2065）。次の面へ渡していた呼び出しは exit code が変わります。

- exit 0 から exit 1 へ: `doctor` / `runs`（サブコマンド無し。`runs list` として動く形）/ `runs list` / `runs summary` / `runs digest` / `eval`
- 同じく exit 0 から exit 1 へ: `feedback add` / `suppression add` / `skills list` / `skills resolve` / `skills export` / `skills import`
- exit 3 から exit 1 へ: `review verify`（従来の exit 3 は `#802 Phase 3` の未実装経路であり、`--base` を処理した結果ではない）
- `runs diff` も受理しなくなる。指定した run が両方とも存在する呼び出しでは exit 0 から exit 1 へ変わる（run が見つからない呼び出しは元から exit 1 のため、終了コードとしては変化しない）

サブコマンドを持たない面では語順を問いません。`doctor --base main .` のようにフラグを先に書いた形も、`doctor . --base main` と同じく拒否されます。`--base` を 2 回以上書いた形も単発と同じ扱いです。

サブコマンドを持つ面のうち `review` / `evolve` / `skills` は後置のサブコマンドを解決します（#2081。後述の「対象パスの位置」の説明を参照）。したがって `river skills --base main import` は `river skills import --base main` と同じ usage error になります。v1.99.3 以前の `skills` は後置の `import` を対象パスとして解釈して検査を素通りし、`import/` が存在すればレビューが走り exit 0 でした。この形は flag を外しても従来の結果に戻りません。`skills import` はサブコマンドとして動くためです。`--base` を伴わない `river skills --output json import` も同じで、以前は `import/` をレビューしていましたが、現在は import サブコマンドとして動きます（exit code はどちらも 0 のため、外す flag はありません）。`import/` のレビューを続けたい場合は `river skills ./import` と書いてください。`runs` / `feedback` / `suppression` では後置のトークンが `unexpected argument` となるため、exit code は 1 のまま変わりません。

一方、**サブコマンド語が未知の場合はこの検査を行いません**。存在しない面について `--base` の可否を論じないためです。次のように従来どおりのメッセージを返します。

- `river runs nosuch --base main` → `Unknown runs subcommand: nosuch`
- `river feedback --base main` → ``only `river feedback add` is supported``

いずれの面も値を一度も読んでいなかったため、呼び出しから **flag を外せば従来と同じ結果が得られます**。ただし flag を残したままでは、その面の実行自体が行われず usage error になります。拒否メッセージの末尾でも `Drop --base to get the previous behavior.` として同じ案内を出します（#2076）。usage error の exit code は [Stable Interfaces](./stable-interfaces.md) の Stable Contract の対象外であり、この変更はその方針に従ったものです。

#### `--entry` の受理範囲（Internal） {#entry-acceptance-scope}

`river review plan --entry <name>` は、出力する Review Artifact をレビュー Flow の entry に固定します（#2054 PR-3）。`<name>` は `flows/entry-map.json` の `entries` キーです。現在は 10 件です。うち 8 件は `review-plan` / `review-task` / `review-final` / `review-replan` / `review-research` / `review-requirements` / `review-design` / `review-technical` です。残る 2 件は `review-qa-only`（QA Only）と `review-qa`（Review + QA）で、Beta です。`review plan` / `review exec` では、この 2 件も pin を記録するだけで、skill は `--entry` が無い場合と同じに選ばれます。QA の完了判定を実行するのは `river run --qa-evidence … --entry` です（[QA の entry](#qa-entry)）。指定すると artifact の末尾に次の 2 フィールドが**追加**されます。

- `flow`: `{ entry, id, version, sha256 }`。`sha256` は Flow 文書の正規化 JSON のハッシュで、`src/lib/execution-manifest.mjs` の `deriveFlowPin` が算出する
- `evidenceRequirements`: その Flow が `required: true` で宣言する入力名の一覧（ソート済み）

2 フィールドが出るのは JSON 出力（`--output json` / `--format json`）だけで、markdown の出力には現れません。ただし QA の entry では、markdown の要約に「QA Flow (Beta)」の節が付きます。この節は、pin を記録するだけで完了判定はしないことを示します。完了判定を行うのは CLI の `river run --qa-evidence … --entry` だけで、GitHub Action は行いません。pin は読み込んだ文書のハッシュであり、同梱 `flows/` の文書との一致は検証しません。`--entry` を付けない場合の出力は、この flag が存在しなかったときと同じです。skill 選択・`decision`・`gate` は `--entry` を読まないため、pin の有無で判断は変わりません（ADR-009 D3、RA-1〜RA-4）。この flag と 2 フィールド、および後述の `steps[]` は **Internal** であり、[Stable Interfaces](./stable-interfaces.md) の Stable Contract に含まれません。

受理するのは `review plan` と `review exec` です。`river run` は QA の entry だけを受理します（[QA の entry](#qa-entry)）。`review exec --entry <name>`（Epic #2011 AC7 P2、Internal）は上の 2 フィールドに加えて、pin した Flow を `src/lib/flow-runner.mjs` で走らせた結果を `steps[]` として追加します。要素は runner の step record そのもの（`{ index, id, kind, parallel, parallelRun, outcome, reason?, result? }`）です。`index` は Flow 文書の `steps` の位置、`kind` は `primitive` / `reviewer` です。`outcome` は `executed` / `skipped` / `degraded` / `stopped` / `not-implemented` の閉集合です。P2 では capability を 1 つも配線しないため記録のみで、`outcome` は `not-implemented` / `skipped` / `stopped` のいずれかになります。runner へ渡す入力は artifact 自身が証明できるものだけです。具体的には `context.changedFiles` があれば `diff` を渡します。あわせて、解決済み artifact のうち Flow 入力名と同名で存在するものを渡します。**`--debug` は解決結果を `debug.resolvedArtifacts` として出力に見せる診断フラグであり、入力解決の条件ではありません**（#2011 AC7 P3-1）。`plan` は既定のファイル名で自動的に解決されます。`tests` は `junit` → `coverage` → `test-cases` の順で最初に見つかった artifact が既定で束縛されます。**必須入力（`tasks` / `requirements` / `baseline` / `design`）には既定束縛を置いていません。** 作業ツリーに `todo.md` が置いてあるだけで「タスクとその受入条件が供給された」と宣言してしまうためです。これらは `--artifact tasks=todo.md` のように明示して供給します。明示は常に既定より優先します。必須入力を供給できない Flow でも要素数は Flow の step 数のままで、全 step が `stopped` として列挙されます（observe mode）。`steps[]` は `gate` / `decision` / `findings` に影響しません（RA-1）。`review plan --entry`、`exec --dry-run --entry`、`exec --plan <file> --entry`（replay）は pin のみで `steps[]` を付けません。`doctor --entry x` のように他の面へ渡すと、`--base` と同じコマンド別 allowlist（#2065）により parse 層の usage error として exit 1 になります。未知の entry 名は許容値を列挙して exit 1、値欠落も exit 1 です。いずれの拒否形も、この flag の導入前は `unknown option --entry` の exit 1 だったため、exit code は動いていません。

Flow 文書は `src/lib/flow-loader.mjs` だけが読みます。読み込み先は既定でパッケージ同梱の `flows/` で、環境変数 `RIVER_FLOWS_DIR` で上書きできます（npm 配布の CLI で `flows/` を別置きする場合の手段です）。GitHub Action の dist は `flows/` と schema 3 本（`flow-entry-map` / `flow` / `review-intent`）を bundle の隣に同梱し、loader はその同梱コピーを先に読みます（#2054 PR-5、#2105 (b)）。したがって dist でも `--entry` は使え、Action では `entry` input から渡します（[Stable Interfaces](./stable-interfaces.md)）。`RIVER_FLOWS_DIR` が差し替えるのは `flows/` だけです。schema は同梱のものを使い上書きできないため、別置きの `flows/` と同梱 schema の版ズレに注意してください。見つからない場合は pin なしの artifact を黙って出さず、`Error: flows directory not found` の exit 1 で止まります。

`--expires` が受理するのは RFC 3339 の `YYYY-MM-DD` 形式と date-time 形式だけです。日付のみの入力は UTC の深夜として解釈し、保存時に date-time へ正規化します（`schemas/suppression-context.schema.json` の `expiresAt` が `format: date-time` のため）。

ただし値の検証は全オプションには及びません。次の 3 経路は現在も exit 0 のまま通るため、`$?` だけでは検知できません。

- 存在しないパスを `--baseline` に渡した場合（回帰比較が黙って行われない）
- 未知の語彙を `--context` / `--dependency` に渡した場合
- コマンドを付けずに `river --base main` と打った場合、および `-h` / `--help` を併記した場合（いずれも help を表示するだけでレビューを実行しないため、コマンド別 allowlist の対象外にしている）

環境変数 `RIVER_PHASE` は #1759 C2 で `--phase` と同じ語彙・同じ大小文字無視の検証を通るようになりました。不正値は `--phase` と同じ形の `Error: RIVER_PHASE must be one of: ...` を stderr へ出して exit 1 です。未設定・空文字は既定の `midstream` へフォールバックする挙動を維持します。

オプションの値は**スペース区切り**で渡します。`--output=json` のような `=` 連結形式は受理せず、未知オプションとして exit 1 になります（互換のため `--run-id=<id>` だけは例外的に受理します）。なお `--artifact plan=./plan.md` のように、**値の内部**に `=` を含む形式は有効です。

対象パスの位置をオプションの前後どちらにも書けるのは、次の面だけです。

- `run` / `doctor`
- `skills`（サブコマンドを付けない形）
- `review`（`plan` / `exec` / `verify` / `route`）
- `evolve aggregate`（`evolve replay` は入力を `--spec` から取るため対象外）

この範囲では `river run . --dry-run` と `river run --dry-run .` が同じ意味になります。対象パスとして解釈できる非オプションのトークンは 1 つだけで、2 つ目以降は余剰 positional として exit 1 です。

`review` のサブコマンド（`plan` / `exec` / `verify` / `route`）も、オプションの前後どちらにも書けます。`river review plan --plan-only` と `river review --plan-only plan` は同じ意味です。サブコマンドを打ち忘れた場合と、語彙に無いトークンを渡した場合は exit 1 になります。

`evolve` のサブコマンド（`aggregate` / `replay`）も、同じく前後どちらへも書けます（#1759 B1）。`skills` のサブコマンド（`import` / `export` / `list` / `resolve`）も同様です（#2081）。語彙に一致する後置のトークンは常にサブコマンドとして解決されるため、サブコマンド語と同名のディレクトリをレビューしたい場合は `river skills ./import` のように `./` を付けて書いてください。サブコマンドの語順を問わないのはこの 3 面だけです。`runs` / `feedback` / `suppression` は後置のサブコマンドを解決しないため、これらの面ではサブコマンドをオプションより前に書いてください。

`review` ではサブコマンド語が上記の positional 勘定に入りません。`river review --plan-only plan ./sub` は、サブコマンド 1 つとパス 1 つの組として受理されます。3 つ目の非オプションから余剰 positional です。

POSIX の `--` 終端も使えます。`--` の後ろに置いたトークンは、オプションやサブコマンド名ではなく、パスとして読みます。ここでも受け取るのは 1 つ目だけで、2 つ目以降は余剰 positional として exit 1 です。`river run -- .` は `river run .` と同じ意味になります。`river run -- --dry-run` は `--dry-run` という名前のパスを指定した扱いになるため、`--dry-run` フラグは有効になりません。

`--` の後ろのトークンは実在するパスでなければならず、存在しない場合は exit 1 です。これは `river evolve aggregate -- ./typo` のような打鍵ミスが「データ 0 件の正常な集計」として exit 0 になるのを防ぐためです。後ろにトークンを置かない裸の `--` は、どのコマンド面でも何もしない指定として受理されます。

上記以外の面（`skills list` / `runs list` / `promote list` / `eval` など）は末尾のパスを受け取らず、余剰 positional として exit 1 になります。なお `runs diff <id1> <id2> [<id3>...]`、`promote approve <id>`、`promote attach-replay <id>` のように、非オプションのトークンを仕様として複数受け取るサブコマンドは別扱いです。

`river promote attach-replay <id>` は、`river evolve replay --output json` などで保存した paired replay artifact を `--input <paired-replay.json>` から読みます。対応する promotion candidate の `context.experimentHistory[]` へ、採用前の実験証拠として追記します。`--approver <name>` と `--reason <text>` は必須です。同じ `manifestHash` の再添付は no-op です。`promotionStatus`、approval、post-adoption effectiveness は変更しません。candidate が `candidate` / `pending` 以外なら exit 1 で拒否します。

### `river review` / `river eval`（`runners/cli`）

`runners/cli` のコマンドは現時点ではすべてのエラーをコード `1` に集約します。コード `3` は発生しません。

| コード | 意味                                             |
| ------ | ------------------------------------------------ |
| `0`    | 正常終了                                         |
| `1`    | 実行エラー・スキーマエラーを含むすべての異常終了 |

### 検証スクリプト（Python）

- `0`: 検証が正常に完了した。
- `1`: スキーマチェックが通過しなかったか、スキーマエラーが発生した。

## 例

```bash
# すべてのエージェントを検証
npm run agents:validate

# すべてのスキルを検証
npm run skills:validate

# 構造化されたレビュー出力をビルド（artifacts/river-review-output.json に書き込み）
python scripts/rr_runner.py --input tests/fixtures/structured-output/sample_llm_response.json
```
