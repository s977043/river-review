import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { runReviewerOrchestration } from '../src/lib/reviewer-orchestrator.mjs';
import { classifyChangedFiles } from '../src/lib/file-classifier.mjs';

const MIGRATION = 'db/migrate/20261224_add_index.rb';
const DIFF_TEXT = [
  `diff --git a/${MIGRATION} b/${MIGRATION}`,
  'new file mode 100644',
  '--- /dev/null',
  `+++ b/${MIGRATION}`,
  '@@ -0,0 +1,2 @@',
  '+class AddIndex < ActiveRecord::Migration[7.1]',
  '+end',
  '',
].join('\n');

const orchestrate = (paths) =>
  runReviewerOrchestration({
    diff: {
      diffText: DIFF_TEXT,
      files: paths.map((path) => ({ path, addedLines: [1, 2], hunks: [] })),
    },
    plan: { selected: [{ metadata: { id: 'security' }, name: 'security' }] },
    phase: 'midstream',
    dryRun: true,
    reviewers: ['security-scanner'],
    fileTypes: classifyChangedFiles(paths),
    quiet: true,
  });

describe('#3173: runReviewerOrchestration passes fileTypes to the Tech Lead report', () => {
  it('reports the migration file as an uncovered database area', async () => {
    const result = await orchestrate([MIGRATION]);
    assert.deepEqual(result.teamLeadReport.uncoveredAreas, [
      {
        area: 'database',
        files: [MIGRATION],
        reason: 'DB マイグレーションを専門に見るロールがありません',
      },
    ]);
  });

  it('omits the field when no migration file changed', async () => {
    const result = await orchestrate(['src/app.mjs']);
    assert.equal('uncoveredAreas' in result.teamLeadReport, false);
  });
});
