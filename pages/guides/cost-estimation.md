# コスト見積もりと最適化ガイド

このガイドは、river-review を導入する前に **チーム・プロジェクト単位の月額コスト** を試算し、運用開始後に **実測値で検証** するための手順をまとめたものです。`--estimate` と `--max-cost` の運用や、Issue [#803](https://github.com/s977043/river-review/issues/803) で議論された見積もり要求への回答にあたります。

> 価格は `src/core/cost-estimator.mjs` の `MODEL_PRICES` テーブルが正本（`PRICING_LAST_UPDATED` で最終更新日を確認できます）。プロバイダーの公式価格が変わったら同テーブルを更新してください。

## 1. コスト構造の概要

LLM を何回、どのモデルで呼ぶかは導入経路で異なります。まず自分の経路を確認してください。

| 経路                        | LLM 呼び出しの単位                                                                              | 使えるモデル                                                           | 既定モデル                                                                      |
| --------------------------- | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `river run` / GitHub Action | 1 回の実行で 1 呼び出し。`--reviewers` ではロール × チャンク、`--planner order\|prune` で +1 回 | OpenAI 互換の Chat Completions API のみ（`OPENAI_API_KEY`）            | `gpt-4o-mini`（`RIVER_OPENAI_MODEL` / `OPENAI_MODEL` / `model.modelName`）      |
| `river skills`              | スキル × 対象ファイルごとに 1 呼び出し                                                          | モデル名の接頭辞で振り分け（`gpt-*` / `o1-*`、`claude-*`、`gemini-*`） | スキルの `model`、なければ `modelHint` から決まる（[3-3](#3-3-モデルの選び方)） |
| Plugin                      | River Review は API を呼ばない（任意で `river run` を併用した分は 1 行目と同じ）                | ホストエージェント（Claude Code / Codex 等）のモデル                   | ホストの設定に従う                                                              |

`river run` と Action の経路は次の値で 1 呼び出しの大きさが決まります。

- 差分本文は 12,000 文字で切り詰める（`src/lib/review-engine.mjs` の `MAX_PROMPT_CHARS`）。差分がそれ以上に大きくても、1 呼び出しの入力は頭打ちになる。
- 出力の上限は 600 トークン（`model.maxTokens` の既定値。`src/config/default.mjs`）。
- `--reviewers` は、差分が 10 ファイルまたは 500 行を超えると最大 4 チャンクに分割し、ロールごとに各チャンクを呼ぶ（`src/lib/reviewer-orchestrator.mjs` の `splitDiffIntoChunks`）。
- `model.provider` を `openai` 以外にすると LLM を呼ばない。`ANTHROPIC_API_KEY` や `GOOGLE_API_KEY` だけを設定した場合も、この経路は LLM を呼ばずにヒューリスティックへフォールバックする。

各呼び出しのコストは次の要素の合算です。単価は `gpt-4o-mini` の例です。

| 要素                  | 単価例（`gpt-4o-mini`）         | 説明                                                               |
| --------------------- | ------------------------------- | ------------------------------------------------------------------ |
| Fresh input tokens    | `$0.15 / 1M` (`0.00015 / 1k`)   | プロンプトキャッシュにヒットしない入力。systemPrompt + diff + 文脈 |
| Cache read tokens     | `$0.075 / 1M` (`0.000075 / 1k`) | キャッシュから読まれた入力。OpenAI は input の 50%                 |
| Cache write surcharge | `+25%` of input rate            | Anthropic のみ（`river skills` で `claude-*` を使う場合）          |
| Output tokens         | `$0.60 / 1M` (`0.0006 / 1k`)    | レビュー出力                                                       |

Anthropic（`claude-sonnet-4-6` など）の cache read は input の 10% です。

### 1 回の API call あたりの式

```text
USD = (fresh_input / 1000) * inputPer1k
    + (cache_read   / 1000) * cacheReadPer1k
    + (cache_create / 1000) * inputPer1k * 0.25   # Anthropic のみ
    + (output       / 1000) * outputPer1k
```

実装は `CostEstimator.estimateFromUsage(usage)` を参照してください。

## 2. シナリオ別の試算

数値は `src/core/cost-estimator.mjs` の現行 pricing table を前提にした **推定値** です。文字数からトークン数への換算は「4 文字 ≒ 1 トークン」と仮定しています（英語とコードの目安で、日本語の多いルールや差分では増えます）。

### 2-1. 小規模 PR（`river run` 既定 / `gpt-4o-mini`）

小さな差分で `river run` を実行し、OpenAI 互換エンドポイントへ送られた本文を測ると、system が 140 文字、user が 3,769 文字でした。この値は `.river/rules.md` の量や選ばれたスキルで増減します。

```text
input  ≒ (140 + 3,769) / 4 ≒ 1,000 tokens
output ≦ 600 tokens（上限）
USD    = 1,000/1000 × 0.00015 + 600/1000 × 0.0006
       = $0.00015 + $0.00036 = $0.00051
```

### 2-2. 差分が上限を超える PR（`river run` 既定）

差分本文が 12,000 文字を超えると切り詰められます。300 行の差分で測ると user は 13,919 文字で、これが 1 呼び出しの入力のおおよその上限です。

```text
input  ≒ (140 + 13,919) / 4 ≒ 3,500 tokens
output ≦ 600 tokens

gpt-4o-mini: 3,500/1000 × 0.00015 + 600/1000 × 0.0006 = $0.000525 + $0.00036 = $0.000885
gpt-4o     : 3,500/1000 × 0.0025  + 600/1000 × 0.01   = $0.00875  + $0.006   = $0.01475
```

### 2-3. 大規模 PR を複数ロールで見る（`--reviewers` 3 ロール + `--planner prune`）

10 ファイルまたは 500 行を超える差分は最大 4 チャンクに分かれます。3 ロールなら 3 × 4 = 12 呼び出し、planner が 1 呼び出しで、合計 13 回です。ロールの指示が加わるため、1 呼び出しの入力は 2-2 より少し大きい 3,700 トークン（実測 14,453 文字）を上限に置きます。

```text
calls = 3 (roles) × 4 (chunks) + 1 (planner) = 13

gpt-4o     : 13 × (3,700/1000 × 0.0025  + 600/1000 × 0.01)   = 13 × $0.01525  ≒ $0.20
gpt-4o-mini: 13 × (3,700/1000 × 0.00015 + 600/1000 × 0.0006) = 13 × $0.000915 ≒ $0.012
```

planner の呼び出しはレビュー本体より小さい（実測 2,479 文字）ため、これは上限側の見積もりです。

### 2-4. `river skills` で Anthropic を使う（5 スキル × 2 ファイル / `claude-sonnet-4-6`）

| 入力              | 値                         |
| ----------------- | -------------------------- |
| 呼び出し回数      | 5 スキル × 2 ファイル = 10 |
| 平均 systemPrompt | 1,200 tokens               |
| diff              | 600 tokens / ファイル      |
| 出力              | 平均 300 tokens / call     |

**キャッシュなしの場合**:

```text
input  = (1,200 + 600) × 10 = 18,000
output = 300 × 10 = 3,000
USD    = 18,000/1000 × 0.003 + 3,000/1000 × 0.015 = $0.054 + $0.045 = $0.099
```

**同じスキルの 2 ファイル目で systemPrompt がキャッシュに当たる場合**（5 分以内）:

```text
fresh_input  = 600 × 10 + 1,200 × 5 = 12,000   # 各スキルの 1 ファイル目は systemPrompt も fresh
cache_read   = 1,200 × 5 = 6,000
cache_create = 1,200 × 5 = 6,000
USD = 12,000/1000 × 0.003 + 6,000/1000 × 0.0003 + 6,000/1000 × 0.003 × 0.25 + 3,000/1000 × 0.015
    = $0.036 + $0.0018 + $0.0045 + $0.045 = $0.0873  (約 12% 削減)
```

### 月額への換算

```text
月額 = 1 回あたりのコスト × 月の PR 数 × PR 1 件あたりの実行回数
例: 2-2 を gpt-4o-mini で、月 200 PR、push ごとに平均 3 回実行
    = $0.000885 × 200 × 3 ≒ $0.53
```

## 3. コスト最適化の打ち手

### 3-1. プロンプトキャッシュを切らない（`river skills` の `claude-*`）

PR #811 で導入された Anthropic ephemeral prompt caching は **5 分 TTL** で systemPrompt の再送料金を下げます。効くのは `river skills` で `claude-*` モデルを使う場合だけです。systemPrompt が最小キャッシュ長（sonnet / opus は 1,024 トークン、haiku は 2,048 トークン。`src/ai/factory.mjs` の `buildAnthropicSystem`）に満たないと、Anthropic はキャッシュ指定を無視します。グローバル無効化は `RIVER_ANTHROPIC_PROMPT_CACHE=0`、skill 単位は `skill.disableCache: true` ですが、特殊な要件がなければ ON のままにしてください。

### 3-2. 呼び出し回数を増やす設定を確認する

- `river run` / Action では、既定の 1 呼び出しに対し `--reviewers` がロール数 × チャンク数に増やす。`--planner order|prune` は planner の 1 呼び出しを足す。`prune` はプロンプトへ載せるスキルを絞るが、呼び出し回数は減らさない。
- `river skills` は planner を使わない。呼び出し回数はスキル × ファイルなので、スキルの `files` / `exclude` とフェーズで対象を絞る。

### 3-3. モデルの選び方

`river run` / Action のモデルは `RIVER_OPENAI_MODEL`、`OPENAI_MODEL`、`.river-review.json` の `model.modelName` の順で決まります。使えるのは OpenAI 互換 API のモデルだけです。接続先は `RIVER_OPENAI_BASE_URL` で変えられます。

`river skills` はスキルの `model` を最優先し、なければ `modelHint` を次のモデルに対応させます（`src/core/skill-dispatcher.mjs` の `MODEL_HINT_TO_NAME`）。

| `modelHint`     | 使われるモデル |
| --------------- | -------------- |
| `cheap`         | `gpt-4o-mini`  |
| `balanced`      | `gpt-4o`       |
| `high-accuracy` | `gpt-4o`       |
| 未指定          | `gpt-4o`       |

`modelHint` が対応させるのは OpenAI のモデルだけです。Anthropic や Gemini を使うときは、スキルの `model` に `claude-*` / `gemini-*` を指定し、対応する API キー（`ANTHROPIC_API_KEY` / `GOOGLE_API_KEY`）を設定してください。

### 3-4. `--estimate` と `--max-cost` の併用

実行前にコスト見積もりだけを出力できます。Action では `estimate` / `max_cost` 入力が同じフラグを渡します。

```bash
node src/cli.mjs run --estimate --max-cost 1.50
```

見積もりは実際のプロンプトを測らず、次の式で粗く出します（`CostEstimator.estimateFromDiff`）。

```text
input  = 差分のトークン推定 + 200 × 選ばれたスキル数
output = max(300, 50 × 選ばれたスキル数)
```

単価に使うモデルは `OPENAI_MODEL` → `RIVER_OPENAI_MODEL` の順で読み、どちらも無ければ `gpt-4-turbo` です。`.river-review.json` の `model.modelName` は読まないため、実際に使うモデルと合わせるには `OPENAI_MODEL` を設定してください。`MODEL_PRICES` に無いモデル名も `gpt-4-turbo` の単価で計算されます。

**予算内の場合**（見積もりを表示して exit 0。モデル環境変数なしで小さな差分を見積もった実行例）:

```text
Cost Estimate:
Model: gpt-4-turbo
Estimated cost: $0.0113 USD
Tokens: 227 (input) + 300 (output)
Pricing last updated: 2026-05-14
Files to review: 1
Lines changed (approx): 2
```

**予算超過の場合**（見積もりを表示後、stderr にエラーを出して exit 1。`--max-cost 0.0001` の実行例）:

```text
Model: gpt-4-turbo
Estimated cost: $0.0113 USD
Tokens: 227 (input) + 300 (output)
Pricing last updated: 2026-05-14
Estimated cost $0.0113 exceeds max-cost 0.0001. Aborting.
```

CI スクリプトでは `$?` で exit code を確認し、1 の場合にパイプラインを止められます。`--max-cost` を超える試算が出た場合は実行を中断します。CI のコスト暴走防止に有効です。

## 4. 実測値の収集

PR #813 / #814 で usage telemetry パイプラインが整備されました。記録するのは `river skills` の経路（`src/core/skill-dispatcher.mjs`）だけです。`river run` と GitHub Action の実行は記録されないため、この経路の実コストはプロバイダーの利用量画面で確認してください。

### Step 1. オプトイン

```bash
export RIVER_USAGE_TELEMETRY=1   # disk 永続化を有効化
export RIVER_AI_RETRY_DEBUG=1    # Anthropic の call ごとに stdout にも usage 出力（任意）
```

### Step 2. レビュー実行

`npm run river -- skills .` を実行します。完了時に `artifacts/usage/<YYYY-MM-DD>-<runId>.jsonl` へ 1 (file, skill) ペア = 1 行 で書き込まれます。

JSONL のスキーマ（`river skills` からの記録では `runId` と `commit` は `null` になります）:

```json
{
  "timestamp": "2026-05-14T05:55:00.000Z",
  "runId": null,
  "commit": null,
  "file": "src/auth.mjs",
  "skill": "security",
  "provider": "anthropic",
  "model": "claude-sonnet-4-6",
  "inputTokens": 1234,
  "outputTokens": 567,
  "cacheCreationInputTokens": 100,
  "cacheReadInputTokens": 50
}
```

### Step 3. 集計

```bash
npm run usage:summary                  # モデル別の集計（人間向け）
npm run usage:summary -- --group skill # skill 別
npm run usage:summary -- --group run   # 実行単位
npm run usage:summary -- --group day   # 日別
npm run usage:summary -- --json        # JSON 出力（外部ツール連携用）
```

出力例:

```text
Group: model
  claude-sonnet-4-6            calls=  24 in=  105600 out=  14400 cacheRead=  84800 hit= 80.3% usd=$0.3210
  gpt-4o-mini                  calls=   8 in=    8000 out=    400 cacheRead=    3500 hit= 43.8% usd=$0.0014

  TOTAL                        calls=  32 in=  113600 out=  14800 cacheRead=  88300              usd=$0.3224
```

### Step 4. 月額試算

1 週間〜1 ヶ月分の `artifacts/usage/` を蓄積し、`usd` の合計を回数で除して **PR 1 件あたりの平均コスト** を算出。そこに月の PR 数を掛けて月額試算が出ます。

## 5. プロバイダー別 pricing 一覧

`PRICING_LAST_UPDATED = 2026-05-14` 時点の単価（USD / 1M tokens）。最新値は [Anthropic 公式](https://www.anthropic.com/pricing) / [OpenAI 公式](https://openai.com/pricing) で確認してください。

| Model               | Input  | Output | Cache Read |
| ------------------- | ------ | ------ | ---------- |
| `claude-opus-4-7`   | $15.00 | $75.00 | $1.50      |
| `claude-sonnet-4-6` | $3.00  | $15.00 | $0.30      |
| `claude-haiku-4-5`  | $1.00  | $5.00  | $0.10      |
| `gpt-4o`            | $2.50  | $10.00 | $1.25      |
| `gpt-4o-mini`       | $0.15  | $0.60  | $0.075     |
| `o1`                | $15.00 | $60.00 | $1.50 \*   |
| `o1-mini`           | $3.00  | $12.00 | $0.30 \*   |
| `gpt-4`             | $30.00 | $60.00 | $3.00 \*   |
| `gpt-4-turbo`       | $10.00 | $30.00 | $1.00 \*   |
| `gpt-3.5-turbo`     | $0.50  | $1.50  | $0.05 \*   |

\* テーブルに cache read 単価が無いモデルは、input の 10% で計算されます（`estimateFromUsage`）。

Anthropic の cache write は `inputPer1k` の **+25% 課金**、cache read は **10%** です。OpenAI の cache read は **50%** です。

表に無いモデル（`gemini-*` や、日付付きのスナップショット名など）は `gpt-4-turbo` の単価で計算されます（`getPricing` のフォールバック）。`npm run usage:summary` の `usd` も同じ扱いなので、これらのモデルの金額はプロバイダーの請求額で確認してください。

## 6. 関連リンク

- 実装: `src/core/cost-estimator.mjs` / `src/lib/usage-persistence.mjs`
- スクリプト: `scripts/usage-summary.mjs`
- 関連 PR: [#811 (prompt caching)](https://github.com/s977043/river-review/pull/811) / [#813 (Phase 1 telemetry)](https://github.com/s977043/river-review/pull/813) / [#814 (Phase 2 telemetry)](https://github.com/s977043/river-review/pull/814)
- 関連 Issue: [#803](https://github.com/s977043/river-review/issues/803)
