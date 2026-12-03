# Audit QA evidence from the plugin (Experimental)

This page shows how to record the result of QA you ran yourself as JSON evidence and have River Review audit it. You run the bundled CLI (`river run`) from the installed Claude Code / Codex plugin. The [Runner CLI reference](../../reference/runner-cli-reference.en.md#qa-evidence) is the source of truth for the acceptance rules and behavior of the flags.

## Before you start

- The feature is Experimental, and its format may change without notice (ADR-017).
- In the first version no acceptance criterion (AC) becomes verified. There is no path that supplies the AC population, and the independence between whoever ran the QA and the audit is always `unknown`. What you get is a report of missing, contradictory, or stale evidence and the residual risk. The completion state is never `COMPLETE` or `INCOMPLETE`; it is `UNVERIFIED` or another state.
- Artifacts the evidence references (logs and so on) are read on macOS 11 or later only. On other platforms the references stay unresolved, and the AC is not counted as verified.
- Checked with Node 22. No node_modules is needed.
- The GitHub Action cannot use it. The Action runs `river run` but does not pass the QA inputs (`--qa-evidence` / `--qa-audit-output` / `--entry`).

## Update the plugin

You need a version that ships the launcher `scripts/plugin-river.mjs`. If you have an older one, update it as described in [Update, disable, and uninstall](./update-and-uninstall.en.md).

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
