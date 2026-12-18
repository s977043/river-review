# Audit QA evidence from the plugin (Experimental)

This page shows how to record the result of QA you ran yourself as JSON evidence and have River Review audit it. You run the bundled CLI (`river run`) from the installed Claude Code / Codex plugin. The [Runner CLI reference](../../reference/runner-cli-reference.en.md#qa-evidence) is the source of truth for the acceptance rules and behavior of the flags.

## Before you start

- The feature is Experimental, and its format may change without notice (ADR-017).
- In the first version no acceptance criterion (AC) becomes verified. There is no path that supplies the AC population, and the independence between whoever ran the QA and the audit is always `unknown`. What you get is a report of missing, contradictory, or stale evidence and the residual risk. The completion state is never `COMPLETE` or `INCOMPLETE`; it is `UNVERIFIED` or another state.
- Artifacts the evidence references (logs and so on) are read on macOS 11 or later only. On other platforms the references stay unresolved, and the AC is not counted as verified.
- Checked with Node 22. No node_modules is needed.
- The GitHub Action cannot use it. The Action runs `river run` but does not pass the QA inputs (`--qa-evidence` / `--qa-audit-output` / `--entry`).

## Update the plugin

You need a version that ships the launcher `scripts/plugin-river.mjs`. The converter `bundles/qa-evidence-from-junit/index.mjs` and `/river-review:qa` need a version that ships them. If you have an older one, update it as described in [Update, disable, and uninstall](./update-and-uninstall.en.md).

## Minimal evidence JSON

The format is `schemas/qa-evidence.schema.json` (shipped in the plugin too). The audit accepts the example below (`accepted: true`). Set `subjectRevision` to `git rev-parse HEAD` of the working tree under review.

```json
{
  "schemaVersion": "1",
  "target": {
    "repository": "owner/name",
    "subjectRevision": "<the 40 hex digits of git rev-parse HEAD>",
    "acceptanceCriteria": [{ "id": "AC-1" }]
  },
  "verification": [{ "acId": "AC-1", "status": "PASS" }]
}
```

Fields fall into two kinds.

| Kind                               | Fields                                                                                                                                                                               | When missing                                                                                         |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| Required                           | `schemaVersion`, `target` (`repository` / `subjectRevision` / `acceptanceCriteria[].id`), `verification[]` (`acId` / `status`)                                                       | The whole document is rejected (`accepted: false`, `QA_EVIDENCE_MALFORMED`)                          |
| Counted as unverified when missing | `acceptanceCriteria[].expected` (`value` / `source`), `verification[].basis`, `verification[].attempts`, `execution.runner`, `environment.os`, `artifacts.refs[].sha256`, and others | Accepted, but the AC counts as unverified with a reason code (such as `QA_EXECUTION_RUNNER_MISSING`) |

`docs/development/qa-evidence-contract.md` is the source of truth for every field.

### Build it from a skeleton or JUnit XML

The plugin ships the converter as a single file that needs no node_modules, at `bundles/qa-evidence-from-junit/index.mjs`. In a clone of the River Review repository, `scripts/qa-evidence-from-junit.mjs` takes the same arguments.

If the map contains entries and none match a JUnit testcase, the converter warns on stderr. A successful conversion still exits with code 0. Check the testcase `name` or the full `suite > test name` path. The converter ignores `classname`.

If every entry for an AC misses, add `--show-match-examples` to the JUnit conversion command below to record up to three names from the start of the report in the evidence's `gaps`. Long names are truncated. Omit this option for sensitive reports because it can store unmatched test names.

The example uses `--runner unittest --os windows` for tests run with unittest on Windows. Supply only values supported by the original test records. You can omit either option. The converter never infers missing values from its own host. These options apply only to JUnit conversion.

```bash
# Skeleton: every AC is NOT_RUN
node "<plugin root>/bundles/qa-evidence-from-junit/index.mjs" --skeleton --repository owner/name \
  --revision "$(git rev-parse HEAD)" --ac AC-1 --ac AC-2 --output ./qa-evidence.json

# From JUnit XML: map.json is {"AC-1": ["suite > test name"], "AC-2": [{"glob": "login > *"}]}
node "<plugin root>/bundles/qa-evidence-from-junit/index.mjs" --map ./map.json --junit junit.xml \
  --runner unittest --os windows \
  --repository owner/name --revision "$(git rev-parse HEAD)" --output ./qa-evidence.json
```

- Only `map.json` links ACs to tests. A mapped test missing from the JUnit report is `NOT_RUN`, skipped is `SKIP`, and failure or error is `FAIL`.
- The node:test JUnit reporter writes no `timestamp`. Pass the time just before the test run as `--started-at`, in RFC 3339 with a time-zone offset. Without it no attempts are written, and gaps records why.
- JUnit does not record the command or the exit code either. Pass the command that ran the tests as `--command "npm test"` and the exit code of that whole run as `--exit-code "$status"`; both are written to every attempt. Without them the AC counts as unverified (`QA_EXECUTION_COMMAND_MISSING`, `QA_EXECUTION_EXIT_CODE_UNKNOWN`). A value that starts with `-` needs the `--command=<value>` or `--exit-code=<value>` form. The `--command` value is written as is, so leave out tokens and other secrets.
- The exit code is one value for the whole run, not per AC. If any test failed it is non-zero, and the audit does not count the `PASS` ACs (`QA_EXECUTION_EXIT_CODE_MISMATCH`).

## Run it all with `/river-review:qa` (Claude Code)

In Claude Code one command builds the evidence, runs the audit and the completion assessment, and summarizes them. Run your tests first and keep the JUnit XML; the command does not run tests.

```text
/river-review:qa --junit junit.xml --map map.json --tasks tasks.md --started-at 2026-12-11T01:02:03Z
```

- `--entry review-qa-only` skips the code review. The default is `review-qa`.
- Without `--started-at`, no attempts are written for tests that have no `timestamp` in the JUnit report. The command never fills in a time.
- `--command 'npm test'` and `--exit-code 0` are handed to the converter. When omitted they are not passed, and the command never guesses them. The `--command` value is only recorded, not run. Their meaning and cautions are the same as in [Build it from a skeleton or JUnit XML](#build-it-from-a-skeleton-or-junit-xml).
- For `--exit-code`, give the number the test command itself returned, not one read through a pipe. Variables such as `$status` are not expanded in slash command arguments.
- Without `--repository owner/name`, it is taken from `git remote get-url origin`; if that fails, the command asks.
- When the JUnit XML is outside the repository, the command passes its directory to the audit as `--qa-artifacts`. A directory that contains the repository (as with `../junit.xml`) cannot be used; put the file in a directory of its own.
- Output goes to `.river/qa/<UTC time>/` as `qa-evidence.json`, `qa-audit.json`, and `qa-completion.json`. The evidence holds the `--command` value as is, so do not commit `.river/qa/`.
- The summary (the state of each AC, the completion assessment, and the next steps) is written in Japanese.

Codex does not receive slash commands. In Codex, ask the agent to follow the steps below.

## Run it

`<plugin root>` is the directory the plugin is installed in. When you ask an agent to run it, the river-review skill finds the plugin root the same way it finds its own SKILL.md. Run this in the repository under review:

```bash
node "<plugin root>/scripts/plugin-river.mjs" run . \
  --qa-evidence ./qa-evidence.json \
  --qa-audit-output ./qa-audit.json \
  --entry review-qa \
  --artifact tasks=./tasks.md \
  --qa-completion-output ./qa-completion.json
```

- `--entry review-qa` reviews the change and judges the QA. `--entry review-qa-only` runs no code review and refuses `--output json`.
- Without `--artifact tasks=<file>`, the QA Flow stops on a missing required input and produces no completion assessment (stderr says why). Write the tasks file as GFM task lines (`- [ ]` / `- [x]`).
- If you built the evidence with `--artifact-root artifacts`, pass the directory that holds the JUnit XML as `--qa-artifacts <dir>`. Without it the reference stays unresolved (`QA_ARTIFACT_UNRESOLVED`).
- `--qa-audit-output` and `--qa-completion-output` must name paths that do not exist yet.
- The launcher only runs the bundled CLI with the plugin root as `RIVER_REPO_ROOT`.

## Read the output

### Audit result (`--qa-audit-output`)

- `accepted`: whether the evidence was accepted as a whole. When `false`, `rejectReasons` and `violations` say why.
- `criteria[]`: each AC's `status`, `verified` (always `false` in the first version), and `reasonCodes` (why it counts as unverified).
- `globalReasonCodes`: reasons that apply to the whole evidence (such as `QA_AC_POPULATION_UNKNOWN`).
- `skillFindings`: added only when a skill that reads `qaEvidence` finished reading the evidence. A run that calls no LLM, such as `--dry-run`, has no such field.

### Completion assessment (stderr and `--qa-completion-output`)

stderr carries lines of this form:

```text
QA completion (review-qa): UNVERIFIED (scope task; ACCEPTANCE_CRITERION_UNVERIFIED, UNSUPPORTED_COMPLETION_CLAIM, EVIDENCE_SOURCE_UNAVAILABLE)
QA completion (review-qa): assessment written: ./qa-completion.json
```

The `--qa-completion-output` file holds the state (`state`), the reason codes, the task counts, and completion claims without support (`unsupportedClaims`) as JSON. A checked task line alone does not support completion and is recorded in `unsupportedClaims`.

The audit result and the completion assessment do not change the review findings, score, gate, or exit code (ADR-017 D2).
