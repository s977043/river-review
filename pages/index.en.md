---
id: index-en
title: River Review
---

**Turn review into an organizational judgment asset.**

River Review is an OSS framework that codifies review standards as **versioned, repo-owned Skills** and applies the same team judgment from local Claude Code / Codex reviews through post-PR GitHub Actions checks.

**[See a sample review](https://github.com/s977043/river-review/blob/main/examples/plan-conformance-demo/README.en.md)** (no setup or API key required). The plan calls for HTTP 400 on invalid input, but the implementation returns 500. Compare the plan, diff and expected findings.

## River Review in 30 seconds

```mermaid
flowchart LR
  S["repo-owned Skills<br/>team judgment"] --> L["Local<br/>Claude Code / Codex"]
  S --> C["CI<br/>GitHub Actions"]
  L --> P["Pull Request"]
  P --> C
  C --> H["Human Review<br/>final judgment"]
```

**Remove noise locally before the PR, then re-check the PR with shared team standards.**  
AI produces findings and decision inputs; the caller or a human keeps ownership of GO / NO-GO and final approval.

- **Try River Review in five minutes**: [Quickstart](./guides/quickstart.en.md)
- **Start from reusable review knowledge**: [Starter Cookbook](./guides/starter-cookbook.en.md)
- **Run the pre-PR + post-PR two-stage pattern**: [Two-stage review gate](./guides/two-stage-review-gate.en.md)
- **Compare with other AI review tools**: [AI code review comparison](/comparison/ai-code-review-tools-en/)
- **Measure quality, regressions, and cost**: [Run store / regression](./guides/track-runs-and-regressions.en.md), [Cost estimation](./guides/cost-estimation.en.md), and [Dashboard](/dashboard)

## Fastest trial

Sign in to Claude Code or Codex. In a Git repository, edit a tracked file and check the changes with `git diff`. Run slash commands inside Claude Code and `codex plugin` commands in your terminal.

### Claude Code

```text
/plugin marketplace add s977043/river-review
/plugin install river-review@river-review-marketplace
/reload-plugins
/river-review:review-local
```

Normal plugin usage needs **no additional River Review LLM API key**. Claude Code's own model applies the Skills.

### Codex

```text
codex plugin marketplace add s977043/river-review
codex plugin marketplace list
codex plugin add river-review@river-review-marketplace
```

Start a new Codex session in that repository and ask “Use `$river-review:river-review-code` to review my current changes.” [Installation details](./guides/plugin/install.en.md)

## What changes in practice

A generic instruction such as "check error handling" can produce vague advice and leave the team to re-decide what matters. A River Review Skill carries **scope, evidence expectations, severity, and false-positive avoidance rules**.

- **Make vague findings concrete**: `logging-observability` points to the changed location and returns a finding about swallowed errors, observability impact, and a concrete fix.
- **Reduce review-lens drift**: fixture + golden output tests pin expected behavior and regression evals verify changes.
- **Control low-value repetition**: confidence / severity / suppression memory / review coverage reduce noise.

See [Representative Skills](./guides/representative-skills.en.md) for real fixtures and expected outputs.

## Quality and operational capabilities available after adoption

River Review already provides the following foundations for team use:

- **Skill quality**: fixture + golden output tests, regression evals, and per-skill false-positive evaluation.
- **Noise control**: severity (critical / major / minor / info), confidence, suppression memory, and review coverage.
- **Multi-review synthesis**: consensus, Team Lead synthesis, and blind-spot reporting.
- **Operational measurement**: Run store, regression comparison, usage telemetry, cost estimation, and dashboard views.
- **Adoption evidence**: competitive comparison, known limitations, and FAQ.

Start with existing Skills and measurement. Codify new team-specific judgment only after real usage shows a gap.

## Understand the concept

- [Concept: turning review into an organizational judgment asset](./explanation/concept.en.md)
- [Architecture guide and reference](./explanation/architecture-guide.en.md)
- [Welcome to River Review](./explanation/intro.en.md)
- [What is River Review](./explanation/what-is-river-review.en.md)
- [Human Judgment Focus](./explanation/human-judgment-focus.en.md)

## Documentation structure

The official docs follow [Diátaxis](https://diataxis.fr/).

- **Tutorials**: step-by-step first success.
- **Guides**: task-oriented procedures.
- **Reference**: CLI, schemas, and output contracts.
- **Explanation**: concepts and design decisions.

Japanese is the source of truth, with English companions in corresponding `.en.md` files. [日本語版はこちら](/).
