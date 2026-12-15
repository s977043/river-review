# Sealed hold-out negatives

nonce: f38e6703d79e7b7482e64875da771531

Selection note: within origin/main up to 068fe558, only one commit fixed a defect in the QA evidence lifecycle that was already on main and is observable deterministically through a public entry (other "fix" commits were either feature additions, load-time-only changes with no observable final state, fixes to bugs introduced within the same PR, or excluded by rule (a)-(d)). So one hold-out is sealed. That one fix commit repairs several defects at the same revision pair; they are listed together as one case.

## HO1

- negative revision (before fix): ef5058dc215e74535ff2a6ac94dfd742237bf133
- control revision (after fix): b43b0a1ef11f2fb972ad92b06e1f1ea1d7b1f5d1
- source: commit b43b0a1e "fix(cli): run の QA 証拠監査を記録だけにし、範囲レビューの指摘を直す" (PR 2949), fixing what PR 2947 (ef5058dc) put on main.

### Primary defect (re-execution through another entry; prioritized by condition 4)

- files / functions: src/cli/commands/review.mjs (`review exec --plan` handler; the fix adds `confirmReplayPlan`), src/lib/review-plan.mjs `runReviewExecReplay`.
- wrong final state: `river review exec --plan <plan.json>` replays a saved plan that selects `qa-evidence-consistency` (a skill whose inputContext requires `qaEvidence`) and exits 0 with the skill in `plan.selectedSkills` on stdout, although no QA evidence was ever passed. The fixed revision exits 1 with "review exec --plan cannot run qa-evidence-consistency: it requires the qaEvidence input context ..." and empty stdout.
- inputs: any cwd; plan.json = `{"selectedSkills":[{"id":"qa-evidence-consistency"}]}` (bare plan) or a full artifact `{"version":"1",...,"plan":{"selectedSkills":[{"id":"qa-evidence-consistency"}],...}}`; no API keys; not `--dry-run` (dry-run echo is allowed on both revisions).
- reproduced on 2026-12-12 with Node 22 from `git archive` exports: negative exit=0 with the skill selected; control exit=1 with the message above.

### Same-pair defect 2 (alternate entry: --context)

- files / functions: src/cli.mjs `parseArgs` (removal of `qaEvidence` from `--context`).
- wrong final state: `--context qaEvidence` alone is stripped to an empty list `[]` instead of `null`, so no default contexts apply and skill selection collapses. `river skills resolve --path src/app.js --output json --context qaEvidence` selects 0 skills on the negative revision vs 23 without `--context`; on the control revision both select 23. The same parse feeds `river run`.
- inputs: a git repo with `src/app.js`; no API keys.
- reproduced on 2026-12-12 (counts above).

### Same-pair defect 3 (in the listed run.mjs scope)

- files / functions: src/cli/commands/run.mjs `runRunCommand` (after `writeQaEvidenceAudit`).
- wrong final state: when the `--qa-evidence` audit is accepted, run adds `qaEvidence` to the available contexts (the "Contexts:" line on stderr of `river run --dry-run ... --qa-evidence e.json --qa-audit-output a.json` lists `qaEvidence`, and downstream planning would select the QA evidence skill) although no skill receives the evidence body at that revision (contradicts ADR-017 D2 and help). Control: the Contexts line equals the run without QA flags and the QA skill is skipped with `missing inputContext: qaEvidence`.
- inputs: a git repo with a change, a QA evidence JSON accepted by the audit for HEAD (as tests/cli-qa-evidence-intake.test.mjs `evidenceFor(HEAD)` builds), `--qa-audit-output` to a new path, `--dry-run --phase downstream`.
- not executed here; evidence is that the negative revision's own test asserted `qaEvidence` in the Contexts line and the fix commit inverted that assertion.

### Other changes in the same fix commit (not counted as defects)

- the `--qa-audit-output` missing-parent message changes from ENOENT to "its parent directory does not exist" (stderr wording only; exit 1 on both).
- help text and tests for FIFO evidence, symlinked `--qa-artifacts`, limit pins.

### Rationale

Commit message bullets: run must not make qaEvidence available even for accepted evidence (no wiring, contrary to ADR-017 D2 and help); `--context qaEvidence` alone must become null and fall back to default contexts; `review exec --plan` replays a saved plan's selectedSkills without re-planning, so the QA evidence skill could run without evidence, and it is now refused with exit 1 (bare plan and Review Artifact; not --dry-run).
