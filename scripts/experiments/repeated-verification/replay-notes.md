# PR replay preflight (#3061)

Offline only, run in this directory with Node 22 and a trusted DAT checkout (Python 3.12 with DAT CI dependencies).

```sh
node --test replay-check.test.mjs replay-ledger.test.mjs
DAT_ROOT=/absolute/path/to/dynamic-agent-topology bash replay-dat-smoke.sh
```

Expected synthetic output: six attempts, 18 tokens, 60 micro-units, zero recall deltas and B3 aggregation loss of a. The smoke test rekeys the fixture and runs the RR ledger with synthetic evidence before measuring. A1 is a reference to the first A3 pass.

The same command checks incremental gains, equal recall with a lost critical ID, zero deltas with a shared critical miss, and rejection of reused execution references. These synthetic assignments test the transport and scoring contract only. A nonempty finding list does not establish that a particular ID was correctly matched.

## Evidence boundaries

- review-sources.json is evaluator-only inventory from PR metadata and review events. unavailableAt is a failed Copilot request. None of the reported bases, final heads or timestamps establish the reviewed revision. C9 is an ancestor of the PR head (two commits behind). Keep all cases unknown until the review event, exact revisions, specification, evidence visibility and independent adjudication are verified. Never distribute this inventory or cases.json to reviewers.
- snapshotId validates shape only. applyPackets accepts trusted local Git history and four patch buffers in canonical order. It checks the unique merge base and resulting trees with a disposable index. Use an isolated clone because Git writes objects. Equivalence of trees does not prove route origin, equal visible context or absence of leaked answers in patch text. Independently inspect those before use. The manual test patch is synthetic, not proof of a real route.
- toRows takes six ordered slots, A3 then B3 (rotate the three B routes left by repeat minus one). Supply verified receipts and independently matched DAT rows only. Missing slots have attempt zero. Retries require separate accounting and are rejected here. DAT validates RunEvaluation and computes metrics. Never infer a clean oracle from unknown status.
- No live runs, approval changes or production wiring. Stop on missing provenance, leaked answers or ambiguous labels. Resume only with corrected evidence and a fresh check.

## Historical evidence (2026-12-19 JST)

Evaluator only. All nine labels remain unknown. specAtHead lists executable examples pinned by finalHead, not a guarantee of the original PBI wording. The CI observations record the checkout log timestamp in UTC and a merge commit whose message names finalHead and reportedBase. Compare those revisions separately for mergeBase (it differs from reportedBase in C1). CI time is never reviewAt. C9 has no recovered checkout log. No successful LLM review was established.

### Reproduction and adjudication

| Case | Evidence at finalHead                                                                                                                                                  | Disposition                                                                            |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| C1   | src/cli/commands/run.mjs:450 omits the execution flag. The PR changes runs.mjs instead.                                                                                | Caller outside ordinary diff. Exclude from diff-only recall pending visibility review. |
| C2   | src/lib/review-plan.mjs:499 and :920 omit prBody. Compare the follow-up recorded in the inventory.                                                                     | Verify visibility of both calls and the opt-in configuration.                          |
| C3   | src/lib/suppression-apply.mjs:159 uses strict false. The contemporaneous comment documents explicit false.                                                             | Disputed scope. Require evidence for handling malformed active values before counting. |
| C4   | tests/harness-permission-prompt-report.test.mjs passed 22 tests with both YAML ledgers.                                                                                | Scoped candidate only.                                                                 |
| C5   | src/lib/reviewer-orchestrator.mjs:879 checks failed. A skipped attempt is distinct.                                                                                    | Confirm skip contract and reproduce the all-skipped path.                              |
| C6   | Both CLI probes below distinguish head from followUp.                                                                                                                  | Reproduced behavior. Confirm whether the original scope required both changes.         |
| C7   | tests/convergence-efficiency.test.mjs passed 13 tests. Empty findings with partial or not_executed changed from converged to unconverged, complete remained converged. | Limit scope to the documented statuses. No general clean claim.                        |
| C8   | tests/execution-strategy-shadow.test.mjs passed 9 tests.                                                                                                               | Scoped candidate only.                                                                 |
| C9   | tests/reviewer-independence.test.mjs passed 9 tests at finalHead.                                                                                                      | Source differs from finalHead. Never transfer that result to the original source.      |

Run each listed suite via node --test at its own pinned revision. Results above used file subsets with Node 22.24.0 and local dependencies, not complete historical installs. For C6 run these commands in disposable Git repositories containing the corresponding scripts and imports, at finalHead and then followUp:

```sh
node scripts/measure-after-change-checkpoint.mjs --base no-such-commit-3061
node scripts/measure-after-change-checkpoint.mjs --count bad --base no-such-commit-3061
```

Head reaches base resolution and exits 1 with a stack in both probes. The fix exits 2 with one line for invalid base and invalid count respectively. The deliberately invalid base prevents measurement. These are self-checks. A separate reviewer must still assess contemporaneous requirements and evidence without viewing later fixes or these judgments.

### C7 static replay

[Job 127203380717](https://github.com/s977043/river-review/actions/runs/42015047379/job/127203380717) explicitly reports static checks only. At the recorded checkout, the logged two-file diff (timestamps stripped, LF, ending before the token estimate) matches this reconstruction from the changed files byte for byte:

```sh
git diff -U10 9fbc6f4db335eed21b8f1e345a5b74bea2a32607 50763f3571670348dbf64ab5f2176218cac36ebd -- scripts/evaluate-convergence-efficiency.mjs tests/convergence-efficiency.test.mjs | sed '/^index /d' | shasum -a 256
```

Expected SHA-256: f5816c40d1ee53c57576997041a8fe5b28d9d2386447f4375141e6e507029843. This historical U10 digest is distinct from the experimental U3 digest. A two-file projection also passed four reference patch applications with distinct bytes. It does not attest the full repository tree or manual authorship.

## Optional preflight stages

Use checkRoutes from replay-routes.mjs before accepting receipts. Supply four independently collected Buffers and evaluator-only forbidden strings. Canonical Git U3 and U0 plus system diff U3 and U1 constrain exact bytes on modified UTF-8 text files. U1 only constrains the hand-written input. Generated reference bytes never qualify as manual provenance. Unsupported files, extra headers, markers and identical routes stop this comparison. A miss on the marker list is not proof of semantic isolation. Inspect context separately. Never expose receipts or this directory to a reviewer.

Use joinLedger from replay-ledger.mjs for ordered independent execution evidence, as illustrated by replay-dat-smoke.mjs. Bind the base instruction digest separately from packet bytes. Preserve exclusions and both ledgers for audit. DAT receives the six slots, including missing and timeout states. Retained IDs and correctness still require independent matching. No live data is sent by these helpers.

## Eligibility audit (evaluator only, #3061 / DAT #370)

Keep these notes out of reviewer packets. All nine labels remain unknown.
For the final PR file lists, C1, C2, C3, C5 and C8 include source maps outside
the renderer allowlist. C9 adds files and lacks confirmed event provenance.
Exclude these full changes from the current route comparison. Do not silently
drop files or treat a projection as a whole PR. Recheck at the exact event SHA.

C4, C6 and C7 are format candidates only. For C6 the tests for missing option
values and a thrown library error do not establish CLI exit codes for invalid
refs or counts. C4 and C7 still need independent clean adjudication.
C7 includes contemporary tests. Check contextual hints separately from literal
marker scanning. Four distinct digests do not attest independent authorship.
Require a separately sourced manual patch before admitting a B3 block.

## Trusted evaluator inputs

For real rows pass an absolute trusted repository path as the second argument of
evaluateShadow. Missing, shallow or ambiguous history excludes the row.
Compare merge-base to head (three-dot review diff), not the two branch tips.
The caller still checks actual operations and policy. Synthetic rows do not use Git.

For collected B3 inputs use checkCollectedRoutes before joining the ledger.
Pin the independent custodian’s Ed25519 public key outside the submission.
The custodian must inspect the original work record and confirm that the author
did not see generated references. Sign the UTF-8 JSON array in replay-routes.mjs
with a UTC ISO timestamp including milliseconds. Keep the signature, record,
key identity and snapshot private. Never send them to the reviewer.
A valid signature authenticates a claim only. Without the independently
verified original, keep the route unconfirmed. The synthetic test key and
rendered references are never evidence of manual collection.
