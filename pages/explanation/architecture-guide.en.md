---
title: Architecture guide and reference
---

**Turn review into an organizational judgment asset.**

River Review (RR) is an open-source framework for reviewing AI-assisted development artifacts against standards your team owns. This guide connects its design principles, execution paths, decision boundaries, and the process for developing team-specific skills.

## Where to start

- Start reviewing with the [quickstart](../guides/quickstart.en.md) and the [two-stage review gate](../guides/two-stage-review-gate.en.md).
- Understand the design through the [concept](./concept.en.md), [Judgment Placement](./judgment-placement.en.md), and the [architecture](./river-architecture.en.md).
- Set up verification with the [double-check guide](../guides/w-check.en.md) and [QA Evidence (Experimental)](../guides/plugin/qa-evidence.en.md).
- Develop team standards with the [skill showcase](../guides/representative-skills.en.md), the [skill authoring guide](../guides/write-a-skill.en.md), and the [skill lifecycle](./skill-lifecycle.en.md).

Follow the linked references for command arguments, stability, schemas, and supported environments.

## Why codify review judgment?

Faster implementation still leaves teams responsible for checking requirements and design constraints and deciding whether to accept a change. When the reasoning lives only in PR comments or conversations, it is harder to make consistent decisions across changes.

**Review Judgment as Code** makes review criteria, applicability, evidence, and responsibility boundaries explicit in skills that teams can version and evaluate. RR complements tests, static analysis, and architecture checks. Humans retain responsibility for design decisions and approval of irreversible actions.

## Core model and execution paths

Inputs include requirements, designs, plans, diffs, tests and reports. Skills define the team's criteria and Gates apply them. Riverbed can supply past decisions and suppression rules.

```mermaid
%%{init: {"flowchart": {"nodeSpacing": 18, "padding": 12}}}%%
flowchart TD
  A["Inputs"] --> G["Gates<br/>Apply review criteria"]
  S["Skills"] --> G
  M["Riverbed"] -.-> G
  G --> E["Findings / Evidence<br/>Verdict"]
  E --> C["Caller / Human<br/>decide, iterate, approve"]
```

This diagram shows responsibilities. Runtime and memory usage vary by execution path.

- **Claude Code and Codex plugins.** In normal plugin use, the host model applies the bundled skills without a separate RR LLM API key.
- **CLI and GitHub Actions.** The CLI is the canonical execution surface, with the Action acting as an adapter. Headless LLM execution requires a provider API key. Dry runs and fallback results should be reported separately from LLM reviews.
- **Riverbed Memory.** Reuses prior decisions, suppression reasons, and assumptions. Version 1 is implemented. Version 2, which uses external data stores, is planned.

See the [architecture](./river-architecture.en.md), [plugin installation](../guides/plugin/install.en.md), and [Riverbed Memory](./riverbed-memory.en.md).

## Place each judgment at the appropriate layer

Judgment Placement selects an evaluation layer that suits the evidence, context, and authority a decision requires.

- **Deterministic.** Type checks, tests, schemas, and dependency rules.
- **Heuristic.** Explicit rules for temporary workarounds and known risk patterns.
- **Agentic Review.** Context-dependent judgments such as whether a diff fulfills the plan's intent.
- **Human Judgment.** Decisions involving authorization boundaries, personal data, billing, or irreversible changes.

When a recurring finding can be expressed as a reliable rule, consider moving it into a test or checker. Reuse existing checks and preserve their safety guarantees. See [Human Judgment Focus](./human-judgment-focus.en.md) and [Judgment Placement](./judgment-placement.en.md).

## Review flow and skill selection

The software development lifecycle spans upstream requirements and design, midstream implementation, and downstream QA and operations. The CLI commands `review plan`, `review exec`, and `review verify` define a separate execution contract.

`river review verify` accepts arguments and validates the output format. The audit of an existing review is not implemented. Even with valid arguments, the command exits with code `3` without performing a double-check.

```mermaid
flowchart TD
  D["CLI: Diff / Artifact"] --> R["phase / applyTo / context / dependencies"]
  R --> S["Selected skills"]
  R --> X["Excluded skills and reasons"]
  S --> P["Optional planner and runner"]
  P --> F["Findings and execution record"]
  F --> C["Caller decides how to act"]
  F -.-> W["Optional double-check<br/>review verify execution is not implemented"]
  W -.-> C
```

Pass `--reviewers auto` to let CLI Review Team select roles from the diff and risk signals. You can also pass a comma-separated list of roles explicitly. The selected roles run in parallel and their findings are merged. A failed or skipped role provides no evidence of a pass, and the roles have no approval authority. See the [Review Team architecture](./river-architecture.en.md).

Progressive Disclosure loads information as it becomes relevant. A metadata-only loader and explicit separation of skill bodies from reference material still have unfinished work. [Progressive Disclosure](./progressive-disclosure.en.md) describes the design and current implementation.

See [phase-specific reviews](../guides/run-phase-specific-review.en.md), [skill routing diagnostics](../guides/debug-skill-routing.en.md), and the [verify CLI specification](../reference/cli-review-verify-spec.en.md).

## Review, QA execution, and evidence audits

Review identifies issues, evidence, and risks in an artifact. QA execution checks observed behavior against acceptance criteria. A QA Evidence audit checks the supplied evidence for gaps and inconsistencies.

### Experimental feature boundaries

The initial [QA Evidence](../guides/plugin/qa-evidence.en.md) release can establish neither the complete set of acceptance criteria nor the independence of the QA executor. Consequently, no criterion is marked verified and the completion judgment can be `UNVERIFIED`. Artifact references resolve only on macOS 11 or later. The GitHub Action does not pass QA inputs. QA audits and completion judgments leave review scores, gates, and exit codes unchanged.

Review Coverage is also Experimental and observe-only. A review with no findings can still have incomplete coverage.

Accepting evidence, observing a reported test pass, verifying a criterion, and approving a change are separate decisions. Keep unexecuted checks and unavailable logs recorded as unverified.

## Example: a PR that changes order authorization

Suppose an order API must prevent users from viewing orders belonging to another organization. The following example illustrates the workflow.

1. **Upstream.** Record the endpoint, organization boundary, scope, acceptance criteria, and verification method in the plan.
2. **Midstream.** Run existing tests and type checks. Review plan-to-diff alignment, authorization conditions, and missing failure paths with RR.
3. **Downstream.** Execute QA for same-organization, cross-organization, and unauthenticated requests. Record the tested revision and logs.
4. **Evidence audit.** Check the supplied evidence for gaps and inconsistencies. Keep unavailable execution results unverified.
5. **Decision.** The caller records the disposition of findings and its rationale. A human approves changes to the authorization boundary.

RR verdicts and gate results inform the decision. Execution permission and merge authority remain with the responsible party.

## Develop and evaluate skills

The `logging-observability` skill can identify swallowed exceptions that make failures hard to trace. This simplified diff illustrates the pattern.

```diff
+ try {
+   await saveOrder(order);
+ } catch (error) {
+   // ignore
+ }
```

The empty catch supplies the evidence. The impact is that failures may go undetected or become hard to trace. Contextual logging and appropriate exception handling can address the issue. Documented intentional suppression, existing logs, and propagation can affect whether a finding applies. See the [skill showcase](../guides/representative-skills.en.md) for the fixture and expected output.

Choose a focused review criterion with no overlap in existing skills. Check whether a test or checker can enforce it. When a skill is warranted, document what it checks, when it reports or suppresses a finding, what it excludes, and what evidence it needs.

```mermaid
flowchart TD
  J["Define review criteria"] --> T["Fixtures / goldens: positive and negative cases"]
  T --> E["Compare WITH / WITHOUT or old / new"]
  E --> O["False positives, misses, critical regressions, cost"]
  O --> J
```

Compare the same cases with the same model, runtime, and effort. Treat the result as `INCONCLUSIVE` if the candidate does not activate or too few paired cases are available. See the [skill authoring guide](../guides/write-a-skill.en.md) and the [skill lifecycle](./skill-lifecycle.en.md).

## Reference

Plugin distribution and CLI review skill selection have separate lists.

### Execution and installation

- [Plugin installation](../guides/plugin/install.en.md)
- [Commands, agents, and skills](../guides/plugin/commands-and-skills.en.md). Claude Code slash commands and subagents are not shipped to Codex.
- [Runner CLI reference](../reference/runner-cli-reference.en.md)
- [GitHub Actions](../guides/github-actions.en.md)

### Skills, judgment, and evidence

- [Skills Catalog](../reference/skills-catalog.en.md)
- [Skill schema](../reference/skill-schema.en.md)
- [Review Artifact](../reference/review-artifact.en.md)
- [Stable interfaces](../reference/stable-interfaces.en.md)
- [Known limitations](../reference/known-limitations.en.md)
- [Glossary](../reference/glossary.en.md)

## Reference version

The initial guide is based on [River Review v1.142.0](https://github.com/s977043/river-review/tree/72f095d64ce18a9b8b6a25a88e03027580bb7526), checked on December 7, 2026. Consult the linked references for current contracts. The diagrams illustrate responsibilities, and the authorization example is hypothetical.
