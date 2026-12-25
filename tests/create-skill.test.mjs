/**
 * Regression tests for scripts/create-skill.mjs (`npm run create:skill`).
 *
 * The generator used to leave `id: '<skill-id>'` unreplaced, write to
 * skills/<id>/ without the phase directory, and copy skill.yaml next to
 * SKILL.md — so the loader read only the unprocessed skill.yaml.
 */

import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { createSkillFromTemplate, validateSkillId } from '../scripts/create-skill.mjs';
import { listSkillFiles, loadSkillFile } from '../runners/core/skill-loader.mjs';
import { findBadGlobs } from '../scripts/validate-skills.mjs';

const answers = {
  id: 'demo-check',
  version: '0.2.0',
  name: 'Demo Check',
  description: 'Review skill: checks "demo" things',
  phase: 'downstream',
  applyTo: ['src/**/*.js'],
  tags: ['demo'],
  severity: 'major',
};

describe('createSkillFromTemplate', () => {
  let skillsDir;
  let skillPath;

  before(() => {
    skillsDir = mkdtempSync(path.join(tmpdir(), 'create-skill-'));
    skillPath = createSkillFromTemplate(answers, { skillsDir });
  });

  after(() => {
    rmSync(skillsDir, { recursive: true, force: true });
  });

  test('writes skills/<phase>/<id>/ without skill.yaml', () => {
    assert.equal(skillPath, path.join(skillsDir, 'downstream', 'demo-check'));
    assert.ok(existsSync(path.join(skillPath, 'SKILL.md')));
    assert.ok(!existsSync(path.join(skillPath, 'skill.yaml')));
  });

  test('the loader picks up SKILL.md and it passes schema validation', async () => {
    const files = await listSkillFiles(skillsDir);
    assert.deepEqual(files, [path.join(skillPath, 'SKILL.md')]);

    const skill = await loadSkillFile(files[0]);
    assert.equal(skill.metadata.id, 'demo-check');
    assert.equal(skill.metadata.id, path.basename(path.dirname(files[0])));
    assert.equal(skill.metadata.name, 'Demo Check');
    assert.equal(skill.metadata.description, 'Review skill: checks "demo" things');
    assert.equal(skill.metadata.version, '0.2.0');
    assert.equal(skill.metadata.category, 'downstream');
    assert.equal(skill.metadata.phase, 'downstream');
    assert.deepEqual(skill.metadata.applyTo, ['src/**/*.js']);
    assert.deepEqual(skill.metadata.tags, ['demo']);
    assert.equal(skill.metadata.severity, 'major');
    assert.deepEqual(findBadGlobs(skill.metadata), []);
  });

  test('leaves no template placeholder in SKILL.md front matter', () => {
    const content = readFileSync(path.join(skillPath, 'SKILL.md'), 'utf8');
    const frontMatter = content.split('---')[1];
    assert.doesNotMatch(frontMatter, /<[A-Za-z -]+>/);
  });

  test('keeps special characters in user input intact', async () => {
    const input = {
      ...answers,
      id: 'special-chars',
      name: "A $& B '0.1.0'",
      description: "cost $' $` $$ phase: midstream #1",
      applyTo: ["src/it's/*.js"],
      tags: ['a: b', '#sec', '2026'],
    };
    const dir = createSkillFromTemplate(input, { skillsDir });
    const { metadata } = await loadSkillFile(path.join(dir, 'SKILL.md'));
    for (const key of ['name', 'description', 'applyTo', 'tags']) {
      assert.deepEqual(metadata[key], input[key], key);
    }
    rmSync(dir, { recursive: true, force: true });
  });

  test('refuses values the loader would reject, without writing files', () => {
    for (const bad of [{ severity: 'bogus' }, { applyTo: [] }, { phase: 'sideways' }]) {
      assert.throws(() =>
        createSkillFromTemplate({ ...answers, id: 'rejected', ...bad }, { skillsDir })
      );
    }
    assert.ok(!existsSync(path.join(skillsDir, 'downstream', 'rejected')));
  });

  test('refuses an id that already exists under another phase', () => {
    assert.throws(
      () => createSkillFromTemplate({ ...answers, phase: 'midstream' }, { skillsDir }),
      /既に存在します/
    );
    assert.ok(!existsSync(path.join(skillsDir, 'midstream', 'demo-check')));
  });
});

describe('validateSkillId', () => {
  test('accepts kebab-case ids without prefix', () => {
    assert.equal(validateSkillId('code-quality'), true);
    assert.equal(validateSkillId('a11y-accessible-name'), true);
  });

  test('rejects the legacy rr- prefix and non-kebab-case ids', () => {
    for (const id of ['', 'rr-midstream-code-quality-001', 'Code-Quality', '-x', 'x-', 'a--b']) {
      assert.notEqual(validateSkillId(id), true, id);
    }
  });
});
