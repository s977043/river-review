# Install the plugin

River Review is distributed as a plugin for Claude Code and Codex. This page is the canonical source for installation. Other pages show only the shortest commands and link here.

For normal plugin use, **no River Review-specific LLM API key is required**. The agent's own model applies the skills.

Sign in to Claude Code or Codex. In a Git repository, edit a tracked file and check the changes with `git diff`. Run slash commands inside Claude Code and `codex plugin` commands in your terminal.

## Before you install {#before-install}

The Claude Code plugin distributes two hooks in `hooks/hooks.json`.

- **The PostToolUse hook rewrites your working tree**: after Write / Edit / MultiEdit, the adopting project's prettier formats changed files in place (`--write`). If prettier is not installed in the project, nothing is formatted.
- **The Stop hook does not write to the working tree**: it writes a Review Artifact to `$TMPDIR/river-review-task-checkpoint/`. Set `RIVER_TASK_CHECKPOINT_HOOK=0` to stop it.
- **Disable**: run `claude plugin disable river-review@river-review-marketplace`. There is no setting that stops only the PostToolUse hook.
- **Uninstall**: run `claude plugin uninstall river-review@river-review-marketplace`.
- **Files already formatted**: the hook keeps no copy of the content before formatting. Check them with `git diff` and revert them yourself if needed.

For the target extensions and the conditions under which the hooks run, see [Update, disable, and uninstall](./update-and-uninstall.en.md).

## Claude Code

### 1. Add the marketplace

```text
/plugin marketplace add s977043/river-review
```

The marketplace name is `river-review-marketplace` (the `name` in `.claude-plugin/marketplace.json`).

### 2. Install the plugin

```text
/plugin install river-review@river-review-marketplace
```

```text
/reload-plugins
```

To install from a terminal, use the `claude plugin` subcommands.

```bash
claude plugin marketplace add s977043/river-review
```

```bash
claude plugin install river-review@river-review-marketplace
```

The default scope of `claude plugin install` is `user`. To install into another scope, check `claude plugin install --help`.

### 3. Check that it works

```text
/river-review:review-local
```

The review target is decided as follows.

- Uncommitted changes to tracked files (`git diff` and `git diff --cached`) are the target. Untracked files are excluded until you `git add` them.
- Only when there are no uncommitted changes, the diff of `origin/<default branch>...HEAD` becomes the target.
- In that case the command looks up the default branch name with `gh repo view` and runs `git fetch origin <default branch>`, so it contacts the remote.
- The first line of the output states which target was used.

Check that the review covers your uncommitted changes. For a reported issue, compare the file, line and impact with `git diff` and the actual behavior.

Commands are namespaced as `/river-review:<name>`. For the full list, see [Commands, agents, and skills](./commands-and-skills.en.md).

## Codex

### 1. Add the marketplace

```bash
codex plugin marketplace add s977043/river-review
```

### 2. Add the plugin

```bash
codex plugin marketplace list
```

```bash
codex plugin add river-review@river-review-marketplace
```

```bash
codex plugin list
```

If `codex plugin list` stops responding, press `Ctrl+C` in the terminal. Check just the River Review marketplace:

```bash
codex plugin list --marketplace river-review-marketplace
```

Check that `river-review@river-review-marketplace` is listed as `installed, enabled`.

### 3. Review your changes

Start a new Codex session in that repository and ask “Use `$river-review:river-review-code` to review my current changes.”

Check that the review covers the change you saw in `git diff`. For example, if you change `double(n)` from `return n * 2` to `return n + 2` in `math.js`, look for a finding that points to the changed line and explains why `double(3)` now returns `5` instead of `6`. The wording can vary. If the review reports no changes, check `git diff` in the same repository.

### What Codex can use

`.codex-plugin/plugin.json` declares only `skills` (`./skills/agent-skills/`) and `interface` metadata. It does not declare `commands` or `agents`. What Codex can use is the bundled skills; slash commands such as `/river-review:review-local` and the `river-review` sub-agent are not part of its distribution manifest.

For the manual fallback without the marketplace (such as `scripts/setup-codex.sh`), see [Agent workflow](../agent-workflow.en.md#codex-cli).

## Pin a version

For a reproducible installation, pin the release tag available at the time. Releases are listed on [GitHub Releases](https://github.com/s977043/river-review/releases).

## Next

- [First review](../quickstart.en.md)
- [Prepare for team use](./team-setup.en.md)
- [Update, disable, and uninstall](./update-and-uninstall.en.md)
- [Troubleshooting](../troubleshooting.en.md#plugin)
