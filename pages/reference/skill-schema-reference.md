# スキルスキーマ・リファレンス

River Review のすべてのスキルは、以下の JSON スキーマに準拠する必要があります:

```text
/schemas/skill.schema.json
```

## 必須フィールド

必須フィールド、`id` の付け方、読み込み時の正規化は [スキルスキーマ概要](./skill-schema.md#required-fields) にまとめています。

## 例

```yaml
---
id: python-sqlinj
name: Python SQL Injection Check
description: Python コード内の SQL インジェクションパターンを検出する
category: midstream
applyTo:
  - '**/*.py'
tags: ['security', 'owasp']
---
# 指示...
```

### trigger ラッパーを使用した例

```yaml
---
id: python-sqlinj
name: Python SQL Injection Check
description: Python コード内の SQL インジェクションパターンを検出する
category: midstream
trigger:
  phase: midstream
  files:
    - '**/*.py'
tags: ['security', 'owasp']
---
# 指示...
```

## Loading Stages

スキルのフィールドは、[Progressive Disclosure](../explanation/progressive-disclosure.md) の 3 段階に対応しています。

| Stage           | タイミング     | フィールド                                                                                                                                             |
| --------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1: Metadata     | 常時（起動時） | `id`, `name`, `description`, `category`, `phase`, `applyTo`, `tags`, `severity`, `inputContext`, `outputKind`, `modelHint`, `dependencies`, `priority` |
| 2: Instructions | スキル選択後   | `body`（Markdown 本文）                                                                                                                                |
| 3: References   | レビュー実行時 | `prompt.system`, `prompt.user`, `fixtures/`, `golden/`, Riverbed Memory entries                                                                        |

Stage 1 のフィールドはフィルタリングとルーティングに使用され、Stage 2 以降は LLM プロンプトの構築に使用されます。ローダーは Stage 1 のメタデータのみでスキル選択を完了できるように設計されています。
