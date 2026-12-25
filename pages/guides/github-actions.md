# GitHub Actions で River Review をセットアップする

以下は River Review を GitHub Actions で実行する最小ワークフロー例です。`.github/workflows/river-review.yml` などのファイル名で配置してください。GitHub Action は、暗黙知を versioned / repo-owned な Skill（Skill Registry）として共有資産に変える 3 主軸を、ヘッドレスに CI へ組み込む経路です。3 主軸とは capability pack・レビュースキル・観点別レビュアーの review team を指します。AI エージェントがスキルを適用する通常利用と違い、ここでは LLM キーを Secrets に設定します。

> **⚠️ 重要**: フォークされたリポジトリからの PR では、GitHub がセキュリティ上の理由でリポジトリの secrets を公開しません。外部コントリビューターの PR でレビューを実行する場合は、`pull_request_target` などのイベント選択と権限設定を検討してください。

```yaml
name: River Review
on:
  pull_request:
    types: [opened, synchronize, reopened, ready_for_review]
jobs:
  river-review:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pull-requests: write
      issues: write
    steps:
      - uses: actions/checkout@v6
        with:
          fetch-depth: 0
      - name: Run River Review (midstream)
        uses: s977043/river-review/runners/github-action@v1.22.0
        with:
          phase: midstream # upstream|midstream|downstream を参照
          dry_run: false # 既定は true（LLM を呼ばない）
        env:
          OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
```

`dry_run` の既定値は `true` です。`true` のままだと LLM を呼ばず、渡した API キーも使われません。LLM によるレビューを動かすには、上の例のように `dry_run: false` を明記してください。

## phase の選び方

| phase        | タイミング                                 | 代表的なトリガー                                       | 用途                                                  |
| ------------ | ------------------------------------------ | ------------------------------------------------------ | ----------------------------------------------------- |
| `upstream`   | マージ前ゲート（ドラフト／レビュー依頼時） | `pull_request: types: [ready_for_review]`              | 品質チェックをドラフト段階で実施したい場合            |
| `midstream`  | PR オープン・同期時のレビュー（**推奨**）  | `pull_request: types: [opened, synchronize, reopened]` | PR が更新されるたびにレビューを実行する一般的なケース |
| `downstream` | マージ後の分析                             | `push` / `workflow_run`                                | マージ済みコードの品質集計やレトロスペクティブ用途    |

ほとんどのチームは **`midstream`** を選んでください。PR が開かれたタイミングと差分が更新されるたびにレビューが実行されます。

PR へのコメント投稿には `issues: write` が必要です。権限不足の場合は workflow の `permissions` を見直してください。

> 例では `@v1.22.0` に固定しています。新しいリリースが出た場合はそのタグへ置き換えてください。安定動作のため、可能な限りリリースタグへピン留めしてください。

## inputs と outputs

定義の正本は `runners/github-action/action.yml` です。既定値もこのファイルに従います。

> 次の表は最新版の入力です。例で固定している `v1.22.0` には `reviewers` / `gate` / `deterministic_exec` / `trusted_tree` / `entry` がなく、指定しても効きません。使えるのは `gate` が v1.41.0、`deterministic_exec` と `trusted_tree` が v1.42.0、`entry` が v1.103.0、`reviewers` が v1.122.0 以降です。

| input                | 既定値      | 説明                                                                                                                                                                                                                                             |
| -------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `phase`              | `midstream` | レビューフェーズ（`upstream` / `midstream` / `downstream`）                                                                                                                                                                                      |
| `planner`            | `off`       | Planner モード（`off` / `order` / `prune`）                                                                                                                                                                                                      |
| `reviewers`          | 空          | 観点別レビュアーのロール（カンマ区切り、または `auto`）。空なら単一レビュアーで実行する                                                                                                                                                          |
| `target`             | `.`         | レビュー対象の git リポジトリのパス                                                                                                                                                                                                              |
| `comment`            | `true`      | 結果を PR コメントに投稿する（`pull_request` イベントのときだけ）                                                                                                                                                                                |
| `inline_comments`    | `false`     | 変更行へのインラインコメントを投稿する。`true` にすると出力形式は内部で `json` になる                                                                                                                                                            |
| `dry_run`            | `true`      | LLM を呼ばずに実行する。LLM レビューを動かすには `false` を指定する                                                                                                                                                                              |
| `debug`              | `false`     | デバッグ情報（merge base、トークン見積もり、プロンプトのプレビュー）を出す                                                                                                                                                                       |
| `estimate`           | `false`     | コスト見積もりだけを行い、レビューは実行しない                                                                                                                                                                                                   |
| `max_cost`           | 空          | 見積もりコスト（USD）がこの値を超えたら中断する。このとき exit 1 になり、`gate` の値によらず job が失敗する                                                                                                                                      |
| `node_version`       | `22`        | Action が使う Node.js のバージョン                                                                                                                                                                                                               |
| `output_format`      | `markdown`  | 出力形式（`text` / `markdown` / `json` / `yaml` / `html`）                                                                                                                                                                                       |
| `gate`               | `false`     | gate 判定を job の成否にする（GO / GO_WITH_OBSERVATION は exit 0、NO_GO は exit 1、ESCALATE は exit 3）。`dry_run: false` と組み合わせて使う                                                                                                     |
| `deterministic_exec` | `false`     | skill の `deterministicGate.command` をサンドボックスで実行する opt-in。`trusted_tree` が空かディレクトリでないときは無視され、実行器は off のまま                                                                                               |
| `trusted_tree`       | 空          | `deterministic_exec: true` のときに allowlist を読む、信頼できるベースブランチの checkout の絶対パス。レビュー対象の PR head を指してはいけない                                                                                                  |
| `entry`              | 空          | （Beta）レビュー Flow の entry 名。指定すると `run` の代わりに `review plan --plan-only --entry <値>` を実行する。このとき `gate` / `dry_run` / `estimate` / `max_cost` / `comment` / `inline_comments` / `reviewers` / `planner` は適用されない |

| output      | 説明                                                                                                                                                                                                                      |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `json_path` | JSON 出力ファイルのパス。実効の出力形式が `json` で、CLI が空でないファイルを書いたときだけ設定される（`output_format: json`、`inline_comments: true`、または `entry` 指定かつ `output_format` が `markdown` 以外のとき） |

Action が実行するコマンドは `entry`、`dry_run`、`gate` の 3 つで分かれます。`entry` が空なら `river run` を実行し、`dry_run` が `true` なら LLM を呼ばず、`gate` が `true` なら gate 判定が終了コードになります。

```mermaid
flowchart TD
  B{"entry"} -->|指定あり| C["review plan<br/>--plan-only --entry"]
  B -->|空（既定）| D["river run"]
  D --> E{"dry_run"}
  E -->|true（既定）| F["LLM を呼ばない<br/>--dry-run"]
  E -->|false| G["LLM レビュー"]
  F --> H{"gate"}
  G --> H
  H -->|true| I["--gate<br/>終了コードが job の成否"]
  H -->|false（既定）| J["advisory<br/>指摘では job は失敗しない"]
```

### gate は `dry_run: false` と組み合わせる

レビュー対象の差分がある run で `gate: true` を既定の `dry_run: true` のまま使うと、レビューが実行されないため gate は GO になりません。gate 判定は `NO_GO`（理由 `NOT_EXECUTED`）となり、exit 1 で job が失敗します。エスカレーション条件に当たる場合は `ESCALATE` で exit 3 になります。gate を有効にするときは `dry_run: false` も指定してください。差分がない run、ラベルで skip された run、`estimate: true` の run は、gate 判定の前に exit 0 で終わります。終了コードの契約は [安定インターフェース](../reference/stable-interfaces.md) を参照してください。

`dry_run: false` でも、API キーが未設定か `model.provider` が未対応で LLM が skip された run は、既定では GO になりえます。これを止めるには、step の `env` に `RIVER_GATE_REQUIRE_LLM: '1'` を設定してください（v1.125.0 以降。判定は `ESCALATE`、exit 3 になります）。詳しくは [ループ収束コントラクト](../reference/loop-convergence-contract.md) を参照してください。

## Anthropic (Claude) を使う場合

GitHub Action（`river run` 経路）は、現時点で Anthropic に対応していません。この経路が LLM を呼ぶのは `.river-review.json` の `model.provider` が `openai`（既定）のときだけで、API キーも `OPENAI_API_KEY`（または `RIVER_OPENAI_API_KEY`）だけを読みます。`model.provider` に `anthropic` を指定すると LLM 呼び出しに進まず、`provider anthropic is not supported yet` という skip 理由が記録されます。`ANTHROPIC_API_KEY` を渡しても、この経路では使われません。

Anthropic のクライアントが使われるのは `river skills <path>` 経路だけです（キーは `ANTHROPIC_API_KEY`、fallback は `RIVER_ANTHROPIC_API_KEY`）。経路ごとの対応は [設定スキーマリファレンス](../reference/config-schema.md) の `model.provider` を参照してください。
