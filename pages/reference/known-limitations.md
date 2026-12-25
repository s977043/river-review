# 既知の制限（Known Limitations）

現時点の River Review は、OSS としての基盤整備を進めている段階です。導入前に知っておくべき制限をこのページにまとめます。制限の一覧はこのページが正本です。

## 実行経路と LLM

- ローカル実行（`river run`）は「プレビュー/検証」用途が中心である（`--dry-run` や API キー未設定時のフォールバックあり）。
- `river run` と GitHub Action が呼べる LLM は、OpenAI 互換の Chat Completions API だけである。`ANTHROPIC_API_KEY` や `GOOGLE_API_KEY` だけを設定しても LLM は呼ばれず、決定論的なヒューリスティックだけで結果を出す（`src/lib/review-engine.mjs`）。Claude や Gemini を使えるのは、Plugin（ホストエージェントのモデル）と `river skills` である（[導入プレイブック](../guides/adopter-playbook.md)）。
- GitHub Action は既定で `dry_run: true` であり、`dry_run: false` と API キーを渡すまで LLM を呼ばない。
- `river review verify` は未実装で、現状は exit code 3 を返す（[#802](https://github.com/s977043/river-review/issues/802)）。使えるのは `review plan` と `review exec --plan` である（[レビュースコープ](../explanation/review-scope.md)）。

## 配布

- npm パッケージは公開していない（`package.json` が `private: true`）。CLI はリポジトリを clone するか、v1.142.0 以降のプラグインに同梱されたランチャーで実行する（[CLI の入手方法](../guides/adopter-playbook.md#cli-の入手方法)）。
- 破壊的変更が入り得るため、GitHub Actions はリリースタグ（例: `@v1.22.0`）へのピン留めを推奨する。

## コストの見積もりと計測

- `--estimate` は実際のプロンプトを測らず、差分のトークン推定とスキル数から粗く見積もる。単価のモデルは `OPENAI_MODEL` / `RIVER_OPENAI_MODEL` だけを読み、未設定なら `gpt-4-turbo` で計算する（[コスト見積もり](../guides/cost-estimation.md)）。
- usage telemetry（`RIVER_USAGE_TELEMETRY=1`）が記録するのは `river skills` の経路だけで、`river run` と GitHub Action の実行は記録しない。
- 単価表に無いモデル（`gemini-*` など）の金額は `gpt-4-turbo` の単価で計算される。

## スキルとレビュー基準

- スキルはサンプルと実運用想定のものが混在する。必要に応じてプロジェクト向けに調整すること。
- `.river/rules.md` は被レビュー側の working tree から読み、base への固定や改竄検知の仕組みは無い（[セキュリティモデル](../explanation/security-model.md#レビュー基準の出所)）。
- 静的解析の置き換えではない。構文・型・スタイル・既知パターンの決定論的な検査は専用ツールに任せる前提である。

ロードマップは `ROADMAP.md` を参照してください。
