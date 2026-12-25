import { existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { input, select, confirm } from '@inquirer/prompts';
import { Logger } from '../utils/logger.mjs';
import {
  createSkillFromTemplate,
  findExistingSkillDir,
  validateSkillId,
} from '../../../../scripts/create-skill.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const repoRoot = join(__dirname, '..', '..', '..', '..');
const templateDir = join(repoRoot, 'scripts/templates/skill');
const skillsDir = join(repoRoot, 'skills');

function validateVersion(version) {
  if (!version) return 'Version is required';
  if (!/^\d+\.\d+\.\d+$/.test(version)) {
    return 'Version must be in semver format (x.y.z)';
  }
  return true;
}

function validateRequired(value, fieldName) {
  if (!value || value.trim() === '') {
    return `${fieldName} is required`;
  }
  return true;
}

export async function createCommand(skillName, options) {
  const logger = new Logger({ silent: options.quiet });

  try {
    logger.info('Creating new skill\n');

    if (!existsSync(templateDir)) {
      logger.error(`Template directory not found: ${templateDir}`);
      process.exit(1);
    }

    let id = skillName;
    if (!id && !options.interactive) {
      logger.error('Skill name is required when not in interactive mode');
      logger.info('Usage: river create skill <name> or river create skill --interactive');
      process.exit(1);
    }

    if (options.interactive || !id) {
      id = await input({
        message: 'Skill ID (e.g., code-quality):',
        default: id,
        validate: validateSkillId,
      });
    } else {
      const validationResult = validateSkillId(id);
      if (validationResult !== true) {
        logger.error(validationResult);
        process.exit(1);
      }
    }

    const existing = findExistingSkillDir(skillsDir, id);
    if (existing) {
      logger.error(`Skill already exists: ${existing}`);
      process.exit(1);
    }

    let version = options.version ?? '0.1.0';
    let name = id;
    let description = `Review skill: ${id}`;
    let phase = options.phase || 'midstream';
    let applyTo = options.applyTo || 'src/**/*.ts';
    let tags = options.tags || '';
    let severity = options.severity || 'minor';

    if (options.interactive) {
      version = await input({
        message: 'Version:',
        default: version,
        validate: validateVersion,
      });

      name = await input({
        message: 'Skill name:',
        default: name,
        validate: (value) => validateRequired(value, 'Skill name'),
      });

      description = await input({
        message: 'Description:',
        default: description,
        validate: (value) => validateRequired(value, 'Description'),
      });

      phase = await select({
        message: 'Phase:',
        choices: [
          { name: 'upstream', value: 'upstream' },
          { name: 'midstream', value: 'midstream' },
          { name: 'downstream', value: 'downstream' },
        ],
        default: phase,
      });

      applyTo = await input({
        message: 'File patterns (comma-separated globs):',
        default: applyTo,
      });

      tags = await input({
        message: 'Tags (comma-separated):',
        default: tags,
      });

      severity = await select({
        message: 'Severity:',
        choices: [
          { name: 'info', value: 'info' },
          { name: 'minor', value: 'minor' },
          { name: 'major', value: 'major' },
          { name: 'critical', value: 'critical' },
        ],
        default: severity,
      });

      const shouldProceed = await confirm({
        message: `Create skill at ${join(skillsDir, phase, id)}?`,
        default: true,
      });

      if (!shouldProceed) {
        logger.info('Skill creation cancelled');
        return;
      }
    }

    const versionError = validateVersion(version);
    if (versionError !== true) {
      logger.error(versionError);
      process.exit(1);
    }

    const applyToArray = applyTo
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    const tagsArray = tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    logger.startSpinner('Creating skill files...');

    const skillPath = createSkillFromTemplate(
      {
        id,
        version,
        name,
        description,
        phase,
        applyTo: applyToArray,
        tags: tagsArray,
        severity,
      },
      { skillsDir, templateDir }
    );

    logger.succeedSpinner('Skill created successfully');

    logger.success(`\nSkill created at: ${skillPath}\n`);
    logger.info('Next steps:');
    logger.info(`  1. cd ${skillPath}`);
    logger.info('  2. Edit prompt/system.md and prompt/user.md');
    logger.info('  3. Add test fixtures to fixtures/');
    logger.info('  4. Add expected output to golden/');
    logger.info('  5. Add an entry to skills/registry.yaml');
    logger.info('  6. Validate: npm run skills:validate');
    logger.info('  7. Test: npx promptfoo eval (if configured)\n');
  } catch (error) {
    logger.failSpinner('Skill creation failed');
    logger.error(`Error: ${error.message}`);
    if (options.debug) {
      logger.error(error.stack);
    }
    process.exit(1);
  }
}
