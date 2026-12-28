# QA 証拠の試行への帰属を照合する Host 設計案

[River Review #2987](https://github.com/s977043/river-review/issues/2987#issuecomment-7865848666) の観測専用PoC。未採用。既存の承認、QA判定、終了コードを変更しない。

## 信頼の前提

同一revisionで同一内容を出力したAとBは、保存物のバイト列だけでは区別できない。実行者が書き換えられるID、ログ、公開digestは照合材料に限定する。Hostのスケジューラ、実行の採取担当、版を固定できる保管先を信頼する。実行者はそれらの記録を書き換えられないことを前提とする。Hostの侵害、採取前に実行者が古い結果を再出力した場合、試験の意味的な正しさは保証対象外。

## 再開時の手順案

1. 開始前にHostがリポジトリ・実行環境ごとの名前空間で一意のexecutionRefとattemptIdを発行。対象revision、runId、blockId、期待する実行主体、検証計画の版とともに予約する。retryは新規予約とし、過去の予約を上書きしない。
2. Hostは試行ごとに隔離した経路から直接出力を採取し、認証済み実行主体と予約を照合する。実終了状態、サイズ、採取バイトのSHA-256、保管先の不変な版IDを記録。書込と読戻し照合が済んでから、予約を一度だけ確定する。失敗の証拠も保存し、確定を成功と解釈しない。
3. 再開時にはスケジューラが示す対象試行から確定記録を一意に検索する。提出されたIDや「最新」のパスから検索しない。信頼先からその版を読み、主体、計画、試行、revision、サイズ、digestを照合する。同じ実行の再読込は許すが、別試行への移し替えは禁止する。
4. 未確定、重複、欠測、参照不能、不一致は理由付きで未確認とし、旧版に戻さない。完了直前の中断で残った未確定の保存物は隔離する。照合一致でも認めるのは採取した版との対応のみ。報告FAILは保持し、独立性やverifiedを変更しない。

## DATとの接続

[ExecutionTrace](https://github.com/s977043/dynamic-agent-topology/blob/main/schemas/execution-trace.schema.json)（dat/v1alpha1、照合時のblob ee224362edb0ef1073f1e96a696f4b44b76cf9b3）のmetadata.runIdとblockIdを関連付けの補助に使う。実運用では実験・scenario・conditionとtraceの固定版も別記録に残す。eventsのsequence、actor、任意timestampから試行や権限を推定しない。[DAT #357](https://github.com/s977043/dynamic-agent-topology/issues/357) の観測側attemptRefはunknownのまま。metadataに新しいキーを追加しない。

## 検証範囲

Node 22で `node --test tests/qa-host-attribution.test.mjs` を実行する。テストのWeakMapはHost専用の版参照を模擬し、DATは抜粋を使う。associatedは採取版との一致を示すテスト内の値。同じBの参照と同一内容を持つ複製の由来は識別不能。実監査関数には元の証拠だけを渡し、保存処理はスタブにする。

実環境では別プロセス・永続ストアで、部分書込、書込後かつ確定前の停止、確定後の再読込、競合する二重確定、別主体からの再利用、確定済みFAILを検証する必要がある。運用への導入は別途設計判断を要する。
