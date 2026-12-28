# AI エージェントから River Review を使う

> **どのエントリポイントを使うか**
> 第一のエントリポイントは、同梱の **skill ルーティングレビュー** です。プラグインを導入し（[導入手順](./plugin/install.md)）、`river-review` エージェントに diff のレビューを依頼する（または skill を読み込ませる）だけで動きます。`river` CLI などの追加ツールは要りません。Claude Code のセッションコンテキストを自動で渡したい場合は `/river-review:review-local`、ヘッドレスな委譲レビューにはサブエージェント（`agents/river-review.md`）を使ってください。`river` CLI（`river run .`）は **任意の高速化手段** で、プラグインとは別配布、かつ現時点では npm 未公開です。

次の図は、使う AI ツールと目的から入口を選ぶ流れを示します。`river` CLI はどの入口でも任意で、使わなくてもレビューできます。

```mermaid
flowchart TD
  Tool{"使う AI ツール"} -->|Claude Code| Goal{"レビューの頼み方"}
  Tool -->|Codex・Cursor ほか| Skill["同梱 skill を読み込ませる<br/>skills/agent-skills/"]
  Goal -->|文脈を自動で渡す| Local["/river-review:review-local"]
  Goal -->|依頼・委譲| Agent["river-review エージェント<br/>agents/river-review.md"]
```

## 概要

River Review は、暗黙知を versioned / repo-owned な Skill（Skill Registry）として共有資産に変える 3 つの主軸で構成されます。第 1 に AI エージェントのレビュー能力を強化する **capability pack**（通常 LLM キー不要）。第 2 にレビュースキル（**Skill Registry**）。第 3 にレビュー用エージェントと観点別レビュアーの **review team**（`reviewer-orchestrator.mjs` による並列実行 + connected-components マージ、`--reviewers auto`）に verdict 付き critic を組み合わせた仕組みです。本ページは、この 3 主軸を各 AI エージェントからどう呼ぶかを扱います。

River Review は **Claude Code / Codex プラグイン** として配布されます。同梱の skill ルーティングレビューは、`river-review` オーケストレーターエージェントと `skills/agent-skills/` 配下の専門 skill で構成されます。skill を読み込める AI エージェント（Claude Code / Cursor / Codex CLI / GitHub Copilot ほか）であれば利用できます。

---

## 任意: `river` CLI

`river` CLI が `PATH` 上にある場合、以下のコマンドでレビューを高速化できます。これらは任意で、上記の skill ルーティングレビューには不要です。

```bash
# ローカルの diff をレビュー
river run .

# 自動チーム選択（diff の内容でロールを自動決定）
river run . --reviewers auto

# dry-run（API キー不要）
river run . --dry-run

# JSON 形式で出力
river run . --output json
```

### レビュー深度を先に確認する

CLI が利用できる場合、変更リスクに応じたレビュー深度を事前に確認できます。
このコマンドはレビューを実行せず、推奨内容を表示するだけです。

```bash
river review route . --format markdown
river review route . --format json
```

判定結果は `light`、`standard`、`team`、`human-required` のいずれかです。
`recommendedReviewers` は実行済みロールの記録ではありません。
`nextCommand` も実行許可ではなく、参考コマンドです。

`human-required` の場合は人間によるレビューが必要です。
CLI がない場合は従来どおりプラグインの Skill 経由でレビューできます。
CLI の導入を必須条件にしないでください。

### `--reviewers auto` の仕組み

`auto` を指定すると、diff の内容を解析してレビュアーロールを自動選択します。常に `bug-hunter` が含まれ、以下のシグナルに基づいて追加ロールが加わります。

追加ロールの代表的な選択条件は次のとおりです。

- `config`、`schema`、`migration`、`infra` の変更: `security-scanner`
- テスト変更、またはアプリコード3ファイル以上の変更: `test-gap`
- `package.json` や対応する lockfile の変更: `dependency-reviewer`
- UI / CSS 等のフロントエンド変更: `frontend-reviewer`
- `.github/workflows/**` の変更: `ci-cd-reviewer`

工程や明示的なリスクシグナルによっても追加ロールを選択します。
`river review route` は深度の推奨のみを行います。
実際に選択したレビュアーはレビュー実行結果で確認してください。

どのロールが選択されたかは、JSON 出力の `autoSelectedRoles` フィールドで確認できます。

```json
{
  "autoSelectedRoles": ["bug-hunter", "security-scanner", "test-gap"]
}
```

### チャンク分割と重複排除

複数のロール（`auto` を含む）でレビューする場合、大きな diff は自動的にチャンクに分割され、ロール × チャンクで並列実行されます。各実行から得られた findings は、最終 ID を割り当てる前にチャンク・ロール間で重複排除されます。このため、同一箇所の重複指摘は 1 件に統合されます（実装: `src/lib/reviewer-orchestrator.mjs` の `splitDiffIntoChunks` / `deduplicateFindings`）。

---

## エージェント別の呼び出し方

| エージェント   | 呼び出し方                                             | 専用定義ファイル                           |
| -------------- | ------------------------------------------------------ | ------------------------------------------ |
| Claude Code    | Bash ツール / `/river-review:review-local` / sub-agent | `agents/river-review.md`                   |
| Cursor         | Terminal タブ / `@terminal`                            | —                                          |
| Codex CLI      | `codex exec "river run ."`                             | `templates/agent-workflow/codex/AGENTS.md` |
| GitHub Copilot | ターミナルで直接実行                                   | `.github/agents/river-review.agent.md`     |
| その他         | シェルで `river run .`                                 | `agents/examples/river-review.agent.yaml`  |

### Claude Code

Bash ツール経由で実行できます。

```bash
river run . --reviewers auto
```

スラッシュコマンドとサブエージェントも利用できます。

```text
/river-review:review-local
```

```text
river-review に現在の diff をレビューしてもらってください
```

専用定義: `agents/river-review.md`

### Cursor

Cursor の Agent モードからターミナルコマンドとして呼び出せます。

```bash
river run . --reviewers auto
```

プロジェクトルートに `.cursorrules` をコピーしてください。

```bash
cp templates/agent-workflow/cursor/.cursorrules .cursorrules
```

### Codex CLI

```bash
codex exec "river run . --reviewers auto"
```

推奨の導入方法はマーケットプレイスの追加です。手順の正本は [プラグインを導入する](./plugin/install.md) です。

```bash
codex plugin marketplace add s977043/river-review
```

`.codex-plugin/plugin.json` が宣言するのは `skills` と `interface` メタデータだけで、`commands` と `agents` は宣言していません。Codex で使えるのは同梱スキルです。

マーケットプレイスを使わない場合は、フォールバックが 2 つあります。1 つは `scripts/setup-codex.sh` の実行です（`AGENTS.md` 案内と `skills/agent-skills/` 一式を references 込みで冪等に vendoring します）。もう 1 つは専用定義 `templates/agent-workflow/codex/AGENTS.md` をプロジェクトの `AGENTS.md` へマージまたは追記する方法です。いずれもコミット前に River Review を自動実行できます。

### GitHub Copilot

`.github/agents/river-review.agent.md` が定義済みです。ターミナルで `river run .` を実行するか、Copilot に「`river run .` を実行してレビュー結果を確認して」と指示してください。

### その他のエージェント

シェルコマンドが実行できる環境であれば、`river run .` をそのまま呼び出せます。

---

## Agent Skills（エージェント横断の skill 定義）

`skills/agent-skills/` に**エージェント非依存の skill 定義**があります。どのエージェントにも渡せます。

同梱スキルの一覧は [コマンド・エージェント・スキル](./plugin/commands-and-skills.md) を参照してください。

エージェントに skill を渡す際は、`skills/agent-skills/<skill-name>/SKILL.md` を読み込ませてください。

---

## W チェック（複数 AI の結果を統合する）

複数のエージェントのレビュー結果を統合したい場合は、W チェックを使ってください。詳細は [W チェック実践ガイド](./w-check.md) を参照してください。

---

## 関連ページ

- [クイックスタート](./quickstart.md)
- [GitHub Actions セットアップ](./github-actions.md)
- [W チェック実践ガイド](./w-check.md)
