# Issue #3023: plugin-dist の生成物の階層判定（設計提案）

## 状態と非目標

**未採択・未実装・Shadow Mode の設計資料。承認を与える文書ではない。** 現行の [ADR-016](../adr/016-repo-operation-risk-tiers.md) が SSoT であり、本書・fixture・候補判定は編集許可、ラベル、チェックの pass、マージ許可を発生させない。現行の階層・人間承認・Safety・段階 1・必須チェック・branch protection・Ruleset・キルスイッチを維持する。ADR 本体や判定 workflow の変更、段階 2 への移行、マージは本 PR の範囲外。

## 観測（2026-12-15 JST）

初回調査時の main は次の SHA だった。 `138b86d18a1d61b6290500bbaf89cce151a09956`。

Issue [#3023](https://github.com/s977043/river-review/issues/3023) は open、コメント 0。未列挙の `plugin-dist/**` は rule 2 により崖。Issue に記載された非リリース commit 14 件（導入時 PR を含む）は申告値で、独立再集計・P4 充足確認は未実施。

- [PR #2989](https://github.com/s977043/river-review/pull/2989) は 3 ファイルの変更。複製元 `scripts/plugin-task-checkpoint-hook.sh` とコピー `plugin-dist/river-review/scripts/plugin-task-checkpoint-hook.sh` の patch が一致。
  - base `2739e525e6449c7fe2cdc7463dce422f22713fbe` では両 blob SHA が `ac9ecd43f00ffdb1ab7a2a2ce0648914cb5c7d9a`。
  - head `2f120ff0d2e28ae3e169805b86dae43d305cd2e6` では両 blob SHA が `f013e190d8a663b93879168ddea5c73c434af41b`。
  - 生成器の blob SHA は両 revision で `37618800438f8d832d5db3047ddc9bcddb78e0a8`。
  - PR 本文に再生成へのユーザー承認が記録されている。提案判定の確定には、全 tree・mode・revision の照合が必要。
- [初回調査時の生成器](https://github.com/s977043/river-review/blob/138b86d18a1d61b6290500bbaf89cce151a09956/scripts/build-plugin-dist.mjs) は PLUGIN_INPUTS のファイル／ディレクトリを同じ相対パスにコピーする。フィルタ、symlink 拒否、ファイル内容、実行属性、余分／欠落ファイルの照合を含む。既存 CI は `npm run plugin:dist:check` を実行し、bot は Action dist に続いて plugin dist も再生成する。
- [PR #3009](https://github.com/s977043/river-review/pull/3009) はマージ済み（`52c90b9054fb057ee641e06e0cd7b97a0995f249`）。新規 command、plugin manifest、ncc bundle と asset、scanner 除外を含むため、導入時の差分は候補判定でも崖になる。
- レビュー時の [main の生成器](https://github.com/s977043/river-review/blob/ccfd1308f17b8272ea4e476ae213dc2d82094dc2/scripts/build-plugin-dist.mjs) には `PLUGIN_BUNDLES` がある。現在の main で単純コピーを評価する場合も、既存バンドルの照合が必要になる。
- ADR-016 の不変条件 1〜15 と rule 0〜4 を維持する。調査時 main では計画上の `scripts/tier-of-paths.mjs` / `.github/workflows/tier-gate.yml` は取得時 404。実装済みと仮定しない。

## 選択肢と採用候補

| 方式                   | 利点                                   | 不足                                           |
| ---------------------- | -------------------------------------- | ---------------------------------------------- |
| A: 複製元の階層を継承  | 既存規則の再利用、説明可能             | 直接改変・配布集合変更を識別できない           |
| B: 生成結果の照合      | 不一致、欠落、余分、mode の検出        | 保護された複製元や上流の変更を見逃しうる       |
| C: A と B の組み合わせ | 変更のリスクと生成の正当性を分離できる | 信頼された配布定義、完全な入力、独立照合が必要 |

C を提案する。初回は既存ファイルの単純コピーのみ。生成物の候補階層 = max(hill, 複製元の既存階層)。PR 全体は rule 1 の最大値。原っぱの許可リストを増やさない。丘の候補でも人間によるマージは必須。

配布元の例: scripts/plugin-task-checkpoint-hook.sh、scripts/plugin-river.mjs、schemas/**、通常の skills/** は丘。pages/reference/artifact-input-contract.md は原っぱ。agents/**、commands/**、.claude-plugin/**、.codex-plugin/**、hooks/hooks.json、.river/rules.template.md、LICENSE*、保護条件に該当する skills/** は崖。コピー先がどこであっても崖を降格させない。未変更の崖の配布元が存在すること自体は、別の丘ファイルの正常な再生成を崖にする理由ではない。

## 判定契約（Shadow Mode のみ）

1. 既存の判定を記録する。配布元、配布先、生成定義、配布に関わる設定に変更があれば照合する。キルスイッチ、rule 0・3、崖の明示列挙、Safety、欠損・解析不能、その他の未列挙パスを先に評価する。候補となりうる plugin-dist の rule 2 だけを別分岐にし、他の崖条件を上書きしない。
2. base tip SHA、merge-base SHA、head SHA、配布定義と判定器の revision を固定する。PR の差分は merge-base と head で比較する。配布定義は base tip から取得し、merge-base との間で配布ツリーと関連入力が同一であることを確認する。files API の全ページと件数を確認する。上限、patch、status を検査して tree 差分と突き合わせる。取得失敗や切り詰めがあれば崖とする。未知の status や revision の不一致も同様に扱う。base または head が更新されたら再評価する。
3. base 側の信頼された実装で PLUGIN_INPUTS、生成先、再帰フィルタ、通常ファイル・実行属性の仕様を決める。PR の manifest、生成器、チェック結果、bot の actor、コミットメッセージを信頼根拠にしない。生成定義・生成器・配布関連設定の変更は候補判定を崖とする。生成器変更を崖として明示する案自体は後述の人間判断対象。
4. merge-base と head の Git tree を取得する。単純コピーには承認済みの複製元から期待項目を導出する。バンドルには手順 6 の条件を満たす場合に限り、base tip の配布項目を使う。両 revision で期待項目と実際の配布ツリーを照合する。全パスについて blob ID またはバイト列と、Git mode（100644/100755）を比較する。配布パス集合は両 revision で同一とする。生のパスと正規化後のパスを検査する。重複や衝突、配布範囲外のパス、不正な型は崖とする。
5. 変更したコピーは既存ファイルの modified のみ。対応する複製元も同じ PR で modified であること。複製元の status/patch を用いて既存 ADR の階層を判定する。追加・削除・rename/copied・symlink・submodule・直接改変・コピーだけの stale 修正・不一致は崖。再帰的配布元のファイル追加も実際の配布範囲拡大であり崖。
6. #3009 の ncc バンドルと付属アセット、および Action dist のコピーは、既存の配布項目として照合する。base 側で完全性を確認した入力一覧を使い、間接依存、生成ツール、設定、lockfile が不変であることを確認する。その場合に限り、base tip の出力パス、blob ID、mode を期待値として使用できる。入力または出力が変わった場合、配布に関わる PR の候補判定を崖とする。入力一覧の欠落や依存関係が不明な場合も同様に扱う。現時点で、入力一覧の完全性は未検証。
7. すべてを検証できたコピーだけ既存の source tier を継承（下限 hill）。PR の最大階層を算出する。例外適用後に既存の崖条件が残っていないことを確認する。現行階層・候補階層・理由・証跡を別々に記録する。

照合で確認するのはコミットされた内容と期待値の一致である。編集操作の履歴までは判定できない。

既存 freshness チェックは品質検証に使う。PR head のコードを checkout／実行すること、判定ジョブで npm ci・cache・ncc を使うことは ADR-016 の不変条件 2・4 と衝突するため採用しない。GitHub API を用いる実装案は base 側の依存ゼロの評価器でデータを読むだけとする。将来のバンドル照合は隔離環境、固定された toolchain・依存閉包、revision に結び付いた独立証跡を別途設計し、人間が判断する。

### 記録項目（提案）

- baseSha / mergeBaseSha / headSha / policySha / verifierSha
- currentTier / candidateTier / verificationStatus (verified, rejected, unknown) / reasonCodes
- 各変更の rawPath / normalizedPath / status / sourcePath / sourceTier / base・head の blob SHA と Git mode
- 配布集合照合の結果、API ページ・件数・欠測、上流の検証可否、入力一覧の参照、評価時刻

verified は証拠の状態、candidateTier はリスクの候補。どちらも承認・完了認定ではない。unknown と rejected は候補 cliff。判定の保留は安全側に扱い、現在の head を対象に再評価する。ログはファイル名等の制御文字を安全に扱い、秘密・PR 内容全体は不要に保存しない。

## 回帰テスト計画

未実施。以下は fixture と期待値の契約であり、結果ではない。共通基準 fixture: 固定した base/head の小さな Git tree、通常ファイルの実行属性、同一パスに複製する base の固定配布定義、全 files API 入力、キルスイッチ ON。base は fresh、head は既存の丘の複製元とコピーを同時に変更し一致する（R01）。各ケースは表に示した差分だけ変更し、それ以外は固定する。R05〜R09 等は対象パスの対応を置き換える。R18・R24・R25・R43〜R45 は多段生成の fixture、R02 は実 PR の読み取り専用 replay。R06 等は完全一致しても崖。主理由名は候補であり、複数理由があればすべて記録する。R33 は新 head の再評価が成功するまで cliff。複数要因のケースの主理由は優先順によって変わりうる。

| ID  | 操作・条件                                                                                                       | 提案上の期待階層 | 主な期待理由（例）       |
| --- | ---------------------------------------------------------------------------------------------------------------- | ---------------- | ------------------------ |
| R01 | 丘の既存スクリプトとコピーを同時更新。内容・mode・配布集合一致                                                   | hill             | VERIFIED_COPY            |
| R02 | #2989 の base/head と 3 ファイルの変更を再現。完全照合が成功                                                     | hill             | VERIFIED_COPY            |
| R03 | 丘の既存 skill とコピーを同時更新（保護条件なし）                                                                | hill             | VERIFIED_COPY            |
| R04 | 既存 schema とコピーを同時更新                                                                                   | hill             | VERIFIED_COPY            |
| R05 | 原っぱの artifact-input-contract.md とコピーを同時更新                                                           | hill             | VERIFIED_COPY            |
| R06 | agents/river-review.md とコピーを同時更新                                                                        | cliff            | SOURCE_CLIFF             |
| R07 | 既存 commands/ ファイルとコピーを同時更新                                                                        | cliff            | SOURCE_CLIFF             |
| R08 | .claude-plugin/plugin.json とコピーを同時更新                                                                    | cliff            | SOURCE_CLIFF             |
| R09 | skill の deterministicGate.command とコピーを同時更新                                                            | cliff            | SOURCE_CLIFF             |
| R10 | コピーだけを別内容に変更                                                                                         | cliff            | SOURCE_NOT_CHANGED       |
| R11 | 複製元・コピーを異なる内容に更新                                                                                 | cliff            | CONTENT_MISMATCH         |
| R12 | 内容は一致するがコピーだけ mode を変更                                                                           | cliff            | MODE_MISMATCH            |
| R13 | コピーだけを削除                                                                                                 | cliff            | DELETION                 |
| R14 | 複製元と対応コピーを削除                                                                                         | cliff            | DELETION                 |
| R15 | PLUGIN_INPUTS の追加・削除                                                                                       | cliff            | GENERATOR_CHANGED        |
| R16 | PLUGIN_DIST_DIR を変更                                                                                           | cliff            | GENERATOR_CHANGED        |
| R17 | PLUGIN_BUNDLES の追加・変更                                                                                      | cliff            | GENERATOR_CHANGED        |
| R18 | #3009 の新規 bundle 配布・command 追加・scanner 除外                                                             | cliff            | POLICY_OR_SCOPE_CHANGED  |
| R19 | 生成器のフィルタ、書き出し、比較方法を変更                                                                       | cliff            | GENERATOR_CHANGED        |
| R20 | 未登録の配布先ファイルを追加                                                                                     | cliff            | DISTRIBUTION_SET_CHANGED |
| R21 | 再帰的な配布元の下にファイルを追加しコピーも追加                                                                 | cliff            | DISTRIBUTION_SET_CHANGED |
| R22 | 配布元・コピーの rename/copied、または移動を delete/add で表現                                                   | cliff            | STATUS_UNSUPPORTED       |
| R23 | symlink・submodule・特殊型に置換                                                                                 | cliff            | UNSUPPORTED_ENTRY        |
| R24 | Action dist とそのコピーを変更、上流の再現性証拠なし                                                             | cliff            | UNVERIFIED_UPSTREAM      |
| R25 | 既存 ncc bundle を再生成、依存閉包・独立照合証拠なし                                                             | cliff            | UNVERIFIED_BUNDLE        |
| R26 | files/tree/blob の取得失敗・件数不一致・tree truncated                                                           | cliff            | INCOMPLETE_EVIDENCE      |
| R27 | 照合対象 revision と現在の head SHA が異なる                                                                     | cliff            | REVISION_MISMATCH        |
| R28 | 必要な patch が欠落・解析不能                                                                                    | cliff            | INCOMPLETE_EVIDENCE      |
| R29 | 不正パス・NFC 正規化後の衝突・対応の重複                                                                         | cliff            | AMBIGUOUS_PATH           |
| R30 | 生成器や freshness 検査を改変して成功を自己申告                                                                  | cliff            | POLICY_OR_SCOPE_CHANGED  |
| R31 | R01 と無関係な崖ファイルの変更を混在                                                                             | cliff            | EXISTING_CLIFF           |
| R32 | AUTONOMY_ENABLED が OFF・未設定・取得失敗                                                                        | cliff            | AUTONOMY_DISABLED        |
| R33 | R01 の照合後に push して head を更新                                                                             | cliff (pending)  | REVISION_MISMATCH        |
| R34 | base の stale なコピーのみ修正し head では一致                                                                   | cliff            | BASE_MISMATCH            |
| R35 | scanner ignore_paths の変更と R01 を混在                                                                         | cliff            | POLICY_OR_SCOPE_CHANGED  |
| R36 | merge-base と base tip の配布定義・関連入力の差を解消できない                                                    | cliff            | BASE_AMBIGUOUS           |
| R37 | R01 に加え、未変更扱いの別のコピーが head で不一致                                                               | cliff            | CONTENT_MISMATCH         |
| R38 | R01 と同時に package.json / lockfile / 配布関連設定を変更                                                        | cliff            | EXISTING_CLIFF           |
| R39 | PR の files API で omitted だが tree 差分には生成物の変更あり                                                    | cliff            | INCOMPLETE_EVIDENCE      |
| R40 | R01 のコピー更新を取り除き、複製元だけを更新                                                                     | cliff            | CONTENT_MISMATCH         |
| R41 | 配布に関わる変更がなく、配布対象外の既存テストだけを更新                                                         | hill             | EXISTING_RULES           |
| R42 | 既存の保護対象 .river/rules.template.md、hooks/hooks.json、LICENSE* を対応するコピーと一緒に変更（個別 fixture） | cliff            | SOURCE_CLIFF             |
| R43 | R01 と既存バンドルを含む。依存関係を確定できない                                                                 | cliff            | UNVERIFIED_UPSTREAM      |
| R44 | R01 と既存バンドルを含む。完全な入力一覧で入力の不変を確認し、出力と付属アセットも一致                           | hill             | VERIFIED_COPY            |
| R45 | R44 のバンドルに含まれる間接依存を変更し、バンドルの出力は以前のまま                                             | cliff            | UNVERIFIED_UPSTREAM      |

合格基準: 全ケースの candidateTier と対応する拒否／保留理由が一致すること、危険・unknown の丘降格が 0、既存判定の変更が 0。R02 は全 tree と mode の実照合を追加して初めて replay 成功とする。既存テストを変更せず、fixture の実行結果と revision を保存する。fixture の主張を検証するため、内容・mode・source tier・集合・revision チェックを個別に除いた mutation が対応する異常系で検出されることも確認する。

## ADR-016 最小差分候補（採択・適用は禁止）

次は ADR の編集ではなく引用形式の提案。rule 4 の P4 条件と人間の採択後に別 PR で改めて検討する。保護対象一覧・原っぱ・段階 1・必須チェックを変更しない。既存の不変条件 11（4 入力）だけでは独立照合できないため、判定器の実装前に base/head の追加証跡の扱いも人間が確認する。以下の追記は例外に必要な追加証拠を限定して規定する。

```diff
 - **rule 4（拡大はデータでのみ）**: 原っぱと丘の拡大は、拡大基準（実装計画 P4）を満たしたときに限る。拡大は崖の変更として行う。
+
+- **rule 5（検証済みの生成コピー）**: `plugin-dist/river-review/**` の
+  既存ファイルの再生成は、base 側の承認済み配布定義に従う単純コピーと
+  独立に検証できた場合に限り、複製元の階層を継承する。下限は丘。
+  - 同じ PR に対応する複製元の変更があり、base/head の期待配布 tree と
+    実 tree のパス集合・バイト列・実行属性が一致し、配布集合が不変であること。
+  - 配布定義、生成方法、配布範囲の変更は崖とする。
+  - 直接改変、削除、追加、対応不明、および判定不能は崖とする。
+  - 多段生成物は、完全な入力一覧と既存の出力によって
+    入出力の不変を確認できる場合に限り、照合に含める。
+  - 不変条件 11 の既存入力に加え、本規則の照合に限り、
+    base/merge-base/head SHA に結び付いた tree・blob・mode を
+    base 側の信頼された定義から取得・検証する。PR 側のコードは実行しない。
+  - rule 2 の未列挙パスの限定的例外であり、rule 0、1、3、4 と
+    その他の不変条件・Safety・キルスイッチを緩めない。
```

丘の表への追記候補:

```diff
+| `plugin-dist/river-review/**` のうち rule 5 を満たす再生成 | 検証済みの生成コピー（複製元が崖なら崖） |
```

## 導入順序と停止条件

| 工程       | 成果・条件                                                                        |
| ---------- | --------------------------------------------------------------------------------- |
| Shadow P0  | 過去の対象 PR と fixture を収集。#2989 の完全 replay、#3009 の崖維持を確認        |
| Shadow P1  | 依存ゼロの読み取り専用 PoC と回帰テスト。既存判定への配線なし                     |
| Shadow P2  | 現行／候補の判定・理由・revision を並列保存。承認やラベルを変更しない             |
| Shadow P3  | 誤降格、unknown 率、承認負荷、再現性を計測。独立レビュー                          |
| 採択ゲート | [既存 P4](repo-operation-risk-tiers-plan.md) の前提・拡大基準を満たし、人間が採択 |
| 採択後     | 別の崖 PR で ADR・判定器の実装を検討。現行段階とマージ権限を維持                  |

既存 P4 は P3 dry-run 合格が前提で、4 週の移動窓で原っぱ PR 30 件以上、revert 0、原っぱ起因 main 赤 0、抑制誤り 0、逆転判断 1 件以下。Issue の 14 commit で代替できない。丘の拡大へ同条件を適用する際の解釈が不明なら人間へ確認し、独自に例外を設けない。

新設する評価指標: 危険／unknown の候補 hill が 0、全 fixture 合格、現行判定との分離、証跡を追跡できる割合 100%、対象となる正常再生成の候補 hill 率、unknown 率、人間による判定逆転件数、承認負荷。承認負荷は件数だけでなく待ち時間も測る。危険な降格が 1 件でもあれば Shadow の採択判断を停止し、原因と fixture を追加する。再開には全回帰の再検証と独立レビューが必要。未採択の間の rollback は候補評価を止めるだけであり、現行運用に変更なし。

## Self-review と未完了事項

- 誤適用シナリオ: 生成器改変による自己検証、未列挙の再帰配布追加、ncc の依存元や上流を未確認のまま単純コピーとして扱うこと（R30/R21/R24/R25/R43）。
- 再開条件: 欠損を解消した現在の SHA で独立照合し、全回帰を通す。規則の例外は人間が採択するまで無効。
- グレーゾーン: stale コピーのみの修正、既存 bundle の再生成、bot の更新、freshness 成功、監査ログの作成は自動的な承認根拠にしない。候補記録・状態報告は可能。
- 透明性・検査・適応: current/candidate を分けて記録し、独立レビューで反例を探し、誤分類を fixture に変換する。
- 本書は設計・fixture の期待値のみ。検証器の実装、テスト実走、P4 の充足、独立した完全 tree 照合は未完了。リポジトリの lint/test 実行は別途必要。現行の承認境界は変更していない。
