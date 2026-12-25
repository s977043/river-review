import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';

import { runCliInProcess } from './helpers/cli.mjs';
import { createTempGitRepo } from './helpers/temp-repo.mjs';

const NO_KEYS = {
  OPENAI_API_KEY: undefined,
  RIVER_OPENAI_API_KEY: undefined,
  ANTHROPIC_API_KEY: undefined,
  RIVER_ANTHROPIC_API_KEY: undefined,
  GOOGLE_API_KEY: undefined,
  RIVER_OFFLINE: undefined,
  RIVER_PLANNER_MODE: undefined,
};

async function createRepo(provider) {
  const repo = await createTempGitRepo({
    prefix: 'river-review-llm-availability-',
    initialFiles: { 'src/a.ts': 'export const a = 1;\n' },
    changedFiles: { 'src/a.ts': 'export const load = (id: any) => JSON.parse(id);\n' },
  });
  // Set explicitly so a developer's global config cannot change the provider.
  writeFileSync(join(repo.dir, '.river-review.json'), JSON.stringify({ model: { provider } }));
  return repo;
}

async function runDebug(dir, args, env = {}) {
  const result = await runCliInProcess([...args, '--debug'], {
    cwd: dir,
    env: { ...NO_KEYS, ...env },
  });
  assert.equal(result.code, 0, result.stderr);
  const selected = result.stdout.split('\n').find((l) => l.startsWith('Selected skills ('));
  assert.ok(selected, result.stdout);
  return { stdout: result.stdout, selected };
}

describe('skill selection follows whether the review can call the LLM', () => {
  let repo;
  let unsupportedProviderRepo;
  before(async () => {
    repo = await createRepo('openai');
    unsupportedProviderRepo = await createRepo('anthropic');
  });
  after(async () => {
    await repo.cleanup();
    await unsupportedProviderRepo.cleanup();
  });

  for (const command of ['run', 'doctor']) {
    test(`river ${command} selects the same skills as without a key when it cannot`, async () => {
      const { selected } = await runDebug(repo.dir, [command, '.']);
      // No request is sent with the dummy OpenAI key: `run` skips on the provider.
      for (const [dir, env] of [
        [repo.dir, { ANTHROPIC_API_KEY: 'dummy' }],
        [repo.dir, { GOOGLE_API_KEY: 'dummy' }],
        [unsupportedProviderRepo.dir, { OPENAI_API_KEY: 'dummy' }],
      ]) {
        const actual = await runDebug(dir, [command, '.'], env);
        assert.equal(actual.selected, selected, JSON.stringify(env));
        assert.match(actual.stdout, /LLM disabled:/);
      }
    });
  }

  test('river doctor selects LLM-only skills with an OpenAI key', async () => {
    const { stdout } = await runDebug(repo.dir, ['doctor', '.'], { OPENAI_API_KEY: 'dummy' });
    assert.doesNotMatch(stdout, /LLM disabled:/);
  });
});
