# Skill Template

This directory contains the template structure for creating new skills in the Skill Registry format.

## Structure

```text
<skill-name>/
├── SKILL.md                # Skill metadata (frontmatter) and instructions
├── prompt/                 # Prompt files (optional)
│   ├── system.md          # System prompt
│   └── user.md            # User prompt
├── fixtures/              # Test input data (optional)
├── golden/                # Expected outputs (optional)
├── eval/                  # Evaluation configuration (optional)
│   └── promptfoo.yaml    # promptfoo config
└── README.md              # Usage documentation
```

## Usage

1. **Generate a new skill** from this template (creates `skills/<phase>/<skill-name>/`):

   ```bash
   npm run create:skill
   ```

2. **Edit the `SKILL.md` frontmatter**:
   - Update required fields: `id`, `version`, `name`, `description`
   - Set trigger conditions: `phase`, `applyTo`
   - Configure optional fields as needed

3. **Create prompt files** (if using separate files):
   - `prompt/system.md`: Define the reviewer role and rules
   - `prompt/user.md`: Define the input format and expected output

4. **Add test fixtures** (optional but recommended):
   - Create sample inputs in `fixtures/`
   - Create expected outputs in `golden/`
   - Configure evaluation in `eval/promptfoo.yaml`

5. **Validate** the skill:

   ```bash
   npm run skills:validate
   ```

6. **Test** with promptfoo (if configured):

   ```bash
   cd skills/<phase>/<skill-name>
   npx promptfoo eval
   ```

## Migration from Legacy Formats

If you have a skill that keeps its metadata in `skill.yaml`, or a single `.md` file directly under `skills/<category>/`:

1. Create `skills/<category>/<skill-name>/SKILL.md`
2. Move the metadata into the `SKILL.md` frontmatter and the instructions below it
3. Do not leave a `skill.yaml` behind: the loader reads only `skill.yaml` when both exist

## References

- [Skill YAML Specification](../../../docs/specs/skill-yaml-spec.md)
- [promptfoo Documentation](https://www.promptfoo.dev/)
