# スキルスキーマ概要

River Review のスキルは、メタデータに YAML frontmatter を使用し、ガイダンスに Markdown を使用します。メタデータフィールドは `schemas/skill.schema.json` によって検証されます。

このページは、スキルの必須フィールドと読み込み時の正規化の正本です。ほかのページは必須フィールドの一覧を持たず、このページを参照します。

## 必須フィールド {#required-fields}

ローダー（`runners/core/skill-loader.mjs`）は frontmatter を正規化してから `schemas/skill.schema.json` で検証します。スキーマの `required` は `id` / `name` / `description` / `category` の 4 つですが、検証されるのは正規化後の値です。そのため、frontmatter に書く必要があるかどうかはフィールドごとに異なります。

| フィールド    | frontmatter での扱い                                                                                                                                                    |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`          | 必ず書く。規約は [ID の付け方](#id-convention) を参照。                                                                                                                 |
| `name`        | 必ず書く。人間が読めるスキル名。                                                                                                                                        |
| `description` | 必ず書く。スキルが何をチェックするかの簡潔な説明。                                                                                                                      |
| `category`    | 書くことを推奨する。省略すると、ファイルのパスにある `skills/<category>/` か、`phase`（`trigger.phase` を含む）から補われる。どちらからも決まらなければ検証で失敗する。 |
| `applyTo`     | `applyTo` / `files` / `path_patterns` のいずれか、または `trigger` 内の同名キーで書く。正規化で `applyTo` にまとめられ、どれも無ければ検証で失敗する。                  |

`phase` は書かなくてよいフィールドです。正規化で `category` から決まり直すため、`category` と食い違う値を書いても上書きされます（[正規化の流れ](#normalization) を参照）。

### ID の付け方 {#id-convention}

`id` は kebab-case（小文字英数字とハイフン）で、`rr-` などのプレフィックスを付けず、スキルを置くディレクトリ名と一致させます（例: `skills/midstream/security-basic/SKILL.md` の `id` は `security-basic`）。リポジトリにある `SKILL.md` はすべてこの規約に従っています。

## 正規化の流れ {#normalization}

ローダーは frontmatter を読み込んだあと、次の順で値を補い、最後に ajv でスキーマ検証します。

```mermaid
flowchart TD
  A[frontmatter 読み込み] --> B[applyTo に統一<br/>files / path_patterns]
  B --> C[trigger の展開<br/>トップレベル未指定のみ]
  C --> D[category の決定<br/>明示 → パス → phase]
  D --> E[phase の上書き]
  E --> F{ajv 検証}
  F -->|OK| G[読み込み成功]
  F -->|NG| H[検証エラー]
  classDef focal stroke-width:3px
  class D,E focal
```

| 段階            | 処理（`runners/core/skill-loader.mjs` の `normalizeMetadata`）                                                                                                        |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| applyTo に統一  | トップレベルの `applyTo` → `files` → `path_patterns` の順で最初に見つかった値を `applyTo` に入れる。                                                                  |
| trigger の展開  | トップレベルに `phase` / `applyTo` が無いときだけ、`trigger.phase` と `trigger.applyTo`（`files` / `path_patterns` も可）を使う。両方あればトップレベルが優先される。 |
| category の決定 | 有効な `category` が書かれていればそれを使う。無ければパスの `skills/` 直後のディレクトリ名、次に `phase` から推定する（`phase` が 2 値以上の配列なら `core`）。      |
| phase の上書き  | `category: core` なら 3 つの phase すべて。2 値以上の `phase` 配列はそのまま残す。それ以外は `category` と同じ値にする。                                              |
| 後片付けと検証  | `trigger` と `path_patterns` を取り除き、ajv で検証する。`outputKind` などスキーマに既定値があるフィールドは、このとき既定値で埋まる。                                |

レビュー時のスキル選択は、この正規化後の `phase` で照合します。`phase` は `category` から決まるので、`category` が実質のルーティングキーになります。

## フィールド {#fields}

- `id` (string, required): 一意の識別子（例: `security-basic`）。移動やリネームを行っても安定している。
- `name` (string, required): 人間が読めるスキル名。
- `description` (string, required): スキルが何をチェックするかの簡潔な説明。
- `category` (string, required): スキルのストリーム分類。`core` / `upstream` / `midstream` / `downstream` のいずれか。ルーティングの第一キー。
- `phase` (string | string[], optional): `upstream` / `midstream` / `downstream`。後方互換のために残されており、新規スキルでは `category` のみで十分。複数指定時は配列。
- `applyTo` (string[], required\*): スキルが評価すべきファイルのグロブパターン。`files` / `path_patterns` も別名として利用できる。
- `trigger` (object, optional): `phase` と `applyTo` (または `files`) のラッパー。トップレベルと `trigger` の値の両方が存在する場合、トップレベルが優先される。
- `tags` (string[], optional): 関連するスキルをグループ化するキーワード。
- `severity` (string, optional): 影響レベル。`info`/`minor`/`major`/`critical` のいずれか。
- `inputContext` (string[], optional): スキルが期待する必須入力。許可される値は `diff` | `fullFile` | `tests` | `adr` | `commitMessage` | `repoConfig` | `reviewSelf` | `reviewExternal` | `findingsPool` | `prDescription` | `qaEvidence`。
- `outputKind` (string[], optional, default `['findings']`): スキルによって生成される出力カテゴリ。許可される値は `findings` | `summary` | `actions` | `tests` | `metrics` | `questions` | `review-audit`。省略時は `findings` がデフォルトになる。
- `modelHint` (string, optional): モデル選択のヒント。`cheap`/`balanced`/`high-accuracy` のいずれか。
- `evaluationType` (string, optional): このスキルを実行する評価層。`deterministic` / `heuristic` / `agentic` のいずれか。`deterministic` は LLM を使わず外部コマンドで合否を決め、`heuristic` は純コードの detector が判定し、`agentic` は LLM が担当する。省略したスキルは従来どおりの挙動を保ち、レビュー計画の `executionOrder` はこの宣言から導出される。判断をどの層へ置くかの設計原則は [Judgment Placement](../explanation/judgment-placement.md) を参照。
- `deterministicGate` (object, optional): `evaluationType` が `deterministic` のスキルが実行するコマンドの宣言。`command` (string, required) / `args` (string[]) / `selfContained` (boolean) / `failSeverity` (`strict_block` | `bypass_warning`、既定 `strict_block`) を持つ。`command` は repo 側のファイルが指定する任意コマンドであり、実行は信頼境界（host が承認した設定）の内側に限る。
- `dependencies` (string[], optional): 必要なダウンストリームツール/リソース。例: `code_search` | `test_runner` | `adr_lookup` | `repo_metadata` | `coverage_report` | `tracing` | `custom:*`（拡張機能用）。
- `priority` (number, optional): プランナーなしで実行する際の順序ヒント（値が小さいほど先に実行）。

\* `applyTo` の代わりに書ける別名と `trigger` 内の書き方は [必須フィールド](#required-fields) を参照。

## YAML 例 (midstream performance)

```yaml
---
id: performance
name: Midstream Performance Budget Check
description: Flag midstream changes that risk latency regressions or heavy resource use.
category: midstream
phase: midstream # 後方互換のため併記可
tags:
  - performance
  - latency
severity: major
applyTo:
  - 'src/**/*.ts'
  - 'packages/**/src/**/*.{ts,js}'
---
Ensure changed code paths avoid unnecessary synchronous I/O and unbounded concurrency. Avoid repeated heavy computations. Recommend benchmarks when touching hot paths.
```

## trigger を使用した YAML 例

```yaml
---
id: performance
name: Midstream Performance Budget Check
description: Flag midstream changes that risk latency regressions or heavy resource use.
category: midstream
trigger:
  phase: midstream
  files:
    - 'src/**/*.ts'
---
Ensure changed code paths avoid unnecessary synchronous I/O and unbounded concurrency. Avoid repeated heavy computations. Recommend benchmarks when touching hot paths.
```
