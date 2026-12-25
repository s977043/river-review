---
id: output-format-yaml
title: YAML 出力フォーマット (Scoring + Verdict)
description: River Review の YAML 出力形式とスコアリング・判定モデル。
---

River Review は `--output yaml` / `output_format: yaml` で構造化 YAML + 人間向けサマリーを出力する。外部 CI との連携や BI ダッシュボードへの投入に使う。

## CLI

River Review は npm パッケージを公開しません。CLI はリポジトリ内で `npm run river -- ...` として実行します。

```bash
npm run river -- run . --output yaml
```

## GitHub Action

```yaml
- uses: s977043/river-review/runners/github-action@v1.22.0
  with:
    output_format: yaml
```

## 出力例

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

YAML ブロックの後に、人間向けの日本語サマリー（スコア / 判定 / 軸ごとの内訳 / severity 別の指摘件数）が付く。出力例（上記 YAML に対応）:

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

`high_risk_reasons` は `plan.impactTags` のうち `security` / `migration` / `auth` / `payment` と、critical 指摘があるときの `critical-finding` から作られる。該当が無ければキーごと省略される。

### auto-approve の例

overall ≥90 / security ≥95 / critical=0 / major=0 の場合（`high_risk_reasons` に該当が無いため、キーが出力されない）:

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

### human-review-required の例

critical ≥1 または overall &lt;70 の場合。overall が 88 でも critical 指摘が 1 件あるため `human-review-required` になる:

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

## Scoring モデル

### 5 軸

| axis            | 日本語         | 対象領域                           |
| --------------- | -------------- | ---------------------------------- |
| readability     | 可読性         | 命名・構造・明確さ                 |
| extensibility   | 拡張性         | アーキテクチャ・依存方向・責務分離 |
| performance     | パフォーマンス | N+1・ループ内 I/O・クエリ効率      |
| security        | セキュリティ   | 入力検証・認証認可・機密情報保護   |
| maintainability | 保守性         | テスト品質・パターン準拠           |

### axis 分類ルール

finding の `category` が 5 軸のいずれかならそれを axis とし、それ以外は `ruleId` に含まれるキーワードで axis を決定。patterns は `src/lib/scoring/rubric.mjs` の `AXIS_PATTERNS` を参照。

| パターン                                      | axis                       |
| --------------------------------------------- | -------------------------- |
| `rr-*-sec-*`, `*-security-*`, `*-auth-*`      | security                   |
| `rr-*-perf-*`, `*-n-plus-one-*`, `*-query-*`  | performance                |
| `rr-*-arch-*`, `*-depend-*`, `*-layer-*`      | extensibility              |
| `rr-*-read-*`, `*-naming-*`, `*-complexity-*` | readability                |
| `rr-*-test-*`, `*-coverage-*`                 | maintainability            |
| （上記以外）                                  | maintainability (fallback) |

### 減点表

axis 100 点満点で、finding の severity ごとに減点する。

| severity | security | その他 axis |
| -------- | -------- | ----------- |
| critical | -50      | -30         |
| major    | -30      | -20         |
| minor    | -15      | -10         |
| info     | -5       | -3          |

overall は 5 axis の平均値。

## Verdict（判定）

| verdict                    | 条件                                                    | 意味                                                          |
| -------------------------- | ------------------------------------------------------- | ------------------------------------------------------------- |
| `auto-approve`             | overall ≥90 AND security ≥95 AND critical=0 AND major=0 | 自動承認 **推奨**。ただし HITL 方針のため実マージは人間判断。 |
| `human-review-recommended` | 上記に該当しない AND critical=0 AND overall ≥70         | 人間レビュー推奨。                                            |
| `human-review-required`    | critical ≥1 OR overall &lt;70                           | 人間レビュー必須。                                            |

## 重要な注意事項

- **`derived: true` フラグ**: score は決定論的に算出された**参考値**であり、LLM による質的判断ではない。単独でマージ可否を判断しない。
- **`auto-approve` は HITL を上書きしない**: policy レベルで river-review は人間レビューを前提とする。`auto-approve` verdict は自動化ツールへの情報提供であって、merge 権限を委譲するものではない。
- **rubric のカスタマイズ**: 現行は `src/lib/scoring/rubric.mjs` 固定。プロジェクト別のチューニングは将来 `config/scoring-rubric.json` で外部化予定。

## 関連

- `src/lib/scoring/engine.mjs` — スコアリング実装
- `src/lib/scoring/rubric.mjs` — axis 分類パターン・減点表
- `src/lib/output-formatters/yaml.mjs` — YAML 出力生成
- `schemas/review-artifact.schema.json` — 内部 schema (v1、本出力と互換)
