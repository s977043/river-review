# How to Write Skills

In River Review, checks for each phase are added as "skills". Skills are defined using YAML frontmatter + Markdown and must comply with `schemas/skill.schema.json`.

## Basic Rules

- Focus on one perspective per skill (e.g., security, performance, pre-release checks).
- Follow [Skill Schema](../reference/skill-schema.en.md#required-fields) for the required fields and how to name the `id`.
- Write `category` (`core` / `upstream` / `midstream` / `downstream`) and place the file at `skills/<category>/<id>/SKILL.md` (e.g., `skills/upstream/architecture/SKILL.md`). For the steps, see [Adding a Skill](../guides/add-new-skill.en.md).
- You do not need to write `phase`. The loader derives it from `category`.

## Sample

```markdown
---
id: architecture
name: Architecture Consistency Check
description: Verify alignment with ADRs and design guides in the upstream phase.
category: upstream
applyTo:
  - 'docs/adr/**/*.md'
severity: major
tags: [architecture, decision-record]
---

- Verify that changes do not contradict existing ADRs.
- If a new decision is needed, prompt the creation of an ADR draft.
- Check if the impact scope and risks are explicitly stated.
```

After saving, run `npm run skills:validate` to perform schema validation.
