---
title: Loop Convergence Contract (stop conditions for the self-fix loop)
---

River Review acts as the **review stage** in a generate → review → revise loop. River Review only returns judgment materials (`decision` / `summary.issueCountBySeverity` / `oscillated` / `suggestedLoopSignal` / exit code); iteration, stopping, and escalation are the **caller's responsibility** (the invoking agent or workflow). See [#976 boundary — docs/ai/generate-review-revise-loop.md](https://github.com/s977043/river-review/blob/main/docs/ai/generate-review-revise-loop.md).

This document defines the stop / convergence / divergence-guard contract that callers need to implement loop control, in one page.

## `suggestedLoopSignal` — 3-layer design

River Review emits a `suggestedLoopSignal` field on each artifact and on `runs diff --output json` output to make loop decisions machine-readable without requiring callers to implement the derivation logic themselves. The design is intentionally layered:

**Layer 1** — Single `river run` artifact (`suggestedLoopSignal` top-level field):

| Value             | Meaning                                                                                                    |
| ----------------- | ---------------------------------------------------------------------------------------------------------- |
| `NO_SIGNAL`       | Loop action cannot be determined (decision absent or `human-review-recommended` with no blocking findings) |
| `REVISE_REQUIRED` | Blocking findings (`critical` or `major`) are present — agent should revise and re-run                     |
| `CONVERGED`       | No blocking findings and decision is auto-approve equivalent — agent may stop the loop                     |
| `ESCALATE_HUMAN`  | `decision === 'human-review-required'` — agent must hand off to a human                                    |

Derivation order: ESCALATE_HUMAN → REVISE_REQUIRED → CONVERGED → NO_SIGNAL. Deterministic; no AI call.

**Layer 2** — `river runs diff --output json` (3+ runs): adds `STOP_OSCILLATED` when `oscillated` is non-empty. Oscillation takes priority over all Layer 1 values.

Layer 2 additionally qualifies the derived value by the latest run's `reviewCoverage` ([Review Coverage](https://github.com/s977043/river-review/blob/main/src/lib/review-coverage.mjs)) as of PR #2335, on both the 2-run and the 3+-run `river runs diff` paths: when that coverage is `partial` or `not_executed`, `CONVERGED` is demoted to `NO_SIGNAL`. A run whose review units timed out is indistinguishable from a clean one on the two inputs Layer 1 reads (zero blocking findings plus an auto-approve decision), so returning `CONVERGED` there stops the caller's loop on the strength of a review that never finished. Only `CONVERGED` is demoted; the other values already point away from stopping and accepting. A run record without `reviewCoverage` counts as `unknown` and is not demoted, because a missing observation is not an observation of incompleteness.

Since #2441, `llmNotExecuted: true` on the latest run's saved record triggers the same demotion. It marks a run in which every unit skipped the LLM (missing API key, offline mode, dry-run, or an unsupported provider). Such a run emits no coverage, so the coverage demotion never applies to it, yet it still reads as zero blocking findings plus an auto-approve decision. Without the demotion the caller would stop its loop on a run that never executed a semantic review. As with coverage, only `CONVERGED` is demoted; a `REVISE_REQUIRED` raised by a blocking finding from a deterministic check is returned unchanged. A run record without `llmNotExecuted` (written before #2441, or by a run that reached the LLM) is not demoted. As with coverage, the gate side is opt-in and stops only when `RIVER_GATE_REQUIRE_LLM=1` (described below) is set.

Because of that demotion, a `partial` or `not_executed` run, or a run with `llmNotExecuted: true`, no longer stops the loop through `CONVERGED`. In an environment that never sets an API key, the Layer 2 signal is demoted on every run and never returns to `CONVERGED`, and a loop over runs that keep coming back incomplete never terminates on its own. **Callers must therefore also carry a Layer 3 bound such as `STOP_MAX_ITERATIONS`.**

What the demotion covers is limited to the Layer 2 signal. The `suggestedLoopSignal` in the `river run` artifact (Layer 1) is not demoted. When an artifact carries a `gate` block, the reference agent below treats `gate` as authoritative over the signal, so by default a Layer 1 derived `GO` can still stop a `partial` run (#2337). To stop on the gate path as well, enable `RIVER_GATE_COVERAGE=1` (described below). The asymmetry is deliberate: **the Layer 2 demotion is on by default, while feeding incompleteness into `gate` is opt-in**.

As of PR #2365 the oscillation test itself is also coverage-conditioned. `oscillated` is detected as present → absent → present, but that absence measures one thing only: the fingerprint is not in that run. A run whose reviewer timed out drops the finding, so a single incomplete run between two complete ones was enough to manufacture a false oscillation. An absence is therefore no longer counted as evidence of oscillation when the run that produced it reports `partial` or `not_executed` coverage. An absence on a `complete` or `unknown` run still counts.

The condition withholds the oscillation judgement rather than settling it. For as long as the run that produced the absence is incomplete, that absence is not counted as evidence, so `STOP_OSCILLATED` is unreachable in an environment whose coverage is persistently `partial` or `not_executed`. Granularity matters too: `reviewCoverage` is an observation about a run, not about the review unit that would have reported the finding, so an absence is discounted the same way on a run where only an unrelated unit timed out. A narrower test would need the finding's owning unit, which run records do not carry today. A caller that needs a genuine oscillation escalated reliably should therefore also carry a Layer 3 bound such as `STOP_MAX_ITERATIONS`.

As of Issue #2467, a run whose saved record carries `llmNotExecuted: true` is treated as coverage `not_executed` on both `river runs diff` paths. Such a run has no `reviewCoverage`, so it used to normalize to `unknown` and its empty findings were counted as a real absence. On the path with three or more runs, its absence is no longer counted as evidence of oscillation. When it is the latest run, every `resolved` entry and `summary.currentCoverageStatus` report `not_executed`, and `summary.absenceMayBeUnexecuted` is `true`, on the two-run path and the multi-run path alike. The differ does not re-derive `llmNotExecuted`; it applies this only when the recorded value is `true`. Records without the key, or with `false`, behave as before.

This is a condition on detection rather than a demotion of the signal, because the only coverage `deriveLoopSignalFromRunsDiff` can see is the latest run's. In a present → absent → present window the latest run is one where the finding is present, while the absence that has to be doubted sits in an earlier run — so the latest run's coverage is not the observable that decides whether the oscillation is real. The test lives instead in `review-differ.mjs`, which holds the per-run timeline.

**Layer 3** — Caller-synthesized (River Review deliberately does **not** emit these):

| Value                  | When to synthesize                                             |
| ---------------------- | -------------------------------------------------------------- |
| `STOP_MAX_ITERATIONS`  | `iteration_count >= max_iterations`                            |
| `STOP_POLICY_REQUIRED` | External policy trigger (cost cap, mandatory HITL label, etc.) |

The `suggestedLoopSignal` is **additive and optional** — it does not change `decision` or `verdict`, and is not a GO/NO-GO gate. Absent on older artifacts.

## `gate` — risk-tiered gate signal (Epic #1347 S2)

Above `suggestedLoopSignal` sits `gate`, a machine-readable signal that composes the risk tiers (cliff / hill / field). It is attached to both the `river review` Review Artifact and `river run --output json` (additive / optional). Derivation is a **deterministic pure function** (`src/lib/gate-decision.mjs`); LLM output can only contribute in the escalation direction.

| `gate.decision`       | Tier                                                                   | Expected caller behavior                                                                                                                                                              |
| --------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GO`                  | field                                                                  | Autonomous continuation permitted                                                                                                                                                     |
| `GO_WITH_OBSERVATION` | hill                                                                   | Proceed, with an async review due within `observation.expiresInHours`. **On expiry, stop** and treat changes from `observation.files` as unreviewed (re-review required)              |
| `NO_GO`               | — (emitted as `field`; not a supervision tier, kept for enum totality) | Route to revise (`reasonCode` explains why; e.g. `NOT_EXECUTED` = review did not run, `UNDETERMINED` = verdict indeterminate — review-artifact.schema.json is the authoritative enum) |
| `ESCALATE`            | cliff                                                                  | Stop until a human approves                                                                                                                                                           |

The caller chooses to continue, continue under observation, revise, or stop according to the four values of `gate.decision`; after a revise, it reviews again and receives the next `gate`.

```mermaid
flowchart LR
  R["river review / run"] --> G["gate.decision"]
  G -->|GO| A["Continue autonomously"]
  G -->|GO_WITH_OBSERVATION| O["Proceed with<br/>async review by deadline"]
  G -->|NO_GO| V["revise"]
  G -->|ESCALATE| E["Stop until human approval"]
  V -->|re-review| R
  classDef focal stroke-width:3px
  class G focal
```

- **Fail-safe**: indeterminate or unknown inputs always map to `NO_GO`, never to the `GO` family
- **Bootstrap cliff**: a diff touching `.river/**` (risk map and other gate config) escalates unconditionally (`GATE_CONFIG_CHANGED`) — changes that could unguard the gate itself, including deleting the risk map, always pass through human approval
- **Trust boundary**: the risk map, config, and plan text live inside the reviewed repository and are writable by the agent under review. A gate block is trustworthy **only when derived outside that agent's write authority** (host / CI checkout). Protecting `.river/**` via CODEOWNERS / branch protection is recommended
- **Replay check (integrity verification)**: since derivation is pure, callers can re-feed `gate.inputs` into `deriveGateDecision` and compare decisions (`inputsHash` is a lightweight summary for S3 regression comparison, not a tamper-proof control). `inputs.riskMapDigest` is computed as "YAML load → `JSON.stringify` → sha256 first 16 hex"
- **Circuit breaker**: `gate.configSnapshot.maxConsecutiveAutoGo` is advisory. Counting consecutive auto-GOs and enforcing checkpoints is the caller's job, and **when the caller has its own limit, the stricter value (min) wins**
- The reference enforcement implementation lives in `examples/loop-reference-agent/`; conformance fixtures (`tests/fixtures/gate-conformance/`) let external callers verify their enforcement behavior
- **Carrying incompleteness into the gate is opt-in (#2320 / #2337)**: whether the fact "the review ran but never saw its subject" reaches the gate is the host's choice. Both are OFF by default, and the default gate output is unchanged bit for bit
  - `RIVER_GATE_STAGING_UNRUNNABLE=1`: a deterministic-gate run whose subject files never reached the sandbox is treated as `deterministicUnrunnable` and lands on `ESCALATE` (`DETERMINISTIC_UNRUNNABLE`). A checker handed an empty sandbox exits 0 on its own, so that exit code is not a verdict about the change. It never folds into `strictBlock`
  - `RIVER_GATE_COVERAGE=1`: a run whose `reviewCoverage.status` is `partial` or `not_executed` lands on `NO_GO` (`COVERAGE_INCOMPLETE`). This is an **independent gate input**, not a `suggestedLoopSignal` downgrade; a coverage gap must stop uniformly rather than depend on the current `decision`. **Today this takes effect on the `river run --gate` path only; on the `review exec` path it remains a no-op until the engine returns `reviewCoverage`**
    - Since #2410, `reviewCoverage` is produced not only by `--reviewers` orchestration but also by the single-reviewer path **when an LLM call was actually attempted**. A valid response (including `NO_ISSUES`) is `complete`; a transport / response-envelope / model-output parse failure becomes a failed required unit and therefore `not_executed`
    - Since #2423, a `--reviewers` role × chunk whose LLM call failed is recorded as `failed` (`reviewer_error`) instead of `completed`, and the aggregate becomes `partial` / `not_executed`
    - Intentional skips such as dry-run, offline mode, or a missing API key still emit no coverage observation. Since #2436 this holds for `--reviewers` too when every unit skipped; in a run that mixes skipped and executed units, a skipped unit counts as `failed`. This keeps "attempted and failed" distinct from "not attempted by policy/configuration"
    - The opt-in therefore requires `RIVER_GATE_COVERAGE=1` + `river run --gate` + an observed incomplete coverage state; `--reviewers` is no longer mandatory. From GitHub Actions, set `gate: true` and `RIVER_GATE_COVERAGE=1`; provide `reviewers` only when multi-reviewer coverage is desired
  - An ABSENT coverage object is never read as incomplete. "No observation" and "observed a gap" are different facts, and only the second one may block a merge
    - "The LLM never ran" is not inferred from absent coverage; it is recorded as a separate observation, `llmNotExecuted`. The Layer 2 loop signal reads that observation by default and demotes `CONVERGED` to `NO_SIGNAL` (#2441). The gate does not read it by default, only when `RIVER_GATE_REQUIRE_LLM=1` below is set
  - `RIVER_GATE_REQUIRE_LLM=1` (#2441): a run in which every unit skipped the LLM lands on `ESCALATE` (`LLM_NOT_EXECUTED`). The skip reasons are a missing API key, offline mode, dry-run, or an unsupported provider. The single-reviewer and `--reviewers` paths use the same predicate, and the fact is also kept in the saved run as `llmNotExecuted: true`
    - A dry-run keeps its existing `NO_GO` (`NOT_EXECUTED`), which takes precedence. `COVERAGE_INCOMPLETE` and `BLOCKING_FINDINGS` are also checked before this rule, which sits ahead of every rule that can emit `GO` / `GO_WITH_OBSERVATION`
    - `gate.inputs.reviewExecuted` does not mean the LLM ran. It is `true` for any run that finished `ok`, was not a dry-run, and did not lose every reviewer role, including a run that skipped the LLM. To tell whether the LLM ran, read the top-level `llmNotExecuted` boolean in `river run --output json` (#2812), which is present whether or not this variable is set
    - Offline mode counts as "the LLM did not run". To reproduce the Auto-approve verdict offline, leave this variable unset
    - Today this takes effect on the `river run --gate` path only; on the `review exec` path it is a no-op
    - From GitHub Actions, set `gate: true` and `RIVER_GATE_REQUIRE_LLM: '1'` in the step's `env`

`gate` is advisory by default. Only a run with `--gate` (`gate: true` on the GitHub Action) maps the decision to the exit code.

## Caller-side replan advice (Issue #2007)

`consensusLevel` is the degree of agreement among multiple reviewers. It is not a stop condition. Do not treat high agreement alone as proof that a finding is correct or resolved.

- The caller tracks the number of review rounds. If fixes are still needed after 3 rounds, it advises replanning.
- The caller can change the threshold. Reaching 3 rounds does not auto-approve or force termination.
- Check duplicate findings for identity and evidence. Suppress reposts that bring no new grounds. Do not hide unresolved critical/major findings.
- Do not read an incomplete `reviewCoverage` as convergence. Combine it with oscillation detection and a maximum iteration cap.
- Give precedence to stronger stop conditions such as human judgment or a cost cap. The authority to stop and approve stays with the existing host.

The pure function in `examples/loop-reference-agent/reference-loop.mjs` returns `replanSuggested`. This is supplementary information attached only on `REVISE`. With the optional `onReplan` callback of `runReferenceLoop`, the caller can replan. It does not change the existing `signal`, `action`, or gate decision.

## Stop (convergence) conditions — composite formula

### Why `decision == "auto-approve"` alone is not a stop condition

`auto-approve` is advice meaning "bypass Human-in-the-Loop". It can be returned even when minor / info findings remain. Using it as the sole stop criterion risks exiting the loop with significant findings still open.

### Recommended stop / continue logic

| Condition                                            | Recommended action                                                                                                                       |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `summary.issueCountBySeverity.critical + .major > 0` | **Continue (revise)**: blocking findings remain; keep fixing                                                                             |
| `critical == 0` and `major == 0`                     | **Converged**: exit the loop and advance to the next stage. Whether to accept minor / info follows the caller's policy (default: accept) |
| `decision == "human-review-required"`                | **Escalate immediately**: hand off to a human reviewer                                                                                   |
| `river runs diff` returns non-empty `oscillated`     | **Escalate immediately**: revising is introducing new problems (oscillation). See "Oscillation detection" below                          |

Pseudo-code for the composite condition:

```text
if decision == "human-review-required":
    escalate_to_human(result)
    stop
if oscillated is non-empty:
    escalate_to_human(result, reason="oscillation")
    stop
if critical + major == 0:
    # converged; handling of minor / info is caller policy
    break  # exit loop
else:
    revise(result.issues)
    continue  # next iteration
```

### Supervision digest and audit records (Epic #1347 S3)

Run records saved with `--save` (automatic on GitHub Actions; opt out with `RIVER_AUTO_SAVE=false`, write target `.river/runs/`) carry `gate` and `decision`, and `river runs digest` aggregates them into the supervisor-facing summary. On GitHub Actions the digest is **appended to the job summary automatically** — a forced display point, because a digest nobody runs is the same as no digest.

- **Runs-store trust boundary**: `.river/runs/` sits inside the reviewed agent's write authority, and runtime tampering is invisible to gate rule 0 (which only inspects diffs). Records are a convenience reference with no tamper evidence; append-only storage, signing, or off-repo persistence is the caller / CI's responsibility
- **Escape candidates are NOT a rate**: the digest lists cases where a GO-family run was followed by a run (overlapping changed files) that produced new blocking findings. Fingerprints drift with LLM phrasing and later diffs introduce their own problems, so **attribution is a human judgment; threshold or automated decisions on this list are forbidden by contract**
- **Override records are always UNVERIFIED**: the optional `override` on a run record (`actor` / `timestamp` / `gateInputsHash` required) is host-attested; River Review does not verify it. The digest force-labels it UNVERIFIED and warns on `gateInputsHash` mismatches
- **The circuit breaker only warns**: when consecutive auto-GO runs exceed `configSnapshot.maxConsecutiveAutoGo`, the digest warns; stopping is the caller's job (S4)

## Divergence guards

Two safety mechanisms when an autonomous loop fails to converge.

- **max iterations (recommended 3–5)**: an upper bound on iteration count. When the limit is reached, escalate to a human and force-stop the loop.
- **loop-until-dry (zero new findings for N consecutive rounds)**: compare the previous and current reviews with `river runs diff`; if `new` findings are zero for N rounds (recommended: 2), treat as converged. When the same findings keep appearing, further revising will not improve the situation — escalate to a human.

```bash
# Save the run, then diff to check for new findings
# The run ID is written to stderr as "Run saved: <id>" — it is not in the stdout JSON
result=$(river run . --base main --output json --save 2>/tmp/rr_stderr.txt)
curr_id=$(sed -n 's/^Run saved: \([^ ]*\).*/\1/p' /tmp/rr_stderr.txt)
river runs diff <prev_run_id> "$curr_id"
# If new[] is empty, count it as 1 round toward loop-until-dry
```

## Oscillation detection

When a finding that was resolved in one iteration reappears in the next, the revise step is introducing another problem (oscillation).

```bash
# Passing 3 or more run IDs includes `oscillated` in the JSON output
river runs diff <id1> <id2> <id3>
```

When `oscillated` is non-empty, the caller escalates immediately. Detection is based on `computeFingerprint` (`src/lib/finding-factory.mjs`, `ruleId + file + message` prefix), so the same finding is tracked even when line numbers shift due to a fix.

## Exit code contract (implementation-accurate)

The table below covers `river run`. The `river review` family uses a separate contract (includes exit 3) and is out of scope for this page.

Review-result exit codes are non-zero only when `--fail-on`, `--warn-on`, or `--gate` is specified. If only one of `--fail-on` / `--warn-on` is given, the other uses its default (`critical` / `major`). `--gate` returns 1 when `gate.decision` is `NO_GO` and 3 when it is `ESCALATE`. **Without any of the three, a successful run always exits 0 regardless of findings.** Usage errors (unknown options, missing values, etc.) and runtime errors exit 1 regardless of these flags (#1709).

In the table below, fail rank and warn rank are the ranks of the `--fail-on` and `--warn-on` values (the default for whichever is omitted). It covers runs without `--gate`.

| Exit code | Condition                                                                 | Description                            |
| --------- | ------------------------------------------------------------------------- | -------------------------------------- |
| `0`       | Neither `--fail-on` nor `--warn-on` specified / `--advisory-only`         | Pass. Always 0 regardless of findings  |
| `0`       | Either specified and max severity reaches neither fail rank nor warn rank | Pass. No finding reached a threshold   |
| `1`       | Either specified and max severity ≥ fail rank                             | Fail. Blocking threshold met           |
| `2`       | Either specified and max severity ≥ warn rank but < fail rank             | Warn. Threshold reached but not a fail |
| `1`       | Invalid input / git diff failure / `--max-cost` exceeded, etc.            | Error exit                             |

Severity rank (low → high): `info`=0 / `minor`=1 / `major`=2 / `critical`=3

> **Recommended CI / agent setup**: explicitly add `--fail-on critical --warn-on major` to enable exit-code-based branching. Without `--fail-on`, `--warn-on`, and `--gate`, findings produce exit 0, so for machine decisions, reading `summary.issueCountBySeverity` directly (see examples below) is more reliable.

## Minimal machine-consumption examples

### Convergence check from JSON output (no flags)

A pattern that reads JSON directly instead of using `--fail-on`.

```bash
#!/usr/bin/env bash
# The run ID is not in the stdout JSON. Retrieve it from the stderr "Run saved: <id>" line.
result=$(river run . --base main --output json --save 2>/tmp/rr_stderr.txt)
run_id=$(sed -n 's/^Run saved: \([^ ]*\).*/\1/p' /tmp/rr_stderr.txt)

critical=$(echo "$result" | jq '.summary.issueCountBySeverity.critical // 0' 2>/dev/null)
major=$(echo "$result" | jq '.summary.issueCountBySeverity.major // 0' 2>/dev/null)
decision=$(echo "$result" | jq -r '.decision // "unknown"' 2>/dev/null)

if [ "$decision" = "human-review-required" ]; then
  echo "ESCALATE: human review required" >&2
  exit 2
fi

if [ $(( ${critical:-0} + ${major:-0} )) -gt 0 ]; then
  echo "REVISE: critical=$critical major=$major" >&2
  exit 1  # caller continues the loop
fi

echo "CONVERGED: proceed to next stage"
```

### Loop example with oscillation detection

```bash
#!/usr/bin/env bash
# Accumulate run IDs in an array; pass the 3 most recent to detect oscillation
declare -a run_ids=()
max_iter=5

for i in $(seq 1 $max_iter); do
  result=$(river run . --base main --output json --save 2>/tmp/rr_stderr.txt)
  curr_id=$(sed -n 's/^Run saved: \([^ ]*\).*/\1/p' /tmp/rr_stderr.txt)
  run_ids+=("$curr_id")

  # Oscillation detection: once 3+ run IDs are accumulated, pass the latest 3
  n=${#run_ids[@]}
  if [ "$n" -ge 3 ]; then
    id_a="${run_ids[$((n-3))]}"
    id_b="${run_ids[$((n-2))]}"
    id_c="${run_ids[$((n-1))]}"
    oscillated=$(river runs diff "$id_a" "$id_b" "$id_c" --output json \
                   | jq '.oscillated // [] | length' 2>/dev/null)
    if [ "${oscillated:-0}" -gt 0 ]; then
      echo "OSCILLATION DETECTED: escalate to human" >&2
      exit 3
    fi
  fi

  critical=$(echo "$result" | jq '.summary.issueCountBySeverity.critical // 0' 2>/dev/null)
  major=$(echo "$result" | jq '.summary.issueCountBySeverity.major // 0' 2>/dev/null)

  if [ $(( ${critical:-0} + ${major:-0} )) -eq 0 ]; then
    echo "CONVERGED after $i iteration(s)"
    exit 0
  fi

  # caller performs the revise step here
done

echo "MAX ITERATIONS reached: escalate to human" >&2
exit 4
```

## Mapping to the Claude Code loop design (#1428)

The concepts handled by the Claude Code loop design (goal-based loop / review-fix cycle / stop condition / finding classification) map onto River Review's existing mechanisms without new vocabulary. The correspondence is as follows.

| Claude Code loop concept                        | Existing River Review counterpart                                                                                                            |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Stop condition of a goal-based loop             | Defined by "Stop (convergence) conditions — composite formula" in this document (`critical + major == 0` and no oscillation)                 |
| Maximum review-fix cycles                       | `STOP_MAX_ITERATIONS` (`iteration_count >= max_iterations`) in "Divergence guards" enforces the cap                                          |
| pass / needs_review / fail                      | `gate.decision` (`GO` / `GO_WITH_OBSERVATION` are pass, `ESCALATE` is needs_review and requires a human, `NO_GO` is fail and requires a fix) |
| Finding classes blocking / important / optional | Severity `critical` / `major` / `minor` (`info` is for reference)                                                                            |
| Finding classes accepted-risk / deferred        | Riverbed Memory suppression / WontFix                                                                                                        |
| Finding class out-of-scope                      | The Follow-up Issues section of the output format                                                                                            |

The default number of review-fix cycles is held by `resolveIterationLimit` in the reference loop implementation (default 5), and the caller adjusts it. Fixing it at 3 is an operational tunable; as a contract, over-reviewing is curbed by combining the composite stop condition with the cap. Proactive loops (such as detecting new PRs as review candidates) are outside this contract, and the safety boundary is set by the Non-Goals of ADR-003 (no auto-merge without approval).

### Mapping Unknown Coverage verdicts (#1470)

The verdicts emitted by Unknown Coverage Review (#1470) also map onto existing signals under the same policy as the table above, without new vocabulary. Residual Unknowns map onto `gate.decision` and the finding `severity` as follows; the presence of an Unknown alone does not automatically mean `fail`. Missing evidence and the grounds for resolved Unknowns are expressed in §4 "Unverified / Residual Risk" (the Unknown Coverage substructure) of [output-format.md](https://github.com/s977043/river-review/blob/main/docs/review/output-format.md).

| Unknown Coverage output                 | Existing River Review vocabulary                     | Concrete mapping                                                                                                                                                            |
| --------------------------------------- | ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `verdict: pass`                         | `GO` / `GO_WITH_OBSERVATION`                         | No Blocking Unknown and the required evidence is present. `GO_WITH_OBSERVATION` when only non-Blocking Unknowns remain whose resolution can wait for post-merge observation |
| `verdict: needs_review`                 | `ESCALATE` (requires a human)                        | Non-Blocking Unknowns or missing evidence to resolve before merge → a `severity: major` finding, plus the remaining concern stated in the §4 residual-risk section          |
| `verdict: fail`                         | `NO_GO` (requires a fix)                             | A serious Blocking Unknown in security / data loss / compatibility / irreversibility → a `severity: critical` finding                                                       |
| `blocking: true / false`                | finding `severity` (critical / major) + `confidence` | Blocking with high confidence → critical. Non-blocking → the §4 residual-risk section (or the report section when it is hard to turn into a finding)                        |
| `evidence_checked` / `evidence_missing` | finding `evidence[]` + §4 section body               | Express missing evidence through the §4 residual-risk text and `suggestion` (resolution steps)                                                                              |
| `resolved` (resolved Unknown)           | Good Points section (§4) + file / test references    | Meets the acceptance criterion "link resolved Unknowns to their grounds" in §4. As a guide to volume, summarize one representative item per viewpoint in one line           |

The boundary between `pass` and `needs_review` is decided by **when the resolution runs (before or after merge)**. A single remaining non-Blocking Unknown does not by itself mean `needs_review`. If its resolution can wait for post-merge observation (the next eval run, an operational review, and so on), the verdict is `pass` (`GO_WITH_OBSERVATION`); only when something must be resolved before merge does it fall to `needs_review` (`ESCALATE`) (observed after the #1470 P1 acceptance). When a non-Blocking Unknown mapped to `GO_WITH_OBSERVATION` is emitted as a finding, its severity is limited to `minor` / `info`, because a `verdict: pass` accompanied by a finding of `major` or above contradicts the `gate.decision` verdict.

The fail-safe direction of `gate.decision` (indeterminate or undecided → `NO_GO` / `ESCALATE`) is handled by the deterministic pure function in `src/lib/gate-decision.mjs`. The three Unknown Coverage axes `severity` × `confidence` × `blocking` take effect when they are mapped onto the finding `severity` as in the table above, and the gate receives them as the count of critical / major findings (`blockingFindings`). The gate itself does not read `confidence`. The output schema (`severity: critical / major / minor / info`) is unchanged, preserving backward compatibility.

## Related documents

- [AI-Driven Development Playbook (Case 2 / Case 3)](../guides/ai-agent-playbook.en.md) — case-by-case invocation guide
- [generate → review → revise loop design](https://github.com/s977043/river-review/blob/main/docs/ai/generate-review-revise-loop.md) — background design for convergence control (#1150 S2a source doc)
- [Stable Interfaces (CLI / GitHub Actions)](./stable-interfaces.en.md) — CLI stable contract including exit codes
