# Debug Skill Routing

When a skill doesn't trigger (or triggers too often), walk through these checks.

## Checklist

1. **Schema**: confirm the skill passes `npm run skills:validate`.

   ```bash
   # Example output on success (excerpt)
   $ npm run skills:validate
   ✅ skills/downstream/coverage-gap/SKILL.md
   ✅ skills/downstream/flaky-test/SKILL.md
   ... (omitted)
   ✅ registry paths: 119 entry path(s) resolve to existing files
   ✅ registry ids: 119 entry id(s) match their SKILL.md frontmatter id

   # Example output on failure (no category, and an invalid phase value)
   ❌ skills/team/release-outside/SKILL.md
     - /: must have required property 'category'
     - /phase: must be equal to one of the allowed values
     - /phase: must be array
     - /phase: must match exactly one schema in oneOf

   # Example output on failure (applyTo missing)
   ❌ skills/upstream/no-applyto/SKILL.md
     - /: must have required property 'applyTo'
     - /: must have required property 'files'
     - /: must have required property 'path_patterns'
     - /: must have required property 'trigger'
     - /: must match a schema in anyOf
   ```

   The failure examples are real output measured with test skills created outside `skills/` (counts vary with the repository state).

2. **Category/phase**: `category` is the current primary routing key (`core` / `upstream` / `midstream` / `downstream`). `phase` is a backward-compatibility alias and is not recommended for new skills. For a skill under `skills/<category>/`, `phase` is overwritten with the `category` value unless you write `phase` as an array of two or more entries. See [config-schema](../reference/config-schema.md) for details.
3. **applyTo globs**: verify the patterns match the paths in your PR.

   Examples of good and bad globs:

   ```yaml
   # Bad — matches only files at the repository root
   applyTo:
     - '*.ts'

   # Good — every .ts file, including subdirectories
   applyTo:
     - '**/*.ts'
   ```

4. **Severity/tags**: check whether filters in the runner use tags or severity that might exclude the skill.
5. **Recent changes**: review git history for the skill file to see if routing logic changed.

## Skip Decision Order

Skills are checked in the following order, and a skill that drops out at one step is not checked further. Only the last step checks all four items and shows every reason joined with `;`.

```mermaid
flowchart TD
  L[Load skill file] -->|Schema violation| X1["Not loaded<br/>Failed to load skill"]
  L --> T{routing in tags}
  T -->|Yes| X2["Skipped<br/>routing skill"]
  T -->|No| D{"--dry-run or<br/>LLM unavailable"}
  D -->|No heuristic| X3["Skipped<br/>dry-run / LLM disabled"]
  D -->|Otherwise| E["phase, applyTo,<br/>inputContext, dependencies"]
  E -->|Any mismatch| X4[Skipped with reasons]
  E -->|All match| S[Selected]
```

| Step          | Reason shown                                                                                                                                              |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Load          | `⚠️  Failed to load skill <path>: <reason>` (not shown in the skipped list)                                                                               |
| routing tag   | `routing skill: not an executable review skill`                                                                                                           |
| LLM available | `dry-run: LLM必須スキル（ヒューリスティック未対応）` / `LLM disabled: LLM必須スキル（対応する API キーが無い、offline、または model.provider が未対応）`  |
| Four items    | `phase mismatch: <skill phase> !== <run phase>`, `applyTo did not match any changed file`, `missing inputContext: <name>`, `missing dependencies: <name>` |

`river run` can call the LLM only when `OPENAI_API_KEY` or `RIVER_OPENAI_API_KEY` is set, `model.provider` is `openai` (the default), and `--offline` is not used. As an exception, when [deterministic command execution](../explanation/security-model.en.md) is on, a skill with `deterministicGate.command` stays in at this step even if the LLM is unavailable (`--dry-run` still skips it).

Skills with `agent` in `tags` are excluded at the load step and do not appear in any list.

As an exception, some skills are force-selected even if they dropped out at the four-item step: `unknown-coverage-review` for diffs dense in exception handling, resume paths, and state rewrites, and `test-existence` and `coverage-gap` when `RIVER_ESCALATE_TEST_SKILLS=1` is set and the diff changes app code without any test changes. Force-selection does not bypass the load, routing tag, or LLM availability steps, so `unknown-coverage-review` is not selected with `--dry-run` or when the LLM is unavailable.

## Quick Test

`skills resolve` shows which skills are selected for the given path and phase, and why the others were skipped. It uses neither git nor an LLM.

```bash
node src/cli.mjs skills resolve --path src/lib/foo.ts --phase midstream
```

Example output (partial):

```text
Resolved skills (phase=midstream, paths=src/lib/foo.ts):
  ✓ a11y-accessible-name
  ✓ design-source-conformance
  ...
Skipped:
  - adversarial-review: routing skill: not an executable review skill
  ...
  - river-review-docs: applyTo did not match any changed file; missing inputContext: fullFile
  ...
  - coverage-gap: phase mismatch: downstream !== midstream; missing inputContext: tests
  - flaky-test: phase mismatch: downstream !== midstream; applyTo did not match any changed file
```

To check against a real diff, change a file that matches the skill's `applyTo` glob and run with `--debug`. The `Skipped skills detail:` section of the output lists the skipped skills and their reasons in the same format.

```bash
node src/cli.mjs run . --debug
```

**Zero-trigger symptom**: a skill that violates the schema drops out at the load step and never triggers, without appearing in any skipped list. One example is a skill placed outside `skills/<category>/` with `phase: release` and no `category`. Check the error with `npm run skills:validate` before re-running. A skill under `skills/midstream/` passes validation even with `phase: release`, and its `phase` is treated as `midstream`.

You can also temporarily narrow the glob to a single known path and re-run the workflow.

For guidance on selecting skills and building starter sets, see [Choosing and Combining Skills](./choose-skills.md).
