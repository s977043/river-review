# Integrating with GitHub Actions

Wire River Review into your repository so every PR gets phase-aware feedback.

## 1. Add the workflow

Create `.github/workflows/river-review.yml`:

```yaml
name: River Review
on:
  pull_request:
    types: [opened, synchronize, reopened, ready_for_review]

jobs:
  review:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pull-requests: write
    steps:
      - uses: actions/checkout@v6
        with:
          fetch-depth: 0
      - uses: s977043/river-review/runners/github-action@v1.22.0
        with:
          phase: midstream
          dry_run: true
          debug: false
        env:
          OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
```

> Pin to a release tag such as `@v1.22.0` for stability.

This example uses `dry_run: true` (the default), so it calls no LLM and does not use `OPENAI_API_KEY`. Check the wiring first, then change it to `dry_run: false` when you switch to an LLM review.

## 2. Keep credentials out of the flow

- By default, River Review doesn't require credentials or API keys.
- If the reviewer needs extra context or external API access, pass tokens via repository or organization secrets and document which secrets are needed.

## 3. Tune for phases

- Set `category: upstream|midstream|downstream` in the skill frontmatter (`category` is the primary routing key; `phase` remains for backward compatibility).
- Use path filters in your workflow to restrict when the reviewer runs, if needed.

## 4. Validate on every push

Ensure the workflow runs `npm run skills:validate` so schema changes are caught early. For larger repos, consider a pre-commit hook or a dedicated CI job for validation.
