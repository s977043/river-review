# Cost estimation and optimization guide

This guide helps you (a) estimate the monthly cost of running river-review for your team / project before adoption, and (b) verify those estimates with measured numbers once you start running it. It answers the requirements raised in Issue [#803](https://github.com/s977043/river-review/issues/803).

> Pricing lives in `src/core/cost-estimator.mjs` under `MODEL_PRICES` (with a `PRICING_LAST_UPDATED` constant). Update that table whenever provider pricing changes.

## 1. Cost breakdown

How many LLM calls are made, and with which model, depends on the integration path. Check your path first.

| Path                        | LLM call unit                                                                                | Usable models                                                          | Default model                                                                          |
| --------------------------- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `river run` / GitHub Action | One call per run. `--reviewers` makes roles × chunks; `--planner order\|prune` adds one call | OpenAI-compatible Chat Completions API only (`OPENAI_API_KEY`)         | `gpt-4o-mini` (`RIVER_OPENAI_MODEL` / `OPENAI_MODEL` / `model.modelName`)              |
| `river skills`              | One call per skill × target file                                                             | Routed by model-name prefix (`gpt-*` / `o1-*`, `claude-*`, `gemini-*`) | The skill's `model`, otherwise derived from `modelHint` ([3-3](#3-3-choosing-a-model)) |
| Plugin                      | River Review calls no API (any optional `river run` use counts as the first row)             | The host agent's model (Claude Code / Codex, etc.)                     | Follows the host's settings                                                            |

On the `river run` / Action path, these values set the size of one call:

- The diff body is truncated at 12,000 characters (`MAX_PROMPT_CHARS` in `src/lib/review-engine.mjs`). A larger diff does not grow the input of a single call beyond that.
- Output is capped at 600 tokens (the default `model.maxTokens`, `src/config/default.mjs`).
- `--reviewers` splits a diff into up to 4 chunks when it exceeds 10 files or 500 lines, and each role reviews every chunk (`splitDiffIntoChunks` in `src/lib/reviewer-orchestrator.mjs`).
- Setting `model.provider` to anything other than `openai` stops the LLM call. Setting only `ANTHROPIC_API_KEY` or `GOOGLE_API_KEY` also makes this path skip the LLM and fall back to heuristics.

The cost of each call is the sum of the components below. Unit prices are for `gpt-4o-mini`.

| Component             | Example unit price (`gpt-4o-mini`) | Notes                                                      |
| --------------------- | ---------------------------------- | ---------------------------------------------------------- |
| Fresh input tokens    | `$0.15 / 1M`                       | systemPrompt + diff + context that misses the prompt cache |
| Cache read tokens     | `$0.075 / 1M`                      | **50% of the input rate** for OpenAI                       |
| Cache write surcharge | `+25%` of input rate               | Anthropic only (`claude-*` models on `river skills`)       |
| Output tokens         | `$0.60 / 1M`                       | Review text                                                |

For Anthropic models (`claude-sonnet-4-6` etc.), cache reads are billed at 10% of input.

### Per-call formula

```text
USD = (fresh_input / 1000) * inputPer1k
    + (cache_read   / 1000) * cacheReadPer1k
    + (cache_create / 1000) * inputPer1k * 0.25   # Anthropic only
    + (output       / 1000) * outputPer1k
```

The reference implementation is `CostEstimator.estimateFromUsage(usage)`.

## 2. Scenario estimates

Numbers below are **estimates** based on the current `MODEL_PRICES` table. Character counts are converted to tokens assuming "4 characters ≈ 1 token" (a rule of thumb for English and code; Japanese-heavy rules or diffs produce more tokens).

### 2-1. Small PR (`river run` defaults / `gpt-4o-mini`)

Running `river run` on a small diff and measuring the body sent to an OpenAI-compatible endpoint gave 140 characters of system and 3,769 characters of user content. This grows or shrinks with the size of `.river/rules.md` and the selected skills.

```text
input  ≈ (140 + 3,769) / 4 ≈ 1,000 tokens
output ≤ 600 tokens (cap)
USD    = 1,000/1000 × 0.00015 + 600/1000 × 0.0006
       = $0.00015 + $0.00036 = $0.00051
```

### 2-2. PR whose diff exceeds the cap (`river run` defaults)

A diff body longer than 12,000 characters is truncated. Measured with a 300-line diff, user content was 13,919 characters — roughly the upper bound for the input of one call.

```text
input  ≈ (140 + 13,919) / 4 ≈ 3,500 tokens
output ≤ 600 tokens

gpt-4o-mini: 3,500/1000 × 0.00015 + 600/1000 × 0.0006 = $0.000525 + $0.00036 = $0.000885
gpt-4o     : 3,500/1000 × 0.0025  + 600/1000 × 0.01   = $0.00875  + $0.006   = $0.01475
```

### 2-3. Large PR reviewed by several roles (`--reviewers` with 3 roles + `--planner prune`)

A diff over 10 files or 500 lines is split into up to 4 chunks. With 3 roles that is 3 × 4 = 12 calls, plus 1 planner call: 13 calls in total. Role instructions make each call slightly larger than in 2-2, so the per-call input is capped at 3,700 tokens (measured 14,453 characters).

```text
calls = 3 (roles) × 4 (chunks) + 1 (planner) = 13

gpt-4o     : 13 × (3,700/1000 × 0.0025  + 600/1000 × 0.01)   = 13 × $0.01525  ≈ $0.20
gpt-4o-mini: 13 × (3,700/1000 × 0.00015 + 600/1000 × 0.0006) = 13 × $0.000915 ≈ $0.012
```

The planner call is smaller than a review call (measured 2,479 characters), so this is an upper-bound estimate.

### 2-4. Anthropic on `river skills` (5 skills × 2 files / `claude-sonnet-4-6`)

| Input                | Value                   |
| -------------------- | ----------------------- |
| calls                | 5 skills × 2 files = 10 |
| average systemPrompt | 1,200 tokens            |
| diff                 | 600 tokens per file     |
| output               | ~300 tokens per call    |

**Without caching**:

```text
input  = (1,200 + 600) × 10 = 18,000
output = 300 × 10 = 3,000
USD    = 18,000/1000 × 0.003 + 3,000/1000 × 0.015 = $0.054 + $0.045 = $0.099
```

**When the systemPrompt hits the cache on the second file of the same skill** (within 5 minutes):

```text
fresh_input  = 600 × 10 + 1,200 × 5 = 12,000   # the first file of each skill sends the systemPrompt fresh
cache_read   = 1,200 × 5 = 6,000
cache_create = 1,200 × 5 = 6,000
USD = 12,000/1000 × 0.003 + 6,000/1000 × 0.0003 + 6,000/1000 × 0.003 × 0.25 + 3,000/1000 × 0.015
    = $0.036 + $0.0018 + $0.0045 + $0.045 = $0.0873  (~12% saved)
```

### Converting to a monthly figure

```text
monthly = cost per run × PRs per month × runs per PR
e.g. 2-2 on gpt-4o-mini, 200 PRs per month, 3 runs per PR on average (one per push)
    = $0.000885 × 200 × 3 ≈ $0.53
```

## 3. Optimization levers

### 3-1. Keep prompt caching on (`claude-*` on `river skills`)

Anthropic ephemeral prompt caching (PR [#811](https://github.com/s977043/river-review/pull/811)) reuses the systemPrompt for 5 minutes at a lower input rate. It applies only to `claude-*` models on `river skills`. When the systemPrompt is below the minimum cacheable length (1,024 tokens for sonnet / opus, 2,048 for haiku; `buildAnthropicSystem` in `src/ai/factory.mjs`), Anthropic ignores the cache hint. Global off switch: `RIVER_ANTHROPIC_PROMPT_CACHE=0`. Per-skill off switch: `skill.disableCache: true`. Default ON is the right choice in almost every case.

### 3-2. Check the settings that multiply calls

- On `river run` / Action, `--reviewers` turns the default single call into roles × chunks. `--planner order|prune` adds one planner call. `prune` narrows the skills placed in the prompt but does not reduce the number of calls.
- `river skills` does not use the planner. Calls are skills × files, so narrow the target with each skill's `files` / `exclude` and the phase.

### 3-3. Choosing a model

On `river run` / Action the model is resolved from `RIVER_OPENAI_MODEL`, then `OPENAI_MODEL`, then `model.modelName` in `.river-review.json`. Only models on an OpenAI-compatible API work. Change the endpoint with `RIVER_OPENAI_BASE_URL`.

`river skills` uses the skill's `model` first; otherwise it maps `modelHint` to a model (`MODEL_HINT_TO_NAME` in `src/core/skill-dispatcher.mjs`).

| `modelHint`     | Model used    |
| --------------- | ------------- |
| `cheap`         | `gpt-4o-mini` |
| `balanced`      | `gpt-4o`      |
| `high-accuracy` | `gpt-4o`      |
| not set         | `gpt-4o`      |

`modelHint` maps only to OpenAI models. To use Anthropic or Gemini, set the skill's `model` to `claude-*` / `gemini-*` and set the matching API key (`ANTHROPIC_API_KEY` / `GOOGLE_API_KEY`).

### 3-4. Combine `--estimate` and `--max-cost`

You can print a cost estimate without running the review. On the Action, the `estimate` / `max_cost` inputs pass the same flags.

```bash
node src/cli.mjs run --estimate --max-cost 1.50
```

The estimate does not measure the real prompt; it is a rough figure from this formula (`CostEstimator.estimateFromDiff`):

```text
input  = diff token estimate + 200 × number of selected skills
output = max(300, 50 × number of selected skills)
```

The model used for pricing is read from `OPENAI_MODEL`, then `RIVER_OPENAI_MODEL`, and falls back to `gpt-4-turbo` when neither is set. `model.modelName` in `.river-review.json` is not read, so set `OPENAI_MODEL` to match the model you actually use. Model names missing from `MODEL_PRICES` are also priced as `gpt-4-turbo`.

**Within budget** (prints the estimate and exits 0; a run on a small diff with no model environment variable):

```text
Cost Estimate:
Model: gpt-4-turbo
Estimated cost: $0.0113 USD
Tokens: 227 (input) + 300 (output)
Pricing last updated: 2026-05-14
Files to review: 1
Lines changed (approx): 2
```

**Over budget** (prints the estimate, writes an error to stderr, and exits 1; a run with `--max-cost 0.0001`):

```text
Model: gpt-4-turbo
Estimated cost: $0.0113 USD
Tokens: 227 (input) + 300 (output)
Pricing last updated: 2026-05-14
Estimated cost $0.0113 exceeds max-cost 0.0001. Aborting.
```

`--max-cost` aborts before incurring spend; pair with CI to cap runaway costs.

## 4. Measuring actual costs

The PR #813 / #814 telemetry pipeline records usage only on the `river skills` path (`src/core/skill-dispatcher.mjs`). Runs of `river run` and the GitHub Action are not recorded, so check the real cost of that path in your provider's usage dashboard.

### Step 1. Opt in

```bash
export RIVER_USAGE_TELEMETRY=1   # writes JSONL to artifacts/usage/
export RIVER_AI_RETRY_DEBUG=1    # also logs each Anthropic call's usage to stdout (optional)
```

### Step 2. Run a review

Run `npm run river -- skills .`. On completion, the dispatcher writes `artifacts/usage/<YYYY-MM-DD>-<runId>.jsonl` with one line per (file, skill). Records written by `river skills` carry `null` for `runId` and `commit`:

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

### Step 3. Aggregate

```bash
npm run usage:summary                  # group by model (default, human-readable)
npm run usage:summary -- --group skill # group by skill
npm run usage:summary -- --group run   # group by run
npm run usage:summary -- --group day   # group by date
npm run usage:summary -- --json        # JSON output for external tooling
```

Example output:

```text
Group: model
  claude-sonnet-4-6            calls=  24 in=  105600 out=  14400 cacheRead=  84800 hit= 80.3% usd=$0.3210
  gpt-4o-mini                  calls=   8 in=    8000 out=    400 cacheRead=    3500 hit= 43.8% usd=$0.0014

  TOTAL                        calls=  32 in=  113600 out=  14800 cacheRead=  88300              usd=$0.3224
```

### Step 4. Monthly projection

Aggregate one to four weeks of `artifacts/usage/` data, divide total `usd` by the number of PRs to get a per-PR average, then multiply by your monthly PR volume.

## 5. Pricing reference

`PRICING_LAST_UPDATED = 2026-05-14` (USD per 1M tokens). Verify against [Anthropic pricing](https://www.anthropic.com/pricing) / [OpenAI pricing](https://openai.com/pricing) before reporting hard numbers.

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

\* Models without a cache-read rate in the table are priced at 10% of input (`estimateFromUsage`).

Anthropic cache writes are billed at **+25% of input**; cache reads at **10%**. OpenAI cache reads are billed at **50%** of input.

Models missing from the table (`gemini-*`, dated snapshot names, and so on) are priced at `gpt-4-turbo` rates (the `getPricing` fallback). The `usd` in `npm run usage:summary` is computed the same way, so check the amounts for these models against your provider's bill.

## 6. Related links

- Implementation: `src/core/cost-estimator.mjs`, `src/lib/usage-persistence.mjs`
- Script: `scripts/usage-summary.mjs`
- Related PRs: [#811](https://github.com/s977043/river-review/pull/811), [#813](https://github.com/s977043/river-review/pull/813), [#814](https://github.com/s977043/river-review/pull/814)
- Related issue: [#803](https://github.com/s977043/river-review/issues/803)
