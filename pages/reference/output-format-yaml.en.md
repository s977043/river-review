---
id: output-format-yaml-en
title: YAML Output Format (Scoring + Verdict)
description: River Review YAML output format with scoring and verdict model.
---

River Review emits a structured YAML block plus a human-readable summary when you pass `--output yaml` (CLI) or `output_format: yaml` (GitHub Action). This format targets external CI integrations and BI dashboards.

## CLI

River Review is not published to npm (project policy). Run the CLI inside the repository with `npm run river -- ...`.

```bash
npm run river -- run . --output yaml
```

## GitHub Action

```yaml
- uses: s977043/river-review/runners/github-action@v1.22.0
  with:
    output_format: yaml
```

## Sample output

```yaml
review:
  phase: midstream
  timestamp: '2026-04-18T00:00:00Z'
  verdict: human-review-recommended
  scores:
    overall: 94
    readability: 100
    extensibility: 100
    performance: 80
    security: 100
    maintainability: 90
  derived: true # scores are heuristic, not AI-generated
  high_risk_reasons:
    - security
  summary: '2 findings: 1 major / 1 minor. Overall score 94/100 (human-review-recommended).'
  findings:
    - severity: major
      category: performance
      file: 'src/Repository/OrderRepository.php'
      line: 128
      title: 'N+1 query in loop'
      detail: 'Eager load relations'
      suggestion: 'Use with()'
    - severity: minor
      category: maintainability
      file: 'src/Repository/OrderRepository.php'
      line: 40
      title: 'Missing test for empty result'
      detail: 'No test covers an empty order list'
      suggestion: 'Add a test for the empty case'
```

A Japanese human-readable summary (score / verdict / per-axis breakdown / finding counts by severity) follows the YAML block. Sample (matching the YAML above):

```markdown
## レビュー結果

結果(スコア): **94/100**
判定: **human-review-recommended**

内訳:

- 可読性: 100/100
- 拡張性: 100/100
- パフォーマンス: 80/100
- セキュリティ: 100/100
- 保守性: 90/100

指摘: critical 0 / major 1 / minor 1 / info 0

> スコアは severity と axis から決定論的に算出された **参考値** です (`derived: true`)。自動承認判定の根拠としては使用せず、HITL レビューと併用してください。
```

`high_risk_reasons` is built from the `plan.impactTags` values `security` / `migration` / `auth` / `payment`, plus `critical-finding` when a critical finding exists. When none applies, the key is omitted.

### auto-approve example

When overall ≥90 / security ≥95 / critical=0 / major=0 (no `high_risk_reasons` applies, so the key is not emitted):

```yaml
review:
  phase: midstream
  timestamp: '2026-04-20T09:00:00Z'
  verdict: auto-approve
  scores:
    overall: 98
    readability: 90
    extensibility: 100
    performance: 100
    security: 100
    maintainability: 100
  derived: true # scores are heuristic, not AI-generated
  summary: '1 findings: 1 minor. Overall score 98/100 (auto-approve).'
  findings:
    - severity: minor
      category: readability
      file: 'src/utils/format.ts'
      line: 42
      title: 'Variable name too short'
      detail: '`x` is ambiguous in this context'
      suggestion: 'Rename to `offsetX`'
```

### human-review-required example

When critical ≥1 or overall &lt;70. Even with an overall of 88, one critical finding makes the verdict `human-review-required`:

```yaml
review:
  phase: midstream
  timestamp: '2026-04-20T10:00:00Z'
  verdict: human-review-required
  scores:
    overall: 88
    readability: 90
    extensibility: 100
    performance: 100
    security: 50
    maintainability: 100
  derived: true # scores are heuristic, not AI-generated
  high_risk_reasons:
    - security
    - critical-finding
  summary: '2 findings: 1 critical / 1 minor. Overall score 88/100 (human-review-required).'
  findings:
    - severity: critical
      category: security
      file: 'src/auth/login.ts'
      line: 87
      title: 'SQL injection risk'
      detail: 'User input concatenated directly into query string'
      suggestion: 'Use parameterized queries'
    - severity: minor
      category: readability
      file: 'src/auth/login.ts'
      line: 12
      title: 'Magic number'
      detail: '`3600` should be a named constant'
      suggestion: 'Extract to `SESSION_TTL_SECONDS`'
```

## Scoring model

### 5 axes

| axis            | Japanese       | Area                                                       |
| --------------- | -------------- | ---------------------------------------------------------- |
| readability     | 可読性         | Naming, structure, clarity                                 |
| extensibility   | 拡張性         | Architecture, dependency direction, separation of concerns |
| performance     | パフォーマンス | N+1, loop I/O, query efficiency                            |
| security        | セキュリティ   | Input validation, auth, sensitive data handling            |
| maintainability | 保守性         | Test quality, pattern conformance                          |

### Axis classification

If a finding's `category` is one of the 5 axes, that is its axis; otherwise keywords in its `ruleId` determine the axis. Patterns live in `src/lib/scoring/rubric.mjs` as `AXIS_PATTERNS`.

| Pattern                                       | axis                       |
| --------------------------------------------- | -------------------------- |
| `rr-*-sec-*`, `*-security-*`, `*-auth-*`      | security                   |
| `rr-*-perf-*`, `*-n-plus-one-*`, `*-query-*`  | performance                |
| `rr-*-arch-*`, `*-depend-*`, `*-layer-*`      | extensibility              |
| `rr-*-read-*`, `*-naming-*`, `*-complexity-*` | readability                |
| `rr-*-test-*`, `*-coverage-*`                 | maintainability            |
| (otherwise)                                   | maintainability (fallback) |

### Deduction table

Each axis starts at 100 and is deducted per finding by severity.

| severity | security | other axes |
| -------- | -------- | ---------- |
| critical | -50      | -30        |
| major    | -30      | -20        |
| minor    | -15      | -10        |
| info     | -5       | -3         |

`overall` is the arithmetic mean of the 5 axis scores.

## Verdict

| verdict                    | Condition                                               | Meaning                                                                                         |
| -------------------------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `auto-approve`             | overall ≥90 AND security ≥95 AND critical=0 AND major=0 | Recommended for auto-approval. **HITL policy still applies**; humans make the final merge call. |
| `human-review-recommended` | Not the above AND critical=0 AND overall ≥70            | Human review recommended.                                                                       |
| `human-review-required`    | critical ≥1 OR overall &lt;70                           | Human review required.                                                                          |

## Important caveats

- **`derived: true` flag**: The score is a deterministic, heuristic indicator—not an LLM-generated qualitative judgment. Do not use it as the sole merge criterion.
- **`auto-approve` does not override HITL**: River Review's policy assumes human review. The `auto-approve` verdict is an informational signal for automation tools, not a delegation of merge authority.
- **Rubric customization**: Currently hardcoded in `src/lib/scoring/rubric.mjs`. Per-project tuning via `config/scoring-rubric.json` is a future work item.

## References

- `src/lib/scoring/engine.mjs` — scoring implementation
- `src/lib/scoring/rubric.mjs` — axis patterns and deduction table
- `src/lib/output-formatters/yaml.mjs` — YAML emitter
- `schemas/review-artifact.schema.json` — internal schema (v1, compatible with this output)
