# Test Value Audit 実験 (#3261)

ローカルHostが任意で呼ぶ読み取り専用の監視役。ADR-017 と docs/development/qa-evidence-contract.md に従う。Node 22 でこのディレクトリから `node --test *.checks.mjs`。通常のテスト探索、CLI、Action、Gate、completion、承認に配線しない。停止は呼出しを外すだけ。

## 保存証拠の境界

1. Host は信頼した仕様・期待値を別管理し、checkQaEvidence と evaluateQaEvidence の同一入力の結果を checked と audit に渡す。production の独立性 unknown を維持。Host が実行主体、対象、試行、AC 別名、成果物解決、採取元、hash を検証済みの場合だけ呼ぶ。PR 自身の申告を信用しない。
2. observe(raw, host) は単一スコープの UTF-8 JSON 文字列（1 MiB、深さ16、片側200テストまで）を扱う。host.digest は独立取得した原文 SHA-256。host.base/head はコミット、attempt は試行ID。版1の例は observe.checks.mjs。spec、expectation、history は独立した保存物の digest。パス、ログ、秘密は渡さず参照表は Host が保持。旧新のテスト、変異IDには不透明な SHA-256 を使用。unknown は再調査。既存結果を変更しない。
3. PR 更新か保存済み3時点の再生で、Host が同一仕様・尺度・環境・履歴の直近比較可能な出力の monitor だけを previous に渡す。欠測で更新しない。初回 base は null。steps は順序込み、strength は同一尺度の期待値強度。retired は独立確認した廃止のみ。diff は観測、active は保護不足の仮説。解消は採否に使わない。
4. 独立反証役には新規セッションで仕様・差分・必要履歴のみ渡す。提案理由、先行判断、他群の結果は伏せる。古い応答到着後に新しい入力が消える例を残存テストで再現できるか調べる。Host が具体例と反証不能点を保存し、参照IDを examples と limits に入れ、独立性確認と相違を添えて host.review に渡す。未実行は null。
5. 変異生成・実行は隔離した Host のみ。同じ実装・環境・定義集合・範囲で旧新の正常対照が成立し、全セルに到達証拠が必要。失敗理由不一致、skip、timeout、履歴不明は INVESTIGATE。固有検出ゼロから削除を推奨しない。

## 独立評価

RR #3262 の監視有無×反証・変異証拠有無と DAT #506 の累積比較は別台帳。DAT は固定済みの汎用投影を任意に読み、RR を import しない。A 現行、B 監視と速度計測、C 独立QAとPBT追加、D モデル照合追加。新規12課題×4群を同一予算で実施。匿名化した違反対象・再現操作・観測を2名が独立採点し、相違は第三者裁定後に開鍵。重大8件の D 対 A 見逃し差、正常4件の誤報、検出喪失、費用、証拠欠測を分離。最終評価ケースは読み込まない。外部上限・追加請求なし・隔離を確認できるまで開始しない。
