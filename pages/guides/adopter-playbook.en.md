# Adopter Playbook (Integration modes and staged rollout)

When you bring River Review into a new repository or team, the hardest part is often not the features themselves but the early operational decisions: which integration path to use, where to start gating, and how to promote review viewpoints into your own skills. This how-to collects those early decisions.

This guide focuses on early-adoption judgment. For the concrete setup steps of each path, see the dedicated guides ([GitHub Actions](./github-actions.en.md) / [Using Skill Packs](./use-skill-packs.en.md) / [Two-stage review gate](./two-stage-review-gate.en.md)).

## 1. Choose an integration mode

River Review is not a single integration path; there are several depending on your goal. Note that **which path reads `.river-review.json` differs per path**.

| Mode                           | What it means                                                                          |                      Reads `.river-review.json`?                      | Recommended for                                                |
| ------------------------------ | -------------------------------------------------------------------------------------- | :-------------------------------------------------------------------: | -------------------------------------------------------------- |
| GitHub Actions                 | Run the River Review runner in CI                                                      |                 Yes (runner reads it from repo root)                  | Automated review at PR time                                    |
| CLI / `river run`              | Run the CLI directly from local or any CI                                              |                 Yes (runner reads it from repo root)                  | Pre-PR self-review, headless runs                              |
| Plugin (Claude Code / Codex …) | Strengthen the agent's review ability via skills                                       | No (the agent applies skills; repo rules come from `.river/rules.md`) | Interactive review, agent-driven development                   |
| Skill adoption only            | Port only the review viewpoints into your own agent skills without installing the core |               No (follows the destination's operation)                | Importing viewpoints into an existing in-house review workflow |

Rules of thumb:

- You want automated PR review first → **GitHub Actions**
- You want the agent to review interactively → **Plugin**
- You already have in-house skills/workflow and only want the viewpoints → **Skill adoption only**

> **How `.river-review.json` is read**: The config file is read on the `river run` / CLI / Action-runner path from the repo root (searched in the order `.river-review.json` / `.river-review.yaml` / `.river-review.yml`). On the Plugin path the agent applies skills, so the config file is not read. To avoid "I dropped a config file but nothing changed," confirm which path you are on first.
>
> **How `.river/rules.md` is read**: The repository rules in `.river/rules.md` / `.river/rules.d/*.md` are read on every path: Plugin, GitHub Actions, and `river run` (the CLI and the Action load them through `loadProjectRules` in `src/lib/local-runner.mjs`; the Plugin reads them as a step of the skill). Only `river skills` does not read them (see [repo-wide review](./repo-wide-review.en.md)).

### How each path calls an LLM and who is billed

Paths differ in whether they need an API key, who is billed, and which providers they can use.

| Path           | API key for the LLM                                                 | Billed to                                         | Calls an LLM by default?                                     | Usable providers                                          |
| -------------- | ------------------------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------ | --------------------------------------------------------- |
| Plugin         | Not needed                                                          | The host agent's plan (Claude Code / Codex, etc.) | Yes (the host's model does the review)                       | The model the host uses                                   |
| GitHub Actions | `OPENAI_API_KEY` (or `RIVER_OPENAI_API_KEY`) when `dry_run: false`  | The provider account that issued the key          | No (`dry_run` defaults to `true`)                            | OpenAI-compatible Chat Completions API only               |
| `river run`    | `OPENAI_API_KEY` (or `RIVER_OPENAI_API_KEY`)                        | The provider account that issued the key          | Yes when a key is set (stopped by `--dry-run` / `--offline`) | OpenAI-compatible Chat Completions API only               |
| `river skills` | `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` / `GOOGLE_API_KEY` per model | The account of the model's provider               | Yes when any key is set (stopped by `--dry-run`)             | OpenAI / Anthropic / Google (routed by model-name prefix) |

GitHub Actions and `river run` share one review engine (`src/lib/review-engine.mjs`). Setting only `ANTHROPIC_API_KEY` or `GOOGLE_API_KEY` does not call an LLM; the result comes from deterministic heuristics only. Point `RIVER_OPENAI_BASE_URL` at another OpenAI-compatible endpoint to change where requests go. The default model is `gpt-4o-mini` (`src/config/default.mjs`).

On `river skills`, `src/ai/factory.mjs` picks the client from each skill's model name (`gpt-*` / `o1-*` → OpenAI, `claude-*` → Anthropic, `gemini-*` → Google). For how to estimate cost, see the [cost estimation and optimization guide](./cost-estimation.en.md).

The diagram below shows the order in which to pick a path from your goal: Skill adoption only if you want only the viewpoints, Plugin for interactive review, GitHub Actions for automatic runs on every PR, `river skills` if you want Claude or Gemini locally, and `river run` otherwise.

```mermaid
flowchart TD
  Q0{"Viewpoints only,<br/>no core install?"} -->|yes| SA["Skill adoption only"]
  Q0 -->|no| Q1{"Interactive review<br/>with an agent?"}
  Q1 -->|yes| P["Plugin<br/>no key needed"]
  Q1 -->|no| Q2{"Automatic run<br/>on every PR in CI?"}
  Q2 -->|yes| A["GitHub Actions<br/>OpenAI-compatible only"]
  Q2 -->|no| Q3{"Want Claude /<br/>Gemini?"}
  Q3 -->|yes| S["river skills"]
  Q3 -->|no| R["river run<br/>OpenAI-compatible only"]
```

### Getting the CLI

River Review does not publish an npm package (`package.json` has `private: true`). To use the CLI, clone the River Review repository, install dependencies with Node 22, and pass the path of the repository you want to review.

```bash
git clone https://github.com/s977043/river-review.git
cd river-review
npm ci
npm run river -- run /path/to/your-repo --dry-run
```

`.river-review.json` and `.river/rules.md` are read from the root of the repository you pass.

Since v1.142.0 the plugin ships the CLI bundle and the launcher `scripts/plugin-river.mjs`. With the plugin installed, you can also run `node "<plugin root>/scripts/plugin-river.mjs" run .` without a clone (see [Audit QA evidence from the plugin](./plugin/qa-evidence.en.md)).

## 2. Rollout policy (staged adoption)

Starting with a blocking gate tends to slow development down via false positives. Tighten each path in this order:

**GitHub Actions**: The Action has no `fail-on` / `warn-on` inputs. You tighten it with two inputs, `dry_run` and `gate` (`runners/github-action/action.yml`).

1. **Defaults (`dry_run: true`, `gate: false`)**: No LLM call; the deterministic heuristic results are posted as a PR comment. The job never fails.
2. **LLM review (`dry_run: false`, `gate: false`)**: Pass `OPENAI_API_KEY` to enable the LLM review. The job still never fails. Observe noise volume and usefulness.
3. **Blocking gate (`gate: true` with `dry_run: false`)**: The gate decision becomes the exit code: `GO` / `GO_WITH_OBSERVATION` → 0, `NO_GO` → 1, `ESCALATE` → 3, and any non-zero code fails the job. Make it a required check to block merges. With `dry_run: true` left on, `gate: true` fails every run, because no review is executed and the decision is `NO_GO` (`NOT_EXECUTED`).

**CLI (`river run`)**: Without flags the exit code is 0 even when there are findings. Add `--warn-on` / `--fail-on` to stop on severity.

1. **No flags**: Just read the results. The exit code is always 0.
2. **`--warn-on major`**: Returns exit code 2 for `major` findings. When `--fail-on` is omitted, its default `critical` still applies, so a `critical` finding returns exit code 1. CI treats 2 as a failure too, so if you want `major` to be only a warning, add a branch that tolerates exit code 2 alone and still fails on 1.
3. **`--fail-on critical`**: Returns exit code 1 for `critical` findings. When `--warn-on` is omitted, its default `major` still applies, so a `major` finding returns exit code 2 (the same result as `--warn-on major` alone in step 2). To stop only on `critical`, you need the branch that tolerates exit code 2 here as well. It combines with `--warn-on`, and adding `--gate` also maps the gate decision to the exit code (the stricter one wins).

**Plugin**: The review is interactive, so there is nothing that fails a job. To stop merges in CI, add GitHub Actions or the CLI.

Examples of low-noise initial settings:

- Start from a small official [Skill Pack](./use-skill-packs.en.md) (scope with `--skill-set`).
- Apply only to the artifacts/files relevant to the change ([repo-wide review](./repo-wide-review.en.md) tuning).
- Narrow target PRs via label control (`prLabelsToIgnore`).
- Start from the "pre-PR local + post-PR labeled automation" of the [two-stage review gate](./two-stage-review-gate.en.md).

## 3. Promote viewpoints into skills / fixtures / suppression

In ongoing operation, turning review results into assets at the following granularity prevents staleness:

- **accepted (useful findings)**: If you want a viewpoint repeatedly, codify it as a skill ([add a new skill](./add-new-skill.en.md)).
- **false positive**: Pin deterministically-decidable false positives as a skill fixture (false-positive guard case) to prevent regressions. Handle project-specific cases via the [suppression workflow](./repo-wide-review.en.md#false-positive-suppression-memory) (`suppression-feedback`).
- **missed issue**: Turn missed viewpoints into a new fixture (happy path) and a skill viewpoint.

This promotion loop codifies AI-review judgment into reproducible checks. For the judgment units, see [choosing skills](./choose-skills.en.md) and the [skill-writing guide](./write-a-skill.en.md).

## 4. Drift detection for Skill-adoption-only

With "Skill adoption only," when upstream (River Review) improves a skill, the porting side cannot tell, so the copy goes stale over time. Two machine-readable footholds detect this:

- **Skill manifest**: `docs/data/skill-manifest.json` records each skill's `id` / `path` / `checksum` (a content hash). Compare the checksum of the skill you ported against your copy to detect upstream changes automatically in CI.
- **"Skills changed" in release notes**: Each release's notes list the skills that changed since the previous release (Changed / Added / Removed), so you can track which viewpoints to revisit per release.

Locally, `npm run skills:changelog -- --base <prev-tag> --head <tag>` produces the same diff.

## Common failures and fixes

| Failure                                                  | Cause                                                       | Fix                                                                                  |
| -------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Dropped a config file but nothing changed                | The Plugin path does not read `.river-review.json`          | Confirm the path; on the Plugin path use `.river/rules.md` (§1)                      |
| Gating too early stalls development                      | Blocking from the start                                     | Adopt in stages from comment-only (§2)                                               |
| Viewpoints overlap with in-house skills                  | Responsibility boundary undefined                           | Decide Skill-adoption-only vs Plugin and consolidate overlapping viewpoints (§1, §3) |
| Passed `ANTHROPIC_API_KEY` to the Action but no LLM runs | The Action and `river run` call only OpenAI-compatible APIs | Pass `OPENAI_API_KEY`. For Claude, use the Plugin or `river skills` (§1)             |
| The job fails every run after `gate: true`               | `dry_run: true` is still on, so no review runs              | Set `dry_run: false` before `gate: true` (§2)                                        |

## See also

- [Set up River Review with GitHub Actions](./github-actions.en.md)
- [Using Skill Packs](./use-skill-packs.en.md)
- [Two-stage review gate (pre-PR + post-PR)](./two-stage-review-gate.en.md)
- [Repo-wide review setup and tuning](./repo-wide-review.en.md)
- [Choosing and combining skills](./choose-skills.en.md)
