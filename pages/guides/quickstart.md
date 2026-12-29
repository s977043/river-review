# クイックスタート (River Review)

River Review を最小構成で試すなら、**まずローカルの AI エージェントから始める**のが最短です。Skill をゼロから書いたり、CI 用 API キーを用意したりする必要はありません。

Claude Code または Codex にログインします。Git リポジトリで追跡中のファイルを編集し、`git diff` で差分を確認してください。スラッシュコマンドは Claude Code 内で、`codex plugin` はターミナルで実行します。

## Path A: Claude Code で試す（推奨）

導入手順の詳細（ターミナルからの導入、Codex、版の固定）は [プラグインを導入する](./plugin/install.md) にまとめています。

Claude Code 版を入れると、ファイル編集の後に導入先プロジェクトの prettier が変更ファイルを整形し、作業ツリーを書き換えます。hook の動作とやめ方は [導入前に知っておくこと](./plugin/install.md#before-install) で確認してください。無効化とアンインストールの手順は [更新・無効化・アンインストール](./plugin/update-and-uninstall.md) にあります。

### 1. Marketplace を追加

```text
/plugin marketplace add s977043/river-review
```

再現可能な導入にしたい場合は、利用時点のリリースタグを固定してください。

### 2. プラグインをインストール

```text
/plugin install river-review@river-review-marketplace
/reload-plugins
```

### 3. 現在の差分をレビュー

```text
/river-review:review-local
```

対象は追跡中のファイルの未コミットの変更で、未追跡のファイルは `git add` するまで対象外です。未コミットの変更が無いときの動作と通信は、[プラグインを導入する](./plugin/install.md) の「動作を確認する」で説明しています。

v1.151.0 を使い捨てのリポジトリで動かしたときの入力、実測の出力、実行条件、確かめていない範囲は、[初回実走の記録](https://github.com/s977043/river-review/blob/main/docs/evidence/first-run-v1.151.0/README.md) にあります。この記録はプラグインをセッション限定で読み込んだもので、上の手順 1・2（マーケットプレイス経由の導入）は含みません。

より専門的な観点が必要なら、`river-review-security` / `river-review-performance` / `river-review-architecture` / `river-review-testing` などの同梱 Skill を利用できます。

> 通常のプラグイン利用では **River Review 用の追加 LLM API キーは不要**です。Claude Code 自身のモデルが Skill を適用します。

## Path B: Codex で試す

Codex もマーケットプレイスから導入します。

```text
codex plugin marketplace add s977043/river-review
codex plugin marketplace list
codex plugin add river-review@river-review-marketplace
```

そのリポジトリで Codex の新しいセッションを開き、「`$river-review:river-review-code` で現在の差分をレビューして」と依頼します。 [詳しい導入手順](./plugin/install.md)

## Path C: GitHub Actions で PR 後レビューを追加する

チーム共通の PR 後レビューを行う場合は GitHub Actions を追加します。この **ヘッドレス実行**では LLM provider の API キーが必要です。

```yaml
name: River Review
on:
  pull_request:
    branches: [main]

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
      - uses: s977043/river-review/runners/github-action@v1
        with:
          phase: midstream
          dry_run: false
        env:
          OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
```

`dry_run` の既定値は `true` で、外部 API を呼び出しません。LLM レビューを実行するには、上の例のように `dry_run: false` を指定してください。

本番運用では `@v1` のような浮動メジャータグではなく、**利用時点の具体的なリリースタグへ固定**することを推奨します。詳細は [GitHub Actions ガイド](./github-actions.md) を参照してください。

## 次にやること

最初から独自 Skill を作る必要はありません。次の順序を推奨します。

1. [Starter Cookbook](./starter-cookbook.md) から既存 Skill / Skill Pack を選ぶ。
2. [2 段構えレビューゲート](./two-stage-review-gate.md) で「PR 前ローカル + PR 後 CI」にする。
3. 実行結果を [Run store / 回帰比較](./track-runs-and-regressions.md) で観測する。
4. 必要になった判断だけ [はじめてのスキル作成](../tutorials/creating-your-first-skill.md) で repo-owned Skill にする。
5. Skill を変更したら fixture / golden / regression eval で品質を維持する。

この順序なら「まず使う → 効果を見る → 必要な判断だけコード化する」と段階的に導入できます。
