# GitHub Actions との連携

River Review をリポジトリへ組み込み、すべての PR でフェーズを意識したフィードバックが得られるようにする。

## 1. ワークフローの追加

`.github/workflows/river-review.yml` を作成します:

```yaml
name: River Review
on:
  pull_request:
    types: [opened, synchronize, reopened, ready_for_review]

jobs:
  review:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pull-requests: write
    steps:
      - uses: actions/checkout@v6
        with:
          fetch-depth: 0
      - uses: s977043/river-review/runners/github-action@v1.22.0
        with:
          phase: midstream
          dry_run: true
          debug: false
        env:
          OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
```

> 安定性のために `@v1.22.0` のようなリリースタグを指定する。

この例は `dry_run: true`（既定値）なので LLM を呼ばず、`OPENAI_API_KEY` も使われない。まず動線だけを確かめる。LLM によるレビューへ切り替えるときは `dry_run: false` を指定する。

## 2. クレデンシャルをフローから分離する

- デフォルトでは、River Review はクレデンシャルや API キーを必要としない。
- レビューアが追加のコンテキストや外部 API アクセスを必要とする場合は、リポジトリまたは組織の Secrets 経由でトークンを渡し、必要な Secrets を文書化する。

## 3. フェーズごとの調整

- スキルの frontmatter に `category: upstream|midstream|downstream` を指定する（`category` がルーティングの第一キーで、`phase` は後方互換のために残されている）。
- 必要であれば、ワークフローのパスフィルタで実行タイミングを絞り込む。

## 4. プッシュごとの検証

`npm run skills:validate` を実行し、スキーマ変更の早期検出に役立てる。大規模なリポジトリでは、pre-commit フックや専用の CI ジョブへ組み込むことを検討する。
