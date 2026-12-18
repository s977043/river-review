import assert from 'node:assert/strict';
import test from 'node:test';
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
    return result.plan.selectionRequests;
  };
  assert.deepEqual(await review('export const initial = false;\n'), []);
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
  assert.deepEqual(
    await review(dense),
    ids.map((id) => ({ id, reason: 'state-transition' }))
  );
});
