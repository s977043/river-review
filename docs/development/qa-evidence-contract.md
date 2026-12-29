# QA 証拠の入力契約（設計メモ）

## Status

**Stability: Beta.** 監査結果ファイル・完了判定ファイル・QA 計画（§11）の形式は Experimental。本メモが正本で、`schemas/qa-evidence.schema.json` はその構造の検査にあたる。schema は `pages/reference/stable-interfaces.md`（ja / en）に Beta として登録済み。決定論の検証モジュールは `src/lib/qa-evidence.mjs`、証拠の雛形と JUnit XML からの変換は `src/lib/qa-evidence-junit.mjs`（§13）にある。
本文の行番号（`:NN`）は main `e78b5234` 時点の値を示す。

ADR-017（`docs/adr/017-qa-evidence-intake.md`）の D3・D5 を具体化する。用語は ADR-017 の「用語」節に従う。

## 1. 位置づけ

- 利用者が自分で実行した QA の結果を、River Review に渡すための形式
- 証拠の JSON は信頼しない利用者入力。確定した AC の一覧と、独立性・provenance の根拠は、証拠とは別の入力から取る（§4、§6）
- River Review はこの証拠を決定論のコードで検証し、監査結果を出す。completion-assessment には件数だけを部分投影する。完了の state は completion-judge が決める
- ファイルの検査・hash の計算・git による HEAD と `dirty` の観測は、host 側で動く決定論のモジュールが行う。skill と completion-judge はその結果を読むだけとする。Agent が要求できる能力は全 runtime の共通部分だけで、Codex は `run-command` を持たないため（`agents/contracts/adapter-map.json:10-14`、`schemas/agent-contract.schema.json:46-50`）
- 読み取りだけの環境、git を実行できない環境、artifact を読めない環境でも、検証は安全側に倒れる（`QA_TARGET_REVISION_UNOBSERVED`、`QA_ARTIFACT_UNRESOLVED`）。権限の拡張は前提にしない
- 初版では、独立性が全件 `unknown` になるため、どの AC も verified に数えない（§5 条件 8、§9）。QA 証拠から `COMPLETE` や `INCOMPLETE` は生じない（§8）

## 2. 全体の構造

```text
qa-evidence
├── schemaVersion
├── target          … 対象（§3.1）
├── execution       … 実行（§3.2）
├── environment     … 環境（§3.3）
├── verification    … AC 別の結果（§3.4）
├── artifacts       … 参照（§3.5）
└── gaps            … 不足・残余リスク（§3.6）
```

欠けたとき・不正なときは fail-closed とし、次の 3 つの扱いを区別する。

| 扱い             | 意味                                                 |
| ---------------- | ---------------------------------------------------- |
| 全体を拒否       | 証拠を受理しない。§7 の段階 1〜4 で判定する          |
| 全 AC を数えない | 証拠は受理するが、すべての AC を unverified に数える |
| 数えない         | 該当する AC を unverified に数える                   |

schema では、すべてのオブジェクトを `additionalProperties: false` とし、すべての文字列欄に最大長、すべての配列に最大件数を置く。
定義に無い欄と型の誤りは、全体を拒否する（`QA_EVIDENCE_MALFORMED`）。
最大長を超える文字列と最大件数を超える配列も、全体を拒否する（`QA_EVIDENCE_TOO_LARGE`。本文の埋め込みもこれで止める）。
上限ちょうどと上限 + 1 の検査は `tests/qa-evidence-schema.test.mjs` に置く。

schema が `required`・`pattern`・`enum`・`const` で拒否するのは、本メモが「全体を拒否」とする欄だけとする。
「数えない」「全 AC を数えない」とする欄（`basis`、`expected.source`、`execution.runner`、`environment.os`、試行の `command`・`exitCode`、`refs[].sha256` など）は、schema では型と最大長だけを検査する。
欠落や値の誤りで証拠全体を拒否してしまうと、その AC を unverified に数える扱いと食い違うため。
値の判定は決定論のモジュールが行う。

### 2.1 上限値

| 対象                                               | 上限                              | 根拠                                                                                                                                                                                                          |
| -------------------------------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 証拠 JSON 全体のバイト数（UTF-8）                  | 1,048,576（1 MiB）                | 証拠は参照と hash だけを持ち本文を持たない。AC 200 件に各 2 KB の記述を付けても 0.4 MB に収まる                                                                                                               |
| ネストの深さ                                       | 16                                | schema が許す最大の深さは 8（root → verification → 結果 → subcases → サブケース → attempts → 試行 → assertions）。正しい証拠はこれを超えないので、その 2 倍を上限とし、深い入れ子による解析の負荷だけを止める |
| `target.acceptanceCriteria`、`verification` の件数 | 200                               | 1 つの PR やタスクで人間が確定する AC の数として十分に多く、件数による処理量を抑える                                                                                                                          |
| 1 件の AC の `attempts` の件数                     | 20                                | retry と再実行の記録には十分。flaky の判定は 2 件あれば足りる                                                                                                                                                 |
| 1 件の AC の `subcases` の件数                     | 20                                | 正常系・異常系・権限・境界値などの分岐として十分。1 件のサブケースの `attempts` も 20 件まで。全体は 1 MiB の上限で抑える                                                                                     |
| 1 件の AC の `controls` の件数                     | 10                                | 変更前の revision での対照は 1 件で足り、再実行を含めても十分                                                                                                                                                 |
| `artifacts.refs` の件数                            | 1,000                             | AC 200 件それぞれに、ログ・trace・スクリーンショット・期待値の出所など 5 件までの成果物を付けられる。ログは試行どうしで共有できる。ファイルごとの hash 計算の回数を抑える                                     |
| `environment.runtimes` の件数                      | 20                                | 1 回の実行で使う処理系の数として十分                                                                                                                                                                          |
| `gaps.items` の件数                                | 100                               | 不足・残余リスクの列挙として十分                                                                                                                                                                              |
| id（AC・artifact）                                 | 正規化後 128 文字（生の値は 160） | §4.2。schema は生の値の型と長さだけを検査し、文字種と 128 文字は正規化後の値を決定論のモジュールが判定する。生の値は正規化で除かれる前後の空白の分だけ余裕を持たせる                                          |
| `target.repository`                                | 140                               | 初版は GitHub の `owner/name` だけを対象とする。owner の最大 39 文字 + `/` + リポジトリ名の最大 100 文字（目安）                                                                                              |
| `target.subjectRevision`                           | 64                                | SHA-256 の commit id の桁数                                                                                                                                                                                   |
| `expected.value`                                   | 4,096                             | 期待結果は固定した短い記述。長い仕様は `sourceRef` で artifact を参照する                                                                                                                                     |
| 試行の `command`、`artifacts.reproduction`         | 8,192                             | 引数を含むコマンド行として十分。超えると証拠全体を拒否する（`QA_EVIDENCE_TOO_LARGE`）。長いコマンドや手順はファイルにして artifact として参照する                                                             |
| `refs[].path`                                      | 1,024                             | macOS の `PATH_MAX`（目安）。これより長い相対パスは実運用で想定しない                                                                                                                                         |
| `gaps.items[]`                                     | 2,048                             | 1 件の不足・リスクの記述として十分                                                                                                                                                                            |
| `execution.ciRun`                                  | 512                               | CI の run の URL として十分                                                                                                                                                                                   |
| `exitCodeSource`                                   | 256                               | 取得経路の短い説明                                                                                                                                                                                            |
| `runner`、`os`、`browser`                          | 128                               | 名前と版の表記として十分                                                                                                                                                                                      |
| `runtimes[].name`・`version`、`locale`、`timezone` | 64                                | 名前と版の表記、BCP 47 の言語タグ、IANA のタイムゾーン名として十分                                                                                                                                            |
| `notRunReason`                                     | 64                                | 定義済みの 5 値の最長は 23 文字                                                                                                                                                                               |
| `basis`、`expected.source`、`viewport`             | 32                                | 定義済みの値、`1280x720` 形式の表記として十分                                                                                                                                                                 |
| `refs[].sha256`                                    | 64                                | SHA-256 の 16 進表記の桁数                                                                                                                                                                                    |
| 試行の `startedAt`                                 | 64                                | RFC 3339 の日時表記として十分                                                                                                                                                                                 |
| 試行の `exitCode`                                  | -2,147,483,648〜4,294,967,295     | POSIX の終了ステータスは 0〜255 だが、Windows の終了コードは 32 ビット値で、符号付き（例: -1073741819）でも符号なし（例: 3221225477）でも表記される。両方の表記を受け付ける範囲にする                         |
| `assertions.total`・`passed`                       | 1,000,000                         | 1 回の試行の assertion 数として十分に大きく、整数の扱いで精度を失わない                                                                                                                                       |
| artifact 1 件のバイト数                            | 104,857,600（100 MiB）            | E2E の trace や動画を含められる大きさの目安。GitHub が 1 ファイルに許す上限と同程度                                                                                                                           |
| artifact の合計バイト数                            | 536,870,912（512 MiB）            | hash の計算にかかる時間を 1 回の監査で数秒程度に抑える                                                                                                                                                        |

バイト数と深さの上限は JSON Schema で表せないため、決定論のモジュールが schema の検証より前に検査する（§7 段階 1）。
件数と文字列長の上限は schema に書く。

## 3. 各欄

### 3.1 target

| 項目                                      | 必須（欠落時の扱いは右欄） | 規則                                                                          | 欠落・不正時                                                                               |
| ----------------------------------------- | -------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `repository`                              | 必須                       | `owner/name` 形式。初版は GitHub のリポジトリだけを対象とする                 | 全体を拒否（`QA_TARGET_REPOSITORY_INVALID`）                                               |
| `subjectRevision`                         | 必須                       | 40 桁または 64 桁の hex。小文字に正規化して受理する。短縮 SHA は拒否する      | 全体を拒否（`QA_TARGET_REVISION_INVALID`）                                                 |
| `acceptanceCriteria[]`                    | 必須（1 件以上）           | §4 の AC 規則                                                                 | 全体を拒否（`QA_TARGET_AC_EMPTY`、`QA_TARGET_AC_ID_INVALID`、`QA_TARGET_AC_ID_DUPLICATE`） |
| `acceptanceCriteria[].expected.value`     | 必須                       | 固定した期待結果                                                              | 数えない（`QA_TARGET_EXPECTED_MISSING`）                                                   |
| `acceptanceCriteria[].expected.source`    | 必須                       | `sourced` / `reproduced` / `derived`（§5）                                    | 数えない（`QA_TARGET_EXPECTED_SOURCE_MISSING`）                                            |
| `acceptanceCriteria[].expected.sourceRef` | `sourced` のとき必須       | 出所となる artifact の id（§3.5）。§5 条件 6 で信頼できる版にあるかを確かめる | 数えない（`QA_TARGET_EXPECTED_SOURCE_UNRESOLVED`）                                         |

証拠の `acceptanceCriteria[].required` は読まない。必須・任意は確定した AC 一覧から取る（§4）。

### 3.2 execution

| 項目     | 必須（欠落時の扱いは右欄） | 規則                                             | 欠落・不正時                                      |
| -------- | -------------------------- | ------------------------------------------------ | ------------------------------------------------- |
| `runner` | 必須                       | 実行に使った runner の名前                       | 全 AC を数えない（`QA_EXECUTION_RUNNER_MISSING`） |
| `ciRun`  | 任意                       | CI の run の参照。独立性の根拠には使わない（§6） | —                                                 |

AC ごとに別のコマンドで判定する運用があるため、実行したコマンドと終了コードは、実行全体ではなく試行ごとに持つ（§3.4）。

### 3.3 environment

| 項目                                        | 必須（欠落時の扱いは右欄） | 規則                                                                          | 欠落・不正時                                    |
| ------------------------------------------- | -------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------- |
| `os`                                        | 必須                       | —                                                                             | 全 AC を数えない（`QA_ENVIRONMENT_INCOMPLETE`） |
| `runtimes`                                  | 任意                       | 使った処理系と版（例: `node` の版）。実行環境の差を後から追えるよう記録を推奨 | —                                               |
| `browser`、`viewport`、`locale`、`timezone` | 任意                       | E2E では記録を推奨                                                            | —                                               |

### 3.4 verification

確定した AC 1 件につき、結果を 1 件だけ持つ。

| 項目           | 必須（欠落時の扱いは右欄）                                              | 規則                                                                                                                                                                                                                                                                    | 欠落・不正時                                                                      |
| -------------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `acId`         | 必須                                                                    | §4 の id 規則                                                                                                                                                                                                                                                           | 全体を拒否（`QA_VERIFICATION_AC_UNKNOWN`、`QA_VERIFICATION_AC_DUPLICATE`）        |
| `status`       | 必須                                                                    | `PASS` / `FAIL` / `SKIP` / `NOT_RUN`。試行があるときは、最後の試行の status と一致しなければならない                                                                                                                                                                    | 全体を拒否（`QA_VERIFICATION_STATUS_INVALID`、`QA_VERIFICATION_STATUS_MISMATCH`） |
| `basis`        | `PASS` / `FAIL` のとき必須                                              | `verified`（assertion 付きの検証）または `explore`（観測のみ）。`SKIP` / `NOT_RUN` は検証を実行していないので書かない。1 件の結果に 1 つ。サブケースを持つ AC は自身の `basis` を持たないので、この reasonCode は AC 自身では発生しない（サブケースで判定する。§3.4.1） | 数えない（`QA_VERIFICATION_BASIS_MISSING`）                                       |
| `attempts[]`   | `PASS` / `FAIL` のとき必須（1 件以上）。`SKIP` / `NOT_RUN` では空でよい | すべての試行（下表）。サブケースを持つ AC は自身の `attempts` を持たないので、この reasonCode は AC 自身では発生しない（サブケースで判定する。§3.4.1）                                                                                                                  | 数えない（`QA_VERIFICATION_ATTEMPTS_EMPTY`）                                      |
| `notRunReason` | `SKIP` / `NOT_RUN` のとき必須                                           | 確定しなかった理由。`criteria-ambiguous`（条件が曖昧）/ `environment-unavailable`（環境が無い）/ `out-of-scope`（許可範囲外）/ `execution-failed`（実行したが確定しない）/ `requires-human-judgment`（期待値を人が決める必要がある）                                    | 理由を記録できない（`QA_VERIFICATION_REASON_MISSING`。AC はもともと数えない）     |
| `subcases[]`   | 任意                                                                    | AC の中のサブケース（§3.4.1）                                                                                                                                                                                                                                           | §3.4.1                                                                            |
| `controls[]`   | 任意                                                                    | 対照条件（§3.4.2）                                                                                                                                                                                                                                                      | §3.4.2                                                                            |

`notRunReason` は、`SKIP` / `NOT_RUN` の理由を表す唯一の語彙とする。
外部のツールが独自の理由コードを持つ場合は、利用者側でこの語彙に写してから渡す。River Review は外部の理由コードを読まない。

各試行は次の欄を持つ。

| 項目             | 規則                                                                                                                                         | 欠落・不正時                                                                                                                                  |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `startedAt`      | RFC 3339 の日時（タイムゾーンの指定が必須。小数秒は可）。比較は解析した時刻（epoch ミリ秒）で行う。配列は厳密な昇順とし、同じ時刻は認めない  | 欠落・解析できない値は全体を拒否（`QA_VERIFICATION_ATTEMPT_INVALID`）。順序の逆転・同時刻は全体を拒否（`QA_VERIFICATION_ATTEMPTS_UNORDERED`） |
| `status`         | `PASS` / `FAIL` だけ                                                                                                                         | 全体を拒否（`QA_VERIFICATION_ATTEMPT_INVALID`）                                                                                               |
| `logRef`         | §3.5 の artifact の id                                                                                                                       | 欠落は全体を拒否（`QA_EVIDENCE_MALFORMED`）。存在しない id は全体を拒否（`QA_ARTIFACT_REF_UNKNOWN`）                                          |
| `assertions`     | `total` と `passed` の 0 以上の整数。`passed ≤ total`。件数が分からない（runner が報告しないなど）ときは欄全体を `null` とし、0 件と区別する | `null` なら該当 AC を数えない（`QA_VERIFICATION_ASSERTIONS_MISSING`）。欠落・形式の違反は全体を拒否（`QA_VERIFICATION_ATTEMPT_INVALID`）      |
| `command`        | 実行したコマンド（引数を含む）。出力・保存の前に redaction を通す（§7）                                                                      | 該当 AC を数えない（`QA_EXECUTION_COMMAND_MISSING`）                                                                                          |
| `exitCode`       | -2147483648〜4294967295 の整数（§2.1。Windows の終了コードを含む）。取得経路が確かでない値（パイプ越しなど）は `null`                        | `null` なら該当 AC を数えない（`QA_EXECUTION_EXIT_CODE_UNKNOWN`）。整数でない値・範囲外は全体を拒否（`QA_EVIDENCE_MALFORMED`）                |
| `exitCodeSource` | `exitCode` を取った経路（例: ラッパーで数値を取った、runner の結果ファイルから読んだ）。`exitCode` が `null` のときは理由                    | —                                                                                                                                             |

試行の `status` と `exitCode` が食い違う場合（`exitCode` が 0 以外なのに `PASS`、0 なのに `FAIL`）は、該当 AC を数えない（`QA_EXECUTION_EXIT_CODE_MISMATCH`）。
teardown やカバレッジの閾値など、判定と無関係な理由で終了コードだけが 0 以外になる運用があるため、証拠全体は拒否しない。

- 結果全体の `assertions`・`flaky` などの自己申告は schema に置かない。flaky は River Review が `attempts` から判定する（§5 条件 3）
- `assertions` も利用者の自己申告であり、将来 host 経路が加わっても、それだけでは信頼の根拠にならない

#### 3.4.1 サブケース

1 つの AC の中に複数のケース（例: 正常系と権限エラー）がある運用のために、AC の結果に任意の `subcases[]` を置ける。

| 項目           | 必須（欠落時の扱いは右欄）    | 規則                                                          | 欠落・不正時                                                                      |
| -------------- | ----------------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `id`           | 必須                          | §4.2 と同じ id 規則。同じ AC の中で一意                       | 欠落・違反・重複は全体を拒否（`QA_VERIFICATION_SUBCASE_ID_INVALID`）              |
| `status`       | 必須                          | AC の `status` と同じ語彙と規則（最後の試行の status と一致） | 全体を拒否（`QA_VERIFICATION_STATUS_INVALID`、`QA_VERIFICATION_STATUS_MISMATCH`） |
| `basis`        | `PASS` / `FAIL` のとき必須    | AC の `basis` と同じ                                          | 該当 AC を数えない（`QA_VERIFICATION_BASIS_MISSING`）                             |
| `attempts[]`   | `PASS` / `FAIL` のとき必須    | AC の `attempts[]` と同じ欄と規則                             | 該当 AC を数えない（`QA_VERIFICATION_ATTEMPTS_EMPTY`）                            |
| `notRunReason` | `SKIP` / `NOT_RUN` のとき必須 | AC の `notRunReason` と同じ語彙                               | 理由を記録できない（`QA_VERIFICATION_REASON_MISSING`）                            |

- サブケースを持つ AC は、AC 自身の `basis`・`attempts`・`notRunReason` を持たない。持つ場合は全体を拒否する（`QA_EVIDENCE_MALFORMED`。schema で検査する）
- AC の `status` は、サブケースの最も悪い結果と一致しなければならない。悪い順は `FAIL` → `NOT_RUN` → `SKIP` → `PASS` とする。不一致は全体を拒否する（`QA_VERIFICATION_SUBCASE_STATUS_MISMATCH`）
- サブケースを持つ AC は、すべてのサブケースが §5 の条件 1〜4 を満たし、AC として条件 5〜8 を満たすときだけ verified に数える。条件 4 の実行証拠（`command`・`exitCode`）の検査もサブケースの全試行に適用し、1 件でも不備があれば AC 全体を unverified に数える。満たさない条件の reasonCode は、サブケースごとに監査結果へ残し、AC の配列にはその和集合を条件の番号順に残す
- `subcases[]` が空の配列のときは、サブケースが無いものとして扱う

#### 3.4.2 対照条件

AC の結果に任意の `controls[]` を置ける。対照は、変更前の revision で同じ検証を実行し、`FAIL` することを確かめた試行を指す。
テストが変更と無関係に常に `PASS` する（変更を検出できない）ことを見分ける材料になる。

| 項目       | 必須（欠落時の扱いは右欄） | 規則                                           | 欠落・不正時                                                                                         |
| ---------- | -------------------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `revision` | 必須                       | 対照を実行した commit。40 桁または 64 桁の hex | 全体を拒否（`QA_EVIDENCE_MALFORMED`）                                                                |
| `status`   | 必須                       | `PASS` / `FAIL` だけ                           | 全体を拒否（`QA_EVIDENCE_MALFORMED`）                                                                |
| `logRef`   | 必須                       | §3.5 の artifact の id                         | 欠落は全体を拒否（`QA_EVIDENCE_MALFORMED`）。存在しない id は全体を拒否（`QA_ARTIFACT_REF_UNKNOWN`） |

- 初版では、対照は verified の条件に入れない。監査結果に記録するだけとする
- 対照が無い AC は、監査結果の Gaps に残す（`QA_CONTROL_MISSING`。記録のみ）
- 対照の `status` が `PASS` だった AC も、監査結果の Gaps に残す（`QA_CONTROL_PASSED`。記録のみ）。変更前でも通る検証は、変更を検出できていないおそれがあるため
- 対照の `revision` が `target.subjectRevision` と同じ（小文字に正規化して比較）AC も、監査結果の Gaps に残す（`QA_CONTROL_SAME_REVISION`。記録のみ）。変更後の revision で実行したものは対照にならないため
- 対照の `logRef` が解決できない場合（ファイルが無い・hash の不一致・上限超過）は、AC を数えない対象にせず、監査結果の Gaps に残す（`QA_CONTROL_LOG_UNRESOLVED`。記録のみ）。対照は verified の条件に入らないので、その記録の不備で AC の判定を変えない。`QA_ARTIFACT_UNRESOLVED` などの既存の reasonCode は「数えない」の扱いを持つ。同じ reasonCode に 2 つの扱いを持たせないため、対照には専用の reasonCode を使う。同じ artifact を試行の `logRef` も指している場合は、試行の側の検査（§5 条件 4）で AC を数えない
- 対照の `logRef` が `artifacts.refs` に無い id を指す場合は、試行と同じく全体を拒否する（`QA_ARTIFACT_REF_UNKNOWN`）
- 対照は AC 単位で持ち、どのサブケースの対照かは表さない
- `revision` が実際に変更前の commit かどうかを River Review は確かめない。自己申告として §10 の残余リスクに含める

### 3.5 artifacts

| 項目                 | 必須（欠落時の扱いは右欄） | 規則                                                                                                                                                                                                                                  | 欠落・不正時                                                                                                                                                                                   |
| -------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `refs[].id`          | 必須                       | §4 と同じ id の文字種・最大長。証拠内で一意                                                                                                                                                                                           | 全体を拒否（`QA_ARTIFACT_ID_INVALID`）                                                                                                                                                         |
| `refs[].root`        | 必須                       | `repository`（対象リポジトリ）または `artifacts`（host が渡す artifact ディレクトリ）                                                                                                                                                 | 全体を拒否（`QA_ARTIFACT_PATH_REJECTED`）                                                                                                                                                      |
| `refs[].path`        | 必須                       | `root` からの相対パス（下記の読み取り規則）。URL は受け付けない（River Review はネットワークから取得しない）。schema は `英字:` で始まる値を URL の scheme やドライブ名とみなして拒否するため、`trace:1.zip` のような名前も拒否される | 全体を拒否（`QA_ARTIFACT_PATH_REJECTED`）                                                                                                                                                      |
| `refs[].sha256`      | 必須                       | 64 桁の hex。小文字に正規化して比較する                                                                                                                                                                                               | 参照する AC を数えない（`QA_ARTIFACT_HASH_MISMATCH`。ファイルが無ければ `QA_ARTIFACT_UNRESOLVED`、上限超過なら `QA_ARTIFACT_TOO_LARGE`）。対照の `logRef` からの参照を除く（§3.4.2。記録のみ） |
| `refs[].sensitivity` | 任意                       | `restricted` / `public`。欠落時は `restricted`                                                                                                                                                                                        | —                                                                                                                                                                                              |
| `reproduction`       | 任意                       | 再実行の手順。出力・保存の前に redaction を通す                                                                                                                                                                                       | —                                                                                                                                                                                              |

CI のログや trace は、CI の artifact ストアや作業ツリーの外に置かれることが多い。
そのため、対象リポジトリのほかに、host が明示的に渡したディレクトリを 2 つ目のルート（`artifacts`）として認める。
host が渡していない場合、`root: artifacts` の参照は `QA_ARTIFACT_UNRESOLVED` とする。

読み取り規則（hash を計算するときに River Review が守る。どちらのルートにも同じ規則を適用する）:

- パスは NFC に正規化し、絶対パス・`..` を含むパスは拒否する
- パスのすべての成分を実体まで解決し、指定したルートの中に収まることを確かめる。途中の成分を含め、symlink は拒否する
- `.git/` 配下と、既存の除外規則（`src/lib/repo-context.mjs:82` が使う `shouldExcludeForContext`）に当たるパスは、読む前に拒否する。除外規則は再実装せず import する。判定の前に、HFS+ がファイル名の比較で無視する文字（U+200C〜200F、U+202A〜202E、U+206A〜206F、U+FEFF）を取り除く
- 通常ファイルだけを読む。FIFO・デバイス・ディレクトリは拒否する。ハードリンク（リンク数 2 以上）も拒否する
- 開いたファイル記述子から種類とリンク数を確かめ、同じ記述子から hash を計算する（検査と読み取りの間の差し替えを防ぐ）
- 成分ごとの検査を終えてから開くまでの間に、途中のディレクトリを symlink に差し替えられると、リポジトリの外のファイルを開けてしまう。開く時点まで symlink を拒否できる方式（ルートから成分ごとに symlink を辿らずに開く、など）を実装の要件とし、差し替えの競合を再現する fixture を置く。そうした方式を実装できない環境では、artifact を読まずに `QA_ARTIFACT_UNRESOLVED` とする。初版の実装（`src/lib/qa-evidence.mjs`）でこの要件を満たすのは、macOS 11 以降の `O_NOFOLLOW_ANY` だけである。Node 22 には Linux でこれに当たる方式が無いので、Linux を含むほかの環境では artifact を開かない
- 1 ファイルあたりと合計のバイト数に上限を置く（§2.1。1 ファイル 100 MiB、合計 512 MiB）
- 未追跡のファイル（CI の成果物など）も読んでよい。そのため artifact は対象 revision に結び付かない。これは §10 の残余リスクとして扱う

artifact は、River Review の監査が終わるまで残す。
監査の前に削除・移動された artifact は `QA_ARTIFACT_UNRESOLVED` になり、その artifact を参照する AC は数えない（対照の `logRef` からの参照を除く）。
対照のログが失われた場合は `QA_CONTROL_LOG_UNRESOLVED` を記録するだけとする（§3.4.2）。
CI の artifact ストアの保存期間が監査より短い場合も同じ扱いになる。

`sensitivity: restricted` の artifact は、出力に id だけを出し、パスとサイズを出さない。
そのファイルに未コミットの変更があるときは、監査結果の `revision.changedFiles` のパスも `<restricted-artifact>` に置き換える（大文字と小文字は区別せずに比べる）。`root: artifacts` の参照は、host がそのディレクトリを渡した場合だけ置き換える。
River Review は artifact の本文を出力しない。trace やログの中の秘密情報は、利用者が取り除く。

### 3.6 gaps

| 項目      | 必須 | 規則                                                                                            |
| --------- | ---- | ----------------------------------------------------------------------------------------------- |
| `items[]` | 任意 | 未確定の要求、環境の障害、証拠の不足、残余リスク、再開の条件。出力・保存の前に redaction を通す |

`gaps` が空でも、River Review が §5・§7 の検証で見つけた不足は出力の Gaps に加える。

## 4. AC の規則

### 4.1 確定した AC 一覧の出所と信頼

- 確定した AC の一覧（id、必須・任意、期待結果）は、証拠とは別の入力から取る。task-completion-review が読む要求・タスクの記録と同じ入力を使う
- 一覧は、参照（リポジトリ内のパス）と sha256 で版を固定する。人間が確定したことの根拠（承認の記録の参照）も持つ
- 一覧・hash・承認記録が、レビュー対象の PR と同じ作業ツリー（head 側）にある場合、PR の作成者が同じ PR で書き換えられる。この場合の一覧は「信頼できない母集団」として扱う
- 信頼できる母集団は、host が head とは別に用意した版（既存の `trusted_tree` と同じく base 側の checkout。`runners/github-action/action.yml:65-74`）から読んだ一覧に限る。初版でこの経路を配線しない場合、母集団は常に信頼できない
- 一覧が無い、参照・hash・承認記録のどれかが欠ける、または信頼できない場合は、母集団を確定できないものとする。このとき全 AC を数えず、`populationDetermined` は `false`、`projection` は `null` とする。証拠を受理した場合は `globalReasonCodes` に `QA_AC_POPULATION_UNKNOWN` を残し、§4.3 の照合を診断として行う。証拠を全体で拒否した場合は、拒否理由を残し、この code は付けない（§7）

### 4.2 id の規則

- id の正規化は `nonEmptyNfcString`（`src/lib/promotion-candidates.mjs:424-427`。前後の空白を除いて NFC にする）に一本化し、再実装しない。正規化の結果が `null` なら全体を拒否（`QA_TARGET_AC_ID_INVALID`）
- 正規化した id は `[A-Za-z0-9._-]` の文字だけからなり、最大 128 文字とする。違反は全体を拒否（`QA_TARGET_AC_ID_INVALID`）。PR コメントなどへの出力で Markdown や @メンションを注入させないため
- 重複判定と一覧との照合は、正規化した値で行う

### 4.3 3 つの集合の照合

確定した一覧（C）、証拠の `target.acceptanceCriteria`（T）、証拠の `verification`（V）の有無の組み合わせごとに扱いを決める。

| C    | T    | V          | 扱い                                                                 |
| ---- | ---- | ---------- | -------------------------------------------------------------------- |
| あり | あり | あり       | §5 で判定する                                                        |
| あり | あり | なし       | `NOT_RUN` として数えない（`QA_VERIFICATION_AC_MISSING`）             |
| あり | なし | あり       | 全体を拒否（`QA_TARGET_AC_MISSING`。期待値が無い結果を受け付けない） |
| あり | なし | なし       | `NOT_RUN` として数えない（`QA_VERIFICATION_AC_MISSING`）             |
| なし | あり | どちらでも | 全体を拒否（`QA_TARGET_AC_UNKNOWN`）                                 |
| なし | なし | あり       | 全体を拒否（`QA_VERIFICATION_AC_UNKNOWN`）                           |

母集団を確定できない場合（§4.1）は、T を C の代わりに使って照合し、結果を診断として残す。

## 5. verified に数える条件

AC を verified に数えるのは、次をすべて満たす場合だけとする。
満たさない AC は unverified に数える。満たさない条件の reasonCode は、短絡評価せず、すべて条件の番号順に配列で残す。

1. `status` が `PASS`（`QA_VERIFICATION_NOT_PASS`）
2. `basis` が `verified`（`QA_VERIFICATION_EXPLORE_ONLY`）で、すべての試行の `assertions` が `total ≥ 1` かつ `passed = total`（`QA_VERIFICATION_ASSERTIONS_MISSING`）
3. すべての試行が `PASS`。途中に `FAIL` がある AC は flaky とし、数えない（`QA_VERIFICATION_FLAKY`）
4. すべての試行の `logRef` が解決でき、hash が一致する（§3.5）。hash の一致は改変が無いことだけを示し、ログの内容が正しいことは示さない。ログの内容の検証は本契約の範囲外とする。あわせて、すべての試行が実行証拠を持つ（§3.4）。`command` がある（`QA_EXECUTION_COMMAND_MISSING`）。`exitCode` が数値で取れている（`QA_EXECUTION_EXIT_CODE_UNKNOWN`）。`exitCode` が試行の `status` と一致する（`QA_EXECUTION_EXIT_CODE_MISMATCH`）。サブケースを持たない AC は自身の全試行に、サブケースを持つ AC は全サブケースの全試行に適用し、1 件でも満たさなければ AC を数えない
5. `target.subjectRevision` が、River Review が観測した HEAD と一致し、追跡中のファイルに未コミットの変更が無い（既存の `dirty` の判定を使う。`src/lib/result-store.mjs:74-78`）。HEAD の不一致は stale（`QA_TARGET_REVISION_STALE`）。HEAD を取得できない、または `dirty` が `true` か不明なら `QA_TARGET_REVISION_UNOBSERVED`。`dirty` は River Review が監査する時点で判定する。依存の導入やスナップショットの更新で追跡中のファイルが変わると `dirty` になるため、変わったファイルの一覧を監査結果の Gaps に残す。利用者には、追跡中のファイルを変えない手順で証拠を作るよう、利用者向けガイドで案内する
6. 期待値の出所が `sourced` で、`sourceRef` が解決でき hash が一致し、その出所が変更前から在る（§4.1 と同じく、host が head とは別に用意した版にある）。`derived` は `QA_TARGET_EXPECTED_DERIVED`、`reproduced` は `QA_TARGET_EXPECTED_REPRODUCED`。参照を解決できない場合（上限超過や hash の不一致を含む）は `QA_TARGET_EXPECTED_SOURCE_UNRESOLVED` とする。参照を解決し hash が一致した場合に限り、出所の信頼を確かめる。変更前の版にあると確認できなければ `QA_TARGET_EXPECTED_SOURCE_UNTRUSTED` とする。同じ参照に両方の code は付けない
7. §3 の実行全体に関わる必須欄がそろい、証拠の `expected.value` が確定した AC 一覧の期待結果と一致する（`QA_TARGET_EXPECTED_MISMATCH`）。比較は redaction の前の値で行う
8. 独立性が `unknown` ではない（`QA_INDEPENDENCE_UNKNOWN`）。初版では、この条件を満たす経路が無い（§9）

期待値の出所は 3 区分とする。

| 区分         | 意味                                               | verified に数えるか                                                                    |
| ------------ | -------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `sourced`    | 要求・仕様など、変更前から在る出所が示された期待値 | 数える（`sourceRef` が信頼できる版にあることの検証が必要）                             |
| `reproduced` | 主張された挙動を再現して得た期待値                 | 数えない（参考結果。「主張どおり動いた」ことしか示さず、要件を満たした根拠にならない） |
| `derived`    | 検証する側が導いた期待値                           | 数えない（参考結果）                                                                   |

`sourced` でも、変更自身が加えた文書（head 側にしか無い出所）から取った期待値は、要件を満たした根拠にならないので数えない。

テストの方針:

- 独立性の判定は、検証モジュールの外から注入できる形にする。本番の経路では常に `unknown` を渡すことを、別のテストで固定する
- 独立性を `known` と仮定した正例 1 件で、verified になることを確かめる
- 条件 1〜7 を 1 つずつ外した負例で、期待する reasonCode の配列を完全一致で固定する
- 本番の経路で verified が常に 0 になることを固定する（「初版の verified は常に 0」）

## 6. 独立性と provenance

- 独立性・provenance の根拠は、証拠 JSON とは別の経路で host が River Review へ渡す情報だけとする
- 証拠の中で利用者が書いた run ID・実行者・監査者は、記録として読むが、独立性の根拠にしない。証拠の中の run ID を書き換えても独立性の判定が変わらないことを、負例で固定する
- 比較の基準になる commit は、River Review が観測した HEAD とする
- GitHub Action の `pull_request` では、checkout した HEAD が merge commit になることがある。PR head と merge commit のどちらと照合するかは、入力の配線を行う PR で決める
- 実行と監査が同じセッションで行われた場合も `unknown` とする
- 初版では独立性は常に `unknown` である。次の写像は、将来 host 経路が加わったときのためのもので、初版では使わない

| reviewer-independence の入力 | QA での対応                         |
| ---------------------------- | ----------------------------------- |
| `finderRunId`                | 実行した run の ID（host が渡す値） |
| `verifierRunId`              | River Review が監査を行う run の ID |

## 7. 検証の段階と、上限・redaction

§4.1 の母集団の確定は、証拠とは別の入力だけで決まるので、証拠の検証とは独立に、最初に行う（段階 0）。
証拠の検証は段階 1 から順に行う。全体を拒否する段階では、その段階で見つかった違反をすべて報告し、証拠の検証の次の段階へは進まない。
証拠を全体で拒否した場合も、段階 0 で母集団が確定していれば、§8.1 の投影は行う。

| 段階 | 内容                                                                                    | 不合格のとき                                                                                  |
| ---- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| 0    | §4.1 の母集団の確定（証拠とは独立）                                                     | 確定できなければ全 AC を数えない（`QA_AC_POPULATION_UNKNOWN`）。§4.3 の照合は診断として続ける |
| 1    | JSON として解釈する。サイズ・深さ・件数・文字列長の上限、定義に無い欄                   | 全体を拒否（`QA_EVIDENCE_MALFORMED`、`QA_EVIDENCE_TOO_LARGE`）                                |
| 2    | すべての文字列欄に redaction を掛けた写しを作る（照合は元の値、出力と保存は写しを使う） | redaction が失敗したら全体を拒否（`QA_EVIDENCE_REDACTION_FAILED`）                            |
| 3    | §3 の形式と整合（全体を拒否する reasonCode）                                            | 全体を拒否                                                                                    |
| 4    | §4.3 の照合（全体を拒否する組み合わせを含む）                                           | 表のとおり                                                                                    |
| 5    | §5 の AC ごとの判定                                                                     | 数えない                                                                                      |

- 段階 1 と 3 の構造の検査には `schemas/qa-evidence.schema.json` を使う。検証モジュールは Ajv 2020（`ajv/dist/2020.js`）と `ajv-formats` を `strict: true` で使う。`startedAt` が `format: date-time` を使うので、`ajv-formats` が無いと strict の Ajv は schema をコンパイルできない
- schema の一括検査は、段階 1 の違反（定義に無い欄、型、長さ、件数）と段階 3 の違反（必須欄の欠落、パターン、enum）を 1 回で同時に返すことがある。その場合は、両方の段階の違反をすべて報告してよい。どちらの場合も全体を拒否する扱いは変わらない

- redaction には既存の `redactText`（`src/lib/secret-redactor.mjs`。import 例は `src/lib/review-engine.mjs:21`）を使い、再実装しない。文字列単位で適用できるかは、schema の PR で確かめる（本メモの作成時点では、リポジトリの読み取り制限によりこのファイルを確認していない）
- 秘密情報らしい値が見つかっても、証拠は拒否しない。置換した写しで処理を続け、置換した件数だけを監査結果に記録する
- reasonCode・エラーの文言・監査結果には、一致した値やその前後の文字列を含めない
- 出力では、id 以外の利用者が書いた文字列の Markdown 記法をエスケープし、`@` を無害化する

## 8. completion-assessment への投影と state

### 8.1 投影

- AC の母集団が確定しているときは、投影を必ず行う。§5 を満たす AC を verified、それ以外を unverified とする。初版では常に `verified = 0`、`unverified = total`
- 証拠を全体で拒否した場合も、母集団が確定していれば `verified = 0`、`unverified = total` を投影する
- 母集団を確定できない場合は、`total` を決められないので投影しない
- completion-judge が投影を省いたり、件数を上書きしたりすることは認めない
- QA 証拠の投影は、completion-assessment の tests の evidence を `present` にしない
- reasonCode は既存の `ACCEPTANCE_CRITERION_UNVERIFIED` に対応付ける。QA 固有の reasonCode（本メモの `QA_*`）は監査結果の側に残す

### 8.2 state

`state` は completion-judge が決め、QA 証拠を扱うコードは出さない。

- QA を求める評価（QA Only / Review + QA）では、次のどれに当たっても completion-judge は `COMPLETE` を出さない。Review Only には適用しない
  - QA 証拠が無い
  - 証拠を全体で拒否した
  - 母集団を確定できない
- schema が別の state を強制する場合は、そちらを優先する（人間の判断が要る場合の `HUMAN_JUDGMENT_REQUIRED`。`schemas/completion-assessment.schema.json:402-422`）
- 判定に到達しない理由がある場合は、schema が許す範囲で `BLOCKED` を選べる（`:484-485` は許容するだけで、強制はしない）
- それ以外は `UNVERIFIED` とする
- `INCOMPLETE`（確認した不成立）は、completion-assessment の evidence に `missing` / `unreadable` が無い場合だけ許される（`:464-488`）。QA の投影は tests の evidence を `present` にせず、初版の独立性は常に `unknown` なので、初版では QA 証拠から `INCOMPLETE` は生じない。利用者が報告した `FAIL` は、監査結果に「利用者が報告した不成立」として残す
- 初版で QA 証拠から `COMPLETE` と `INCOMPLETE` が生じないことを、テストで固定する

### 8.3 completion capability

本モジュールは completion-judge の実装（`agents/contracts/completion-judge.agent.json` の `implementedBy`）であり、QA 証拠を扱う側のモジュールではない。完了の state を QA 証拠のコードが決めないという ADR-017（`:119`）の規則は、この区分で守る。

`src/lib/qa-completion.mjs` が、§8.1 の投影に state を補った completion-assessment を組み立てる。
組み立てた文書は `schemas/completion-assessment.schema.json` で検証し、適合しなければ例外を投げる。
Flow には `executeFlow` の `capabilities['evaluate-completion']` として注入する。gate の入力は増やさない。

入力は次の 4 つとする。

| 入力                    | 内容                                                                                                                                                             |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 監査結果                | `auditQaEvidence` の戻り値。QA 証拠が無いときは `null`                                                                                                           |
| 投影                    | `projectQaEvidence` を import して監査結果から得る。件数と reasonCode を再計算しない                                                                             |
| QA artifact             | 保存した監査結果のパスと sha256（`serializeQaArtifact` の出力）。sha256 が監査結果と一致しなければ拒否する。確認済みの `FAIL` の一覧は、この artifact の側に残す |
| completion-judge の部分 | scope ごとに下表。tests・diff などの evidence も completion-judge が渡す。acceptanceCriteria の evidence は本モジュールだけが書く                                |

| scope   | completion-judge が渡すもの                                                                                                                             |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `task`  | `tasks`（schema `:211-225`）。AC の件数があれば `requirements` も渡す                                                                                   |
| `final` | `validation` と `requirements`（schema `:228-239`）。母集団を確定できず投影が無いときは、AC の件数も渡す。この件数の `verified` は 0 でなければならない |

判定表（監査結果の区分と state）:

| 区分                      | 条件                                             | state        |
| ------------------------- | ------------------------------------------------ | ------------ |
| `evidence-absent`         | QA 証拠が無い                                    | `UNVERIFIED` |
| `evidence-rejected`       | 証拠を全体で拒否した                             | `UNVERIFIED` |
| `population-undetermined` | 母集団を確定できない（初版の本番経路は常にこれ） | `UNVERIFIED` |
| `all-verified`            | unverified が 0                                  | `UNVERIFIED` |
| `unconfirmed-only`        | unverified がすべて確認不能                      | `UNVERIFIED` |
| `failed-only`             | unverified がすべて確認済みの `FAIL`             | `INCOMPLETE` |
| `mixed`                   | 確認済みの `FAIL` と確認不能が混在               | `INCOMPLETE` |

- 確認済みの `FAIL` は、`status` が `FAIL` で、§5 の不成立が `QA_VERIFICATION_NOT_PASS` と `QA_VERIFICATION_ASSERTIONS_MISSING` だけの AC を指す。独立性が `unknown` の初版では、どの `FAIL` もこれに当たらない
- 表は `COMPLETE` を持たない。全 AC が verified でも、QA 証拠だけでは `COMPLETE` にしない（§8.2）
- evidence に `missing` / `unreadable` があれば、`INCOMPLETE` は `UNVERIFIED` に倒す。schema（`:464-488`）が禁じるのは `missing` だけだが、§8.2 に合わせて `unreadable` も含める
- `validation.state` が `REQUIRES_HUMAN_JUDGMENT` なら `HUMAN_JUDGMENT_REQUIRED`、completion-judge が `blockedBy` を渡せば `BLOCKED` を、表より優先する
- 次の入力は黙って直さず、例外にする
  - `tasks.unsupportedClaims` と `unsupportedClaims` の件数の不一致
  - completion の語彙に無い reasonCode
  - `UNVERIFIED` / `INCOMPLETE` と `ALL_REQUIREMENTS_SATISFIED` の組
  - `total` が `verified + unverified` と一致しない投影、`verified` の件数が監査結果の AC と一致しない投影
  - `verified` が 0 でない、または `unverified` が `total` と一致しない fallback の件数

#### 8.3.1 後続の配線（T12）が守る条件

行番号の基準:

- 本節の行番号も main `e78b5234` 時点の値を示す
- 次の引用先は、`e78b5234` から main `cf26e08a` まで変わっていない
  - `src/lib/flow-runner.mjs`、`src/lib/review-plan-summary.mjs`
  - `flows/*.flow.json`、`schemas/completion-assessment.schema.json`
- `src/cli/commands/review.mjs` は PR #2949 で変わった。main `cf26e08a` では `:295` が `:435`、`:302` が `:442` にあたる
- ADR-017 は `e78b5234` の後に追加したので、その行番号だけは追加後（PR #2934）の版を指す

現状の配線:

- capability を注入する呼び出し元は `river run --qa-evidence … --entry <QA entry>`（ADR-017 D6、Beta）だけである。QA Flow（`qa-only-review` / `qa-review`）に限って注入し、completion-judge の task の部分は §8.3.2 のタスク記録から作る（`src/cli/commands/run-qa-completion.mjs`）
- `review exec` は引き続き `capabilities: {}` を渡す（`src/cli/commands/review.mjs:295`）

QA artifact の hash の確定順序:

- hash の対象は、後で足す欄（`skillFindings` など）も含めた監査結果の全体とする。保存形式は `JSON.stringify(audit, null, 2)` の末尾に改行 1 つ
- host は次の順に処理する。assessment を作った後に、そのパスの中身を書き換えない
  1. 最終の監査結果を確定する
  2. `serializeQaArtifact(finalAudit)` を呼ぶ
  3. その `content` を書き込み、書き込みの完了を確かめる
  4. 同じ `finalAudit` と `{path, sha256}` で capability を作る
- 本モジュールはファイルを読まない。実ファイルと sha256 の一致は host の責務とする

degraded の表示:

- capability が例外を投げると、`executeFlow` は step を degraded にして続ける（`src/lib/flow-runner.mjs:453`）
  - degraded になるのは、既存 2 Flow の completion step が `onUnsatisfied: "degrade"` を持つため（`flows/task-completion-review.flow.json:39`、`flows/final-review.flow.json:52`）
  - 例外時の outcome は `onUnsatisfied` で決まり、省くと stopped になる（`src/lib/flow-runner.mjs:220-227`）
- `review exec` の JSON では `steps` に出る（`src/cli/commands/review.mjs:302`）。Markdown と `--summary-file`（`src/lib/review-plan-summary.mjs:24`）には出ず、終了コードも変わらない
- T12 では人向けの出力に、completion の成否、degraded の理由、assessment が作られなかったことを表示する。gate と Review Only の終了コードは変えない

scope と利用モード:

- scope は Flow の `intent.purpose` から決まる（`task-completion` は task、`final-convergence` は final）。ADR-017 の 3 モードとは別の軸である
- T12 で `qa-only` など別の purpose を使うなら、scope の解決を拡張する
- 既存の task / final の Flow は `diff` を必須の入力にしている（`flows/task-completion-review.flow.json:8`、`flows/final-review.flow.json:12`）。差分の無い QA Only には inputs の定義が要る
- Review Only の Flow には、この capability を注入しない
- completion-judge の必須部分は、capability を作る前に揃える経路が要る。task では `tasks`、final では `validation` と `requirements`、投影が無いときは AC の件数が必須になる。Flow の inputs はパスを渡すだけである。QA Flow の task の部分は、`river run` が `--artifact tasks=<file>` を読んで §8.3.2 の規則で作る。final の部分を作る経路はまだ無い
- 配線で completion-judge の入力を足すときは、同じ変更で次の 2 つを更新する（ADR-017 `:270`）
  - `agents/contracts/completion-judge.agent.json` の `inputs`
  - `schemas/agent-contract.schema.json` の `inputKind`（閉じた enum）
  - §8.3.2 のタスク記録は既存の入力 `tasks` を読むだけなので、この 2 つは変えない

#### 8.3.2 タスク記録の書式と、task の部分の導き方

`river run --qa-evidence … --entry <QA entry>` は、`--artifact tasks=<file>` のタスク記録を 1 回だけ読む。completion-judge の task の部分は、純関数 `deriveTaskJudge`（`src/lib/qa-task-judge.mjs`）で作る。新しいフラグ・schema の変更・LLM の呼び出しは無い。

- パスは `river run` の対象パスを基準に解決する（`review exec` の `--artifact` と同じ）。通常のファイルでなければ読まない
- タスク記録は Markdown とし、GFM のタスク行をタスクとして数える
  - タスク行は `- [ ] <本文>` / `- [x] <本文>` の形とする。`*`・`+`・`1.`・`1)` の箇条と、字下げした行も含める。`[X]` もチェック済みとする
  - 本文の無い行と、フェンス（` ``` ` / `~~~`）の中の行は数えない
- ref は、NFC に正規化した本文の先頭の ID（`TASK-3` のような `^[A-Z][A-Z0-9]*-\d+`）とする。ID が無ければ本文の先頭 200 字（コードポイント）とする
- 本文は、証拠の文字列と同じ redaction（§8.4）を行ごとに通し、その後の値だけを出力に使う。切り詰めや ID の切り出しは redaction の後に行う。先頭の ID が redaction で消えたら（秘密値の一部だったら）、ID が無い場合と同じに扱う。重複の理由の表示と、`QA tasks:` の行に出す ID も同じとする。空白を含まない 4,096 字超の部分がある本文は、redaction にかけず、全体を `<REDACTED:tooLong>` へ置き換える（redaction の時間が長さの 2 乗で延びるため）。その行の ID は `QA tasks:` の行に出ない
- redaction の後で別のタスクの ref が同じ文字列になったら、2 つ目以降の末尾に、空白を挟んで `(2)` のような番号を付ける。200 字を超えないように、元の文字列は 188 字までに切る
- 作る値は次のとおり

| 欄                  | 値                                                                                                |
| ------------------- | ------------------------------------------------------------------------------------------------- |
| `tasks`             | `total` はタスク行の数、`complete` はチェック済みの数、`unsupportedClaims` は `complete` と同じ値 |
| `unsupportedClaims` | チェック済みのタスクごとに `{ ref, claimSource: ["todo-checkbox"], missingEvidence: ["tests"] }`  |
| `reasonCodes`       | チェック済みが 1 件以上なら `UNSUPPORTED_COMPLETION_CLAIM`                                        |
| `evidence`          | `{ kind: "tasks", state: "present" }`                                                             |

- チェックはタスクの主張であって証明ではない。チェック済みのタスクはすべて裏付けの無い主張になるので、タスク記録だけで `COMPLETE` にはならない（schema の `unsupportedClaims`）
- 次の場合は task の部分を作らない。assessment を作らなかったことと理由を表示する（§8.3.1 の degraded の表示）
  - タスク行が 0 件
  - チェック済みのタスクの ref が、redaction の前の値で重複する（schema の `uniqueItems` に反する）
- `requirements` は作らない。`river run` の経路は母集団を確定せず投影が無いので、task scope では要らない

### 8.4 QA 証拠を読む skill の所見

ADR-017 D2 のとおり、QA 証拠を読む skill の所見はレビューの指摘（issues）にしない。

- 対象が `QA-EVIDENCE` で始まる所見（`QA-EVIDENCE:<AC id>:0` / `QA-EVIDENCE:0`）は、レビューの所見から取り除く。Finding Critic・score・gate の入力にもしない
- 取り除いた所見は、監査結果のファイル（`river run --qa-audit-output`）の `skillFindings` 欄に書く。要素は `target`（AC の id。証拠全体は `null`）・`severity`・`confidence`・`title`・`message`・`evidence`・`suggestion` を持ち、文字列は §7 と同じ redaction を通した値だけを書く
- `skillFindings` を書くのは、QA 証拠を読む skill に証拠を渡し、レビューのすべての LLM 呼び出しが完了した場合だけとする（Review Coverage の全 unit が `completed`）。通信・応答・解析の失敗やタイムアウトが 1 件でもあれば、`--reviewers` の一部のロールだけでも書かない。欄が無いことは、証拠を読み終えた skill が無かったことを表し、`skillFindings: []` は読み終えて所見が 0 件だったことを表す
- §7 段階 2 の redaction は、設定 `security.redact.enabled: false` でも掛ける。設定はレビュー対象の作業ツリーから読むので、変更自身が証拠の redaction を切ったり弱めたりできないようにする。同じ理由で、`allowlist`・`categories.highEntropy: false`・既定（4.5）より高い `entropyThreshold` も反映しない。検出を増やす、既定より低い `entropyThreshold` は反映する
- stale な証拠（`QA_TARGET_REVISION_STALE`）も、全体としては受理されるので本文は skill に渡る。stale は AC を数えない理由で、証拠の拒否ではない（§5 条件 5、§12。ADR-017 Failure modes 1）。skill の所見は gate に入らないので、stale な証拠の読み取りが判定を変えることは無い
- QA Only（差分なし）では、QA 証拠を読む skill は読まない。`river run` はレビューするファイルが 0 件だと skill を選ぶ前にレビューを終え（監査結果は書く。`src/lib/local-runner.mjs` の `no-changes`）、0 件では `applyTo` を満たす skill も無い（ADR-017 D2）。skill の選択条件はこの PR で変えず、QA Only での読み取りは後続で決める
- 所見の `severity` は skill の報告をそのまま写したもので、QA の判定（verified・state）には使わない
- verifier は、これらの所見の根拠として、差分に加えて、skill に渡した証拠の public な artifact のパスを認める。restricted の artifact はパスを渡していないので、根拠にできない

## 9. host 経路（既存経路の調査結果）

確認した範囲（main `e78b5234`）では、利用者に偽造されない形で「どの run か」「実行者と監査者が別か」を River Review に渡す既存の経路は無い。

| 経路                                                                   | 既存コード                                                                                      | 利用者が偽造できるか                                                            | 本契約での扱い                                                                                 |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `GITHUB_ACTIONS`                                                       | `src/lib/result-store.mjs:72`、`:90-99`                                                         | できる（同ファイル `:72` に明記）                                               | 使わない                                                                                       |
| `GITHUB_EVENT_PATH`（PR の labels・body）                              | `src/lib/pr-context.mjs:8-33`                                                                   | できる（環境変数で上書きでき、優先される）                                      | 使わない                                                                                       |
| `GITHUB_SHA` / `GITHUB_RUN_ID` / `GITHUB_RUN_ATTEMPT` / `GITHUB_ACTOR` | 参照箇所なし（`git grep` で 0 件）                                                              | 同じジョブの中では子プロセスへ別の値を渡せる（一般仕様。未検証）                | 使わない                                                                                       |
| ローカルの git HEAD                                                    | `src/lib/git.mjs`（`getHeadSha` = `git rev-parse HEAD`）                                        | できる（対象リポジトリは利用者の管理下）                                        | 照合の基準値としてだけ使う（下記）                                                             |
| run record の `runId`                                                  | `src/lib/result-store.mjs`、`src/lib/shadow-aggregate.mjs:70`（`P1_TRUST_LEVEL = 'untrusted'`） | できる                                                                          | 使わない                                                                                       |
| River Review 内部の execution ID                                       | `src/lib/reviewer-orchestrator.mjs`（プロセス内で採番）                                         | 外部入力からは注入できない                                                      | River Review 内部の LLM 実行どうしの分離にだけ有効。外部の QA 実行者との区別には使えない       |
| `trusted_tree`（base 側の checkout）                                   | `runners/github-action/action.yml:65-74`                                                        | PR の作成者は偽造できない。ワークフローを書くリポジトリ所有者は任意の値を渡せる | 確定した AC 一覧の信頼できる出所の候補（§4.1）。初版で配線するかは入力の配線を行う PR で決める |
| Ed25519 の detached attestation                                        | `src/lib/replay-verification.mjs:98`、`:161`                                                    | 秘密鍵を持たない人は偽造できない                                                | 唯一の先例。本契約の初版では使わない（下記）                                                   |

決定:

- 初版では、独立性は全件 `unknown` とする。QA 証拠の AC は、§5 の他の条件を満たしても verified に数えない
- `target.subjectRevision` は、River Review が観測した HEAD（`git rev-parse HEAD`）と照合する。一致しなければ stale として扱う。この照合は「証拠が別の revision を指していないか」の整合性検査であり、真正性の根拠ではない
- 独立性を `unknown` 以外にするには、新しい host 経路が要る。候補は次の 2 つで、どちらも本契約の範囲外とし、必要になった時点で別の ADR で判断する
  - 署名: 既存の Ed25519 attestation（`src/lib/replay-verification.mjs`）と同じ形で、実行側が証拠に署名し、公開鍵を host が渡す。守れる相手は鍵の持ち主で決まる
  - Action の input: 既存の `trusted_tree` と同じ形で、base 側の値を host が渡す。守れる相手は PR の作成者であり、ワークフローを書くリポジトリ所有者ではない

## 10. 残余リスク

初版では §5 条件 8 によって verified が常に 0 になるため、次のリスクは誤った合格に直結しない。
将来、独立性の host 経路を加えるときは、その前に次をすべて解消する。

- 確定した AC 一覧を head 側から読む限り、PR の作成者が母集団を書き換えられる（§4.1）
- artifact は作業ツリーや host が渡すディレクトリから読むため、対象 revision に結び付かない。どちらのルートも利用者が中身を決められる（§3.5）
- HEAD は利用者が任意に決められる（§5 条件 5）
- `assertions`・試行の記録・期待値の出所は自己申告である（§3.4、§5）。試行を省いた証拠は見分けられない
- 対照条件の `revision` が変更前の commit であることは自己申告である（§3.4.2）
- サブケースの分け方は自己申告である。サブケースは期待値を持たず、確定した AC 一覧にもサブケースの一覧が無いので、省かれたサブケースは見分けられない（§3.4.1）。サブケースごとの期待値と、確定した一覧によるサブケースの照合は将来の課題とする
- artifact は監査が終わるまで利用者の手元や CI に残っている必要がある。監査の前に削除・移動されたものは `QA_ARTIFACT_UNRESOLVED` になり、その AC は数えない（§3.5）
- Linux で artifact を読む方式（例: ネイティブの openat2 / `RESOLVE_NO_SYMLINKS`）は将来の課題とする。初版では verified が常に 0 なので、判定は変わらない（§3.5）

利用者向けガイド（ADR-017 Rollout 手順 6）には、artifact を River Review の監査が終わるまで残す（CI の artifact の保存期間を監査より長くする）ことを書く。

## 11. QA 計画の出力形式

- 基本 QA: 確定した AC ごとに 1 件以上。レビューの指摘が 0 件でも作る
- 追加 QA: レビューの所見から作る。由来の所見 ID（既存 finding の ID）を持つ
- 各項目は由来（`acceptance-criterion` / `review-finding`）、優先度、重複先の項目 ID を持つ

構造は `schemas/qa-plan.schema.json` で検査し、組み立ては `src/lib/qa-plan.mjs` の `buildQaPlan` が行う（writer は未配線）。

```text
qa-plan
├── schemaVersion … "1"
├── basic         … 基本 QA（1 件以上）
└── additional    … 追加 QA（0 件でもよい）
```

| 欄            | 基本 QA                                  | 追加 QA                                                                                   |
| ------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------- |
| `id`          | `ac:<acId>`                              | `finding:<findingId>`                                                                     |
| `origin`      | `acceptance-criterion`                   | `review-finding`                                                                          |
| `acId`        | 確定した AC の id（§4.2 で正規化した値） | —                                                                                         |
| `findingId`   | —                                        | 所見の既存の `id`（例: `rr-1`）。`nonEmptyNfcString` を通すだけで再導出しない             |
| `priority`    | 必須の AC は `P1`、任意の AC は `P3`     | 所見の severity を `normalizeSeverity` → `severityToPriority` で写した値                  |
| `duplicateOf` | `null`                                   | 所見の `criterionRefs` のうち、確定した AC に一致する最初の id の基本 QA。無ければ `null` |

- すべての欄は必須とする。QA 計画は River Review が出力するもので、利用者入力ではないため
- 項目は id だけを持ち、AC や所見の本文を写さない。本文を写すと、redaction と文字列の上限が QA 計画にも要るため
- 優先度の語彙は `src/lib/finding-factory.mjs` の `severityToPriority`（`P1`〜`P4`）に合わせる。severity が不明な所見は `normalizeSeverity` の fail-safe により `P2` になる
- AC の `required` が `false` のときだけ任意とし、欠落は必須として扱う（安全側）
- `duplicateOf` は記録だけとし、重複とした項目も計画から消さない
- `:` は正規化した AC の id に現れない（§4.2）ので、2 種類の項目の id は衝突しない。項目の id が計画内で一意であることと、`duplicateOf` が同じ計画の項目を指すことは `buildQaPlan` が保証し、schema では検査しない
- AC の id が §4.2 に違反する場合、所見の id が空または上限を超える場合、id が重複する場合、件数が上限を超える場合は、`buildQaPlan` が例外を投げる。AC や所見を黙って落とさない

上限値:

| 対象                                    | 上限  | 根拠                                                                          |
| --------------------------------------- | ----- | ----------------------------------------------------------------------------- |
| `buildQaPlan` が受け取る AC の件数      | 200   | §2.1 の `target.acceptanceCriteria` と同じ                                    |
| `basic` の件数                          | 1,000 | AC 200 件それぞれに 5 件まで。`buildQaPlan` は AC 1 件につき 1 件を作る       |
| `additional` の件数、受け取る所見の件数 | 500   | 1 回のレビューの所見として十分。超えたら例外を投げ、切り捨てない              |
| `acId`、`findingId`                     | 160   | §2.1 の id の生の値と同じ。AC の id は正規化後 128 文字の規則（§4.2）も満たす |
| `id`、`duplicateOf`                     | 168   | `finding:` の 8 文字 + 160                                                    |

### 11.1 異常系の候補（advisory、未配線）

Issue #2994 の PoC で足した節。異常系の検証を選ぶときの候補と、既存の契約での表し方を書く。`buildQaPlan` はこの節を読まず、QA 計画の出力も変えない。schema・判定・Gate・終了コードも変えない。本節が示す `src/cli/commands/run.mjs` と既存テスト・fixture の行番号は、main `72f095d6` 時点の値を示す。本節で足したテストは、行番号ではなく describe 名と test 名で参照する。

分類は 4 つとする。異常が来る場所で分け、書きやすさと見つけにくさはおおむね逆になる（入力が最も書きやすく、競合が最も見つけにくい）。

| 分類          | Host が検証する異常系の例                                                  | River Review 自身の異常系の例                                     |
| ------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `input`       | 空値・境界値・形式不正な入力を安全に拒否する                               | 不正な証拠 JSON を全体で拒否する（§7 段階 1・3）                  |
| `state`       | 削除済み・処理済みの資源への操作（処理済みの要求の再送を含む）を安全に扱う | 古い HEAD を指す証拠を数えない（§5 条件 5）                       |
| `environment` | 外部 API の timeout で retry が上限内に収まる                              | artifact を読めない環境で安全側に倒れる（§3.5）                   |
| `concurrency` | 同時の更新で一方の更新が失われない（lost update）                          | 事前検査と公開の間に出力パスが作られても上書きしない（下記の R1） |

選び方:

- 候補を全件実行しない。必須にもしない
- 影響、発生可能性、既存の検証の検出力、セキュリティ・データ整合性への関わり、実行コストで選ぶ。根拠が無い項目は `unknown` と書き、推測で埋めない
- 期待値は、確定した AC・仕様・承認済みの計画から取る。出所が無い期待値は確定させず、`notRunReason: criteria-ambiguous` として扱う

証拠での表し方（schema は変えない）:

- 異常系 1 件を AC 1 件にする。守る性質（invariant）はその AC の `expected`（`value`・`source`・`sourceRef`）に書く
- `subcases` は、同じ invariant を共有する変種にだけ使う。サブケースは期待値を持たない（§3.4.1）
- 注入した条件と seed は、試行ごとの `command` に書く。`artifacts.reproduction` と `gaps.items[]` は証拠全体の補足で、どの異常系に当たるかの対応は保証しない
- id の `<分類>.<slug>`（例: `environment.timeout-retry-cap`）は命名の慣習で、規範ではない。River Review はこの prefix を読まず、検証せず、判定に使わない。将来 schema に分類の欄を足したら、その欄を正とする。slug は短い英単語にする
- River Review は invariant の中身を検査しない。判定は Host が報告した `status`・試行・`assertions`・artifact だけで決まる（証拠は判定ではない）

判定語は §3.4 の `status`・`notRunReason` と §8.2 の state を使う。
記事などで使う INCONCLUSIVE・SKIPPED にあたる値（`SKIP`・`NOT_RUN`、結果の欠落、artifact の欠落）は、どれも verified に数えない。
根拠は `tests/fixtures/qa-evidence/cases/` の次の fixture で、`tests/qa-evidence.test.mjs:222-226` が実行する。

- `c1-not-pass.json:24`
- `record-reason-missing.json:19`
- `c1-verification-missing.json:43`
- `c4-artifact-unresolved.json:14`

本番の経路で verified が常に 0 で、completion が `UNVERIFIED` になるのは、母集団を確定しない現状の経路に限った話である（§8.3 の `population-undetermined`）。

代表シナリオ（fixture による模擬で、実測ではない）:

| id                                   | 種類              | invariant の出所                                                 | 違反例                                            | 検査                                                     |
| ------------------------------------ | ----------------- | ---------------------------------------------------------------- | ------------------------------------------------- | -------------------------------------------------------- |
| H1 `environment.timeout-retry-cap`   | Host の証拠       | `tests/fixtures/qa-anomaly/repo/spec/timeout-retry-cap.txt`      | 最後の PASS の前に FAIL の試行を 1 件挿入         | `QA_VERIFICATION_FLAKY`                                  |
| H2 `state.duplicate-submit`          | Host の証拠       | `tests/fixtures/qa-anomaly/repo/spec/duplicate-submit.txt`       | PASS の試行の `assertions` を 2 件中 1 件に変える | `QA_VERIFICATION_ASSERTIONS_MISSING`                     |
| R1 `concurrency.audit-output-toctou` | River Review 自身 | `src/cli/commands/run.mjs:328-330`（create-only と原子的な公開） | 事前検査の後・link の前に出力パスを作る           | 終了コード 1、既存ファイルが残る、一時ファイルが残らない |

- H1・H2 は `tests/qa-anomaly-scenarios.test.mjs` の describe「host anomaly scenarios written as one AC each (§11.1)」で検査する。独立性を注入した経路で、正例だけが verified になり、違反例の reasonCode が完全一致することを確かめる。本番の経路（`auditQaEvidence`）では、正例も verified にならず completion が `UNVERIFIED` のままであることを確かめる。redaction の後も AC の id が保たれることも確かめる
- R1 は同じファイルの describe「R1 concurrency.audit-output-toctou: the output appears after the check」で検査する。test 名は「the run fails, keeps the file it found and leaves no temporary file」。一時ファイルへの書き込み（`run.mjs:407-422`）を差し替え、事前検査（`run.mjs:609`）の後、`linkSync`（`run.mjs:362`）の前に出力パスを作る。並列には起動しない
- SKIP・NOT_RUN・artifact の欠落の違反例は新しく作らず、上記の既存の case を参照する

安全条件:

- 本番の環境に障害を注入しない。注入は Host のローカル、またはモック・スタブで行う
- 有料の API や外部の資源を使わない
- `command` などにはダミー値・プレースホルダだけを書く。redaction（§7）は保険であって、秘密を書いてよい理由にはならない
- 攻撃的な入力の例は、無害な固定文字列にする

この節で扱わないこと（後続で判断する）:

- schema への分類・invariant の欄の追加
- `buildQaPlan` への接続（追加するなら `origin` に `anomaly-catalog` のような値を足し、項目の id は §11 の名前空間の規則に従う）
- 失敗した試行を省いた証拠の検出（自己申告なので証拠からは見分けられない。§10）
- 性質ベースのテスト・Fuzz・本物の障害注入の実行
- Linux で artifact が `QA_ARTIFACT_UNRESOLVED` になる制限（§3.5、§10）
- PlanGate・AAT との接続（River Review の QA 側にその契約が無い）

## 12. reasonCode 一覧

テストでは、本表の reasonCode の集合と、負例 fixture が実際に出した reasonCode の集合が一致することを、両方向で確かめる。表の行数も定数で固定する。

`river run --qa-audit-output` は、監査結果を書いた行の後に、検出した reasonCode の要約（件数と AC の id。上位 5 件）と、reasonCode ごとの次の行動を 1 行ずつ stderr に出す。次の行動の文言は `src/lib/qa-audit-summary.mjs` の `QA_AUDIT_NEXT_STEPS` にまとめる。全体を拒否する reasonCode と、表に無い reasonCode には、本表を参照させる汎用の 1 行を出す。本表に reasonCode を足すときは、全体を拒否するもの以外は `QA_AUDIT_NEXT_STEPS` にも行を足す（`tests/qa-audit-summary.test.mjs` が両者を突き合わせる）。要約は stderr に出すだけで、監査結果・終了コード・stdout は変えない。要約を作れなかったときは、要約の代わりに警告を 1 行出す。現行の本番経路（`auditQaEvidence`）は母集団を渡さず、独立性を `unknown` にする。そのため、受理された証拠の要約には、host の側でしか解消できない `QA_AC_POPULATION_UNKNOWN` と `QA_INDEPENDENCE_UNKNOWN` が常に出る。

| reasonCode                                | 扱い                  | 節       |
| ----------------------------------------- | --------------------- | -------- |
| `QA_TARGET_REPOSITORY_INVALID`            | 全体を拒否            | 3.1      |
| `QA_TARGET_REVISION_INVALID`              | 全体を拒否            | 3.1      |
| `QA_TARGET_AC_EMPTY`                      | 全体を拒否            | 3.1      |
| `QA_TARGET_AC_ID_INVALID`                 | 全体を拒否            | 3.1、4.2 |
| `QA_TARGET_AC_ID_DUPLICATE`               | 全体を拒否            | 3.1、4.2 |
| `QA_TARGET_AC_MISSING`                    | 全体を拒否            | 4.3      |
| `QA_TARGET_AC_UNKNOWN`                    | 全体を拒否            | 4.3      |
| `QA_TARGET_EXPECTED_MISSING`              | 数えない              | 3.1      |
| `QA_TARGET_EXPECTED_SOURCE_MISSING`       | 数えない              | 3.1      |
| `QA_TARGET_EXPECTED_SOURCE_UNRESOLVED`    | 数えない              | 3.1      |
| `QA_TARGET_EXPECTED_DERIVED`              | 数えない              | 5        |
| `QA_TARGET_EXPECTED_REPRODUCED`           | 数えない              | 5        |
| `QA_TARGET_EXPECTED_SOURCE_UNTRUSTED`     | 数えない              | 5        |
| `QA_TARGET_EXPECTED_MISMATCH`             | 数えない              | 5        |
| `QA_TARGET_REVISION_STALE`                | 数えない              | 5        |
| `QA_TARGET_REVISION_UNOBSERVED`           | 数えない              | 5        |
| `QA_EXECUTION_RUNNER_MISSING`             | 全 AC を数えない      | 3.2      |
| `QA_EXECUTION_COMMAND_MISSING`            | 数えない              | 3.4      |
| `QA_EXECUTION_EXIT_CODE_UNKNOWN`          | 数えない              | 3.4      |
| `QA_EXECUTION_EXIT_CODE_MISMATCH`         | 数えない              | 3.4      |
| `QA_ENVIRONMENT_INCOMPLETE`               | 全 AC を数えない      | 3.3      |
| `QA_VERIFICATION_AC_UNKNOWN`              | 全体を拒否            | 3.4、4.3 |
| `QA_VERIFICATION_AC_DUPLICATE`            | 全体を拒否            | 3.4      |
| `QA_VERIFICATION_AC_MISSING`              | 数えない（`NOT_RUN`） | 4.3      |
| `QA_VERIFICATION_STATUS_INVALID`          | 全体を拒否            | 3.4      |
| `QA_VERIFICATION_STATUS_MISMATCH`         | 全体を拒否            | 3.4      |
| `QA_VERIFICATION_BASIS_MISSING`           | 数えない              | 3.4      |
| `QA_VERIFICATION_ATTEMPTS_EMPTY`          | 数えない              | 3.4      |
| `QA_VERIFICATION_REASON_MISSING`          | 記録のみ              | 3.4      |
| `QA_VERIFICATION_ATTEMPTS_UNORDERED`      | 全体を拒否            | 3.4      |
| `QA_VERIFICATION_ATTEMPT_INVALID`         | 全体を拒否            | 3.4      |
| `QA_VERIFICATION_SUBCASE_ID_INVALID`      | 全体を拒否            | 3.4.1    |
| `QA_VERIFICATION_SUBCASE_STATUS_MISMATCH` | 全体を拒否            | 3.4.1    |
| `QA_CONTROL_MISSING`                      | 記録のみ              | 3.4.2    |
| `QA_CONTROL_PASSED`                       | 記録のみ              | 3.4.2    |
| `QA_CONTROL_SAME_REVISION`                | 記録のみ              | 3.4.2    |
| `QA_CONTROL_LOG_UNRESOLVED`               | 記録のみ              | 3.4.2    |
| `QA_VERIFICATION_NOT_PASS`                | 数えない              | 5        |
| `QA_VERIFICATION_EXPLORE_ONLY`            | 数えない              | 5        |
| `QA_VERIFICATION_ASSERTIONS_MISSING`      | 数えない              | 5        |
| `QA_VERIFICATION_FLAKY`                   | 数えない              | 5        |
| `QA_ARTIFACT_ID_INVALID`                  | 全体を拒否            | 3.5      |
| `QA_ARTIFACT_REF_UNKNOWN`                 | 全体を拒否            | 3.4      |
| `QA_ARTIFACT_PATH_REJECTED`               | 全体を拒否            | 3.5      |
| `QA_ARTIFACT_HASH_MISMATCH`               | 数えない              | 3.5      |
| `QA_ARTIFACT_UNRESOLVED`                  | 数えない              | 3.5      |
| `QA_ARTIFACT_TOO_LARGE`                   | 数えない              | 3.5      |
| `QA_AC_POPULATION_UNKNOWN`                | 全 AC を数えない      | 4.1      |
| `QA_INDEPENDENCE_UNKNOWN`                 | 数えない              | 5        |
| `QA_EVIDENCE_MALFORMED`                   | 全体を拒否            | 3.2、7   |
| `QA_EVIDENCE_TOO_LARGE`                   | 全体を拒否            | 2、7     |
| `QA_EVIDENCE_REDACTION_FAILED`            | 全体を拒否            | 7        |

## 13. 証拠の雛形と JUnit XML からの変換

証拠は `src/lib/qa-evidence-junit.mjs` が組み立て、CLI は `scripts/qa-evidence-from-junit.mjs` とする。出力は返す前に `checkQaEvidence` で検証する。

- 雛形（`--skeleton`）: 各 AC の `status` を `NOT_RUN` とし、`notRunReason` を書かない。5 つの理由はどれも「実行していない原因」を主張するため、生成側は選べない。欠落は `QA_VERIFICATION_REASON_MISSING`（記録のみ）であり、AC はもともと数えない（§3.4）
  - AC は `--ac` か `--map` のどちらか一方で渡す。両方なら使用法の誤りとして終了コード 2 で止まる
  - `--map` には、下の JUnit からの変換と同じ対応表を渡す。JUnit のファイルは読まず、対応表のすべての AC を `NOT_RUN` とする。対応づけたテストの名前を AC ごとに gaps へ残し、`expected` は変換と同じ規則で書く。`basis` は、実行した AC が無いので書かず、書かなかったことを先頭の gap に残す。gaps は 100 件までなので、AC が 100 件以上なら後ろの AC のテスト名は省かれ、省いた件数が最後の gap に残る（`verification` にはすべての AC が残る）。1 件の gap は 2,048 字までなので、テスト名の一覧が長ければ末尾を `...` で切る
- JUnit からの変換（`--map`）: AC とテストケースの対応は、利用者が渡す対応表だけで決める。テスト名から AC を推測しない
  - テストケースの名前は `name` か、親の `testsuite` の名前を前後に空白を付けた `>` でつないだもの（例: `api > auth > rejects expired token`）。文字列はこの 2 種類の名前と完全一致する。`classname` とルートの `testsuites` の名前は照合に使わない。`{ "glob": "..." }` の `*` は任意の文字列に一致する
  - `failure` と `error` は `FAIL`、`skipped` は `SKIP`、対応表が挙げたテストのうちレポートから欠けたものは `NOT_RUN` とする。AC の `status` は、対応するテストの最も悪い結果とする（§3.4.1 の順）
  - testcase の `status` / `result` 属性が実行済みを表す値（`run`・`passed`・`completed` など）でなければ、子要素が無くても `SKIP` とする（GoogleTest の `status="notrun"` など）
  - suite の直下の `failure` / `error`（setup の失敗など）は、その suite 配下のすべての testcase を `FAIL` にする
  - 問題のある AC の記録を先に、各 AC が一致した testcase の一覧を後に、gaps へ残す
  - JUnit のファイルを artifact `junit` とし、そのバイト列の sha256 を書く。ファイルは 1 つだけ受け付ける。`--junit` を 2 回以上渡したら、使用法の誤りとして終了コード 2 で止まる
  - 試行の `startedAt` には最も近い有効な祖先 `testsuite` の `timestamp` を使う。有効な祖先の `timestamp` が無い testcase（node:test の reporter は `timestamp` を書かない）には、利用者が `--started-at`（API では `startedAt`）で渡した実行の開始時刻を使う。有効な祖先の `timestamp` があればその値を優先する。AC の試行は、一致した testcase の時刻のうち最も早いものとする
  - `--started-at` は現在時刻などで補わない。渡さなければ、時刻を持たない testcase に一致した AC は試行を書かず、その理由と `--started-at` を gaps に残す。値は `timestamp` と同じ規則（タイムゾーン付きの RFC 3339 で、`Date.parse` が読める）で検査し、満たさなければ無視せずに失敗させる（CLI は使用法の誤りとして終了コード 2、API は `JUNIT_STARTED_AT_INVALID`）。時刻の不足で試行を省いたときは、個別の gap が件数の上限で省かれても分かるよう、先頭の gap に `startedAt` の不足、該当する AC の数、`--started-at` を記す
  - 試行の `assertions` は `null` とする（JUnit に無いため）
  - 試行の `command` と `exitCode` は JUnit に無いので、利用者が `--command` と `--exit-code`（API では `command` と `exitCode`）で渡したときだけ、すべての試行に同じ値を書く。片方だけ渡されたら、その片方だけを書く。渡されなければ `command` を書かず、`exitCode` は `null` とする。どちらも既定値で補わない。値は §2.1 の上限で検査する。`command` は空白だけでない 8,192 字以内の文字列、`exitCode` は -2147483648〜4294967295 の整数とし、CLI は 10 進の整数だけを受け付ける。CLI は値を 10 進の整数として読むので、`-0` や `007` のような符号付きゼロ・先頭ゼロは数値（`0`、`7`）に正規化して書く。満たさなければ無視せずに失敗させる（CLI は使用法の誤りとして終了コード 2、API は `JUNIT_COMMAND_INVALID` と `JUNIT_EXIT_CODE_INVALID`）。先頭の gaps には、埋まらなかった項目だけを挙げる。試行を書けなかった `PASS` / `FAIL` の AC があるとき、または試行を持つ AC が 1 件も無いときは、渡された `command` / `exitCode` も未記入として挙げ、記録しなかった AC の数（一部の AC には記録したときはその旨）を添える
  - `command` はすべての試行に複製される。そのため 1 件が 8,192 字以内でも、AC の数 × `command` の長さで証拠全体が §2.1 の 1 MiB を超えると、変換は `QA_EVIDENCE_TOO_LARGE` で失敗する（CLI は変換の失敗として終了コード 1、使用法の誤りの 2 ではない）。たとえば AC 200 件に 5,000 字の `command` を渡すと超える。長いコマンドはファイルにして artifact として参照する
  - 渡された `exitCode` はテスト実行全体の値で、AC ごとの値ではない。失敗したテストがあれば 0 以外になり、`PASS` の AC の試行と食い違う。変換器は `status` と `exitCode` のどちらも書き換えず、食い違いは §3.4 の `QA_EXECUTION_EXIT_CODE_MISMATCH`（数えない）として監査に委ねる。`exitCodeSource` には、呼び出し側が実行全体の終了コードとして渡した値であることを書く
  - 対応表の AC の値は、テストの配列か、`{ "tests": [...], "expected": { "value", "source", "sourcePath" }, "basis" }` とする。`tests` のほかは任意で、利用者の申告としてそのまま書く。無い欄は補わない
    - `expected` には `value`（空白だけでない 4,096 字以内の文字列）が必須。`source` と `basis` は §5 と §3.4 の値だけを受け付ける。知らないキーや値があれば、無視せずに `JUNIT_MAPPING_INVALID` で失敗させる
    - `sourcePath` は出所のファイルのリポジトリからの相対パスで、`source` と一緒に書く。変換器はファイルを読み、sha256 とパスを artifact `expected-source-<番号>` として書いて `sourceRef` で参照する。同じパスは 1 つの artifact にまとめる。上限は 1 ファイル 16 MiB とし、読めなければ `JUNIT_SOURCE_UNREADABLE` で失敗させる
    - `basis` は `PASS` / `FAIL` の AC にだけ書く（§3.4）。`SKIP` / `NOT_RUN` になった AC では使わない
    - 先頭の gap には、欠けている欄とその AC の数（すべての AC で欠けるときは欄の名前だけ）を書く。出所の無い期待値は `expected.source` として挙げる。渡された値が利用者の申告であることも書く
- どちらも、`sensitivity` を書かない。`expected` は、対応表で渡されたときだけ書く。`basis`・`command`・`exitCode`・`execution.runner`・`environment.os` は、JUnit からの変換で利用者が渡したときだけ書く。`assertions` は常に `null` なので、すべて渡されても verified にならない（`QA_VERIFICATION_ASSERTIONS_MISSING`）
- XML の読み取りは JUnit の要素に限る。DOCTYPE と実体の宣言は展開せずに拒否する。入力は 16 MiB、要素の深さは 64、テストケースは 100,000 件までとする。suite と testcase の名前は 1,024 字、full name の合計は 16,777,216 字までとする。対応表の entry 数とテストケース数の積は 10,000,000 まで、CLI が読む対応表は 2 MiB までとする
