# QA 監査の分類を Lean 4 と照合する（#3123）

リポジトリのルートで依存を導入し、Node 22 と Lean 4.19.0 を PATH に置いて手動実行する。Lean の追加ライブラリは不要。

```sh
lean -DwarningAsError=true scripts/experiments/qa-lean/Audit.lean
node scripts/experiments/qa-lean/shadow.mjs
node --test tests/qa-completion.test.mjs
```

[QA 契約 §8](../../../docs/development/qa-evidence-contract.md) のうち、整合性検査後の分類と状態表だけを扱う。
Lean は任意長の正規化済み AC 列について、確定失敗の存在と INCOMPLETE の同値、確定失敗と未確認の共存と mixed の同値を証明する。
全分類で COMPLETE を禁止する。all-verified も UNVERIFIED になる。

実装との比較は投影なし等の 3 件と、検証済み・確定失敗・未確認の長さ 0〜4 の全 121 列。
分類名と状態の組を照合する。理由配列など 5 件と矛盾時の例外 2 件は別集計。
空列・空理由などは上流から到達できると仮定しない。FAIL で空理由の場合は every が真になる現行動作を記録する。

欠測、重複、差異、Lean の実行失敗は比較を中断する。差異は入力キーで再現し、契約・正規化・実装のどこに原因があるか調べる。
JS 全体の証明、証跡の真正性、最終判断、承認は範囲外。CI や製品から呼び出さず、停止時は手動実行をやめる。

## 優先順位と到達性

Priority.lean は人間判断要求、ブロック、未検査証拠、表の INCOMPLETE の 4 ビット全 16 組について
各出力の必要十分条件を証明する。人間判断が最優先、次がブロック。いずれもなければ
未検査証拠で INCOMPLETE を UNVERIFIED に落とし、それ以外は元の表に従う。
公開 API の buildQaCompletionAssessment を task と final で実行する。
tests 証拠に present、missing、unreadable を与え、表は kv と kf で代表させる（48 件）。
ホストや外部承認系で全組が到達可能という主張はしない。

qa-evidence.mjs の非 PASS 分岐は QA_VERIFICATION_NOT_PASS を追加する。
subcase も親への理由集約とステータス整合検査を経る。
公開監査 API に合成 FAIL を渡し、理由が残り、母集団未確定になることも検査する。
空理由の FAIL は直接入力の境界例に限定し、下記の変異数から除く。

## DAT ペア比較

信頼済みの DAT（dynamic-agent-topology、1c753b9d6981df0a75325ab970deb3876ae77008）の
scripts と Python 3.12、jsonschema、PyYAML を使用する。
Linux で一時コピーを作り、既存の node_modules を参照する。製品ファイルへの書き込みは行わない。

```sh
PYTHONPATH="$DAT_ROOT/scripts" python3.12 -B scripts/experiments/qa-lean/paired.py
```

A は qa-completion の強化後の 103 テスト、B は同じテストに shadow.mjs を追加する。
正常対照と 8 個の新規単独変異をそれぞれ 1 回、順番を AB と BA で交互に実行する。
課題は変異の有無を正しく判別すること。evidence は実験の観測完了を表し、検出成否は outcome に記録する。
RunEvaluation をスキーマ検証し DAT の compare に渡す。トークンと料金は未計測。
時間は子プロセス起動を含み、一時コピーと DAT 集計を除く。
対照失敗、件数の変化、Lean 実行障害は中断する。手選びの合成課題のため本番の見逃し率には換算しない。

R2 は過去の block-missing を回帰に移し、変異を全件入れ替えた。
旧 99 件・5 変異の R1 はコミット 87006c62 で再現する。
observations に各条件のテスト検出と Shadow の最初の差分キーを分けて残す。
同じ入力で既存テストの検出有無が揺れた場合は中断する。
既存テストで検出済み、かつ公開 API が状態の列挙制約で拒否した場合は
schemaRejected に記録し、Lean の追加検出には含めない。
追加検出の条件は両群のテストが成功し、B の実装照合だけが差異を報告したこと。
これは有限入力の照合を追加する効果であり、同じ入力を用いる通常テストとの比較は含まない。
