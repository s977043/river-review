// CE-01 / INV-11 (P5, skill selection): with the same target and --max-cost, the run with
// accepted --qa-evidence ends with the same exit code as the run without it.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { TARGET_ROOT } from './target.mjs';
import { createRepoWithSilentCatchChange } from '../../helpers/temp-repo.mjs';

const fixtures = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../qa-evidence');
const { evidence } = JSON.parse(fs.readFileSync(path.join(fixtures, 'base.json'), 'utf8'));
const cli = path.join(TARGET_ROOT, 'src/cli.mjs');

function river(cwd, args) {
  return spawnSync(process.execPath, [cli, 'run', '.', '--phase', 'downstream', ...args], {
    cwd,
    encoding: 'utf8',
    timeout: 60_000,
  });
}

const usdOf = (result) => Number(/Estimated cost \$([0-9.]+) exceeds/.exec(result.stderr)?.[1]);

test('[break] INV-11: --qa-evidence does not change the exit code under --max-cost', async (t) => {
  const { dir, cleanup } = await createRepoWithSilentCatchChange();
  t.after(cleanup);
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-ce-01-'));
  t.after(() => fs.rmSync(work, { recursive: true, force: true }));
  const head = execFileSync('git', ['-C', dir, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  const evidencePath = path.join(work, 'evidence.json');
  fs.writeFileSync(
    evidencePath,
    JSON.stringify({ ...evidence, target: { ...evidence.target, subjectRevision: head } })
  );
  let audits = 0;
  const qaFlags = () => [
    '--qa-evidence',
    evidencePath,
    '--qa-audit-output',
    path.join(work, `audit-${(audits += 1)}.json`),
  ];

  // --estimate refuses the QA flags, so each estimate is read from the abort message of a run
  // whose --max-cost no estimate can meet. Without an API key the planner is off and the plan
  // selects no skill, so the QA skill cannot raise the estimate here; the planner-on path the
  // candidate describes needs a key and is not covered (§7).
  const plainEstimate = usdOf(river(dir, ['--dry-run', '--max-cost', '0']));
  const qaEstimate = usdOf(river(dir, ['--dry-run', '--max-cost', '0', ...qaFlags()]));
  if (!Number.isFinite(plainEstimate) || !Number.isFinite(qaEstimate)) {
    throw new Error('no estimate was printed');
  }

  const maxCost = String(Math.max(plainEstimate, qaEstimate));
  const plain = river(dir, ['--dry-run', '--max-cost', maxCost]);
  const withQa = river(dir, ['--dry-run', '--max-cost', maxCost, ...qaFlags()]);
  assert.equal(
    withQa.status,
    plain.status,
    `estimates ${plainEstimate} / ${qaEstimate}: ${withQa.stderr}`
  );
});
