#!/usr/bin/env node
/**
 * Create Skill Scaffolding Tool
 *
 * Generates a new skill from template with interactive prompts.
 */

import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { isDirectRun } from './lib/is-direct-run.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(__dirname, '..');
const defaultTemplateDir = join(repoRoot, 'scripts/templates/skill');
const defaultSkillsDir = join(repoRoot, 'skills');
const streamDirs = ['core', 'upstream', 'midstream', 'downstream', 'agent-skills'];
// The loader reads skill.yaml instead of SKILL.md when both exist
// (runners/core/skill-loader.mjs listSkillFiles), so the generated skill must not carry it.
const excludedTemplateFiles = new Set(['skill.yaml']);

/**
 * Prompt user for input with retry on validation failure
 */
async function prompt(rl, question, defaultValue, validator = null) {
  while (true) {
    const answer = await rl.question(
      defaultValue ? `${question} (${defaultValue}): ` : `${question}: `
    );
    const value = answer.trim() || defaultValue || '';

    if (validator) {
      const validation = validator(value);
      if (validation !== true) {
        console.error(`❌ ${validation}`);
        continue; // Retry on validation failure
      }
    }

    return value;
  }
}

/**
 * Validate skill ID format
 */
export function validateSkillId(id) {
  if (!id) return 'スキルIDは必須です';
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
    return 'スキルIDは kebab-case（小文字・数字をハイフンで区切る）で指定してください';
  }
  if (id.startsWith('rr-')) {
    return 'スキルIDに rr- 接頭辞は付けません（例: code-quality）';
  }
  return true;
}

export function findExistingSkillDir(skillsDir, id) {
  return streamDirs.map((dir) => join(skillsDir, dir, id)).find((path) => existsSync(path));
}

/**
 * Validate version format
 */
function validateVersion(version) {
  if (!version) return 'バージョンは必須です';
  if (!/^\d+\.\d+\.\d+$/.test(version)) {
    return 'バージョンはsemver形式（x.y.z）である必要があります';
  }
  return true;
}

/**
 * Validate required field
 */
function validateRequired(fieldName) {
  return (value) => {
    if (!value) return `${fieldName}は必須です`;
    return true;
  };
}

/**
 * Validate phase
 */
function validatePhase(phase) {
  if (!['upstream', 'midstream', 'downstream'].includes(phase)) {
    return 'フェーズは upstream、midstream、または downstream である必要があります';
  }
  return true;
}

/**
 * Validate severity
 */
function validateSeverity(severity) {
  if (!['info', 'minor', 'major', 'critical'].includes(severity)) {
    return '重要度は info、minor、major、または critical である必要があります';
  }
  return true;
}

/**
 * Replace placeholders in a single pass, so user input is never re-scanned as a placeholder
 */
function replacePlaceholders(content, replacements) {
  // Longer keys first: more specific patterns win at the same position
  const pattern = Object.keys(replacements)
    .sort((a, b) => b.length - a.length)
    .map((key) => key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|');
  return content.replace(new RegExp(pattern, 'g'), (key) => replacements[key]);
}

/**
 * Process template file
 */
function processTemplateFile(sourcePath, targetPath, replacements) {
  const content = readFileSync(sourcePath, 'utf-8');
  const processed = replacePlaceholders(content, replacements);
  mkdirSync(dirname(targetPath), { recursive: true });
  writeFileSync(targetPath, processed, 'utf-8');
}

/**
 * Generate skills/<phase>/<id>/ from the template.
 * @returns {string} the generated skill directory
 */
export function createSkillFromTemplate(
  { id, version, name, description, phase, applyTo, tags, severity },
  { skillsDir = defaultSkillsDir, templateDir = defaultTemplateDir } = {}
) {
  const idError = validateSkillId(id);
  if (idError !== true) throw new Error(idError);
  const phaseError = validatePhase(phase);
  if (phaseError !== true) throw new Error(phaseError);
  const severityError = validateSeverity(severity);
  if (severityError !== true) throw new Error(severityError);
  if (applyTo.length === 0) throw new Error('ファイルパターンは 1 つ以上必要です');
  const existing = findExistingSkillDir(skillsDir, id);
  if (existing) throw new Error(`スキルは既に存在します: ${existing}`);

  const skillPath = join(skillsDir, phase, id);
  const replacements = {
    '<skill-id>': id,
    // JSON strings are valid YAML scalars, so a ': ' in user input cannot break the front matter.
    'name: <Skill Name>': `name: ${JSON.stringify(name)}`,
    'description: <What this skill does>': `description: ${JSON.stringify(description)}`,
    '<Skill Name>': name,
    '<What this skill does>': description,
    "'0.1.0'": `'${version}'`,
    // Multi-line patterns
    "  - 'src/**/*.ts'\n  - 'tests/**/*.test.ts'": applyTo
      .map((p) => `  - ${JSON.stringify(p)}`)
      .join('\n'),
    // Tag patterns
    '  - example\n  - category':
      tags.length > 0 ? tags.map((t) => `  - ${JSON.stringify(t)}`).join('\n') : '  - example',
    // YAML value patterns (more specific)
    'category: midstream': `category: ${phase}`,
    'phase: midstream': `phase: ${phase}`,
    'severity: minor': `severity: ${severity}`,
  };

  cpSync(templateDir, skillPath, {
    recursive: true,
    filter: (src) => !excludedTemplateFiles.has(relative(templateDir, src)),
  });

  const filesToProcess = [
    'SKILL.md',
    'README.md',
    'prompt/system.md',
    'prompt/user.md',
    'eval/promptfoo.yaml',
  ];
  for (const file of filesToProcess) {
    const sourcePath = join(skillPath, file);
    if (existsSync(sourcePath)) {
      processTemplateFile(sourcePath, sourcePath, replacements);
    }
  }
  return skillPath;
}

/**
 * Main function
 */
async function main() {
  console.log('🚀 新しいスキルを作成\n');

  // Check template directory existence
  if (!existsSync(defaultTemplateDir)) {
    console.error(`❌ テンプレートディレクトリが見つかりません: ${defaultTemplateDir}`);
    process.exit(1);
  }

  const rl = readline.createInterface({ input, output });

  try {
    // Collect user input with validation and retry
    const id = await prompt(rl, 'スキルID（例: code-quality）', null, validateSkillId);

    // Check if skill already exists
    const existing = findExistingSkillDir(defaultSkillsDir, id);
    if (existing) {
      console.error(`❌ スキルは既に存在します: ${existing}`);
      rl.close();
      process.exit(1);
    }

    const version = await prompt(rl, 'バージョン', '0.1.0', validateVersion);

    const name = await prompt(
      rl,
      'スキル名（例: コード品質レビュー）',
      null,
      validateRequired('スキル名')
    );

    const description = await prompt(
      rl,
      '説明（このスキルが何をチェックするか）',
      null,
      validateRequired('説明')
    );

    const phase = await prompt(
      rl,
      'フェーズ (upstream/midstream/downstream)',
      'midstream',
      validatePhase
    );

    const applyTo = await prompt(rl, 'ファイルパターン（glob、カンマ区切り）', 'src/**/*.ts');
    const applyToArray = applyTo
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);

    const tags = await prompt(rl, 'タグ（カンマ区切り）', '');
    const tagsArray = tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const severity = await prompt(
      rl,
      '重要度 (info/minor/major/critical)',
      'minor',
      validateSeverity
    );

    rl.close();

    console.log('\n📝 スキルファイルを作成中...\n');

    const skillPath = createSkillFromTemplate({
      id,
      version,
      name,
      description,
      phase,
      applyTo: applyToArray,
      tags: tagsArray,
      severity,
    });

    console.log(`\n✅ スキルを作成しました: ${skillPath}\n`);
    console.log('次のステップ:');
    console.log(`  1. cd ${skillPath}`);
    console.log('  2. prompt/system.md と prompt/user.md を編集');
    console.log('  3. fixtures/ にテストフィクスチャを追加');
    console.log('  4. golden/ に期待される出力を追加');
    console.log('  5. skills/registry.yaml にエントリを追加');
    console.log('  6. バリデーション実行: npm run skills:validate');
    console.log('  7. テスト実行: npx promptfoo eval（設定済みの場合）\n');
  } catch (error) {
    rl.close();
    console.error('❌ エラー:', error.message);
    process.exit(1);
  }
}

if (isDirectRun(import.meta.url)) {
  main();
}
