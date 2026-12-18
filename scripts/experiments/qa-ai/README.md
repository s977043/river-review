# 合成契約で AI が選んだ反例候補を比較する

[改善用計画](https://github.com/s977043/river-review/issues/3012#issuecomment-7851195233)の小規模な比較を再生する。
[既存の変異評価](../qa-cli-calibration.md)では既存テストと追加テストを比較した。ここでは AI が文章の契約だけから選ぶ入力と期待値を比較する。
実装を読んで欠陥箇所を特定する力、未知の実案件での性能、モデル間の優劣は測らない。

## 入力を集める

Node.js 22 でリポジトリのルートから実行する。実行役が次の出力だけを別々の新規セッションに渡す。
このディレクトリを閲覧したセッションを探索に再利用しない。

```bash
node scripts/experiments/qa-ai/report.mjs plain
node scripts/experiments/qa-ai/report.mjs guided
```

同じモデルで各条件 2 回。履歴もツールも使わず、1 回の返答で C（予約値除去）、P（計画再生）、J（要件別の時刻欠測）ごとに 2 組ずつ提出する。
観点提示側だけに境界・順序・反復・組合せを考慮する指示を加える。
コード・変異・採点結果・他の回答を渡さない。回答を回収するまで採点しない。
欠測や形式違反があれば再試行で補わず未測定とする。再実験では別に記録を取り、初回の回答を上書きしない。

## 保存した回答を再生する

各回の回答を plain と guided のキーに格納し、2 回分の配列を responses.json に保存する。

```bash
node --test tests/qa-ai-calibration.test.mjs
node scripts/experiments/qa-ai/report.mjs replay responses.json
```

採点前に fixtures.mjs と score.mjs の連結ハッシュを照合する。
回答は JSON データとして読み、生成コードを実行しない。各要素の plain と guided を回ごとに比較する。
入力は長さ 0 から 4。全 583 入力で独立に記述した正常対照と期待値の一致を検査し、9 変異それぞれに差が出る入力があることを確認する。

- hits は期待値が正しく変異で出力が変わった ID の集合。同じ変異に複数回当たっても 1 件と数える。
- wrong は正常実装でも失敗する期待値。検出から除く。redundant は正解したが提出順で検出を増やさなかった入力。
- gained と lost は観点提示側で増減した ID。missedByBoth は両者が見逃した ID。正常対照は分母に含めない。

これは公開された調整用データであり、[本評価](../../../docs/development/3012-qa-counterexample-comparison.md)から全件除外する。
案 C を維持し、QA 計画へ所見を渡さず、人間の Decision を代行しない。
