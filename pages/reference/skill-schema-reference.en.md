# Skill Schema Reference

All skills in River Review must conform to JSON schema located at:

```text
/schemas/skill.schema.json
```

## Required fields

The required fields, how to name the `id`, and how fields are normalized at load time are covered in [Skill Schema](./skill-schema.en.md#required-fields).

## Example

```yaml
---
id: python-sqlinj
name: Python SQL Injection Check
description: Detects SQL injection patterns in Python code
category: midstream
applyTo:
  - '**/*.py'
tags: ['security', 'owasp']
---
# instructions...
```

### Example with trigger wrapper

```yaml
---
id: python-sqlinj
name: Python SQL Injection Check
description: Detects SQL injection patterns in Python code
category: midstream
trigger:
  phase: midstream
  files:
    - '**/*.py'
tags: ['security', 'owasp']
---
# instructions...
```

## Loading Stages

Skill fields correspond to three stages of [Progressive Disclosure](../explanation/progressive-disclosure.en.md).

| Stage           | Timing                | Fields                                                                                                                                                 |
| --------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1: Metadata     | Always (at startup)   | `id`, `name`, `description`, `category`, `phase`, `applyTo`, `tags`, `severity`, `inputContext`, `outputKind`, `modelHint`, `dependencies`, `priority` |
| 2: Instructions | After skill selection | `body` (Markdown body)                                                                                                                                 |
| 3: References   | At review execution   | `prompt.system`, `prompt.user`, `fixtures/`, `golden/`, Riverbed Memory entries                                                                        |

Stage 1 fields are used for filtering and routing. Stage 2 and beyond are used for LLM prompt construction. The loader is designed to complete skill selection using only Stage 1 metadata.
