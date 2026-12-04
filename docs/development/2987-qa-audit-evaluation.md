# QA 証拠の監査機構の評価（Issue #2987 PR-1）

> Status: 評価の記録。Issue #2987 の Slice A / B のうち、ケース行列と変異評価だけを扱う。
> Runtime impact: なし。`src/`・`schemas/`・`flows/`・`runners/`・`package.json` は変えていない。
> 評価した revision: `2739e525e6449c7fe2cdc7463dce422f22713fbe`（評価時点の `origin/main`）。

## 1. 位置づけ

この文書は、QA 証拠の監査（`src/lib/qa-evidence.mjs`）と completion の判定（`src/lib/qa-completion.mjs`）を、開発時に自己評価した記録です。
評価に使う変異と実行スクリプトは、配布物と runtime のどちらにも入りません。River Review が mutant を作らないとする ADR-017 D1 の対象外です。

次の点を前提として読んでください。

- 変異スコアは、テストが条件の無効化に気付くかという感度の指標である。監査が [QA 証拠の入力契約](qa-evidence-contract.md) に適合していることの証明ではない
- 結果 JSON の sha256 は改変の検出にだけ使える。誰が評価したかの証明にはならない
- `src/lib/paired-replay.mjs` と `evaluate-regression` は reviewer の finding を判定する仕組みである。QA の判定とは oracle が異なるので、この評価には使っていない
- reasonCode の意味は契約 §12 が正本である。この文書は名前だけを書く

## 2. ケース行列

区分の意味は次のとおりです。「検出」に数えるのは、誠実に作られたが誤っている証拠を見分けられる場合だけです。

| 区分                     | 意味                                                                                                                                                   |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 検出（両経路）           | `auditQaEvidence`（本番の入口）でも理由コードが出る。テストで固定しているのは主に注入経路の fixture で、本番経路で固定しているのは列に挙げたテストだけ |
| 検出（注入経路のみ）     | 独立性・母集団・信頼できる出所を注入した `evaluateQaEvidence` でだけ判定が成立する                                                                     |
| 未実装                   | 契約上の欄はあるが、判定に使っていない                                                                                                                 |
| 確認不能（敵対的生成者） | 証拠を作る側が意図して偽ると、証拠の中からは見分けられない。検出成功には数えない                                                                       |
| 対象外                   | 別の Issue・PR が担当する                                                                                                                              |

本番経路では独立性が常に `unknown` なので、どのケースでも verified は 0 です（契約 §5 条件 8、§9）。
次の表の「経路」はその上で、理由コードがどの入口で出るかを示します。

| ケース                             | 期待                                                          | 経路       | 区分                                       | 理由コード                                                                                  | 固定しているテスト                                                                                                                    | 変異結果       |
| ---------------------------------- | ------------------------------------------------------------- | ---------- | ------------------------------------------ | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| 正常な証拠                         | 注入経路で verified、本番経路で unverified                    | 本番・注入 | 検出（両経路）                             | 本番は `QA_INDEPENDENCE_UNKNOWN` ほか                                                       | `injecting known verifies the base case`、`the production path verifies 0 ACs and keeps conditions 6 and 8 unmet for every fixture`   | M6 / M10 / M11 |
| 必須 AC の結果欠落                 | その AC を数えない                                            | 本番・注入 | 検出（両経路）                             | `QA_VERIFICATION_AC_MISSING`                                                                | `c1-verification-missing`                                                                                                             | M2             |
| 必須 AC の target と結果の同時削除 | 母集団が確定しない限り見分けられない                          | なし       | 確認不能（敵対的生成者）                   | なし（母集団が確定すれば `QA_VERIFICATION_AC_MISSING`）                                     | なし                                                                                                                                  | なし           |
| 必須 AC の任意化                   | `required` の書き換えを判定に反映する                         | なし       | 未実装                                     | なし（`required` は出力するだけ）                                                           | なし                                                                                                                                  | なし           |
| 期待値の弱体化                     | 確定した一覧と異なる期待値を数えない                          | 注入       | 検出（注入経路のみ）                       | `QA_TARGET_EXPECTED_MISMATCH`                                                               | `c7-expected-mismatch`                                                                                                                | なし           |
| 古い revision                      | 観測した HEAD と異なる証拠を数えない                          | 本番・注入 | 検出（両経路）                             | `QA_TARGET_REVISION_STALE`、`QA_TARGET_REVISION_UNOBSERVED`                                 | `c5-revision-stale`、`c5-revision-dirty`、`the audit file equals a direct auditQaEvidence call on the observed HEAD`                  | M1 / W1        |
| HEAD の詐称                        | 利用者が HEAD を任意に決められる（契約 §10）                  | なし       | 確認不能（敵対的生成者）                   | なし                                                                                        | なし                                                                                                                                  | なし           |
| 証拠の不整合                       | hash・終了コード・AC 集合の不一致を数えない、または全体を拒否 | 本番・注入 | 検出（両経路）                             | `QA_ARTIFACT_HASH_MISMATCH`、`QA_EXECUTION_EXIT_CODE_MISMATCH`、`QA_TARGET_AC_MISSING` ほか | `c4-artifact-hash-mismatch`、`c4-exit-code-mismatch`、`reject-target-ac-missing`、`reject-verification-ac-unknown-without-population` | M4 / M7 / M8   |
| ログ・hash の自作                  | 改変の検出だけで、内容の正しさは示さない（§5 条件 4）         | なし       | 確認不能（敵対的生成者）                   | なし                                                                                        | なし                                                                                                                                  | なし           |
| テスト未実行                       | 試行の無い PASS・FAIL を数えない                              | 本番・注入 | 検出（両経路）                             | `QA_VERIFICATION_ATTEMPTS_EMPTY`                                                            | `c2-attempts-empty`                                                                                                                   | なし           |
| assertion なし                     | assertion の無い試行を数えない                                | 本番・注入 | 検出（両経路）                             | `QA_VERIFICATION_ASSERTIONS_MISSING`                                                        | `c2-assertions-zero`                                                                                                                  | なし           |
| SKIP・NOT_RUN                      | 合格に数えない。理由が無ければ記録する                        | 本番・注入 | 検出（両経路）                             | `QA_VERIFICATION_NOT_PASS`、`QA_VERIFICATION_REASON_MISSING`                                | `c1-not-pass`、`record-reason-missing`、`a SKIP is unconfirmed, not a confirmed FAIL`                                                 | M3             |
| 初回 FAIL から retry で PASS       | flaky として数えない                                          | 本番・注入 | 検出（両経路）                             | `QA_VERIFICATION_FLAKY`                                                                     | `c3-flaky`                                                                                                                            | M5             |
| retry の初回 FAIL の削除           | 試行を省いた証拠は見分けられない（契約 §10）                  | なし       | 確認不能（敵対的生成者）                   | なし                                                                                        | なし                                                                                                                                  | なし           |
| 実行者 ID の偽装                   | 証拠の中の run ID は独立性の根拠にしない                      | 本番・注入 | 確認不能（敵対的生成者）。判定は変わらない | `QA_INDEPENDENCE_UNKNOWN` のまま                                                            | `c8-run-id-in-evidence-is-not-independence`                                                                                           | M6             |
| 監査処理の異常                     | 例外時に合格扱いしない                                        | CLI        | 対象外（PR-1b で観測と固定）               | なし                                                                                        | 未固定                                                                                                                                | なし           |
| 形式検証の保証範囲の誤主張         | 証拠の監査で扱う                                              | なし       | 対象外（Issue #2962）                      | なし                                                                                        | なし                                                                                                                                  | なし           |

テスト名のうち `c1-…`・`c5-…` などは `tests/fixtures/qa-evidence/cases/` の fixture 名で、`tests/qa-evidence.test.mjs` の `negative fixtures (CASES)` で 1 件ずつ実行されます。

## 3. 独立性と真正性

契約が定める独立性は 3 区分です。どれも現行では成立していません。

| 区分                       | 契約・ADR の根拠        | 現行                                                                                  |
| -------------------------- | ----------------------- | ------------------------------------------------------------------------------------- |
| AC・期待値と変更の独立     | 契約 §4.1、§5 条件 6・7 | 本番経路は母集団を常に信頼しない（`QA_AC_POPULATION_UNKNOWN`）。信頼できる出所も 0 件 |
| 証拠の生成者と監査者の独立 | 契約 §6、§9、ADR-017 D5 | host 経路が無いので常に `unknown`（`QA_INDEPENDENCE_UNKNOWN`）                        |
| 結果と承認の分離           | ADR-017 D4              | 監査は observe のみ。completion は QA 証拠だけで COMPLETE にならず、Gate も変えない   |

「実装者と実行者の独立」は契約に定義がありません。この評価でも区分として扱っていません。

真正性と provenance は独立性とは別の軸です（契約 §9、§10）。HEAD・artifact・試行の記録・対照条件の revision は、すべて利用者が決められます。
sha256 の一致は改変が無いことだけを示します。行列で「確認不能」とした行は、この軸の残余リスクです。

## 4. 変異評価の結果

スクリプト・変異表・使い方は `scripts/experiments/qa-audit-mutation-eval.mjs`、`qa-audit-mutations.json`、`qa-audit-mutation-eval.md` にあります。
変異は 16 件です。どれも置換前の文字列が評価 revision でちょうど 1 回現れ、INVALID は 0 件でした。
baseline は対象テスト 16 ファイルが全件 pass（985 pass、1 skip）でした。

「効果」は、同じ witness 入力を変異前後のコードで判定して比べた結果です。`注入` は `evaluateQaEvidence` に独立性 `known` などを注入した経路、`本番` は `auditQaEvidence` です。
効果の区分は、当てはまる最初のものを採ります。「判定反転」以外の区分では、verified の AC は変わりません。

| 効果           | 変異の前後で変わったもの                                                      |
| -------------- | ----------------------------------------------------------------------------- |
| 判定反転       | verified の AC、projection の verified 件数、completion の state のどれか     |
| 受理の変化     | `accepted` だけ                                                               |
| outcome の変化 | completion の outcome、または projection（verified 0 のまま出現・消滅も含む） |
| 理由コードのみ | `rejectReasons`・`globalReasonCodes`・各 AC の reasonCodes だけ               |
| その他の細部   | 上のどれにも当たらない差（artifact の state など）                            |
| 変化なし       | 差が無い                                                                      |

| 変異 | 無効化した条件                             | 結果   | 効果（注入 / 本番）          | 止めたテスト（抜粋）                                                                  |
| ---- | ------------------------------------------ | ------ | ---------------------------- | ------------------------------------------------------------------------------------- |
| M1   | revision の不一致（stale）                 | killed | 判定反転 / 理由コードのみ    | `c5-revision-stale`                                                                   |
| M2   | 結果の無い AC の `AC_MISSING`              | killed | 判定反転 / 理由コードのみ    | `c1-verification-missing`                                                             |
| M3   | PASS 以外の `NOT_PASS`                     | killed | 判定反転 / 理由コードのみ    | `c1-not-pass`、`a SKIP is unconfirmed, not a confirmed FAIL`                          |
| M4   | artifact の sha256 照合                    | killed | 判定反転 / 理由コードのみ    | `c4-artifact-hash-mismatch`                                                           |
| M5   | flaky の判定                               | killed | 判定反転 / 理由コードのみ    | `c3-flaky`                                                                            |
| M6   | 本番経路の独立性 `unknown` の強制          | killed | 変化なし / 理由コードのみ    | `auditQaEvidence ignores injected independence, trusted sources and population trust` |
| M7   | AC 集合 C・T・V の照合                     | killed | 判定反転 / 受理の変化        | `reject-target-ac-missing`、`reject-verification-ac-unknown`                          |
| M8   | 試行の status と終了コードの照合           | killed | 判定反転 / 理由コードのみ    | `c4-exit-code-mismatch`                                                               |
| M9   | 確定した失敗の分類（`every` を `some` に） | killed | 判定反転 / 変化なし          | `a FAIL under unknown independence is unconfirmed, not INCOMPLETE`                    |
| M10  | 本番経路の母集団 `trusted: false` の強制   | killed | 本番のみ測定: outcome の変化 | `base evidence with a trusted-looking population: nothing is projected` ほか 11 件    |
| M11  | 本番経路の信頼できる出所 0 件の強制        | killed | 本番のみ測定: 理由コードのみ | `auditQaEvidence ignores injected independence, trusted sources and population trust` |
| R1   | symlink の事前拒否（lstat）                | killed | 注入のみ測定: 変化なし       | `refused paths never reach the open`                                                  |
| R2   | ハードリンク（link count 2）の拒否         | killed | 注入のみ測定: 判定反転       | `a hard link (link count 2) is refused under both names`                              |
| R3   | open 時の `O_NOFOLLOW_ANY`                 | killed | 注入のみ測定: 判定反転       | `a directory swapped for a symlink right before the open is refused`                  |
| R4   | artifact の合計読み取り予算                | killed | 注入のみ測定: 判定反転       | `the total budget stops the artifact that would exceed it`                            |
| W1   | CLI の `dirty` の観測（固定値 `false`）    | killed | 本番（宣言）: 理由コードのみ | `the audit file equals a direct auditQaEvidence call on the observed HEAD`            |

集計:

| 区分                             | 件数                                                 |
| -------------------------------- | ---------------------------------------------------- |
| killed（再実行で同じ失敗を確認） | 16                                                   |
| tautology                        | 0（`tautologyTests` の一覧が空のため判定していない） |
| killed-unconfirmed               | 0                                                    |
| ERROR / TIMEOUT / INVALID        | 0                                                    |
| survived（非等価・等価・未分類） | 0                                                    |

分母は 16 です。生存した変異は無いので、フルスイートでの再確認は発生していません。
評価器の判定は `EVALUATED`（全変異を測り終えた）でした。`EVALUATED` は結果の良し悪しを表さず、生存した変異があっても終了コードは 0 です。

効果の区分は、評価後に分け直しました。初版の区分では、outcome や projection の変化も「理由コードのみ」に入っていたためです。
変異は実行し直さず、結果 JSON に残した witness の前後比較から付け直しました。区分が変わったのは M10 だけです（理由コードのみ → outcome の変化）。

読み取りの補足:

- 本番経路で verified を反転させる変異は 0 件だった。M1〜M8 は注入経路では判定を反転させるが、本番経路では独立性 `unknown` と母集団の不信が残るので、理由コードだけが変わる。M6 も単独では本番経路の verified を変えない。多層の既定値が、どれか 1 つの外れを吸収している
- M9 は本番経路では観測できない。本番経路では母集団が確定せず、completion の分類が「失敗の確定」に到達しないため
- M10 は CLI 経路では等価である。`src/cli/commands/run.mjs` が `population: null` を渡すので、強制された `trusted: false` に到達しない。テストは `auditQaEvidence` の直接呼び出しで止めている。直接呼び出しの witness では、completion の outcome が `population-undetermined` から `unconfirmed-only` に変わり、projection が null から verified 0 の値に変わる。state は UNVERIFIED のままである
- R1 は witness では出力が変わらない。`O_NOFOLLOW_ANY` が open で同じ symlink を拒否するため。止めたテストは、拒否した経路が open に到達しないことを spy で見ている
- R1〜R4 は macOS 11 以降でだけ意味を持つ。それ以外では artifact を読まないので、変異前後とも unresolved になる
- `the codes the fixtures emit equal §12 in both directions` は M1〜M3、M5、M7、M8 でも落ちる。ただし、どの変異も振る舞いを見るテストで別に止まっている

評価の途中で見つけた事項:

- `refused paths never reach the open` は、同じ describe の前のテストが作った symlink を前提にしている。名前で単独実行すると、symlink が無いまま空振りで通る
- 初回の全体実行では、kill の確認を名前による再実行で行っていたため、R1 が `killed-unconfirmed` になった。スクリプトを同じテスト集合の再実行に直し、全変異を測り直した結果が上の表である
- テストの順序依存は、この PR では直していない

評価方法の既知の制限:

- kill の再確認は、同じテスト集合を同じ順序で走らせる。検出できるのは flaky な失敗だけで、テストの順序依存は検出できない
- `node_modules` は symlink でつないでいるので、テストがその下に書くとリポジトリ側の `node_modules` に届き得る。子プロセスのネットワークは遮断していない。`git`・`tar` を呼ぶ `spawnSync` には timeout が無い
- 生存した変異のフルスイートでの再確認の経路は、生存した変異が 0 件だったため、実際の評価ではまだ動いていない

## 5. 評価環境と再現

| 項目              | 値                                                                                                                                                                                                                                                                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 評価した revision | `2739e525e6449c7fe2cdc7463dce422f22713fbe`（`origin/main` と一致）                                                                                                                                                                                                                                                       |
| OS                | macOS（Darwin 25.6.0、arm64）                                                                                                                                                                                                                                                                                            |
| Node              | v22.22.2（プロセスと `PATH` の両方）                                                                                                                                                                                                                                                                                     |
| baseline          | 対象 16 ファイル、985 pass、1 skip                                                                                                                                                                                                                                                                                       |
| 依存              | `package-lock.json` と導入済みの版の不一致 0 件                                                                                                                                                                                                                                                                          |
| スクリプト        | `03d7e011` の `qa-audit-mutation-eval.mjs`、変異表 sha256 `8ef2a337…`。その後の変更は 3 点。witness probe の import 指定子（`node:fs`・`node:path` を `fs`・`path` に。M6 と R2 を測り直して同じ結果を確認した）、効果の区分の分け直し（結果 JSON から付け直した）、評価器の判定名の改名（`COMPLETE` を `EVALUATED` に） |

再現コマンド:

```bash
git fetch origin
scripts/node22.sh npm ci
scripts/node22.sh node scripts/experiments/qa-audit-mutation-eval.mjs \
  --rev 2739e525e6449c7fe2cdc7463dce422f22713fbe \
  --out "$TMPDIR/qa-audit-mutation/result.json"
```

結果 JSON の全文は PR 本文に載せています（sha256 `e9bb443b819aff6d2655099d848f4557fb86a9dd8f1e596925c9461abd5e061c`）。所要時間は約 47 分でした（2026-12-04 実測、逐次実行、kill した変異ごとに対象テストを 2 回）。

## 6. 後続

- PR-1b: CLI で監査が例外を投げたときの挙動の観測と固定
- PR-2: 生存した非等価変異へのテスト追加。今回の評価では対象が 0 件である
- 行列の「未実装」「確認不能」の行は、ADR-017 の範囲外の host 経路（Slice D）で扱う
