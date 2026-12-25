# Setting up River Review with GitHub Actions

Here is a minimal workflow example to run River Review on GitHub Actions. Place it as `.github/workflows/river-review.yml`. The GitHub Action is the path that embeds River Review's three axes — the capability pack, the review skills, and a review team of perspective-based reviewers, all turning tacit knowledge into versioned, repo-owned Skills (a Skill Registry) shared as a team asset — into CI headlessly. Unlike normal use where an AI agent applies the skills, here you set an LLM key in Secrets.

> **⚠️ IMPORTANT**: For PRs from forked repositories, GitHub does not expose repository secrets for security reasons. If you want to run reviews on external contributor PRs, consider event selection like `pull_request_target` and permission settings.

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
          phase: midstream # upstream|midstream|downstream
          dry_run: false # defaults to true (no LLM call)
        env:
          OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
```

`dry_run` defaults to `true`. While it stays `true`, the Action calls no LLM and does not use the API key you pass. To run an LLM review, set `dry_run: false` explicitly, as in the example above.

## Choosing a phase

| phase        | Timing                                     | Typical trigger                                        | Use case                                                                 |
| ------------ | ------------------------------------------ | ------------------------------------------------------ | ------------------------------------------------------------------------ |
| `upstream`   | Pre-merge gate (draft / review-request)    | `pull_request: types: [ready_for_review]`              | Run quality checks at the draft stage before review is requested         |
| `midstream`  | Review on PR open / sync (**recommended**) | `pull_request: types: [opened, synchronize, reopened]` | General case — runs a review every time the PR is updated                |
| `downstream` | Post-merge analysis                        | `push` / `workflow_run`                                | Aggregate code quality metrics or run retrospective analysis after merge |

Most teams should use **`midstream`**. It runs a review when the PR is opened and again whenever the diff is updated.

`issues: write` is required to post comments on PRs. Review workflow `permissions` if you encounter permission errors.

> The example pins to `@v1.22.0`. Replace it with a newer tag once one is released. Pinning to a release tag is recommended for stability.

## Inputs and outputs

The source of truth is `runners/github-action/action.yml`, including the defaults.

> The table below lists the inputs of the latest version. `v1.22.0`, which the example pins to, does not have `reviewers` / `gate` / `deterministic_exec` / `trusted_tree` / `entry`, so setting them has no effect. They are available from v1.41.0 (`gate`), v1.42.0 (`deterministic_exec` and `trusted_tree`), v1.103.0 (`entry`), and v1.122.0 (`reviewers`).

| Input                | Default     | Description                                                                                                                                                                                                                                  |
| -------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `phase`              | `midstream` | Review phase (`upstream` / `midstream` / `downstream`)                                                                                                                                                                                       |
| `planner`            | `off`       | Planner mode (`off` / `order` / `prune`)                                                                                                                                                                                                     |
| `reviewers`          | empty       | Perspective-based reviewer roles (comma-separated, or `auto`). Empty runs a single reviewer                                                                                                                                                  |
| `target`             | `.`         | Path to the git repository to review                                                                                                                                                                                                         |
| `comment`            | `true`      | Post the result as a PR comment (on `pull_request` events only)                                                                                                                                                                              |
| `inline_comments`    | `false`     | Post inline comments on changed lines. When `true`, the output format is forced to `json` internally                                                                                                                                         |
| `dry_run`            | `true`      | Run without calling the LLM. Set `false` to run an LLM review                                                                                                                                                                                |
| `debug`              | `false`     | Print debug information (merge base, token estimates, prompt preview)                                                                                                                                                                        |
| `estimate`           | `false`     | Estimate cost only, without running the review                                                                                                                                                                                               |
| `max_cost`           | empty       | Abort if the estimated cost (USD) exceeds this value. The run then exits 1 and the job fails, whatever `gate` is                                                                                                                             |
| `node_version`       | `22`        | Node.js version the Action uses                                                                                                                                                                                                              |
| `output_format`      | `markdown`  | Output format (`text` / `markdown` / `json` / `yaml` / `html`)                                                                                                                                                                               |
| `gate`               | `false`     | Make the gate decision the job status (GO / GO_WITH_OBSERVATION exit 0, NO_GO exits 1, ESCALATE exits 3). Use with `dry_run: false`                                                                                                          |
| `deterministic_exec` | `false`     | Opt in to running skills' `deterministicGate.command` in a sandbox. Ignored, with the executor left off, when `trusted_tree` is empty or not a directory                                                                                     |
| `trusted_tree`       | empty       | Absolute path to a host-trusted base-branch checkout, read for the allowlist when `deterministic_exec: true`. Never point it at the PR head under review                                                                                     |
| `entry`              | empty       | (Beta) Review Flow entry name. When set, the Action runs `review plan --plan-only --entry <value>` instead of `run`, and `gate` / `dry_run` / `estimate` / `max_cost` / `comment` / `inline_comments` / `reviewers` / `planner` do not apply |

| Output      | Description                                                                                                                                                                                                                         |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `json_path` | Path to the JSON output file. Set only when the effective output format is `json` and the CLI wrote a non-empty file (`output_format: json`, `inline_comments: true`, or `entry` set with an `output_format` other than `markdown`) |

The command the Action runs depends on three inputs: `entry`, `dry_run`, and `gate`. With `entry` empty it runs `river run`; `dry_run: true` skips the LLM, and `gate: true` turns the gate decision into the exit code.

```mermaid
flowchart TD
  B{"entry"} -->|set| C["review plan<br/>--plan-only --entry"]
  B -->|"empty (default)"| D["river run"]
  D --> E{"dry_run"}
  E -->|"true (default)"| F["no LLM call<br/>--dry-run"]
  E -->|false| G["LLM review"]
  F --> H{"gate"}
  G --> H
  H -->|true| I["--gate<br/>exit code sets job status"]
  H -->|"false (default)"| J["advisory<br/>findings never fail the job"]
```

### Use gate with `dry_run: false`

On a run that has a diff to review, if you set `gate: true` but keep the default `dry_run: true`, no review runs, so the gate never returns GO. The gate decision is `NO_GO` (reason `NOT_EXECUTED`) and the job fails with exit 1; if an escalation condition applies, it is `ESCALATE` with exit 3. When you enable the gate, also set `dry_run: false`. A run with no diff, a run skipped by label, and a run with `estimate: true` end with exit 0 before the gate decision. For the exit-code contract, see [Stable Interfaces](../reference/stable-interfaces.en.md).

Even with `dry_run: false`, a run that skipped the LLM because the API key is missing or `model.provider` is unsupported can still return GO by default. To stop such a run, set `RIVER_GATE_REQUIRE_LLM: '1'` in the step's `env` (v1.125.0 or later; the decision becomes `ESCALATE` with exit 3). For details, see the [Loop Convergence Contract](../reference/loop-convergence-contract.en.md).

## Using Anthropic (Claude)

The GitHub Action (the `river run` path) does not support Anthropic yet. This path calls the LLM only when `model.provider` in `.river-review.json` is `openai` (the default), and it reads only `OPENAI_API_KEY` (or `RIVER_OPENAI_API_KEY`). With `model.provider` set to `anthropic`, it does not proceed to the LLM call and records the skip reason `provider anthropic is not supported yet`. Passing `ANTHROPIC_API_KEY` has no effect on this path.

The Anthropic client is used only on the `river skills <path>` path (key `ANTHROPIC_API_KEY`, fallback `RIVER_ANTHROPIC_API_KEY`). For per-path support, see `model.provider` in the [Config Schema Reference](../reference/config-schema.en.md).
