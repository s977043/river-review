# River Review

**Turn review into an organizational judgment asset.**  
Review Judgment as Code for AI-assisted development.

[![Documentation](https://img.shields.io/badge/docs-available-blue)](https://river-review.the3396.com/)
[![OpenSSF Best Practices](https://www.bestpractices.dev/projects/13339/badge)](https://www.bestpractices.dev/projects/13339)
[![OpenSSF Scorecard](https://api.securityscorecards.dev/projects/github.com/s977043/river-review/badge)](https://securityscorecards.dev/viewer/?uri=github.com/s977043/river-review)

![River Review logo](assets/logo/river-review-logo.svg)

English edition. [日本語 README](./README.md) is the source of truth.

River Review is an OSS framework for keeping review criteria as **versioned, repo-owned Skills** and applying them across plans, diffs, tests, and earlier review evidence. Use the same team criteria in local Claude Code / Codex reviews and in GitHub Actions. It does not replace human approval or auto-merge.

**[See a sample review](https://river-review.the3396.com/guides/plan-conformance-demo.en/)** (no setup or API key required). The plan calls for HTTP 400 on invalid input, but the implementation returns 500. Compare the plan, diff and expected findings.

- **Skills define judgment** — Own review criteria and evaluate them with fixtures and golden outputs.
- **Gates execute judgment** — Apply review criteria to plans, diffs, and verification evidence at the review gates that are currently available.
- **Riverbed remembers judgment** — Store decisions and feedback to reduce repeated low-value findings.

[Concept](https://river-review.the3396.com/explanation/concept-en/) / [Capabilities and execution](https://river-review.the3396.com/explanation/what-is-river-review-en/) / [Known limitations](https://river-review.the3396.com/reference/known-limitations.en/)

## A sample finding

This summarizes one finding expected in the sample review above. Each finding carries a severity, a location, evidence, and a suggested fix.

```text
[critical] src/api/users.js:8 (confidence: high)
Invalid input returns HTTP 500. Requirement 3 of the plan calls for HTTP 400.
Evidence: plan.md requirement 3 / res.status(500) in diff.patch
Suggested fix: return res.status(400).json({ error: "invalid id" });
```

The tests pass, yet the change still departs from the plan. You write that judgment as a Skill and pin the expected findings with fixtures. See the [Representative Skills Showcase](https://river-review.the3396.com/guides/representative-skills.en/) and the [use-case recipes](https://river-review.the3396.com/use-cases/use-cases-index-en/) for more examples.

## Getting Started

Sign in to Claude Code or Codex. In a Git repository, edit a tracked file and check the changes with `git diff`. Run slash commands inside Claude Code and `codex plugin` commands in your terminal.

### Claude Code (fastest)

```text
/plugin marketplace add s977043/river-review
/plugin install river-review@river-review-marketplace
/reload-plugins
/river-review:review-local
```

### Codex

```text
codex plugin marketplace add s977043/river-review
codex plugin marketplace list
codex plugin add river-review@river-review-marketplace
```

Start a new Codex session in that repository and ask “Use `$river-review:river-review-code` to review my current changes.”

Normal plugin usage **does not need an additional River Review LLM API key**. Headless GitHub Actions and standalone `river run` require a configured LLM provider API key.

For installation options and pinning, see [Install the plugin](https://river-review.the3396.com/guides/plugin/install.en/); for GitHub Actions setup, see the [Quickstart](https://river-review.the3396.com/guides/quickstart.en/). River Review is distributed via plugins and GitHub Actions, not npm publication. Contributors can run the in-repo CLI with `npm run river -- ...`.

Before you install (Claude Code plugin):

- **A hook rewrites your working tree**: after Write / Edit / MultiEdit, the adopting project's prettier formats changed files in place (`--write`). The Stop hook writes a Review Artifact to `$TMPDIR/river-review-task-checkpoint/` and does not write to the working tree.
- **Disable**: run `claude plugin disable river-review@river-review-marketplace`.
- **Uninstall**: run `claude plugin uninstall river-review@river-review-marketplace`.
- **Files already formatted**: the hook keeps no copy of the content before formatting. Check them with `git diff` and revert them yourself if needed.
- **What `/river-review:review-local` reviews**: uncommitted changes to tracked files. Untracked files are excluded until you `git add` them. Only when nothing is uncommitted, it runs `git fetch` and then reviews the diff of `origin/<default branch>...HEAD`.

For the conditions under which the hooks run, see [Update, disable, and uninstall](https://river-review.the3396.com/guides/plugin/update-and-uninstall.en/); for the review target, see [Install the plugin](https://river-review.the3396.com/guides/plugin/install.en/).

A record of an actual run is in [First-run record for v1.151.0](docs/evidence/first-run-v1.151.0/README.md) (Japanese). It has the scripts that build the minimal fixtures, the observed output, the version and run conditions, and what was not checked. Each case was run once: Gate 0 with the bundled CLI offline, the others in Claude Code. Installing from the marketplace and running in Codex are not covered. Whether each observation matched the expectation is an AI agent's first-pass judgment, and some cases are still undecided. No person has confirmed these judgments yet. The run has not been repeated on versions after v1.151.0.

<!-- x-release-please-start-version -->

Latest release: [v1.154.0](https://github.com/s977043/river-review/releases/latest)

<!-- x-release-please-end -->

## What you get

What you get (namespaced by plugin name):

- Commands: `/river-review:setup-team`, `/river-review:review-local`, `/river-review:review-team`, `/river-review:challenge`, `/river-review:skill`, `/river-review:check`, `/river-review:pr`, `/river-review:qa` (Beta QA evidence audit)
- Skills: the orchestrator `river-review` plus `river-review-code`, `river-review-security`, `river-review-security-audit`, `river-review-performance`, `river-review-architecture`, `river-review-testing`, `river-review-frontend`, `river-review-docs`, `adversarial-review`, `review-team`, and `unknown-coverage-review`

Invoke a Skill as `/river-review:<skill-name>`. The Codex plugin distributes Skills only. [Commands, agents, and skills](https://river-review.the3396.com/guides/plugin/commands-and-skills.en/) describes each one.

Before authoring custom Skills, try the [Starter Cookbook](https://river-review.the3396.com/guides/starter-cookbook.en/). Follow [Creating your first Skill](https://river-review.the3396.com/tutorials/creating-your-first-skill.en/) when your team needs a new review criterion.

## Audit QA evidence (Beta)

River Review does not run QA. It takes the results of QA that the host (you or your agent) ran, as an evidence JSON, and audits it for missing evidence, contradictions, and stale revisions ([ADR-017](docs/adr/017-qa-evidence-intake.md)). The feature is Beta, and the evidence format may change in minor versions. The formats of the audit result and completion assessment files are Experimental and may change without notice.

In Claude Code, try it with `/river-review:qa`. The plugin bundles the converter and the CLI. For now there is no way to pass the population of acceptance criteria, so no criterion is verified. For the commands, how to read the output, and the limits, see [Audit QA evidence from the plugin](https://river-review.the3396.com/guides/plugin/qa-evidence.en/).

## Documentation

- **First run**: [Quickstart](https://river-review.the3396.com/guides/quickstart.en/)
- **Deciding whether to adopt**: [AI code review tools compared](https://river-review.the3396.com/comparison/ai-code-review-tools-en/) / [Use-case recipes](https://river-review.the3396.com/use-cases/use-cases-index-en/)
- **Team workflow**: [Two-stage review gate](https://river-review.the3396.com/guides/two-stage-review-gate.en/)
- **GitHub Actions**: [GitHub Actions guide](https://river-review.the3396.com/guides/github-actions.en/)
- **Skills and schemas**: [Skill Catalog](https://river-review.the3396.com/reference/skills-catalog.en/) / [Schema](https://river-review.the3396.com/reference/skill-schema.en/)
- **CLI contract**: [CLI reference](https://river-review.the3396.com/reference/runner-cli-reference.en/)
- **Troubleshooting**: [Troubleshooting](https://river-review.the3396.com/guides/troubleshooting.en/)
- **Roadmap**: [ROADMAP.md](./ROADMAP.md) / [Issues](https://github.com/s977043/river-review/issues)

The source of truth for official website documentation is `pages/`. Maintainer notes in `docs/` are not included on the published website, but both directories are publicly readable on GitHub. [Documentation policy](docs/policy/DOCUMENTATION.md)

### Practical example

[Testing review criteria with exception handling (Qiita, Japanese)](https://qiita.com/mine_take/items/9e228e518be155b01bd9) pairs a swallowed exception with a handled one and records the expected judgment for each. [CodeRabbit Japan featured the article](https://x.com/coderabbitaija/status/2133010482642477081) on Day 15 of its 2026 Advent Calendar.

## FAQ

**Does this replace ESLint, type checking, or static analysis?** No. River Review complements deterministic checks with judgment across artifacts such as implementation plans and tests.

**Does a review verdict automatically approve a change?** No. Findings and verdicts are decision inputs; humans or the calling workflow own final GO / NO-GO and approval.

See the [FAQ](https://river-review.the3396.com/guides/faq.en/) and [security model](https://river-review.the3396.com/explanation/security-model-en/) for more.

## Contributing and security

Bug reports, improvements, and documentation contributions are welcome.

- [Ask a question](https://github.com/s977043/river-review/discussions/categories/q-a)
- [Contribution guide](.github/CONTRIBUTING.en.md) / [Code of Conduct](.github/CODE_OF_CONDUCT.md)
- [Private vulnerability reporting](.github/SECURITY.md) (do not disclose vulnerabilities in public issues)
- [Practice evolution policy](https://river-review.the3396.com/guides/governance/practice-evolution-en/)

## License

See [LICENSE-CODE](LICENSE-CODE) (MIT) for code and [LICENSE-CONTENT](LICENSE-CONTENT) (CC BY 4.0) for documentation and media. The root [LICENSE](LICENSE) text is MIT. The other license files currently refer to Apache-2.0 for scaffolding/configuration, which conflicts with that root text; the exact scope is being reviewed in [Issue #2721](https://github.com/s977043/river-review/issues/2721).
