# Skill Schema

River Review skills use YAML frontmatter for metadata and Markdown for guidance. The metadata fields are validated by `schemas/skill.schema.json`.

This page is the source of truth for a skill's required fields and for how they are normalized at load time. Other pages do not keep their own list of required fields; they link here.

## Required fields {#required-fields}

The loader (`runners/core/skill-loader.mjs`) normalizes the frontmatter first and then validates it with `schemas/skill.schema.json`. The schema's `required` list is `id` / `name` / `description` / `category`, but it is checked against the normalized values. Whether you must write a field in the frontmatter therefore differs by field.

| Field         | In the frontmatter                                                                                                                                                                    |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`          | Always write it. See [Naming the ID](#id-convention).                                                                                                                                 |
| `name`        | Always write it. Human-readable skill name.                                                                                                                                           |
| `description` | Always write it. Concise explanation of what the skill checks.                                                                                                                        |
| `category`    | Recommended. If omitted, it is filled from a `skills/<category>/` segment in the file path, or from `phase` (including `trigger.phase`). If neither yields a value, validation fails. |
| `applyTo`     | Write `applyTo`, `files`, or `path_patterns`, or the same key inside `trigger`. Normalization merges them into `applyTo`; if none is present, validation fails.                       |

You do not need to write `phase`. Normalization derives it again from `category`, so a value that disagrees with `category` is overwritten (see [Normalization flow](#normalization)).

### Naming the ID {#id-convention}

Use kebab-case (lowercase letters, digits, and hyphens) with no prefix such as `rr-`, and match the name of the directory that holds the skill (for example, the `id` in `skills/midstream/security-basic/SKILL.md` is `security-basic`). Every `SKILL.md` in the repository follows this convention.

## Normalization flow {#normalization}

After reading the frontmatter, the loader fills in values in the following order and then validates the result against the schema with ajv.

```mermaid
flowchart TD
  A[Read frontmatter] --> B[Merge into applyTo<br/>files / path_patterns]
  B --> C[Expand trigger<br/>only if top level unset]
  C --> D[Resolve category<br/>explicit → path → phase]
  D --> E[Override phase]
  E --> F{ajv validation}
  F -->|OK| G[Skill loaded]
  F -->|NG| H[Validation error]
  classDef focal stroke-width:3px
  class D,E focal
```

| Step                  | What happens (`normalizeMetadata` in `runners/core/skill-loader.mjs`)                                                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Merge into applyTo    | The first value found among top-level `applyTo` → `files` → `path_patterns` goes into `applyTo`.                                                                                                  |
| Expand trigger        | `trigger.phase` and `trigger.applyTo` (or `files` / `path_patterns`) are used only when the top level has no `phase` / `applyTo`. If both exist, the top level wins.                              |
| Resolve category      | A valid `category` in the frontmatter is used as is. Otherwise it is inferred from the directory right after `skills/` in the path, then from `phase` (`core` if `phase` has two or more values). |
| Override phase        | `category: core` gets all three phases. A `phase` array with two or more values is kept. Otherwise `phase` is set to the same value as `category`.                                                |
| Clean up and validate | `trigger` and `path_patterns` are removed, and ajv validates the result. Fields with a schema default, such as `outputKind`, are filled with that default at this point.                          |

Skill selection during a review matches on this normalized `phase`. Because `phase` follows from `category`, `category` is the effective routing key.

## Fields {#fields}

- `id` (string, required): unique identifier (for example, `security-basic`); stable across moves/renames.
- `name` (string, required): human-readable skill name.
- `description` (string, required): concise explanation of what the skill checks.
- `category` (string, required): stream classification of the skill. One of `core` / `upstream` / `midstream` / `downstream`. The primary routing key.
- `phase` (string | string[], optional): `upstream` / `midstream` / `downstream`. Kept for backward compatibility; new skills only need `category`. Use an array for multiple values.
- `applyTo` (string[], required\*): glob patterns for files the skill should evaluate. `files` and `path_patterns` are accepted aliases.
- `trigger` (object, optional): wrapper for `phase` and `applyTo` (or `files`). If both top-level and `trigger` values exist, top-level takes precedence.
- `tags` (string[], optional): keywords that group related skills.
- `severity` (string, optional): impact level; one of `info`/`minor`/`major`/`critical`.
- `inputContext` (string[], optional): required inputs the skill expects. Allowed values are `diff` | `fullFile` | `tests` | `adr` | `commitMessage` | `repoConfig` | `reviewSelf` | `reviewExternal` | `findingsPool` | `prDescription` | `qaEvidence`.
- `outputKind` (string[], optional, default `['findings']`): output categories produced by the skill. Allowed values are `findings` | `summary` | `actions` | `tests` | `metrics` | `questions` | `review-audit`.
- `modelHint` (string, optional): model selection hint; one of `cheap`/`balanced`/`high-accuracy`.
- `evaluationType` (string, optional): which evaluation layer runs this skill; one of `deterministic` / `heuristic` / `agentic`. `deterministic` lets an external command decide pass/fail with no LLM, `heuristic` uses pure-code detectors, and `agentic` is LLM-backed. Skills that omit it keep their current behavior, and the `executionOrder` field of the review plan is derived from these declarations. See [Judgment Placement](../explanation/judgment-placement.en.md) for the design principle behind choosing a layer.
- `deterministicGate` (object, optional): declaration of the command run by a skill whose `evaluationType` is `deterministic`. Holds `command` (string, required) / `args` (string[]) / `selfContained` (boolean) / `failSeverity` (`strict_block` | `bypass_warning`, default `strict_block`). `command` is an arbitrary command specified by a repo-owned file, so execution must stay inside the trust boundary (host-approved configuration).
- `dependencies` (string[], optional): downstream tools/resources required. Examples: `code_search` | `test_runner` | `adr_lookup` | `repo_metadata` | `coverage_report` | `tracing` | `custom:*` for extensions.
- `priority` (number, optional): ordering hint when running without a planner (lower runs earlier).

\* For the aliases you can write instead of `applyTo` and how to write it inside `trigger`, see [Required fields](#required-fields).

## YAML Example (midstream performance)

```yaml
---
id: performance
name: Midstream Performance Budget Check
description: Flag midstream changes that risk latency regressions or heavy resource use.
category: midstream
phase: midstream # kept for backward compatibility
tags:
  - performance
  - latency
severity: major
applyTo:
  - 'src/**/*.ts'
  - 'packages/**/src/**/*.{ts,js}'
---
Ensure changed code paths avoid unnecessary synchronous I/O and unbounded concurrency. Avoid repeated heavy computations. Recommend benchmarks when touching hot paths.
```

## YAML Example with trigger

```yaml
---
id: performance
name: Midstream Performance Budget Check
description: Flag midstream changes that risk latency regressions or heavy resource use.
category: midstream
trigger:
  phase: midstream
  files:
    - 'src/**/*.ts'
---
Ensure changed code paths avoid unnecessary synchronous I/O and unbounded concurrency. Avoid repeated heavy computations. Recommend benchmarks when touching hot paths.
```
