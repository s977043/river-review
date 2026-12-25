---
title: Adding a Skill (Shortest Path)
---

This guide summarizes the **shortest path** to add a new skill (`skills/**/*.md`) to River Review, validate it, and run it locally.

For detailed writing guidelines (Anti-patterns, Evidence, Non-goals, False positive guards, etc.), refer to `pages/guides/write-a-skill.en.md`.

## 0) Choose Which Task You Are Doing

The steps on this page are for contributing a skill to `skills/` in River Review itself (this repository). If you only want to add review perspectives in your own team's repository, you do not need to add a skill to River Review.

```mermaid
flowchart TD
  Q{Where to add} -->|River Review itself| A["Steps on this page<br/>add to skills/ and open a PR"]
  Q -->|Your team's repository| B{What you have}
  B -->|Team rules as text| C[".river/rules.md"]
  B -->|Agent Skills SKILL.md| D["river skills import<br/>→ river skills"]
```

In your team's repository, use `.river/rules.md` or `river skills import` depending on what you want to write.

### Adding Perspectives in Your Team's Repository

- **Add team rules as text**: write them in `.river/rules.md` (and `.river/rules.d/*.md`). `river run` (including the GitHub Action) reads this file and includes it in the review prompt. See [Prepare for Team Use](./plugin/team-setup.en.md) for what to write.
- **You already have Agent Skills `SKILL.md` packages**: `river skills import` converts them from `.agents/skills` / `.github/skills` / `.claude/skills` into River Review format. The default output directory is `skills/agent-skills/`.
  - `river skills` without a subcommand loads `skills/` in the target repository and reviews the diff.
  - See [Import / Export / List Skills](./manage-skills-cli.en.md) for the steps.

`river run` selects only from the `skills/` bundled with River Review. Placing `skills/` in your team's repository does not add anything to `river run`'s skill selection.

## 1) Choose the Directory

You need Node.js (this repo uses `node --test`). Run `npm ci` if dependencies are not installed.

Place a skill at `skills/<category>/<skill-id>/SKILL.md`. Set `<category>` to the same value as the skill's `category` field (`core` / `upstream` / `midstream` / `downstream`), e.g. `category: midstream` → `skills/midstream/<skill-id>/SKILL.md`.

Skills that target a specific external library or framework, or that come from someone other than a core maintainer, go in the same directory. Mark them with `community` in `tags` (e.g. `skills/midstream/nextjs-app-router-boundary/SKILL.md`). Whether a skill joins the recommended set is decided by `recommended` in `skills/registry.yaml` (criteria: `pages/guides/governance/skill-policy.md`).

## 2) Create Skill from Template

1. Copy `skills/_template.md` into the chosen directory as `SKILL.md`. Alternatively, run `npm run create:skill` to generate it interactively (`upstream` / `midstream` / `downstream` only; it also creates `prompt/`, `eval/`, and so on).
   - Example: `skills/midstream/my-skill/SKILL.md`
2. Fill in the minimum YAML frontmatter (Refer to `schemas/skill.schema.json` for required fields).
   - `id`: Unique ID (e.g., `my-skill`)
   - `name`: Skill name
   - `description`: What to detect/point out (short)
   - `category`: one of `core` / `upstream` / `midstream` / `downstream` (the primary routing key)
   - `applyTo`: Glob for target files (Recommend narrowing scope initially). `files` / `path_patterns` are accepted aliases.
   - `phase`: include only when backward compatibility is required (new skills only need `category`)

See `pages/reference/metadata-fields.en.md` for metadata details.

## 3) Pass Schema Validation

```bash
npm run skills:validate
```

If it fails, fix the fields shown in the error message (missing required, enum mismatch, etc.) and re-run. For what the validator checks, see ["What the Validator Checks" in the Skill Authoring Guide](./write-a-skill.en.md#what-the-validator-checks).

## 4) Register in `skills/registry.yaml`

Add an entry for the new skill under `skills:` in `skills/registry.yaml`. Copy one existing entry from the same category and change `id`, `path` (e.g. `skills/midstream/my-skill/SKILL.md`), and the hand-maintained fields (`recommended` and `description`).

`id` / `version` / `name` / `category` / `phase` / `tags` / `severity` are generated from the SKILL.md frontmatter. Do not align them by hand; sync them with:

```bash
npm run skills:registry
```

The generator fails when the entry lacks a line for a field that the frontmatter sets, which is why you copy an existing entry.

Next, update the skill manifest (`docs/data/skill-manifest.json`, the list that adopters who copied individual skills use to detect upstream changes):

```bash
npm run skills:manifest
```

When you commit `skills/**/*.md`, lint-staged runs both commands and adds the generated files to the commit. The checks CI runs are:

```bash
npm run skills:validate          # also checks that registry path and id match the SKILL.md
npm run skills:registry:check    # registry generated fields are not stale
npm run skills:manifest:check    # skill manifest is not stale
```

A SKILL.md missing from the registry produces the warning `⚠️ ... SKILL.md exists but is not listed in skills/registry.yaml` in `npm run skills:validate`.

## 5) Check That the Skill Is Selected (No LLM)

`skills resolve` shows which skills are selected for the given path and phase, and why the others were skipped. It uses neither git nor an LLM.

```bash
node src/cli.mjs skills resolve --path src/foo.ts --phase midstream
```

Points:

- If `applyTo` does not match `--path`, the skill is skipped with `applyTo did not match any changed file`.
- If `inputContext` is set, the skill is skipped when the context is not in `--context` (`skills resolve` defaults to `diff` only).
  - If unsure, starting with `inputContext: [diff]` is safe.
- `river run --dry-run` runs only skills that have a heuristic implementation. A newly written skill is skipped with `dry-run: LLM必須スキル（ヒューリスティック未対応）`, so it cannot tell you whether the skill is selected.

See [Debug Skill Routing](./debug-skill-routing.en.md) for how to read skip reasons.

## 6) Minimum Checks for PR

- `npm run skills:validate`
- `npm run skills:registry:check` and `npm run skills:manifest:check`
- `npm test`
- If possible, check perspectives for False positive guards / Non-goals (What NOT to say)
