# 挙動照合の合成実験（#3182）

PlanGate #1773 の examples/behavior/trace.py を実行した UTF-8 出力を使用。
LF・末尾改行を含め固定し、別入力は拒否する。正解一覧は渡さない。

```sh
python3 "$PG/examples/behavior/trace.py" > /tmp/trace.json
node scripts/experiments/behavior-shadow.mjs < /tmp/trace.json > /tmp/report.json
python3 "$DAT/experiments/behavior/compare.py" < /tmp/report.json
```

details の key ごとに source と対象 head を確認する。implementation は仕様と観測、
expectation は仕様とテスト、execution は観測とテストの一致。最後だけ一致する場合も
仕様逸脱を報告する。missing はケース追加、expired と revision は現行版での再検証、
review は担当者に実行主体・前提・参照の確認を依頼する。これらでは三軸を未判定とする。

reference は件数不足と対象 SHA のみを見る対照。現行 QA との効果比較には別途
host 由来の独立した入力が必要。自己申告の independent や架空の承認を実運用に
転用しない。実際のコードの意味解析、main の監視、完了判定は行わない。
