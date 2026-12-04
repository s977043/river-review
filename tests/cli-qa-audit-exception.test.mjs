// `river run --qa-evidence` when the QA audit (`writeQaEvidenceAudit`) throws instead of
// returning a result (#2987): the error reaches the top-level catch of src/cli.mjs, so the run
// exits 1, reviews nothing, writes no audit file (nor a temporary one beside it) and produces no
// QA completion. Unverified evidence is never passed on as if it had been checked.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';

import { runCliAsSubprocess } from './helpers/cli.mjs';
import { cleanupTempDirAsync, createTempDir } from './helpers/temp-dir.mjs';
import { createTempGitRepo, runGit } from './helpers/temp-repo.mjs';

const BASE = JSON.parse(
  readFileSync(new URL('./fixtures/qa-evidence/base.json', import.meta.url), 'utf8')
);

const ENV = {
  OPENAI_API_KEY: '',
  RIVER_OPENAI_API_KEY: '',
  RIVER_REVIEW_DISABLE_GLOBAL_CONFIG: '1',
};

function scratch(t, prefix) {
  const dir = createTempDir({ prefix });
  t.after(() => cleanupTempDirAsync(dir));
  return dir;
}

async function gitRepo(t) {
  const { dir, cleanup } = await createTempGitRepo({
    initialFiles: { 'src/app.js': 'export const value = 1;\n' },
  });
  t.after(cleanup);
  return dir;
}

// Each setup returns the directory the CLI runs in (target `.`) and the error it must report.
const THROWING_AUDITS = [
  {
    name: 'a repository config that is not valid JSON (ConfigLoader.load)',
    async setup(t) {
      const dir = await gitRepo(t);
      writeFileSync(join(dir, '.river-review.json'), '{ not json');
      return { dir, error: /^CLI error: 設定ファイルのパースに失敗しました$/m };
    },
  },
  {
    name: 'a repository config whose top level is an array (ConfigLoader.load)',
    async setup(t) {
      const dir = await gitRepo(t);
      writeFileSync(join(dir, '.river-review.json'), '[]');
      return {
        dir,
        error: /^CLI error: 設定ファイルのトップレベルはオブジェクトである必要があります$/m,
      };
    },
  },
  {
    name: 'a repository config path that is a directory (ConfigLoader.load)',
    async setup(t) {
      const dir = await gitRepo(t);
      mkdirSync(join(dir, '.river-review.json'));
      return { dir, error: /^CLI error: 設定ファイルの読み込みに失敗しました$/m };
    },
  },
  {
    name: 'a target that is not a git repository (ensureGitRepo)',
    async setup(t) {
      const dir = scratch(t, 'river-qa-nongit-');
      return { dir, error: /^Not a git repository: / };
    },
  },
];

const ENTRIES = [null, 'review-qa', 'review-qa-only'];

describe('river run --qa-evidence when the QA audit throws', () => {
  for (const { name, setup } of THROWING_AUDITS) {
    for (const entry of ENTRIES) {
      test(`${name}, ${entry === null ? 'without --entry' : `--entry ${entry}`}: exit 1 and nothing written`, async (t) => {
        const { dir, error } = await setup(t);
        const work = scratch(t, 'river-qa-throw-');
        const out = join(work, 'out');
        mkdirSync(out);
        const evidence = structuredClone(BASE.evidence);
        if (existsSync(join(dir, '.git'))) {
          evidence.target.subjectRevision = (
            await runGit(['rev-parse', 'HEAD'], dir)
          ).stdout.trim();
        }
        const evidencePath = join(work, 'evidence.json');
        writeFileSync(evidencePath, JSON.stringify(evidence));
        const tasksPath = join(work, 'tasks.md');
        writeFileSync(tasksPath, '# Tasks\n\n- [x] TASK-1: AC-1\n');
        const audit = join(out, 'audit.json');
        const completion = join(out, 'completion.json');

        const run = await runCliAsSubprocess(
          [
            'run',
            '.',
            '--qa-evidence',
            evidencePath,
            '--qa-audit-output',
            audit,
            ...(entry === null
              ? ['--dry-run']
              : [
                  '--entry',
                  entry,
                  '--artifact',
                  `tasks=${tasksPath}`,
                  '--qa-completion-output',
                  completion,
                ]),
          ],
          { cwd: dir, env: ENV }
        );

        assert.equal(run.code, 1, run.stderr);
        assert.match(run.stderr, error);
        assert.equal(run.stdout, '');
        assert.doesNotMatch(
          run.stderr,
          /QA evidence audit|QA completion|COMPLETE|River Review \(local\)/
        );
        assert.deepEqual(readdirSync(out), []);
      });
    }
  }
});
