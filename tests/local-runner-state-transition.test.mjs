import assert from 'node:assert/strict';
import test from 'node:test';
import { printExplain } from '../src/cli/render.mjs';
import { runLocalReview } from '../src/lib/local-runner.mjs';
import { createTempGitRepo, writeFileRelative } from './helpers/temp-repo.mjs';

test('runLocalReview forwards diffText to selection even when dry-run blocks execution', async (t) => {
  const path = 'src/job.mjs';
  const { dir, cleanup } = await createTempGitRepo({
    initialFiles: { [path]: 'export const initial = true;\n' },
  });
  t.after(cleanup);
  const ids = ['river-review-testing', 'unknown-coverage-review'];
  const review = async (source) => {
    writeFileRelative(dir, path, source);
    const result = await runLocalReview({
      cwd: dir,
      phase: 'midstream',
      dryRun: true,
      quiet: true,
      skillIds: ids,
    });
    assert.deepEqual(result.changedFiles, [path]);
    assert.deepEqual(result.plan.selected, []);
    return result;
  };
  assert.deepEqual((await review('export const initial = false;\n')).plan.selectionRequests, []);
  const dense = `export async function run(job) {
    try {
      job.status = "running";
      await job.execute();
      job.status = "done";
    } catch (err) {
      job.status = "failed";
      await resumeFromCheckpoint(job);
      return true;
    } finally {
      job.phase = "idle";
    }
    if (job.retryCount < 3) await retry(job);
  }
  `;
  const result = await review(dense);
  assert.deepEqual(
    result.plan.selectionRequests,
    ids.map((id) => ({ id, reason: 'state-transition' }))
  );
  const lines = [];
  printExplain(result, { log: (line) => lines.push(line) });
  assert.ok(
    lines.includes(
      `- Selection requests (not execution results): ${ids.map((id) => 'state-transition → ' + id).join(', ')}`
    )
  );
  assert.ok(lines.some((line) => line.startsWith('- Selected skills (0):')));
  assert.ok(lines.some((line) => line.includes('river-review-testing: routing skill:')));
  assert.ok(lines.some((line) => line.includes('unknown-coverage-review: dry-run:')));
});
