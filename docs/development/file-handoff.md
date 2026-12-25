# 変更別の確認記録（#3107）

既存の Review Coverage と Gate の外側で観測する。入力例と期待表は [合成ケース](../../tests/fixtures/file-handoff/cases.mjs) に固定する。

- 母数は除外前の Git 変更一覧。削除は旧側、rename は新側に旧名を添える。部分取得や台帳欠落は明記する。
- fileScope は選択、units は実行単位の状態を示す。指摘なし、unit 完了、全体テスト成功から個別の動作確認を推定しない。
- 外部の監査担当が確認した参照のみを渡す。bindings と evidence を別々に管理し、runId、base、head、path、ref の一致を要求する。observed は実行の記録であり、合否や承認を意味しない。入力自体の真正性は検証しない。
- batch は常に unknown。template の証跡を変更しても DB 担当への問いは残す。config と large は除外理由を保持する。既存のスキーマ、Skill、既定の出力は変更しない。

## 実行方法

対象リポジトリ内で実行する。BASE と HEAD は省略しないコミット SHA を指定する。PR の場合はレビュー時と同じ比較元（必要に応じて merge-base）を使う。

```sh
node scripts/file-handoff.mjs "$BASE" "$HEAD" input.json
node scripts/file-handoff.mjs "$BASE" "$HEAD" input.json --markdown
```

通常のレビュー JSON に監査担当が runId、base、head、bindings、evidence、questions を付けて入力する。例はリポジトリ直下で次のコマンドで確認できる。

```sh
node --input-type=module -e "import {fixture} from './tests/fixtures/file-handoff/cases.mjs'; console.log(JSON.stringify(fixture().input,null,2))"
```

- issues または findings の一方を渡す。両方ある場合は欠落防止のため連結する。質問の path は変更後の名前（削除時は旧名）を使う。
- method は unit、integration、e2e、startup、manual。実際にその対象を通った記録だけを observed とする。起動不能は blocked、未実行は unexecuted。grep やビルド成功だけでは動作確認を記録しない。
- ref は監査台帳の一意な参照であり、自動取得しない。ログ原文や秘密情報を渡さない。本文と手順は公開可能な要約に限定する。入力と証跡を同時に偽造した場合は検出できない。
- complete は指定した2つのコミット間の一覧、scopeComplete は選択台帳との照合を示す。いずれも検証の合否を表さない。Markdown は補足資料として元のレビューと併読する。
- 読み取り専用で標準出力に書き出す。無効な revision、UTF-8 以外のパス、64 MiB を超える変更名一覧などは終了コード 1 で停止する。

## 通常のレビューと同時に保存する

クリーンな Git リポジトリで、環境変数 RIVER_FILE_HANDOFF に新しいファイルの絶対パスを指定する。次の例はレビュー結果を標準出力、確認記録を専用のディレクトリに出力する。

```sh
output_dir=$(mktemp -d) || exit 1
RIVER_FILE_HANDOFF="$output_dir/handoff.json" node src/cli.mjs run --offline --base "$BASE" --output json
```

拡張子は .json または .md を使う。既定では保存しない。既存ファイルへの上書き、未コミット変更、HEAD の移動、保存失敗時には標準エラーに警告し、レビューの終了コードを維持する。呼び出し側は毎回別の出力先を使い、記録の存在と内容を確認する。

- result_available はレビュー結果があることを表す。llmNotExecuted と各行の execution は別に確認する。監査済みの動作証跡を自動で補わない。
- excluded は除外または最適化ですべての変更が選択から外れた場合、empty は差分が空の場合、unknown は選択台帳と照合できない場合を表す。通常の JSON が出ない全件除外でも変更ごとの理由を残す。
- runId はこの確認記録専用に発行する。元のレビュー結果と一緒に保管する。ラベルによるスキップや実行前のエラーは対象外とする。
