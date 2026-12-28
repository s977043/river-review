# Runner CLI Reference

> **Scope note**: this page covers the `--reviewers`, [`--plan-feedback`](#plan-feedback), and [`--qa-evidence`](#qa-evidence) flags of `river run`, the [exit codes](#exit-codes) of `src/cli.mjs` (including which surfaces accept `--base` / `--entry`), and the validation commands.
>
> - For the other main `river run` flags (`--phase` / `--planner` / `--dry-run` / `--output` / `--max-cost` / `--debug` / `--estimate` and so on), see **[stable-interfaces.en.md](./stable-interfaces.en.md)**. `river --help` prints a list that also includes flags not listed there.
> - For how `--fail-on` / `--warn-on` / `--advisory-only` / `--gate` affect the exit code, see [Exit codes](#exit-codes) on this page.
> - For the `river review exec` flags used in a W-check (`--artifact`, `--ensemble`, `--phase`), see the **[W-check guide](../guides/w-check.en.md)** and **[cli-review-exec-spec.en.md](./cli-review-exec-spec.en.md)**.

Use the Runner CLI to validate River Review agents and skills locally or in CI.
A lightweight Python runner outputs structured review results that follow `schemas/output.schema.json`.
Install the required dependency with `pip install jsonschema` before running the Python example.

## `--reviewers` flag

The `--reviewers` flag on `river run` accepts a comma-separated list of role names or the special keyword `auto`.

If an explicit list contains any unknown role name, River Review fails before starting reviewer execution.

### `auto` keyword

When `--reviewers auto` is specified, River Review analyzes the diff content and selects reviewer roles automatically. `bug-hunter` is always included; additional roles are added based on the following signals:

| Signal                                                                                                                                                                                                                                                                                                                                                                          | Role added            |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| config / schema / migration / infra files changed, or risk-escalated files exist                                                                                                                                                                                                                                                                                                | `security-scanner`    |
| test files changed, or 3 or more app files changed                                                                                                                                                                                                                                                                                                                              | `test-gap`            |
| package manifest / lockfile changed (`package.json` / `package-lock.json` / `pnpm-lock.yaml` / `yarn.lock`)                                                                                                                                                                                                                                                                     | `dependency-reviewer` |
| UI / component / styling / template files changed (`.tsx` / `.jsx` / `.css` / `.scss` / `.sass` / `.less` / `.vue` / `.svelte` / `.blade.php` / `.html` / `.twig` / `.erb` / `.hbs` / `.mjml`, extension case-insensitive). Test files do not count. Files classified as docs (under `docs/` / `pages/`, or `.md` / `.mdx`) count only for `.tsx` / `.jsx` / `.vue` / `.svelte` | `frontend-reviewer`   |
| Workflows under `.github/workflows/` changed                                                                                                                                                                                                                                                                                                                                    | `ci-cd-reviewer`      |

If no signals are detected, only `bug-hunter` is used.

The selected roles are reported in the `autoSelectedRoles` field of the JSON output:

```json
{
  "autoSelectedRoles": ["bug-hunter", "security-scanner"]
}
```

### Large-diff chunking and finding deduplication

When reviewing with multiple roles (including `auto`), large diffs are automatically split into chunks and run in parallel as role × chunk. Findings from each run are deduplicated across chunks and roles before final IDs are assigned (implemented in `src/lib/reviewer-orchestrator.mjs` as `splitDiffIntoChunks` / `deduplicateFindings`), so duplicate findings on the same location are collapsed into one.

### Progress output and per-role timeout

Parallel role execution prints one line per role start, completion, and failure to **stderr**. The deliverable goes to stdout, so progress lines never corrupt the JSON / YAML / Markdown artifact.

```text
Reviewer bug-hunter: start
Reviewer security-scanner: start
Reviewer bug-hunter: done in 6.2s (3 findings)
Reviewer security-scanner: timeout after 120.0s (other chunks/roles continue)
Reviewers: 1/2 roles succeeded, 0 failed, 120.0s total (timed out: security-scanner)
```

The related flag and environment variable:

| Name                     | Kind   | Default                              | Description                                                                                                                                                                            |
| ------------------------ | ------ | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--quiet`                | flag   | `false`                              | Suppresses the role progress lines above only. It does not affect the other logs `river run` writes (the run header, `Run saved:`, and so on)                                          |
| `RIVER_REVIEWER_TIMEOUT` | env    | unset                                | Per-role budget in milliseconds. Only integers in `1`–`3600000` are accepted; out-of-range or non-integer values are ignored with a warning. Wins over `review.orchestrator.timeoutMs` |
| `review.orchestrator.*`  | config | `timeoutMs` unset / `progress: true` | The equivalent settings in `.river-review.json`. See [Config / Schema Overview](./config-schema.md)                                                                                    |

The per-role timeout is disabled (unlimited) by default. **Leaving it unset does not change how long a run waits** — only observability improves; cutting a role off happens solely when a limit is configured.

The timeout is fail-soft: the role that hits the limit is recorded as a failed role and the run continues with the other roles' findings — the whole run is never aborted. **When no role at all succeeds the run counts as "review not executed"**, so the gate never returns GO (`decision` becomes `human-review-required` and `--gate` exits non-zero).

A cutoff is observable from:

| Surface                                   | Where it appears                                                                                                |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `--output json`                           | top-level `timedOutRoles` (names of the roles cut off; the key is absent when none were)                        |
| run record (`--save` / automatic CI save) | `reviewDebug.timeoutMs` / `reviewDebug.timedOutRoles` / `reviewDebug.durationMs`                                |
| library callers                           | `reviewerResults[].timedOut` / `reviewerResults[].durationMs`, plus the same `debug.*` fields as the run record |

`--output yaml` and `--output html` do not carry the cutoff information. Use the JSON output for machine-readable decisions.

> **Note**: the timeout only bounds the orchestration-layer wait; it does not cancel the in-flight LLM call. The abandoned request keeps running until the budget in `src/lib/llm-pipeline.mjs` is exhausted (15 s per attempt plus bounded retries — roughly 45 s), so the process stays alive for that long after the `timeout` line is printed. True cancellation requires threading an `AbortSignal` through `generateReview()` and is out of scope for this change.

## `--plan-feedback` flags {#plan-feedback}

These flags add PlanGate's answers to review questions (review-only JSON) to the `river run --output html` report as a display-only section. The answers are not approval. Findings, the gate, the verdict, and coverage do not change. The contract and trust boundary are described in `docs/review/interactive-plan-feedback.md`.

```sh
river run . --dry-run --output html \
  --plan-feedback /local/downloads/TASK-0001-review-feedback.json \
  --plan-feedback-workdir /local/project/docs/working/TASK-0001 \
  --plan-feedback-task TASK-0001 > review.html
```

| Flag                            | Value                                                                     |
| ------------------------------- | ------------------------------------------------------------------------- |
| `--plan-feedback <file>`        | The review-only answer JSON exported by PlanGate                          |
| `--plan-feedback-workdir <dir>` | The PlanGate task directory holding `plan.md` and `review-questions.json` |
| `--plan-feedback-task <TASK>`   | The task ID: `TASK-` followed by four digits (for example `TASK-0001`)    |

### Acceptance rules

- All three flags must be supplied together (any missing one is a usage error)
- Accepted only by `river run` with `--output html` (`--output json` or `doctor` is a usage error)
- Cannot be combined with `--estimate`, because an estimate never builds the HTML report (#2626)

### Input validation

Before the review starts, input that fails any of these checks is rejected (`src/lib/plan-feedback-projection.mjs`).

- The workdir is a real directory (symlinks are rejected)
- `plan.md`, `review-questions.json`, and the answer JSON are regular files (symlinks are rejected)
- Size caps: 10 MiB for `plan.md`, 128 KiB for `review-questions.json`, 512 KiB for the answer JSON
- JSON is decoded as strict UTF-8 and duplicate keys are rejected
- `review-questions.json` has `version: 1` and 1 to 50 questions
- The answer JSON's `taskId` matches `--plan-feedback-task`, with `feedback_only: true` and `approval_granted: false`
- The SHA-256 digests of `plan.md` and `review-questions.json` recorded in the answer JSON match the files in the workdir (a mismatch is `STALE`)
- Answers map one-to-one to questions, and each status is `answered`, `deferred`, or `unanswered`

### Exit codes

| Code | Condition                                                                                                                                            |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `1`  | The flags break an acceptance rule (usage error). The reason and a usage hint go to stderr and nothing goes to stdout                                |
| `2`  | Input validation failed (missing file, symlink, oversize, `STALE`, and so on). Prints `Error: invalid source-matched plan feedback: ...` and no HTML |

Once validation passes, exit codes are the same as `river run` without these flags.

## `--qa-evidence` flags (Beta) {#qa-evidence}

These flags take evidence of QA the consumer ran themselves (JSON in the `schemas/qa-evidence.schema.json` format), audit it with the deterministic validator (`auditQaEvidence` in `src/lib/qa-evidence.mjs`), and write the audit result to a file. ADR-017 sets the policy and `docs/development/qa-evidence-contract.md` is the source of truth for each field. The flags and the evidence format are Beta and may change in minor versions. The format of the `--qa-audit-output` file is Experimental and may change without notice.

```sh
river run . --output json \
  --qa-evidence ./qa-evidence.json \
  --qa-artifacts ./ci-artifacts \
  --qa-audit-output ./qa-audit.json > review.json
```

| Flag                       | Value                                                                                                                   |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `--qa-evidence <file>`     | The QA evidence JSON                                                                                                    |
| `--qa-artifacts <dir>`     | The directory that `artifacts.refs[].root: artifacts` in the evidence refers to. Without it, those refs stay unresolved |
| `--qa-audit-output <file>` | Where the audit result JSON is written. The file is created; an existing file is never overwritten                      |

All three paths are resolved against the working directory the CLI was started in (cwd), not against the target repository path (`river run <path>`).

### Acceptance rules

- Only `river run` accepts them (a usage error on every other surface)
- Pass `--qa-evidence` and `--qa-audit-output` together. `--qa-artifacts` is accepted only with `--qa-evidence`
- They cannot be combined with `--estimate` (the same rule as `--plan-feedback`, #2626)
- `--qa-audit-output` must name a path that does not exist yet. An existing path (a symlink included), the `--qa-evidence` file itself, a path under `--qa-artifacts`, and a path whose parent directory is missing are refused

### Behavior

- A run without the three QA flags behaves as before
- Neither the audit result nor the findings of skills that read `qaEvidence` are an input to the review issues, the score, the verdict, the gate, or the exit code (ADR-017 D2)
- When the evidence file cannot be read or `--qa-audit-output` fails the up-front check, the run stops with exit 1 before HEAD is observed and before the review (fail-fast)
- When the actual write fails after that check (permissions, disk space, or a path created after the check), the run also exits 1 before the review, but possibly after HEAD is observed
- The audit result is not added to the `--output` artifact; it goes only to the `--qa-audit-output` file. The `--output json` artifact follows `schemas/output.schema.json`, which allows no undeclared fields
- HEAD for comparison is `git rev-parse HEAD`. `dirty` and the list of changed files come from tracked files only (equivalent to `git status --porcelain --untracked-files=no`), so untracked files do not make the tree `dirty`. The review's own judgment is unchanged
- No AC population is passed and independence stays `unknown`, so in the first version no AC is verified
- The `qaEvidence` input context becomes available only when the audit accepts the evidence (`accepted: true`). When the plan selects a skill that declares `qaEvidence` in its `inputContext` (such as `qa-evidence-consistency`), the review prompt receives the evidence itself: the redacted copy held in the audit result (restricted artifacts without their paths) and the rest of the audit result, nothing the `--qa-audit-output` file does not hold. A run whose plan selects no such skill keeps its prompt unchanged
- Strings in the evidence are always redacted. The `security.redact` settings that redact less (`enabled: false`, `allowlist`, `categories.highEntropy: false`, and an `entropyThreshold` above the default 4.5) do not apply to QA evidence: the setting is read from the reviewed working tree, so the change itself must not be able to turn redaction off or weaken it. An `entropyThreshold` below 4.5 applies
- A finding whose target starts with `QA-EVIDENCE` (`QA-EVIDENCE:<AC id>:0` / `QA-EVIDENCE:0`) is removed from the review issues and never reaches the Finding Critic, the score, or the gate. It is written to the `skillFindings` field of the `--qa-audit-output` file instead. Besides the diff, its evidence may cite the public artifact paths of the evidence passed to the review
- `skillFindings` is an array whose entries hold `target` (the AC id, or `null` for the evidence as a whole), `severity`, `confidence`, `title`, `message`, `evidence`, and `suggestion`. Only redacted strings are written
- The audit file is created before the review (an existing path is never overwritten) and replaced after the review by one that adds `skillFindings`. Both writes finish a temporary file in the same directory before it is moved to the output path, so the output path never holds a partial JSON. The replacement happens only while the path still names the file the run created; a path swapped for another file is a failure. `skillFindings` is written only when the evidence was passed to a skill that reads `qaEvidence` and every LLM call of the review completed. Besides a run that never called the LLM, a single transport, response, or parse failure or timeout (including one that hits only some `--reviewers` roles) leaves it out. A missing field means no skill finished reading the evidence; `skillFindings: []` means the read finished with no finding. If the replacement fails, the audit written before the review stays and the run stops with exit 1 without printing the review result
- Rejected evidence (`accepted: false`) and a run without the three QA flags leave `qaEvidence` unavailable. `--context qaEvidence` is removed with a warning, and `qaEvidence` in the `RIVER_AVAILABLE_CONTEXTS` environment variable is ignored
- In the first version, artifacts are read only on macOS 11 or later. On other operating systems, the artifact references in the evidence stay unresolved
- The GitHub Action does not pass these flags yet; only `river run` accepts the three QA flags
- `river review exec --plan <file>` stops with exit 1 before the replay when the saved plan selects a skill whose `inputContext` requires `qaEvidence`, since a replay has no audited evidence to pass to the skill. It stops the same way when a selected id has no metadata while some skill file failed to load, since its `inputContext` cannot be checked. The selected skills are read by the replay's own rule, and a malformed plan still exits 3. The `--dry-run` echo is not affected
- The audit result is written even when there are no changes (`No changes to review`)
- Evidence that is not JSON or exceeds the 1 MiB limit is recorded as rejected in the audit result, without changing the exit code
- When the audit rejects the evidence as a whole (`accepted: false`), the audit result is still written, the review continues, and the exit code is the same as without QA

### QA entries (`--entry`, Beta) {#qa-entry}

With a QA entry (`review-qa-only` / `review-qa`) in `--entry`, the run executes that QA Flow in observe mode once the audit is written and prints the result of its QA completion check (`evaluate-completion`) to stderr (ADR-017 D6). This path belongs to `river run`, which runs from the CLI and also from the installed plugin through its bundled launcher ([Audit QA evidence from the plugin](../guides/plugin/qa-evidence.en.md)). The GitHub Action runs `river run` but does not pass the QA inputs (`--qa-evidence` / `--qa-audit-output` / `--entry`), so it cannot use it (setting the Action's `entry` input runs `river review plan --plan-only` instead).

```sh
river run . --output json \
  --qa-evidence ./qa-evidence.json \
  --qa-audit-output ./qa-audit.json \
  --entry review-qa \
  --artifact tasks=./tasks.md \
  --qa-completion-output ./qa-completion.json > review.json
```

| Flag                            | Value                                                                                                                                       |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `--entry <name>`                | A QA entry. `river run` accepts only `review-qa-only` and `review-qa`                                                                       |
| `--artifact tasks=<file>`       | The Flow's required `tasks` input (the task record), resolved against the `river run` target path. Not supplied unless it is a regular file |
| `--qa-completion-output <file>` | Where the completion assessment JSON is written. Created only when an assessment is made. The file format is Experimental                   |

- `--entry` is accepted only with `--qa-evidence` and `--qa-audit-output`. Any other entry is a usage error that points to `river review exec --entry`
- `--qa-completion-output` is accepted only with `--entry` and must name a path that does not exist yet. An existing path (a symlink included), the `--qa-evidence` file, the `--qa-audit-output` file (a path that differs from it only in case included), a path under `--qa-artifacts`, a path whose parent directory is missing, and a path whose parent is a regular file (reported as the original `ENOTDIR`) are refused with exit 1 before the audit and the review. The same check runs again right before the write; if it fails, nothing is written and stderr says why
- With Review + QA (`review-qa`), the review, the `--output` output, the audit file, and the exit code are the same as the run without `--entry`. A failure to run the QA Flow or to write its output is reported on stderr and never changes the exit code
- QA Only (`review-qa-only`) has no code review: it selects no skill and reviews nothing. stdout stays empty, stderr says `Review skipped: review-qa-only runs no code review (QA Only).`, and the exit code is 0 (the audit is still written). Combining it with `--fail-on`, `--estimate`, `--max-cost`, `--skill-set` or `--output json`, which only a review reads, is a usage error (exit 1)
- The Flow receives only inputs the run can vouch for: `qa-evidence` is the `--qa-evidence` path, `tasks` comes from `--artifact tasks=<file>`, and `diff` is the reviewed files when the Flow declares it
- The completion capability goes only to the QA Flows (`qa-only-review` / `qa-review`), never to a review-only Flow
- The task-scope completion-judge parts come from the GFM task lines (`- [ ]` / `- [x]`) of the task record (format: `docs/development/qa-evidence-contract.md` §8.3.2). Every checked task is recorded as an unsupported completion claim (`UNSUPPORTED_COMPLETION_CLAIM`), so the task record alone never yields `COMPLETE`. The CLI path does not determine the AC population, so the state is `UNVERIFIED`. Task text goes through the same redaction as the evidence strings before it is output, so a `ref` in `unsupportedClaims` can differ from the line in the file (`<REDACTED:…>`, or a number such as `(2)` that keeps references unique)
- When an assessment is made, the run prints `QA completion (<entry>): <state> (scope task; <reasonCodes>)` and writes it to `--qa-completion-output`. Otherwise it prints `QA completion (<entry>): assessment not generated: <reason>` and writes nothing; reasons include a Flow stopped for lack of `tasks`, a task record with no task line, and two checked tasks sharing a reference
- As guidance, stderr also carries a `PASS:` line when the accepted evidence has a `PASS` AC, and a `QA tasks:` line when the tasks file has AC ids the evidence lacks. The `PASS:` line is part of the audit summary, so it appears without `--entry` too. Neither changes the assessment, the AC population, or the exit code. The `QA tasks:` line reads only the task lines (`- [ ]` / `- [x]`) of the tasks file and compares only ids with a prefix the evidence uses (`AC-7.a` is read as `AC-7` with an extension). The absence of this line does not prove that nothing is missing (see "Guidance lines" in the QA evidence guide for the details)
- The QA Flow also runs when there are no changes, when PR labels skip the review, and when `--max-cost` aborts it. It does not run when the run stops with exit 1 before the audit is written

### Exit codes

| Code | Condition                                                                                                                                                                                                                                                                            |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `1`  | The flags break an acceptance rule (usage error), the `--qa-evidence` file cannot be read, `--qa-audit-output` or `--qa-completion-output` is refused, or `--qa-audit-output` cannot be written. Each stops before the review (only a write failure may come after HEAD is observed) |

## Commands

- Agents: `npm run agents:validate` (or `node scripts/validate-agents.mjs`)
- Skills: `npm run skills:validate` (or `node scripts/validate-skills.mjs`)
- Structured output (Python): `python scripts/rr_runner.py --input tests/fixtures/structured-output/sample_llm_response.json`

## Exit codes {#exit-codes}

### `river run` / `src/cli.mjs`

| Code | Meaning                                                                                                                                                                                            |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `0`  | Success                                                                                                                                                                                            |
| `1`  | Runtime error, schema error, or argument error (including an unknown command and a missing or invalid option value), a finding at or above the `--fail-on` threshold, or an `--gate` NO_GO verdict |
| `2`  | A finding at or above the `--warn-on` threshold and below the `--fail-on` threshold, or [`--plan-feedback`](#plan-feedback) input validation failed                                                |
| `3`  | An `--gate` ESCALATE verdict, a configuration error raised by the `review` handler, or an unimplemented `review` subcommand                                                                        |

On `river run` and `river review`, findings and the gate verdict make the exit code non-zero only when `--fail-on`, `--warn-on`, or `--gate` is given. Without any of them, the exit code is `0` even when there are findings.

- `--fail-on` and `--warn-on` each work on their own; the one you omit uses its default threshold (`critical` for `--fail-on`, `major` for `--warn-on`). For example, `--warn-on minor` alone still exits 1 when there is a critical finding
- `--gate` maps the gate verdict to the exit code: GO / GO_WITH_OBSERVATION is `0`, NO_GO and a missing verdict are `1`, and ESCALATE is `3`. For example, a `--dry-run` run with no findings is NO_GO (`NOT_EXECUTED`), so it exits 1
- When `--gate` is combined with `--fail-on` / `--warn-on`, the stricter result wins in the order `3` > `1` > `2` > `0` (not by numeric value)
- `--advisory-only` turns the exit code from `--fail-on` / `--warn-on` into `0`. Combining it with `--gate` is contradictory and exits 1

The exit code for argument errors (usage errors) was unified to exit 1 plus a stderr summary in #1709. Unknown commands and missing or invalid option values were unified in Slice 2. Unknown options, surplus positionals, and the value-missing paths that remained (for example `--from` / `--cases`) were unified in Slice 3. Printing the full help to stdout and exiting 0 is kept only for an explicit `--help` and for invocation with no arguments.

A missing or unknown `river review` subcommand also moved to exit 1 in #1755. Exit 3 now remains for three families of cases, none of which is about how the arguments were written:

- An `--gate` ESCALATE verdict
- A configuration error detected by the `review` handler (such as `--output html`)
- An unimplemented `review` path (`river review verify`, and `river review plan` without `--plan-only`, return exit 3 as "not implemented in Phase 3")

Thanks to this unification, an option-name typo, a surplus positional, and a missing value are all detectable as exit 1 in `$?`. The **validity of the value** is checked in the parse layer for the following options.

- Enumerated values: `--phase` / `--severity` / `--planner` / `--depth` / `--output` / `--format` / `--fail-on` / `--warn-on` / `--source` / `--fingerprint-algo`
- Numeric values: `--pr` / `--threshold` / `--min` / `--max-cost`
- Dates: `--expires` / `--month`

No data write (adding a feedback or suppression entry, for instance) ever happens ahead of a usage error.

#### `--base` acceptance scope and migration {#base-acceptance-scope}

`--base <ref>` is accepted only by the five surfaces that actually read a diff (#2065). Passing it anywhere else is a parse-layer usage error and exits 1.

- `river run`
- `river skills` (the form without a subcommand)
- `river review plan` / `river review exec` / `river review route`

Every other surface (`doctor`, `runs`, `eval`, `feedback`, `suppression`, the `skills` subcommands, `review verify`, and so on) rejects the flag even when the value is a ref the repository can resolve. The rejection happens before resolution is attempted, so the reason is that the surface does not review a diff — not that the ref is invalid. On `review` / `evolve` / `skills`, writing the subcommand before or after the option makes no difference to the decision (#2081). `runs` / `feedback` / `suppression` do not resolve a trailing subcommand, so write the subcommand before the options there.

The value itself is validated in the handler layer rather than the parse layer, and the five accepting surfaces share a single resolution path: the value is trimmed first, then checked with `git rev-parse` (#2051 / #2057).

- A blank value and a ref the repository cannot resolve are usage errors, exit 1
- A ref whose merge base turns out to be HEAD itself is not fatal; it is announced as a warning on stderr. The wording distinguishes a ref that shares no history with HEAD from one that is ahead of HEAD (#2067). Ref resolution and merge-base lookup walk the same candidate order (`origin/<ref>` then `<ref>`) with different predicates, so they can land on different candidates; the wording is then chosen by the candidate the merge base came from (#2071). `--base HEAD`, where the ref and the merge base are the same commit, is excluded and warns about nothing
- What an omitted `--base` falls back to differs per surface. `river run` and `river skills` use the auto-detected default branch, which this check does not apply to. `river review plan` runs no git at all, and the `diff` artifact is then the only source of the diff (see the [CLI review plan spec](./cli-review-plan-spec.en.md))

`river skills` used to accept `--base` and never read it, always reviewing the diff against the auto-detected default branch (#2051). Now that the value is read, a caller that passes `--base` sees a different set of reviewed files and findings; drop the flag to keep the previous range. `river run` did read the value but never checked that it resolved, silently falling back to HEAD (#2057), so a typo that used to exit 0 now exits 1.

The surfaces that do not read `--base` used to accept the flag and throw the value away (#2065). Calls that passed it to the following surfaces change their exit code.

- From exit 0 to exit 1: `doctor`, `runs` (no subcommand — the form that runs as `runs list`), `runs list`, `runs summary`, `runs digest`, `eval`, `feedback add`, `suppression add`, `skills list`, `skills resolve`, `skills export`, `skills import`
- From exit 3 to exit 1: `review verify` (its old exit 3 was the unimplemented `#802 Phase 3` path, not a result of processing `--base`)
- `runs diff` no longer accepts it either. A call whose two runs both exist moves from exit 0 to exit 1; a call that cannot find a run already exited 1, so its exit code does not move

Word order does not matter on a surface that has no subcommand: `doctor --base main .` is rejected exactly like `doctor . --base main`, and repeating `--base` behaves like passing it once. An **unknown subcommand word skips this check entirely**, though: `river runs nosuch --base main` still answers `Unknown runs subcommand: nosuch`, and `river feedback --base main` still answers ``only `river feedback add` is supported`` — the CLI does not rule on `--base` for a surface that does not exist.

Among the surfaces that have subcommands, `review` / `evolve` / `skills` resolve a trailing subcommand, so `river skills --base main import` is the same usage error as `river skills import --base main` (#2081; see "The target path may be written either before or after the options" below). Up to v1.99.3, `skills` read the trailing `import` as the target path and slipped past the check; when an `import/` directory existed the review ran and exited 0. Dropping the flag from this form does not reproduce the previous result, because `skills import` then runs as the subcommand. The same applies without `--base`: `river skills --output json import` used to review `import/` and now runs the import subcommand, exiting 0 either way, so there is no flag to drop. To keep reviewing `import/`, write `river skills ./import`. On `runs` / `feedback` / `suppression` the trailing token becomes an `unexpected argument`, so the exit code stays 1.

None of these surfaces ever read the value, so **dropping the flag from the call reproduces the previous result exactly**. Leaving the flag in place means the surface no longer runs at all: the call fails as a usage error. The rejection message says so itself: it ends with `Drop --base to get the previous behavior.` (#2076). Usage-error exit codes are outside the Stable Contract in [Stable Interfaces](./stable-interfaces.en.md), which is the policy this change follows.

#### `--entry` acceptance scope (Internal) {#entry-acceptance-scope}

`river review plan --entry <name>` pins the emitted Review Artifact to a review Flow entry (#2054 PR-3). `<name>` is a key of `entries` in `flows/entry-map.json` (`review-plan` / `review-task` / `review-final` / `review-replan` / `review-research` / `review-requirements` / `review-design` / `review-technical` / `review-qa-only` / `review-qa`; the last two, QA Only and Review + QA, are Beta; on `review plan` / `review exec` they too record the pin only and the skills are selected as without `--entry`, while `river run --qa-evidence … --entry` runs the QA completion check, see [QA entries](#qa-entry)). When given, two fields are **appended** to the artifact:

- `flow`: `{ entry, id, version, sha256 }`; `sha256` is the hash of the Flow document's canonical JSON, computed by `deriveFlowPin` in `src/lib/execution-manifest.mjs`
- `evidenceRequirements`: the sorted names of the inputs that Flow declares `required: true`

The two fields appear in JSON output only (`--output json` / `--format json`); markdown output does not carry them. For a QA entry, however, the markdown summary adds a "QA Flow (Beta)" section saying that the pin is recorded only, with no completion check, and that only the CLI command `river run --qa-evidence … --entry` runs that check, not the GitHub Action. The pin is the hash of the document that was read, and no check is made that it matches the document shipped under `flows/`. Without `--entry` the output is exactly what it was before the flag existed. Skill selection, `decision` and `gate` never read `--entry`, so the presence of a pin changes no judgment (ADR-009 D3, RA-1..RA-4). The flag, the two fields and the `steps[]` described below are **Internal** and are not part of the Stable Contract in [Stable Interfaces](./stable-interfaces.en.md).

`review plan` and `review exec` accept it; `river run` accepts only a QA entry ([QA entries](#qa-entry)). `review exec --entry <name>` (Epic #2011 AC7 P2, Internal) appends, after the two fields above, `steps[]`: the result of running the pinned Flow through `src/lib/flow-runner.mjs`. Each element is the runner's step record verbatim (`{ index, id, kind, parallel, parallelRun, outcome, reason?, result? }`), where `index` is the position in the Flow document's `steps`, `kind` is `primitive` / `reviewer`, and `outcome` is drawn from the closed set `executed` / `skipped` / `degraded` / `stopped` / `not-implemented`. P2 wires no capability, so the array is a record only and every outcome is one of `not-implemented` / `skipped` / `stopped`. The inputs handed to the runner are only what the artifact itself proves: `diff` when `context.changedFiles` exists, plus any resolved artifact whose ID equals a Flow input name and that exists. **`--debug` only exposes the resolver result as `debug.resolvedArtifacts`; it is not a prerequisite for input resolution** (#2011 AC7 P3-1). `plan` resolves from its default filename. `tests` is bound by default to the first of `junit` / `coverage` / `test-cases` that resolves. **Required inputs (`tasks` / `requirements` / `baseline` / `design`) carry no default binding**: a `todo.md` that merely sits in the working tree must not declare that the task and its acceptance statement were supplied. Those are given explicitly, as in `--artifact tasks=todo.md`, and an explicit artifact always wins over a default. A Flow whose required inputs cannot be supplied still yields one record per Flow step, every one of them `stopped` (observe mode). `steps[]` never feeds `gate` / `decision` / `findings` (RA-1). `review plan --entry`, `exec --dry-run --entry` and `exec --plan <file> --entry` (replay) pin only and carry no `steps[]`. Passing the flag to any other surface, such as `doctor --entry x`, is a parse-layer usage error and exits 1 through the same command-scoped allowlist as `--base` (#2065). An unknown entry name exits 1 listing the accepted names; a missing value exits 1 as well. Every one of those rejected forms exited 1 as `unknown option --entry` before the flag was introduced, so no exit code has moved.

The Flow documents are read by `src/lib/flow-loader.mjs` only. The default location is the `flows/` directory shipped with the package, and the `RIVER_FLOWS_DIR` environment variable overrides it (the means for an npm-installed CLI that keeps `flows/` elsewhere). The GitHub Action dist bundles `flows/` and the three schemas (`flow-entry-map` / `flow` / `review-intent`) next to the bundle, and the loader reads that bundled copy first (#2054 PR-5, #2105 (b)), so `--entry` works in the dist too; the Action exposes it as the `entry` input ([Stable Interfaces](./stable-interfaces.en.md)). `RIVER_FLOWS_DIR` replaces `flows/` only: the schemas are always the bundled ones and cannot be overridden, so watch for version drift between an external `flows/` and the bundled schemas. When the directory cannot be found the command stops with `Error: flows directory not found` and exit 1; it never emits an artifact without the pin silently.

`--expires` accepts only the RFC 3339 `YYYY-MM-DD` form and the date-time form. A date-only input is read as UTC midnight and normalized to a date-time when stored, because `expiresAt` in `schemas/suppression-context.schema.json` is declared `format: date-time`.

Value validation does not reach every option, though. The following three paths still exit 0, so `$?` alone does not catch them.

- Passing a non-existent path to `--baseline` (the regression comparison is silently skipped)
- Passing unknown vocabulary to `--context` / `--dependency`
- Running `river --base main` with no command at all, or alongside `-h` / `--help` (both only print help and run no review, so they are deliberately outside the command-scoped allowlist)

The `RIVER_PHASE` environment variable now goes through the same vocabulary and the same case-insensitive validation as `--phase` (#1759 C2). An invalid value prints the same shape of error, `Error: RIVER_PHASE must be one of: ...`, to stderr and exits 1. Unset or empty still falls back to the default `midstream`.

Option values are passed **separated by a space**. The `=`-joined form such as `--output=json` is not accepted and exits 1 as an unknown option (`--run-id=<id>` is the one legacy exception). A value that contains `=` **inside** it, as in `--artifact plan=./plan.md`, is valid.

The target path may be written either before or after the options on these surfaces only:

- `run` / `doctor`
- `skills` (the form without a subcommand)
- `review` (`plan` / `exec` / `verify` / `route`)
- `evolve aggregate` (`evolve replay` is out of scope because it takes its input from `--spec`)

Within that range, `river run . --dry-run` and `river run --dry-run .` mean the same thing. Only one non-option token is read as the target path; a second one is a surplus positional and exits 1.

The `review` subcommands (`plan` / `exec` / `verify` / `route`) may likewise be written before or after the options: `river review plan --plan-only` and `river review --plan-only plan` are equivalent. Forgetting the subcommand, or passing a token outside the vocabulary, exits 1.

The `evolve` subcommands (`aggregate` / `replay`) may likewise be written before or after the options (#1759 B1), and so may the `skills` subcommands (`import` / `export` / `list` / `resolve`) (#2081). A trailing token that matches the vocabulary is always resolved as the subcommand, so to review a directory that shares a subcommand's name, write it with a `./` prefix: `river skills ./import`. Those three surfaces are the only ones whose subcommand word order is free: `runs` / `feedback` / `suppression` do not resolve a trailing subcommand, so write the subcommand before the options there.

Under `review` the subcommand word does not count toward the positional budget above. `river review --plan-only plan ./sub` is accepted as one subcommand plus one path; the surplus positional starts at the third non-option token.

The POSIX `--` terminator works as well. A token placed after `--` is read as a path rather than as an option or a subcommand name. Here too only the first one is taken, and a second exits 1 as a surplus positional. `river run -- .` means the same as `river run .`. `river run -- --dry-run` is treated as specifying a path named `--dry-run`, so the `--dry-run` flag does not take effect.

A token after `--` must be an existing path; if it does not exist, the command exits 1. This prevents a typo such as `river evolve aggregate -- ./typo` from exiting 0 as "a successful aggregation over zero records". A bare `--` with no token after it is accepted as a no-op on every command surface.

Other surfaces (`skills list` / `runs list` / `promote list` / `eval` and so on) do not take a trailing path and exit 1 with a surplus positional. Subcommands that take several non-option tokens by design — `runs diff <id1> <id2> [<id3>...]`, `promote approve <id>`, or `promote attach-replay <id>` — are handled separately.

`river promote attach-replay <id>` reads a saved paired replay artifact from `--input <paired-replay.json>` and appends it to the matching promotion candidate's `context.experimentHistory[]` as PRE-adoption experiment evidence. `--approver <name>` and `--reason <text>` are required. Reattaching the same `manifestHash` is a no-op. The command does not change `promotionStatus`, approval, or post-adoption effectiveness, and it exits 1 unless the candidate is still in `candidate` or `pending` state.

### `river review` / `river eval` (`runners/cli`)

The commands in `runners/cli` currently collapse every error into code `1`. Code `3` never occurs.

| Code | Meaning                                                         |
| ---- | --------------------------------------------------------------- |
| `0`  | Success                                                         |
| `1`  | Every abnormal termination, including runtime and schema errors |

### Validation script (Python)

- `0`: validation completed successfully.
- `1`: schema checks didn't pass or a schema error occurred.

## Examples

```bash
# Validate all agents
npm run agents:validate

# Validate all skills
npm run skills:validate

# Build structured review output (writes to artifacts/river-review-output.json)
python scripts/rr_runner.py --input tests/fixtures/structured-output/sample_llm_response.json
```
