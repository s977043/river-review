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
