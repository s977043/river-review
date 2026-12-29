# Quickstart (River Review)

The shortest way to try River Review is to **start from a local AI agent**. You do not need to author a Skill from scratch or prepare a CI API key first.

Sign in to Claude Code or Codex. In a Git repository, edit a tracked file and check the changes with `git diff`. Run slash commands inside Claude Code and `codex plugin` commands in your terminal.

## Path A: Try with Claude Code (recommended)

Full install details (terminal install, Codex, version pinning) are in [Install the plugin](./plugin/install.en.md).

Once the Claude Code plugin is installed, the adopting project's prettier formats changed files after each file edit and rewrites your working tree. For what the hooks do and how to stop them, read [Before you install](./plugin/install.en.md#before-install) first. Disable and uninstall steps are in [Update, disable, and uninstall](./plugin/update-and-uninstall.en.md).

### 1. Add the marketplace

```text
/plugin marketplace add s977043/river-review
```

Pin the release tag available at the time when you need a reproducible installation.

### 2. Install the plugin

```text
/plugin install river-review@river-review-marketplace
/reload-plugins
```

### 3. Review the current diff

```text
/river-review:review-local
```

The target is uncommitted changes to tracked files; untracked files are excluded until you `git add` them. For what happens, and what is contacted, when nothing is uncommitted, see "Check that it works" in [Install the plugin](./plugin/install.en.md).

The inputs, observed output, run conditions, and what was not checked for a run of v1.151.0 in throwaway repositories are in the [first-run record](https://github.com/s977043/river-review/blob/main/docs/evidence/first-run-v1.151.0/README.md) (Japanese). That run loaded the plugin for the session only; steps 1 and 2 above (installing from the marketplace) are not covered.

For focused review, bundled Skills include `river-review-security`, `river-review-performance`, `river-review-architecture`, and `river-review-testing`.

> Normal plugin usage needs **no additional River Review LLM API key**. Claude Code's own model applies the Skills.

## Path B: Try with Codex

Codex also installs from the marketplace.

```text
codex plugin marketplace add s977043/river-review
codex plugin marketplace list
codex plugin add river-review@river-review-marketplace
```

Start a new Codex session in that repository and ask “Use `$river-review:river-review-code` to review my current changes.” [Installation details](./plugin/install.en.md)

## Path C: Add post-PR review with GitHub Actions

Use GitHub Actions when you want a shared post-PR team check. This **headless execution** requires an LLM provider API key.

```yaml
name: River Review
on:
  pull_request:
    branches: [main]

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
      - uses: s977043/river-review/runners/github-action@v1
        with:
          phase: midstream
          dry_run: false
        env:
          OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
```

`dry_run` defaults to `true`, which makes no external API calls. To run the LLM review, set `dry_run: false` as in the example above.

For production use, pin the Action to a **concrete release tag available at adoption time** instead of the floating `@v1` major tag. See the [GitHub Actions guide](./github-actions.en.md) for details.

## What to do next

You do not need to create custom Skills on day one. Use this progression instead:

1. Pick reusable Skills / Skill Packs from the [Starter Cookbook](./starter-cookbook.en.md).
2. Adopt the [two-stage review gate](./two-stage-review-gate.en.md): local before PR, CI after PR.
3. Observe results through [Run store / regression comparison](./track-runs-and-regressions.en.md).
4. Only then codify team-specific judgment with [Creating your first Skill](../tutorials/creating-your-first-skill.en.md).
5. Keep Skill changes safe with fixture / golden / regression evals.

This gives you a progressive path: **use first → observe value → codify only the judgment your team actually needs**.
