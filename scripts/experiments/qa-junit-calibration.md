# JUnit 変換の反例を合成入力で探す（Issue 3012）

[改善用の事前計画](https://github.com/s977043/river-review/issues/3012#issuecomment-7849824778)に沿って、[契約 §13](../../docs/development/qa-evidence-contract.md) のテストがどの挙動の変化を捉えるか調べる。
この表と入力は公開済みの調整用データとし、[本評価](../../docs/development/3012-qa-counterexample-comparison.md)から除く。
案 C を維持し、QA 計画へ所見を渡さない。AI の探索能力や実際の不具合の検出率はここでは測っていない。

## 追加で検出した例

同じ suite の成功したテスト a と b に開始時刻が無く、補完値も無いとする。
両方を 1 つの AC に割り当てると、試行を省いた AC は 1 件になる。
COUNT 変異は時刻が無いテストを数えるため、先頭の gap に 2 件と書く。
同じ 2 テストを別々の AC に割り当てると、両方の実装で 2 件になる。
テストと AC が一対一の入力だけでは、この違いを見落とす。

[合成テスト](../../tests/calibration-qa-evidence-junit.test.mjs)は 2 つの suite の時刻の有無 4 通り、補完値の有無 2 通り、結果の組み合わせ 9 通り、対応表の順序 2 通りを列挙する。
計 144 入力を 8 テストにまとめた。時刻は文字列順と時系列順が逆になる値を使い、期待値を表に固定した。
無変異では全入力を試す。変異時は各テスト内で最初の不一致で止まるため、失敗したテスト数を反例の数として扱わない。

## 手順

Node.js 22 と対象版の依存を用意し、リポジトリのルートから実行する。
[既存の評価器](qa-audit-mutation-eval.md)は指定した commit を一時領域に展開する。未コミットのテストは入らない。
比較先にはこの変更の commit を指定する。後日再測定するときも、両側で対象の実装と既存テストが同じことを確かめる。

```bash
set -eu
base=193a2cbd90dea24e78abe7b3af37f5d14bc317ab
candidate=$(git rev-parse HEAD)
git diff --exit-code "$base" "$candidate" -- src schemas package-lock.json tests/qa-evidence-junit.test.mjs
git cat-file -e "$candidate:tests/calibration-qa-evidence-junit.test.mjs"
out=$(mktemp -d)
printf 'results: %s\n' "$out"
for rev in "$base" "$candidate"; do
  node scripts/experiments/qa-audit-mutation-eval.mjs \
    --rev "$rev" --mutations scripts/experiments/qa-junit-calibration.json \
    --no-full-recheck --out "$out/$rev.json"
done
```

- 両方の JSON で `mutationTableSha256`、Node の版、依存を照合する。選択対象は既存の `tests/qa-evidence-junit.test.mjs` と、追加側だけにある合成テストの 2 ファイルに限る。
- `verdict` が `EVALUATED` でも、無変異での失敗やスキップ、変異の欠落、無効、時間切れ、実行エラー、再現の不一致があれば集計を保留する。
- 検出は `killed` のうち、`failedTests` が意図した振る舞いの違いを指すものに限る。変異 ID ごとに両側を比較する。選択外のテストは測らない。`survived-unclassified` だけでは変異と元の挙動が同じとは判断できない。
- CONTROL は非負整数の判定を `> 0` から `>= 1` に置き換える。分母から外し、検出されたら誤検出として原因を調べる。

## 初回の観測

Linux、Node.js 22.22.2。[変異表](qa-junit-calibration.json)の SHA-256 は `6d2a2446ca235b3d49eeecd7ce176af10db72f5632486bcde4d30e42fee2f2a2`。
同じ変異表で 3 回ずつ測定した。各回の検出結果は一致し、無変異では両側とも失敗とスキップが無かった。

| ID       | 変異                                 | 既存のみ | 合成入力を追加 |
| -------- | ------------------------------------ | -------- | -------------- |
| TZ       | 日時を文字列順に並べる               | 検出     | 検出           |
| COUNT    | AC の代わりに欠測したテストを数える  | 未検出   | 検出           |
| PARTIAL  | 一部の時刻だけで試行を書く           | 検出     | 検出           |
| FALLBACK | suite の時刻より補完値を優先する     | 検出     | 検出           |
| ORDER    | 最悪の結果の代わりに末尾の結果を使う | 検出     | 検出           |
| ZERO     | 明示した終了コード 0 を失う          | 検出     | 検出           |
| CONTROL  | 同じ意味の条件式に置き換える         | 未検出   | 未検出         |

対象の 6 変異で検出は 5 件から 6 件に増えた。追加 1 件、失った検出 0 件、両側での見逃し 0 件、対照の誤検出 0 件。
結果はこの変異表と選択したテストに限る。別の入口や未知の欠陥への効果は未測定。
