# Upstream, Midstream, Downstream

River Review mirrors the natural flow of software delivery:

- **Upstream**: ideas, requirements, and design decisions. Checks focus on clarity, traceability, and feasibility.
- **Midstream**: implementation and refactoring. Checks focus on correctness, code health, and keeping changes consistent with the upstream plan.
- **Downstream**: testing, release readiness, and observability. Checks focus on verification, resiliency, and user impact.

Each skill declares its phase so the runner can load only the relevant guidance for a change. When in doubt, prefer the earliest phase that can catch the issue to keep feedback fast.

Representative skills per phase, and the inputs they read (`inputContext` in `SKILL.md`), are listed below. The [Skills Catalog](../reference/skills-catalog.en.md) lists every skill.

| Phase      | Representative skills (id)                       | Main inputs (`inputContext`)  |
| ---------- | ------------------------------------------------ | ----------------------------- |
| Upstream   | `plan-review-gate`, `adr-decision-quality`       | `diff`, `fullFile`            |
| Midstream  | `security-basic`, `existing-pattern-conformance` | `diff`                        |
| Downstream | `test-plan-review`, `qa-evidence-consistency`    | `diff`, `tests`, `qaEvidence` |

The default runner supplies `diff`, plus `prDescription` when a PR body is present and `fullFile` when full file contents are available. `tests` is available only when supplied via `--context` or `RIVER_AVAILABLE_CONTEXTS`, and `qaEvidence` only when QA evidence is passed with `river run --qa-evidence`. A skill whose declared inputs are not all available does not run.

These three phases are an axis that describes the SDLC flow; they are distinct from the product's three core axes (capability pack / Skill Registry / review team). The three axes apply across every phase. Perspective-based skills from the Skill Registry are distributed to each phase, and the review team (`agents/river-review.md` / the perspective-based reviewer roles in `src/lib/reviewer-orchestrator.mjs`, run in parallel and merged via connected-components) runs them as a capability pack.

In every phase, River Review's role is to **review** — to surface issues, risks, and missing information. Findings and the verdict stay as decision material; the decision to **stop or pass** the work belongs to PlanGate and to a human (HITL). That stop-or-pass decision is allocated by risk tier (cliff = human approval required / hill = time-boxed observation / field = autonomous convergence plus post-hoc audit).

You can still enforce the gate decision mechanically as the CI job result. With `gate: true` on the GitHub Action (`--gate` on the CLI), a `NO_GO` gate decision exits 1 and `ESCALATE` exits 3, which fails the job. With the default `gate: false`, findings are reported and the job never fails. For how the gate decision is derived, see the [Loop Convergence Contract](../reference/loop-convergence-contract.en.md).
