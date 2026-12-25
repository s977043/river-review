# スキルの作り方

River Review では、各フェーズ向けのチェックを「スキル」として追加します。スキルは YAML frontmatter + Markdown で定義し、`schemas/skill.schema.json` に準拠します。

## 基本ルール

- 1スキルにつき1つの観点に絞る（例: セキュリティ、パフォーマンス、リリース前チェック）
- 必須フィールドと `id` の付け方は [スキルスキーマ概要](../reference/skill-schema.md#required-fields) に従う
- `category`（`core` / `upstream` / `midstream` / `downstream`）を書き、ファイルは `skills/<category>/<id>/SKILL.md` に置く（例: `skills/upstream/architecture/SKILL.md`）。手順は [スキルを追加する](../guides/add-new-skill.md) を参照する
- `phase` は書かなくてよい。ローダーが `category` から決める

## サンプル

```markdown
---
id: architecture
name: アーキテクチャ整合性チェック
description: ADR と設計ガイドに沿っているかを上流で確認する。
category: upstream
applyTo:
  - 'docs/adr/**/*.md'
severity: major
tags: [architecture, decision-record]
---

- 変更が既存の ADR と矛盾しないかを確認する。
- 新しい決定が必要な場合、ADR のドラフト作成を促す。
- 影響範囲やリスクが明記されているかをチェックする。
```

保存後、`npm run skills:validate` を実行するとスキーマ検証を行えます。
