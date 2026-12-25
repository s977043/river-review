# メタデータ・フィールド

スキルのメタデータは front matter で管理する。指示の実行前に解析できる状態を保ち、すべてのフィールドは `/schemas/skill.schema.json` を使用したチェックに合格させる。

フィールドの定義は [スキルスキーマ概要](./skill-schema.md) に一本化している。

- 必須フィールドと `id` の付け方: [必須フィールド](./skill-schema.md#required-fields)
- 読み込み時に `category` / `phase` / `applyTo` がどう補われるか: [正規化の流れ](./skill-schema.md#normalization)
- 任意フィールドを含む全フィールドの一覧: [フィールド](./skill-schema.md#fields)
- どのフィールドがどの読み込み段階で使われるか: [スキルスキーマ・リファレンス](./skill-schema-reference.md)
