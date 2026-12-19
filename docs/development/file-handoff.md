# 変更別の確認記録（#3107）

既存の Review Coverage と Gate の外側で観測する。入力例と期待表は [合成ケース](../../tests/fixtures/file-handoff/cases.mjs) に固定する。

- 母数は除外前の Git 変更一覧。削除は旧側、rename は新側に旧名を添える。部分取得や台帳欠落は明記する。
- fileScope は選択、units は実行単位の状態を示す。指摘なし、unit 完了、全体テスト成功から個別の動作確認を推定しない。
- 外部の監査担当が確認した参照のみを渡す。bindings と evidence を別々に管理し、runId、base、head、path、ref の一致を要求する。observed は実行の記録であり、合否や承認を意味しない。入力自体の真正性は検証しない。
- batch は常に unknown。template の証跡を変更しても DB 担当への問いは残す。config と large は除外理由を保持する。既存のスキーマ、Skill、既定の出力は変更しない。
