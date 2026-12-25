# CLI の QA context と計画再生を変異で検査する

[改善用計画](https://github.com/s977043/river-review/issues/3012#issuecomment-7850538464)の合成入力で、公開 CLI の回帰テストが捉える挙動の差を調べる。
入力と変異はすべて調整用として公開し、[本評価](../../docs/development/3012-qa-counterexample-comparison.md)から除外する。
案 C を維持し、QA 計画へ所見を渡さない。採否は人間が判断する。

## 再測定

Node.js 22 と依存を用意し、この変更の commit でリポジトリのルートから実行する。
[評価器](qa-audit-mutation-eval.md)は各 commit を一時領域に展開する。未コミットのテストは含まれない。

```bash
set -eu
base=d31ad61a2cf4d96a58a0870f66e7d0be9dcef2ad
candidate=$(git rev-parse HEAD)
git diff --exit-code "$base" "$candidate" -- src runners schemas skills package-lock.json tests/cli-qa-evidence-intake.test.mjs scripts/experiments/qa-audit-mutation-eval.mjs
git cat-file -e "$candidate:tests/calibration-cli-qa-evidence-intake.test.mjs"
out=$(mktemp -d)
echo "$out"
for rev in "$base" "$candidate"; do
  node scripts/experiments/qa-audit-mutation-eval.mjs \
    --rev "$rev" --mutations scripts/experiments/qa-cli-calibration.json \
    --no-full-recheck --out "$out/$rev.json"
done
```

[変異表](qa-cli-calibration.json)の SHA-256 は `4ee7e3628a2280368ba0c7b6fb4453b74629c22f3366e9f94f5d8bfb38f45ee6`。
両側の mutationTableSha256 と verdict（EVALUATED）を確認する。
testFiles は既存の cli-qa-evidence-intake.test.mjs だけ、追加後はこれと[合成テスト](../../tests/calibration-cli-qa-evidence-intake.test.mjs)だけとする。
無変異の失敗やスキップ、置換失敗、タイムアウト、再現しない失敗は調査し、検出に含めない。

## 結果の読み方

- EMPTY と MIXED は予約値を除いた後の空リストと混在リストを扱う。diff は既定値でもあるため、tests を指定した選択と既定の選択が異なることを先に確かめる。
- FIRST と LAST は選択されたスキルの片端だけを調べる。通常スキルと QA スキルの順序を入れ替え、裸の計画と Review Artifact の両方で、dry-run の順序保持と実行時の拒否理由を照合する。
- ENV と ACCEPT は環境変数由来の通常値と監査で受理した QA 入力をそれぞれ落とす。環境変数に予約値を混ぜても通常値と既定値が残り、重複が消えることも確かめる。
- CONTROL は配列長の正判定を非ゼロ判定に変える等価対照。検出率の分母から外す。

killed のうち failedTests が意図した違いを示すものだけを ID ごとに数える。survived-unclassified はこの範囲で未検出を意味する。
変異ごとの全スイート再検査は省く。実リポジトリでの欠陥検出率や AI の探索能力は推定しない。

## 初回の観測

Linux、Node.js 22.22.2 で両側を各 1 回測定した。無変異は既存 42 件、追加後 48 件がすべて成功し、スキップはなかった。

| 変異              | 既存のみ | 合成入力を追加 |
| ----------------- | -------- | -------------- |
| EMPTY             | 検出     | 検出           |
| MIXED             | 未検出   | 検出           |
| FIRST             | 未検出   | 検出           |
| LAST              | 未検出   | 検出           |
| ENV               | 検出     | 検出           |
| ACCEPT            | 検出     | 検出           |
| CONTROL（分母外） | 未検出   | 未検出         |

検出は 3/6 から 6/6 に増えた。MIXED は qaEvidence,tests,qaEvidence の選択が既定に戻る差を捉えた。
FIRST は QA スキルが後、LAST は QA スキルが先のときに両形式で失敗した。各変異につき 2 件の失敗を 1 検出と数えた。
context 選択の ENV と ACCEPT は既存でも検出できた。対照の誤検出と既存の検出喪失はともに 0 件だった。
