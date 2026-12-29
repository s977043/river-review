# プラグインから QA の証拠を監査する（Beta）

自分で実行した QA の結果を JSON の証拠にまとめ、River Review に監査させる手順です。インストールした Claude Code / Codex プラグインから、同梱の CLI（`river run`）を実行します。フラグの受理条件と挙動の正本は [Runner CLI リファレンス](../../reference/runner-cli-reference.md#qa-evidence) です。

## 前提

- Beta の機能であり、証拠の形式とフラグはマイナーバージョンで変わることがある。監査結果と完了判定のファイル形式は Experimental で、予告なく変わることがある（[安定度の定義](../../reference/stable-interfaces.md)）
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

# 対応表だけから: map.json の AC をすべて NOT_RUN にした証拠
node "<plugin root>/bundles/qa-evidence-from-junit/index.mjs" --skeleton --map ./map.json \
  --repository owner/name --revision "$(git rev-parse HEAD)" --output ./qa-evidence.json

# JUnit XML から: map.json は {"AC-1": ["suite > test name"], "AC-2": [{"glob": "login > *"}]}
node "<plugin root>/bundles/qa-evidence-from-junit/index.mjs" --map ./map.json --junit junit.xml \
  --runner unittest --os windows \
  --repository owner/name --revision "$(git rev-parse HEAD)" --output ./qa-evidence.json
```

- 照合キーは `<testcase name>` または祖先の `<testsuite name>` をすべて前後に半角スペースを 1 つずつ入れた `>` でつないだ末尾に testcase の名前を付けたもの。文字列は完全一致、`{ "glob": "..." }` は `*` のみをワイルドカードとした一致で、`classname` やルートの `<testsuites name>` は使わない。
- JUnit XML が無くテストを実行できないときは、`--skeleton` に `--map` を渡すと、どの AC が未検証かを一覧にできる。対応づけたテストの名前は `gaps` に、`map.json` に書いた期待値は証拠に残る。実行していないので `basis` は書かれない。`--ac` とは一緒に使えない
- AC とテストの対応は `map.json` だけで決まる。対応表が挙げたテストのうち JUnit から欠けたものは `NOT_RUN`、skipped は `SKIP`、failure と error は `FAIL` になる
- 期待値と `basis` は、根拠がある場合だけ [`map.json` に書く](#期待値と-basis-を-mapjson-に書く)。`--runner` は `execution.runner` に、`--os` は `environment.os` に記録される
- `--junit` に渡せるファイルは 1 つだけで、2 回指定すると終了コード 2 で止まる。テストを分けて実行したときは、1 つの JUnit XML にまとめる
- `--junit` のパスは、そのまま artifact のパスになる。リポジトリの外にあるファイルは `--artifact-root artifacts --artifact-path <相対パス>` で指定する
- 試行（`attempts`）の開始時刻は、タイムゾーン付きの RFC 3339 として有効な `testsuite` の `timestamp` から取る。入れ子の場合は最も近い有効な祖先の値を使う。タイムゾーンの無い値は使わない。node:test の JUnit reporter は `timestamp` を書かないので、テストを実行する直前に `started_at=$(date -u +%Y-%m-%dT%H:%M:%SZ)` で時刻を記録し、変換時に `--started-at "$started_at"` で渡す。記録が無ければ推測で補わない。有効な時刻または `--started-at` のどちらかが必要。どちらも無い testcase が一致先に含まれると、その AC の試行は書かれず、gaps にその理由が残る
- 実行コマンドと終了コードも JUnit に無い。テストを実行したコマンドを `--command "npm test"`、その実行全体の終了コードを `--exit-code "$status"` で渡すと、すべての試行に書かれる。負の値は `--exit-code=-1` の形で渡す。`-` で始まるコマンドも同じく `--command=-x` の形で渡す（`--command -x` は引数の解釈で使用法の誤りになる）。渡さなければ `command` が書かれず `exitCode` が `null` のままになり、その AC を unverified に数える（`QA_EXECUTION_COMMAND_MISSING`、`QA_EXECUTION_EXIT_CODE_UNKNOWN`）。`--command` の値はそのまま証拠に書かれるので、トークンなどを含めない
- `--command` の値はすべての試行に複製される。1 件が 8,192 字以内でも、AC の数 × コマンドの長さで証拠全体が 1 MiB を超えると、変換は `QA_EVIDENCE_TOO_LARGE` で失敗し終了コード 1 になる。長いコマンドはファイルにして artifact に置く
- 終了コードは実行全体の 1 つの値で、AC ごとの値ではない。失敗したテストがあれば 0 以外になり、`PASS` の AC とは食い違う。変換器はどちらも書き換えず、監査がその AC を `QA_EXECUTION_EXIT_CODE_MISMATCH` で数えない

### 正しい照合と理由コードを減らす最小の入力例

次は説明用の合成データです。実際の証拠として提出せず、実行済みのテスト結果と置き換えてください。下の XML を `junit.xml`、対応表を `map.json` に保存します。

```xml
<?xml version="1.0" encoding="UTF-8"?>
<testsuites name="ignored-root">
  <testsuite name="api" timestamp="2026-12-18T10:00:00+09:00">
    <testsuite name="auth">
      <testcase name="returns 200" classname="legacy.AuthTest"/>
    </testsuite>
  </testsuite>
</testsuites>
```

```json
{ "AC-1": ["api > auth > returns 200"] }
```

`"returns 200"` も一致しますが、同名ケースがあると複数に当たるので階層付きの名前を推奨します。`"legacy.AuthTest > returns 200"` は一致せず `NOT_RUN` になります。変換成功（終了コード 0）だけでは照合成功を意味しません。`verification[].status` と `gaps.items` を確認します。

この例では timestamp が有効なため `--started-at` は不要です。次の引数は合成実行記録の値です。実際のテストを実行するコマンドではありません。

```bash
node "<plugin root>/bundles/qa-evidence-from-junit/index.mjs" --map map.json --junit junit.xml \
  --repository example/synthetic-qa --revision aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa \
  --command 'python -m unittest fixture_auth' --exit-code 0 --output qa-evidence.json
```

実際の QA ではテストを実行したコマンドと終了コード、対象 revision を記録して渡します。QA Flow まで実行する場合は tasks も用意します。

変換後は、次の欄を実際の記録で裏付けられる場合だけ補います。期待値と `basis` は、変換の前に `map.json` へ書くこともできます。

| 欄                                                                       | 消せる理由コード・注意事項                                                                                                     |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `target.acceptanceCriteria[].expected.value`                             | `QA_TARGET_EXPECTED_MISSING`                                                                                                   |
| `expected.source`、`sourceRef` と出所 artifact（実際のファイル・sha256） | `QA_TARGET_EXPECTED_SOURCE_MISSING`。出所が解決できない、信頼を確立できない場合は別の理由が残る                                |
| `verification[].basis`                                                   | `QA_VERIFICATION_BASIS_MISSING`。探索だけなら `explore`                                                                        |
| `attempts[].assertions`                                                  | `QA_VERIFICATION_ASSERTIONS_MISSING`。実際の assertion 数を記録し、分からなければ `null` のままにする。testcase 数で代用しない |
| `execution.runner`、`environment.os`                                     | `QA_EXECUTION_RUNNER_MISSING`、`QA_ENVIRONMENT_INCOMPLETE`。変換ホストではなくテストを実行した環境                             |
| `attempts[].command`、`exitCode`                                         | `QA_EXECUTION_COMMAND_MISSING`、`QA_EXECUTION_EXIT_CODE_UNKNOWN`。時刻不足で試行が無い場合は先に実行時刻を確認する             |

artifact の読取・hash の一致、対象 revision と観測された clean な HEAD の一致も必要です。変更前の対照が無ければ `QA_CONTROL_MISSING` が記録のみとして残ります。対照を実施していないなら作りません。

初版の本番監査では `QA_AC_POPULATION_UNKNOWN` と `QA_INDEPENDENCE_UNKNOWN` は利用者入力で解消できません。さらに信頼済み出所も host から渡されないため、解決済みの sourced の出所でも `QA_TARGET_EXPECTED_SOURCE_UNTRUSTED` が残ります。artifact を読めない環境では `QA_ARTIFACT_UNRESOLVED`、`QA_TARGET_EXPECTED_SOURCE_UNRESOLVED` が残り得ます。理由コードの件数だけを最小化せず、観測できなかった証拠は欠測のままにします。

合成の実行記録では runner を `unittest`、OS を `windows`、assertion を 1 件中 1 件成功、basis を `verified` としています。期待値の出所の例として次の 1 行（末尾 LF 付き）を `spec.txt` に保存します。

```text
SYNTHETIC pre-change specification: a valid token returns HTTP 200.
```

次が補完後の証拠 JSON です。hash は例の実ファイルのバイト列から計算した値です。ファイル内容が変われば再計算します。追記後は補完した欄の欠測記述だけを更新し、真の不足を消しません。

```json
{
  "schemaVersion": "1",
  "target": {
    "repository": "example/synthetic-qa",
    "subjectRevision": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    "acceptanceCriteria": [
      {
        "id": "AC-1",
        "expected": {
          "value": "a valid token returns HTTP 200",
          "source": "sourced",
          "sourceRef": "spec"
        }
      }
    ]
  },
  "verification": [
    {
      "acId": "AC-1",
      "status": "PASS",
      "attempts": [
        {
          "startedAt": "2026-12-18T10:00:00+09:00",
          "status": "PASS",
          "logRef": "junit",
          "assertions": {
            "total": 1,
            "passed": 1
          },
          "command": "python -m unittest fixture_auth",
          "exitCode": 0,
          "exitCodeSource": "Given by the caller as the exit code of the whole test run, not of this AC"
        }
      ],
      "basis": "verified"
    }
  ],
  "artifacts": {
    "refs": [
      {
        "id": "junit",
        "root": "repository",
        "path": "junit.xml",
        "sha256": "ea6b90701180567e05f50ae09399e969c428279923a1d674efe1ade59a3df5ff"
      },
      {
        "id": "spec",
        "root": "repository",
        "path": "spec.txt",
        "sha256": "6b081685fa39ccd93abc0461f87c5dd5aa336ce4bb501d162e8ddf689ae7d6e0"
      }
    ]
  },
  "gaps": {
    "items": [
      "Synthetic example: supplied fields from synthetic run metadata; not evidence of an actual QA run.",
      "AC-1 matched 1 testcases: api > auth > returns 200"
    ]
  },
  "execution": {
    "runner": "unittest"
  },
  "environment": {
    "os": "windows"
  }
}
```

`node --test tests/qa-minimal-input.test.mjs` は、リポジトリの合成 fixture と一致する内容でこの監査を検証します。観測対象 revision の一致と clean な状態も合成のホスト観測として固定しています。

| 検証経路                                             | 残る理由コード                                                                                                          |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Linux の本番監査関数                                 | `QA_AC_POPULATION_UNKNOWN`、`QA_INDEPENDENCE_UNKNOWN`、`QA_ARTIFACT_UNRESOLVED`、`QA_TARGET_EXPECTED_SOURCE_UNRESOLVED` |
| artifact 解決済みを仮定した単体テスト                | `QA_AC_POPULATION_UNKNOWN`、`QA_INDEPENDENCE_UNKNOWN`、`QA_TARGET_EXPECTED_SOURCE_UNTRUSTED`                            |
| 信頼済み出所も仮定した単体テスト（本番経路ではない） | `QA_AC_POPULATION_UNKNOWN`、`QA_INDEPENDENCE_UNKNOWN`                                                                   |

すべて `accepted: true`、`verified: false` です。`QA_CONTROL_MISSING` は記録のみとして残ります。理由コードを 2 件まで減らす目的で、出所の信頼や独立性を自己申告してはいけません。実際の環境や revision によってはさらに理由が残ります。

### 期待値と basis を map.json に書く

AC の値を、テストの配列の代わりに次の形で書くと、期待値・出所・`basis` が証拠に入ります。`tests` のほかは省けます。配列の形と混ぜても構いません。

```json
{
  "AC-1": {
    "tests": ["api > auth > returns 200"],
    "expected": {
      "value": "a valid token returns HTTP 200",
      "source": "sourced",
      "sourcePath": "docs/spec.md"
    },
    "basis": "verified"
  },
  "AC-2": ["api > auth > rejects expired token"]
}
```

- `expected` を書くときは `value` が必須。`source` と `basis` の値は[欄の値を選ぶ](#欄の値を選ぶ)の表から選ぶ
- `sourcePath` は、出所のファイルのリポジトリからの相対パス。変換器はリポジトリの直下で実行する。変換器がファイルの sha256 を計算し、`sourceRef` と artifact を書く。読めないファイルを指定すると、終了コード 1 で止まる
- `SKIP` か `NOT_RUN` になった AC には、`basis` を書かない
- どれも利用者の申告として記録されるだけで、判定は緩まない。変換器は assertion の件数を `null` と書くので、すべて書いても verified には数えない

### 欄の値を選ぶ

変換後に手で補う欄は、次の基準で選びます。迷ったときは、記録で裏付けられる値だけを書きます。

| 欄                             | 値                        | 選ぶとき                                                                                     |
| ------------------------------ | ------------------------- | -------------------------------------------------------------------------------------------- |
| `expected.source`              | `sourced`                 | 期待値が、変更前からある要求や仕様に書かれている。`sourceRef` に出所の artifact の id を書く |
|                                | `reproduced`              | 主張された挙動を再現して得た。参考結果であり、verified には数えない                          |
|                                | `derived`                 | 検証する側が導いた。参考結果であり、verified には数えない                                    |
| `basis`                        | `verified`                | assertion で合否を判定した                                                                   |
|                                | `explore`                 | 動かして観測しただけで、assertion による判定が無い                                           |
| `notRunReason`                 | `criteria-ambiguous`      | AC の条件が曖昧で、合否を決められない                                                        |
|                                | `environment-unavailable` | 必要な環境が無い                                                                             |
|                                | `out-of-scope`            | 許可された作業の範囲の外にある                                                               |
|                                | `execution-failed`        | 実行したが、結果が確定しなかった                                                             |
|                                | `requires-human-judgment` | 期待値を人が決める必要がある                                                                 |
| `artifacts.refs[].sensitivity` | `restricted`（省略時）    | 監査結果に id だけを出し、パスとサイズを出さない                                             |
|                                | `public`                  | 監査結果にパスとサイズも出してよい                                                           |

- `status` が `SKIP` か `NOT_RUN` のときは、`basis` を書かず `notRunReason` を書く。変換器の書いた `attempts` は消す
- 試行があるときの `status` は、最後の試行の `status` と一致させる。違うと証拠全体が拒否される
- `environment.runtimes` には、使った処理系と版を `[{ "name": "python", "version": "3.14.7" }]` の形で書ける（任意）

**テストの無い AC**: `map.json` に `"AC-9": []` と空の配列で書くと、`NOT_RUN` として証拠に残ります。キーごと省くと、その AC は証拠に入りません。

**assertion の件数**: 変換器は、JUnit XML から件数を読まず `null`（不明）と書きます。runner がテストごとの件数を報告する場合は、その AC に対応づけたテストの分だけを合計し、`{ "total": 12, "passed": 12 }` の形で書きます。PHPUnit では、JUnit XML の `testcase` の `assertions` 属性がその件数です。実行全体の合計しか分からなければ `null` のままにします。pytest の標準の出力には件数が無いので、`null` のままにします。その AC には `QA_VERIFICATION_ASSERTIONS_MISSING` が残ります。`{ "total": 0, "passed": 0 }` は「assertion が 0 件だった」ことを表すので、不明なときには使いません。

**AC の一部だけを確かめたとき**: `subcases` に分けて書きます。変更前のコードで同じテストを実行した記録は `controls` に書きます。次は両方を使う例です（合成データ）。

```json
{
  "verification": [
    {
      "acId": "AC-3",
      "status": "NOT_RUN",
      "subcases": [
        {
          "id": "macos",
          "status": "PASS",
          "basis": "verified",
          "attempts": [
            {
              "startedAt": "2026-12-18T10:00:00+09:00",
              "status": "PASS",
              "logRef": "junit",
              "assertions": null,
              "command": "pytest tests/test_install.py",
              "exitCode": 0
            }
          ]
        },
        { "id": "linux", "status": "NOT_RUN", "notRunReason": "environment-unavailable" }
      ],
      "controls": [
        {
          "revision": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
          "status": "FAIL",
          "logRef": "control-log"
        }
      ]
    }
  ]
}
```

- `subcases` を書いた AC には、AC 自身の `basis`・`attempts`・`notRunReason` を書かない。書くと証拠全体が拒否される
- AC の `status` は、サブケースの最も悪い結果に合わせる。悪い順は `FAIL`、`NOT_RUN`、`SKIP`、`PASS` である
- `controls` は、変更前の commit で同じ検証が `FAIL` することを確かめた記録である。AC 単位で書き、verified の条件には入らない
- import エラーのように、確かめたい検証の前で落ちた `FAIL` は、テストが変更を検出できることを示さない。対照には、確かめたい assertion で落ちた実行を使う
- 例の `junit` と `control-log` は `artifacts.refs[]` の id である。無い id を参照すると、証拠全体が拒否される

**手で確かめた AC**: 目視や手動操作の結果も同じ形で書けます。観測だけなら `basis` を `explore` とし、手順と結果を残したファイルを artifact にして `logRef` で参照します。終了コードが無ければ `exitCode` を `null` とし、理由を `exitCodeSource` に書きます。試行の `startedAt`・`status`・`logRef`・`assertions` は省けません。省くと証拠全体が拒否されるので、件数が無ければ `assertions` を `null` と書きます。記録を残していない確認は試行にせず、`gaps.items` に書きます。

### JUnit XML が無いときに手で書く

JUnit XML を出さないスクリプトで確かめた AC や、人が操作して結果だけを渡す AC は、証拠 JSON を手で書きます。`/river-review:qa` は `--junit` が必須なので使えません。書いた証拠は[実行する](#実行する)の手順で監査に渡します。

変更をコミットしてから確認を始め、監査が終わるまでコミットを足しません。まず、実行の記録をファイルに残します。開始時刻と終了コードは、この出力から書き写します。

```bash
mkdir -p qa-logs
date -u +%Y-%m-%dT%H:%M:%SZ
python3 scripts/check_config.py > qa-logs/ac-1.log 2>&1; echo "exit=$?"
```

人が操作する AC では、操作した人に、開始時刻・手順・結果をファイル（例では `qa-logs/ac-2.md`）に書いてもらいます。記録が無ければ試行にせず、`gaps.items` に書きます。

すべての記録を書き終えたら、sha256 を求めます。後でファイルを直したときは求め直します。

```bash
shasum -a 256 qa-logs/ac-1.log qa-logs/ac-2.md docs/spec.md
```

次は 3 件の AC を書いた例です（合成データ）。

- AC-1: スクリプトで判定した
- AC-2: 人がブラウザで操作し、手順と結果を `qa-logs/ac-2.md` に残した
- AC-3: SSO トークンが利用者の手元にしか無く、AI は実行できなかった

```json
{
  "schemaVersion": "1",
  "target": {
    "repository": "owner/name",
    "subjectRevision": "<git rev-parse HEAD の 40 桁>",
    "acceptanceCriteria": [
      {
        "id": "AC-1",
        "expected": {
          "value": "the config check reports no missing key",
          "source": "sourced",
          "sourceRef": "spec"
        }
      },
      {
        "id": "AC-2",
        "expected": {
          "value": "the settings page shows the saved time zone",
          "source": "sourced",
          "sourceRef": "spec"
        }
      },
      {
        "id": "AC-3",
        "expected": {
          "value": "an SSO user lands on the dashboard after login",
          "source": "sourced",
          "sourceRef": "spec"
        }
      }
    ]
  },
  "execution": { "runner": "python3 (AC-1), manual (AC-2)" },
  "environment": { "os": "macOS 15" },
  "verification": [
    {
      "acId": "AC-1",
      "status": "PASS",
      "basis": "verified",
      "attempts": [
        {
          "startedAt": "2026-12-18T01:00:00Z",
          "status": "PASS",
          "logRef": "ac-1-log",
          "assertions": null,
          "command": "python3 scripts/check_config.py",
          "exitCode": 0,
          "exitCodeSource": "Printed by the shell right after the command, not through a pipe"
        }
      ]
    },
    {
      "acId": "AC-2",
      "status": "PASS",
      "basis": "explore",
      "attempts": [
        {
          "startedAt": "2026-12-18T01:10:00Z",
          "status": "PASS",
          "logRef": "ac-2-notes",
          "assertions": null,
          "exitCode": null,
          "exitCodeSource": "Checked by a person in the browser; there is no exit code"
        }
      ]
    },
    { "acId": "AC-3", "status": "NOT_RUN", "notRunReason": "environment-unavailable" }
  ],
  "artifacts": {
    "refs": [
      {
        "id": "ac-1-log",
        "root": "repository",
        "path": "qa-logs/ac-1.log",
        "sha256": "<shasum -a 256 の 64 桁>"
      },
      {
        "id": "ac-2-notes",
        "root": "repository",
        "path": "qa-logs/ac-2.md",
        "sha256": "<shasum -a 256 の 64 桁>"
      },
      {
        "id": "spec",
        "root": "repository",
        "path": "docs/spec.md",
        "sha256": "<shasum -a 256 の 64 桁>"
      }
    ]
  },
  "gaps": {
    "items": ["AC-3 needs an SSO token that only the user holds. Resume when the user runs it."]
  }
}
```

- `execution.runner` は証拠全体で 1 つの欄である。実行に使ったものの名前を書き、人の操作は `manual` のように書く。複数あれば例のように並べる。実行者を書いても、独立性の根拠にはならない
- `environment.os` には、証拠を書いた環境ではなく、確認を実行した環境の OS を書く
- スクリプトが assertion の件数を報告しなければ、`assertions` を `null` にする。出力の行数やスクリプトの数で代用しない
- 同じ AC を複数回実行したときは、すべての試行を `startedAt` の古い順に書き、失敗した試行も省かない。`FAIL` の後に `PASS` した AC は flaky として扱われ、verified に数えない（`QA_VERIFICATION_FLAKY`）
- AI が実行できない項目の `notRunReason` は、実行できない理由で選ぶ。トークン・端末・テスト用 DB などが無ければ `environment-unavailable`、実行を許可されていなければ `out-of-scope` とする。`requires-human-judgment` は、期待値を人に決めてもらう必要があるときの値である。人にしか操作できないだけの項目には使わない
- 未実行で残す AC は、再開に必要なものを `gaps.items` に書く。後で人が実行したら、AC-2 の形に書き換える

この例は受理されますが（`accepted: true`）、`PASS` の AC も `verified` は `false` です。`PASS` は利用者が報告した結果で、`verified` は監査が条件をすべて確かめたことを表します。追跡中のファイルに未コミットの変更が無く、HEAD が `subjectRevision` と一致する状態で、macOS で監査すると、次の理由コードが残ります。ほかに、記録だけの `QA_CONTROL_MISSING` が全 AC に出ます。

| AC     | 残る理由コード                                                                                                                         | 減らし方                                                                                 |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| すべて | `QA_AC_POPULATION_UNKNOWN`、`QA_INDEPENDENCE_UNKNOWN`、`QA_TARGET_EXPECTED_SOURCE_UNTRUSTED`                                           | 初版の制約なので、証拠を直しても消えない                                                 |
| AC-1   | `QA_VERIFICATION_ASSERTIONS_MISSING`                                                                                                   | スクリプトが件数を報告するなら、その値を書く                                             |
| AC-2   | `QA_VERIFICATION_EXPLORE_ONLY`、`QA_VERIFICATION_ASSERTIONS_MISSING`、`QA_EXECUTION_COMMAND_MISSING`、`QA_EXECUTION_EXIT_CODE_UNKNOWN` | assertion で判定するテストに置き換える。手で確かめたままなら残るので、値を作って埋めない |
| AC-3   | `QA_VERIFICATION_NOT_PASS`                                                                                                             | 実行できる人が確かめる                                                                   |

`expected` を省いた AC には、`QA_TARGET_EXPECTED_SOURCE_UNTRUSTED` の代わりに `QA_TARGET_EXPECTED_MISSING` と `QA_TARGET_EXPECTED_SOURCE_MISSING` が付きます。例のように `value` と出所を足せば、この 2 つは消えます。出所を示せない期待値を `sourced` とは書きません。

macOS 11 以降でない環境では artifact を読めません。`QA_TARGET_EXPECTED_SOURCE_UNTRUSTED` は `QA_TARGET_EXPECTED_SOURCE_UNRESOLVED` に替わり、試行のある AC-1 と AC-2 には `QA_ARTIFACT_UNRESOLVED` が加わります。

### pytest の結果を照合する

pytest の JUnit XML では、既定の `testsuite` 名がすべて `pytest` で、ファイル名とクラス名は `classname` にだけ入ります。変換器は `classname` を使わないので、照合には `test_login` か `pytest > test_login` を書きます。`parametrize` したテストは名前に `[admin]` のような部分が付くので、`{ "glob": "test_login[*" }` と書きます。

別のファイルやクラスに同じ名前のテストがあると、その全部に一致します。1 つでも失敗すれば AC は `FAIL` になります。区別が要るときは、テスト名を一意にします。変えられない場合は、ファイルごとに実行してレポートを分けます。同じファイルの別のクラスにあるときは、`tests/test_login.py::TestAdmin` のようにクラスごとに実行します。

```bash
pytest tests/test_login.py -o junit_suite_name=test_login --junit-xml=junit-login.xml
```

この場合の照合キーは `test_login > <テスト名>` です。1 回の変換が読むレポートは 1 つなので、証拠もレポートごとに分かれます。

### CI の JUnit XML を使う

手元でテストを実行できないときは、GitHub Actions が出した JUnit XML を取得して証拠にできます。CI のログからテストの結果を書き写して JUnit XML を作ることはしません。

**テストしたコミットを確かめる**: `pull_request` で動く CI は、既定では PR の head ではなく、head をベースブランチに合わせたマージコミットをテストします。`gh` や画面に出る head の SHA は、テストしたコミットとは別です。その SHA を `--revision` に書くと、テストしていないコミットの証拠になります。

そこで、PR の head を checkout してテストし、記録と JUnit XML を 1 つの成果物に保存する job を用意します。次は pytest の例です。

```yaml
steps:
  - uses: actions/checkout@v7
    with:
      ref: ${{ github.event.pull_request.head.sha || github.sha }}
  # ここで Python と依存パッケージをインストールする
  - name: Test
    run: |
      mkdir -p qa-ci
      git rev-parse HEAD > qa-ci/revision.txt
      date -u +%Y-%m-%dT%H:%M:%SZ > qa-ci/started-at.txt
      set +e
      pytest --junit-xml=qa-ci/junit.xml
      code=$?
      echo "$code" > qa-ci/exit-code.txt
      exit "$code"
  - uses: actions/upload-artifact@v7
    if: ${{ !cancelled() }}
    with:
      name: qa-junit
      path: qa-ci/
```

- `ref` を指定した job は、ベースブランチと合わせた状態をテストしない。その確認が要るなら、既定の checkout の job も残す
- `pull_request_target` の workflow では使わない。PR のコードを、書き込み権限や secrets のある環境で実行するおそれがある
- matrix の job では、成果物の名前を `qa-junit-<OS 名>` のように job ごとに変える
- `started-at.txt` はテストの直前に、`exit-code.txt` はテストコマンドの直後に書く。後から推測で補わない

CI が終わったら、PR の head を checkout した作業ツリーで取得します。`-D` には、リポジトリの外の新しいディレクトリを指定します。

```bash
gh run list --workflow <workflow-file> --commit "$(git rev-parse HEAD)" \
  --json databaseId,event,attempt,createdAt,conclusion
gh run download <run-id> -n qa-junit -D ../qa-ci &&
  diff <(git rev-parse HEAD) ../qa-ci/revision.txt
```

取得が成功し、`diff` が何も出力しなければ、テストしたコミットは手元の HEAD と同じです。違うときは、その成果物を使いません。`junit.xml` が無ければ、テストが結果を出す前に止まっています。CI のログで原因を確かめて直します。

成功した実行だけを選ばないでください。同じコミットで失敗した実行や、再実行（`attempt` が 2 以上）があれば、変換した証拠に、失敗した試行も含めて `startedAt` の古い順に書き足します。記録を取得できない試行は、そのことを `gaps.items` に書きます。試行を省いても、監査では見つけられません。

変換は次のとおりです。`--command`・`--runner`・`--os` は、workflow の内容に合わせて書き換えます。

```bash
node "<plugin root>/bundles/qa-evidence-from-junit/index.mjs" --map ./map.json \
  --junit ../qa-ci/junit.xml --artifact-root artifacts --artifact-path junit.xml \
  --repository owner/name --revision "$(cat ../qa-ci/revision.txt)" \
  --started-at "$(cat ../qa-ci/started-at.txt)" --command 'pytest --junit-xml=qa-ci/junit.xml' \
  --exit-code="$(cat ../qa-ci/exit-code.txt)" --runner pytest --os linux --output ./qa-evidence.json
```

監査では、[実行する](#実行する)のコマンドに `--qa-artifacts ../qa-ci` を加えます。`/river-review:qa` を使うときは、`--junit ../qa-ci/junit.xml` を渡し、開始時刻と終了コードはファイルの中の値を書きます。`--command`・`--runner`・`--os` も、上の変換と同じ値を渡します。

CI が JUnit XML を保存していないときは、上のように保存する設定を足して CI を実行し直します。CI で成功した事実だけでは、どのテストが AC を確かめたか分からないので、証拠には書きません。CI の結果も利用者の申告として扱われ、verified には数えません。

## `/river-review:qa` でまとめて実行する（Claude Code）

Claude Code では、証拠の作成から監査・完了判定・要約までを 1 つのコマンドで実行できます。テストは先に自分で実行し、JUnit XML を用意しておきます（コマンドはテストを実行しません）。

次の順に進めてください。

1. 変更をローカルでコミットする
2. テストを実行し、JUnit XML を出力する
3. QA を実行する
4. PR を作成する

監査は、証拠の revision が HEAD と一致し、追跡中のファイルに未コミットの変更が無いことを確かめます。未コミットの変更があると、すべての AC に `QA_TARGET_REVISION_UNOBSERVED` が付きます。QA の後にコミットを足すと HEAD が変わり、同じ証拠は `QA_TARGET_REVISION_STALE` になるので、テストからやり直してください。

```text
/river-review:qa --junit junit.xml --map map.json --tasks tasks.md --started-at 2026-12-11T01:02:03Z
```

- `--entry review-qa-only` を付けるとコードレビューを行わない。既定は `review-qa`
- `--started-at` を省くと、JUnit に有効なタイムゾーン付き `timestamp` が無いテストの試行（`attempts`）は書かれない。コマンドが時刻を補うことはない
- `--command 'npm test'` と `--exit-code 0` を付けると、その値を変換スクリプトへ渡す。省けば渡さず、推測で補うこともない。`--command` の値は記録するだけで実行しない。意味と注意点（秘密値を含めない、`-` で始まる値は `--command=<値>` の形で渡すなど）は[雛形と JUnit XML から作る](#雛形と-junit-xml-から作る)と同じである
- `--exit-code` には、パイプ越しではないテストコマンド自身の終了コードを数値で渡す。スラッシュコマンドの引数では `$status` などの変数は展開されない
- `--repository owner/name` を省くと、`git remote get-url origin` から求める。求められなければ尋ねる
- JUnit XML がリポジトリの外にあるときは、そのディレクトリを `--qa-artifacts` として監査に渡す。リポジトリを含むディレクトリ（`../junit.xml` など）は使えないので、専用のディレクトリに置く
- 追跡中のファイルに未コミットの変更があると、変更のあるファイルを挙げて止まり、コミットしてからやり直すか、このまま続けるかを尋ねる。コマンドがコミットを作ることはない
- 出力は `.river/qa/<UTC の時刻>/` に `qa-evidence.json`・`qa-audit.json`・`qa-completion.json` として書く。`--out-dir <dir>` を付けると `<dir>/<UTC の時刻>/` に書き、リポジトリの外も指定できる。`~` や `$HOME` などの変数は展開されないので、絶対パスか相対パスで渡す。JUnit XML がリポジトリの外にあるときは、そのディレクトリの配下を指定できない
- 証拠には `--command` の値がそのまま入るので、出力をリポジトリの中に書いたときはコミットしない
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
- `--artifact tasks=<file>` を渡さないと、QA Flow は必須入力の不足で止まり、完了判定を出さない（stderr に理由が出る）。tasks のファイルには、この変更の作業項目を AC の id とともに GFM のタスク行（`- [ ] AC-1 …` / `- [x] AC-1 …`）で書く
- 証拠を `--artifact-root artifacts` で作ったときは、JUnit XML のあるディレクトリを `--qa-artifacts <dir>` で渡す。渡さないと、その参照は解決されない（`QA_ARTIFACT_UNRESOLVED`）。出力先は `--qa-artifacts` の配下に置けないので、artifact 専用のディレクトリを用意する
- `--qa-audit-output` と `--qa-completion-output` には、まだ存在しないパスを指定する
- ランチャーは、同梱の CLI bundle に plugin root を `RIVER_REPO_ROOT` として渡して実行するだけである

## 出力を読む

### 監査結果（`--qa-audit-output`）

- `accepted`: 証拠が全体として受理されたか。`false` のときは `rejectReasons` と `violations` に理由が入る
- `criteria[]`: AC ごとの `status` と `verified`（初版では常に `false`）、`reasonCodes`（unverified に数えた理由）
- `globalReasonCodes`: 証拠全体に掛かる理由（`QA_AC_POPULATION_UNKNOWN` など）
- `skillFindings`: `qaEvidence` を読む skill が証拠を読み終えたときだけ加わる所見である。`--dry-run` など LLM を呼ばない実行では欄自体が無い

監査結果を書いた行の後に、stderr へ要約が出ます。検出した理由コードの上位 5 件（件数と AC の id）と、理由コードごとの次の行動です。全件は監査結果のファイルにあります。監査結果では、長いパスなどが秘密値とみなされ `<REDACTED:highEntropy>` に置き換わることがあります。設定の `security.redact.allowlist` では避けられません。手元の証拠ファイルは書き換わりません。`revision.changedFiles` に `<restricted-artifact>` と出たときは、`restricted` の artifact に未コミットの変更があります。どのファイルかは `git status` で確かめます。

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

### 案内の行（`PASS:` と `QA tasks:`）

条件に当てはまるときだけ、stderr に次の 2 種類の行が出ます。どちらも案内で、判定・AC の母集団・終了コードは変えません。

- `PASS: ...`: 監査を通った証拠に `PASS` の AC が 1 件以上あるときに出る。`PASS` は、AC に対応づけたテストが成功したことだけを示す。テストが AC を確かめているか、期待値が正しいかは示さない
- `QA tasks: in the tasks file but not in the evidence (guidance only; not the AC population): ...`: tasks ファイルにあって証拠に無い AC の ID を挙げる。tasks の ID を AC の母集団としては扱わない。出るのは、証拠が監査で受理され、`--entry` と読める `--artifact tasks=<file>` を渡した実行だけである。比べ方は次のとおり
  - 読むのは tasks のタスク行（`- [ ]` / `- [x]`）だけである。見出しや本文の段落、コードブロックの中は読まない
  - 証拠の ID と同じ接頭辞の ID だけを比べる。接頭辞は番号の直前までで、大文字小文字も区別する（`AC-1` なら `AC-`、`S3-AC-1` なら `S3-AC-`、`ac-1` なら `ac-`）。`TASK-2` のように接頭辞が違う ID は比べない
  - `AC-7.1`・`AC-7_a`・`AC-7-a` のような枝番は別の ID として扱う。ただし `.` の直後が英字のときは拡張子とみなし、`AC-7.a` は `AC-7` として比べる。証拠に `AC-7.a` そのものがあれば、読み替えずに一致とみなす
  - ファイル名は拡張子と番号の後ろを外して比べる（`AC-1_screenshot.png` と `AC-1_01.png` は `AC-1`）。`.` の後の数字だけは残す（`AC-7.2.md` は `AC-7.2`）。拡張子の無い `AC-1-login` や `AC-1-7` は、そのまま 1 つの ID として比べる。拡張子が無く、語の末尾が数字の `AC-7-v2` は接頭辞が違うものとして扱い、挙げない
  - `AC-1..AC-7` のように `.` が 2 つ以上続くと別々の ID として読む。`AC-1-AC-7` は 1 つの語として読み、挙げない
  - この行が出なくても、tasks と証拠のあいだに漏れが無いことは示さない。書式の違う ID や、接頭辞の違う ID、秘密値とみなされて `<REDACTED:…>` に置き換わった部分（長いパスなど）の中の ID は比べていないためである

監査結果と完了判定は、レビューの指摘・score・gate・終了コードを変えません（ADR-017 D2）。
