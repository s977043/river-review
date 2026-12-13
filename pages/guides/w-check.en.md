# W-Check (Double Review) Guide

## Overview

**W-check** (double review) is a feature that passes existing review results from other AI reviewers or human reviewers into River Review for re-verification. River Review cross-references the provided review results against the PR diff, validates the reality of each finding, and outputs a consolidated merge recommendation.

Typical use cases:

- Merge a Claude Code review with a Codex review to catch blind spots each reviewer may have missed
- Cross-check a human reviewer's findings against an AI review to remove hallucinated references
- Triage results from multiple AI tools run in parallel into a single, consolidated output

`--ensemble` merges each reviewer's output file into a single `review-external` artifact, and the synthesis skill cross-checks it against the PR diff before emitting one of three verdicts.

```mermaid
flowchart LR
  F[".river/reviews/*.md<br/>reviewer outputs"] -->|--ensemble| E["review-external"]
  S["review-self<br/>(optional)"] --> Y
  E --> Y["synthesis skill<br/>dedup and hallucination check"]
  D["PR diff"] -->|cross-check| Y
  Y --> V["verdict"]
  V --> M["merge-ready"]
  V --> H["human-review"]
  V --> B["block"]
  classDef focal stroke-width:3px
  class Y focal
```

## Quick Start

If you are using W-check for the first time, the following steps get it running from scratch.

1. **Run each AI reviewer and save its output to a Markdown file**

   Example: using Codex and Gemini

   ```bash
   # Save the Codex review output
   codex review > codex-review.md

   # Save the Gemini review output
   gemini review > gemini-review.md
   ```

   Free-form UTF-8 Markdown is fine (no specific schema required).
   See "[Artifact Specification](#artifact-specification)" for details.

2. **Place the review result files in `.river/reviews/`**

   ```bash
   mkdir -p .river/reviews
   cp codex-review.md .river/reviews/codex.md
   cp gemini-review.md .river/reviews/gemini.md
   # A self-review can be passed separately (see the next step)
   ```

3. **Run `river review exec`**

   ```bash
   river review exec \
     --ensemble .river/reviews/ \
     --phase midstream
   ```

   To pass a self-review as well:

   ```bash
   river review exec \
     --artifact review-self=./self-review.md \
     --ensemble .river/reviews/ \
     --phase midstream
   ```

4. **Interpret the output**

   The synthesis skill deduplicates findings and checks them for hallucinations, then emits one of the following verdicts:

   | Verdict        | Meaning                                                                                              |
   | -------------- | ---------------------------------------------------------------------------------------------------- |
   | `merge-ready`  | No confirmed critical / major findings → safe to merge                                               |
   | `human-review` | A confirmed major finding, or a finding that needs human judgment remains → human review recommended |
   | `block`        | One or more confirmed critical findings → merge on hold                                              |

   For details on the output format, see "[Output Example](#how-the-synthesis-skill-works)".

> **Degraded mode**: W-check still runs if either artifact is missing, but accuracy is lower than when both are provided. See "[Artifact Specification](#artifact-specification)" for details.

## Artifact Specification

W-check accepts two artifact types as input: `review-self` and `review-external`.

| Field               | `review-self`                                          | `review-external`                                      |
| ------------------- | ------------------------------------------------------ | ------------------------------------------------------ |
| Role                | Implementer's own self-review                          | Output from an external AI or human reviewer           |
| Format              | UTF-8 Markdown free-form (no specific schema required) | UTF-8 Markdown free-form (no specific schema required) |
| Required / Optional | Optional                                               | Optional                                               |
| On missing          | W-check skills skip that input                         | W-check skills skip that input                         |
| Internal provenance | Tracked as `self-review`                               | Tracked as `ai-review` or `human-review`               |

Both artifacts are optional. W-check will still run if only one is provided (degraded mode), but having both enables higher-fidelity synthesis.

For full details, see the `review-self` / `review-external` section in [`pages/reference/artifact-input-contract.md`](../reference/artifact-input-contract.md).

## Running via CLI

### Pattern 1: Specify files individually

```bash
river review exec \
  --artifact review-self=./self-review.md \
  --artifact review-external=./codex-review.md \
  --phase midstream
```

### Pattern 2: Use `--ensemble` to pass a directory at once

Place multiple review result files in a directory and pass them all at once. `--ensemble` merges all `*.md` files in the specified directory in alphabetical order by filename and treats the result as the `review-external` artifact.

```bash
mkdir -p .river/reviews
# Place each review result .md in .river/reviews/
# e.g., .river/reviews/codex.md, .river/reviews/gemini.md, .river/reviews/human.md
river review exec \
  --ensemble .river/reviews/ \
  --phase midstream
```

If both `--artifact review-external` and `--ensemble` are specified, `--artifact review-external` takes precedence (if `--artifact` comes first, `--ensemble` is ignored with a warning; if it comes later, it overrides silently).

## Setting Up in GitHub Actions

GitHub Actions `inputs` do not yet have a field for `review-self` / `review-external` (planned for a future release). As a workaround, you can call `dist/index.mjs` directly to achieve equivalent behavior.

### Recommended: pass review files through artifacts

GitHub Actions repository/environment variables (`vars.*`) have a **48 KB limit** for storing multi-line Markdown, and large review outputs are **silently truncated**. Use `actions/upload-artifact` / `actions/download-artifact` to pass the files instead.

```yaml
jobs:
  ai-reviews:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6

      - name: Run Codex review
        run: codex review > codex-review.md
        # Adjust to the command of each AI tool

      - name: Upload review artifacts
        uses: actions/upload-artifact@v4
        with:
          name: ai-reviews
          path: |
            codex-review.md

  w-check:
    needs: ai-reviews
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pull-requests: write
    steps:
      - uses: actions/checkout@v6

      - name: Download review artifacts
        uses: actions/download-artifact@v4
        with:
          name: ai-reviews
          path: .river/reviews/

      - name: Run W-check
        run: |
          node runners/github-action/dist/index.mjs run . \
            --phase midstream \
            --ensemble .river/reviews/
        env:
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

> **Note**: The `runners/github-action/dist/index.mjs` path assumes the repository's checkout path. `github.action_path` is only valid inside a composite action, so it cannot be used directly from a caller workflow. Once calling River Review as an Action with `uses: s977043/river-review@vX.Y.Z` is supported for this, migrate to that form.

## How the Synthesis Skill Works

The synthesis step of W-check is handled by the `independent-review-synthesis` skill (`recommended: true`). It operates in three main steps:

1. **Deduplicate**: When multiple reviewers flag the same location, findings are merged into a single entry based on file path, line range, and evidence text similarity.
2. **Hallucination guard**: Each finding's `evidence` is checked against the actual diff and source files. Findings that reference non-existent code are classified as `dismissed-hallucination` and excluded from the final output.
3. **Merge recommendation**: Based on the presence of confirmed critical / major findings, the skill emits one of `merge-ready`, `human-review`, or `block`.

### Output Example

The following is an example of the JSON structure emitted by the synthesis skill (field names are defined in [`schemas/output.schema.json`](../../schemas/output.schema.json)):

```json
{
  "summary": {
    "issueCountBySeverity": { "critical": 1, "major": 0, "minor": 1, "info": 0 },
    "issueCountByPhase": { "upstream": 0, "midstream": 2, "downstream": 0 },
    "notes": "verdict: block — confirmed critical finding present"
  },
  "issues": [
    {
      "id": "w-001",
      "ruleId": "independent-review-synthesis",
      "title": "Possible SQL injection",
      "message": "User input is interpolated directly into the query. Switch to parameterized binding.",
      "severity": "critical",
      "phase": "midstream",
      "file": "src/db/query.ts",
      "line": 42,
      "status": "verified",
      "evidence": ["+ const sql = `SELECT * FROM users WHERE id = ${userInput}`"]
    },
    {
      "id": "w-002",
      "ruleId": "independent-review-synthesis",
      "title": "Reference to non-existent function",
      "message": "The validateInput() function cited by the reviewer does not appear in the diff and has been excluded.",
      "severity": "minor",
      "phase": "midstream",
      "file": "src/utils/validate.ts",
      "line": 10,
      "status": "suppressed",
      "evidence": []
    }
  ]
}
```

`status: "verified"` means the finding was confirmed against the actual diff. `status: "suppressed"` means the finding was excluded (e.g., hallucinated reference). The verdict (`merge-ready` / `human-review` / `block`) is recorded in `summary.notes`. For the complete output schema, see [`schemas/output.schema.json`](../../schemas/output.schema.json).

Full skill reference: [`skills/midstream/independent-review-synthesis/SKILL.md`](https://github.com/s977043/river-review/blob/main/skills/midstream/independent-review-synthesis/SKILL.md)

## Related Pages

- [Artifact Input Contract](../reference/artifact-input-contract.md) — full specification of `review-self` / `review-external`
- [Independent Review Synthesis skill](https://github.com/s977043/river-review/blob/main/skills/midstream/independent-review-synthesis/SKILL.md) — complete synthesis skill rules
- [GitHub Actions Setup](./github-actions.md) — basic GitHub Actions configuration
