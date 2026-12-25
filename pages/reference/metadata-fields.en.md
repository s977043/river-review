# Metadata Fields

Keep skill metadata in front matter so it can be parsed before the instructions run. Every field must pass checks using `/schemas/skill.schema.json`.

Field definitions live in one place: [Skill Schema](./skill-schema.en.md).

- Required fields and how to name the `id`: [Required fields](./skill-schema.en.md#required-fields)
- How `category` / `phase` / `applyTo` are filled in at load time: [Normalization flow](./skill-schema.en.md#normalization)
- Every field, including optional ones: [Fields](./skill-schema.en.md#fields)
- Which fields are used at which loading stage: [Skill Schema Reference](./skill-schema-reference.en.md)
