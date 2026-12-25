# Getting Started with River Review

River Review is an OSS framework that codifies review standards as versioned, repo-owned Skills. It covers the flow from Upstream design to Midstream implementation and Downstream QA.

This tutorial helps you run your first review using the GitHub Action. For the fastest local trial with no API key, start with the plugin path in the [Quickstart](../guides/quickstart.en.md); this page covers adding River Review to CI.

## Prerequisites

### Repository secret (only for the AI review)

To run the **AI review on this headless GitHub Action path**, register an OpenAI API key (`OPENAI_API_KEY` or `RIVER_OPENAI_API_KEY`) as a repository secret.

1. Open **Settings → Secrets and variables → Actions** in your GitHub repository.
2. Click **New repository secret**, set the name to `OPENAI_API_KEY`, and paste your API key as the value (if you use `RIVER_OPENAI_API_KEY`, change `env` in the workflow below to the same name).

> **Note:** `dry_run: true` in the sample workflow skips the actual LLM API calls. To get real review output, register the secret and change `dry_run` to `false`. Anthropic and Google keys are not supported on this path (see the [GitHub Actions guide](../guides/github-actions.en.md) for workflow settings).
>
> **What works without a key:** the mechanical checks (hard-coded secrets, merge conflict markers, leftover `.only`, and other deterministic checks) still run. In normal agent-driven use (Claude Code etc. applying the skills directly), no key is needed at all (see [the execution model](../explanation/what-is-river-review.en.md)).

---

## 1. Install / Enable

Add the following workflow:

```yaml
name: River Review
on:
  pull_request:

jobs:
  review:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pull-requests: write
      issues: write
    steps:
      - uses: actions/checkout@v6
        with:
          fetch-depth: 0
      - uses: s977043/river-review/runners/github-action@v1.22.0
        with:
          phase: midstream
          dry_run: true # set false to call external APIs
          debug: true # show merge base, token estimates, prompt preview
        env:
          OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
```

> Pin to a release tag such as `@v1.22.0` for stability.
>
> `dry_run` defaults to `true`; if you omit it, no LLM is called. Posting the PR comment requires `issues: write`.

## Preparing skills

The Action loads the skills bundled with it (under `skills/`), so it works without any skills in your repository.

To add your team's own rules, write them in `.river/rules.md` in your repository. See [Prepare for team use](../guides/plugin/team-setup.en.md) for what to write.

---

## 2. Run the review

Create a PR. River Review will automatically:

- detect changed files
- load relevant skills
- validate schema
- output structured review comments

You're ready to flow.

## 3. Check the results

When the PR is created, the Actions workflow runs automatically. You can see the results in two places:

- **PR comment thread**: River Review posts the results as a PR comment (when `comment` is `true`, the default). Even with `dry_run: true`, the comment includes the review plan and the mechanical check results. The LLM review results appear only with `dry_run: false` and a registered key.
- **Actions log**: the workflow run page shows token estimates, skill loading, and schema validation details (when `debug: true`).
