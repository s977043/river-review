# River Review をはじめる

River Review は、レビュー基準を versioned / repo-owned な Skill としてコード化する OSS フレームワークです。上流（Upstream）の設計から中流（Midstream）の実装、下流（Downstream）の QA までをカバーします。

このチュートリアルでは、GitHub Actions を使用して最初のレビューを実行する手順を説明します。手元で最短に試すなら、API キー不要の [クイックスタート](../guides/quickstart.md) のプラグイン導入から始めてください。このページは CI に組み込むときの手順です。

## 前提条件

### リポジトリシークレットの設定（AI レビューを使う場合）

ヘッドレスの GitHub Action で **AI レビューまで動かす場合**は、OpenAI の API キー（`OPENAI_API_KEY` または `RIVER_OPENAI_API_KEY`）をリポジトリシークレットとして登録する。

1. GitHub リポジトリの **Settings → Secrets and variables → Actions** を開く。
2. **New repository secret** をクリックし、名前を `OPENAI_API_KEY`、値を取得済みの API キーに設定する（`RIVER_OPENAI_API_KEY` を使う場合は、下のワークフローの `env` も同じ名前に変える）。

> **注意:** サンプルワークフローの `dry_run: true` は LLM への実際の API 呼び出しをスキップする。実際のレビュー出力を得るには、シークレットを登録した上で `dry_run` を `false` に変更すること。Anthropic と Google のキーは、この経路では未対応である（ワークフローの設定は [GitHub Actions ガイド](../guides/github-actions.md)を参照）。
>
> **キーが無くても動くもの:** キー未設定でも、機械的チェック（secret 直書き・マージコンフリクト・`.only` 残しなどの決定論的な観点）はそのまま動く。また、Claude Code などの AI エージェントがスキルを直接適用する通常の使い方では、そもそもキーは不要である（[実行モデル](../explanation/what-is-river-review.md)を参照）。

---

## 1. インストール / 有効化

以下のワークフローを追加してください:

```yaml
name: River Review
on:
  pull_request:

jobs:
  review:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pull-requests: write
      issues: write
    steps:
      - uses: actions/checkout@v6
        with:
          fetch-depth: 0
      - uses: s977043/river-review/runners/github-action@v1.22.0
        with:
          phase: midstream
          dry_run: true # 外部 API を呼び出す場合は false に設定
          debug: true # マージベース、トークン見積もり、プロンプトプレビューを表示
        env:
          OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
```

> 安定性のために `@v1.22.0` のようなリリースタグを指定してください。
>
> `dry_run` の既定値は `true` です。省略すると LLM は呼ばれません。PR へのコメント投稿には `issues: write` が必要です。

## スキルの準備

Action は自身に同梱されたスキル（`skills/` 配下）を読み込んでレビューする。利用者のリポジトリにスキルを置かなくても動く。

チームのルールを加えたい場合は、リポジトリの `.river/rules.md` に書く。書く内容は [チームで使う準備](../guides/plugin/team-setup.md) を参照する。

---

## 2. レビューの実行

PR（プルリクエスト）を作成してください。River Review は自動的に以下を行います:

- 変更されたファイルの検出
- 関連スキルの読み込み
- スキーマの検証
- 構造化されたレビューコメントの出力

これでフローに乗る準備が整いました。

## 3. 結果の確認

PR が作成されると、Actions ワークフローが自動的に実行されます。結果は次の 2 か所で確認できます:

- **PR のコメントスレッド** — River Review が結果を PR にコメントする（`comment` の既定値 `true` の場合）。`dry_run: true` のままでも、レビュー計画と機械的チェックの結果はコメントされる。LLM によるレビュー結果が載るのは、`dry_run: false` でキーを登録した場合だけである。
- **Actions のログ** — ワークフロー実行ページでトークン見積もり、スキル読み込み結果、スキーマ検証の詳細を確認できます（`debug: true` の場合）。
