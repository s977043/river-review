// The team lead report is rebuilt from the findings left after suppression, so a finding
// suppressed with `river suppression add` does not stay in top3Findings or
// highSeveritySingles after it left `issues` (schemas/output.schema.json: "Every entry is
// also present in issues").
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { formatJsonOutput } from '../src/cli/render.mjs';
import { planLocalReview, runLocalReview } from '../src/lib/local-runner.mjs';
import { createSuppression, resolveSuppressionProvenance } from '../src/lib/suppression.mjs';
import { createTempGitRepo, runGit } from './helpers/temp-repo.mjs';

const ROLES = ['bug-hunter', 'security-scanner'];
const SEVERITIES = ['warning', 'warning', 'warning', 'blocker', 'blocker'];

function line(n, severity) {
  return (
    `src/app.js:${n}: Finding: 行 ${n} の処理に問題がある Evidence: 行 ${n} の実装がそのまま残っている ` +
    `Impact: 障害調査が難しくなる Fix: 行 ${n} の失敗を上位へ伝播させる Severity: ${severity} Confidence: high`
  );
}

// Five single-reviewer findings: bug-hunter reports lines 1-5, security-scanner none.
// The two blockers rank first, so line 4 or 5 lands in top3; the third warning onward
// is buried. Lines are 10 apart so no two findings merge.
const LLM_OUTPUT = SEVERITIES.map((s, i) => line(1 + i * 10, s)).join('\n');

async function reviewOnce(dir) {
  const context = await planLocalReview({ cwd: dir, dryRun: true });
  assert.equal(context.status, 'ok');
  return runLocalReview({
    cwd: dir,
    context,
    dryRun: false,
    apiKey: 'test-key-not-a-real-credential',
    quiet: true,
    reviewers: ROLES,
  });
}

async function suppress(dir, finding) {
  createSuppression({
    indexPath: `${dir}/.river/memory/index.json`,
    fingerprint: finding.fingerprint,
    feedbackType: 'accepted_risk',
    filePaths: [finding.file],
    rationale: 'team lead report',
    ...(await resolveSuppressionProvenance({ repoRoot: dir })),
  });
}

describe('teamLeadReport after suppression', () => {
  test('a suppressed finding leaves top3Findings, highSeveritySingles and the counts', async (t) => {
    const body = Array.from({ length: 60 }, (_, i) => `export const v${i} = ${i};`).join('\n');
    const { dir, cleanup } = await createTempGitRepo({
      prefix: 'river-suppressed-team-lead-',
      initialFiles: { 'src/app.js': `${body}\n`, 'db/migrate/001_add.rb': 'add_column 1\n' },
      changedFiles: {
        'src/app.js': `${body.replaceAll('= ', '= 1 + ')}\n`,
        // A migration no role covers, so uncoveredAreas is not empty before suppression.
        'db/migrate/001_add.rb': 'add_column 2\n',
      },
    });
    t.after(cleanup);
    await runGit(['add', '.'], dir);

    const originalFetch = global.fetch;
    const originalOffline = process.env.RIVER_OFFLINE;
    t.after(() => {
      global.fetch = originalFetch;
      if (originalOffline === undefined) delete process.env.RIVER_OFFLINE;
      else process.env.RIVER_OFFLINE = originalOffline;
    });
    delete process.env.RIVER_OFFLINE;
    global.fetch = async (url, init) => ({
      ok: true,
      status: 200,
      json: async () => ({
        choices: [
          {
            message: {
              content: String(init?.body ?? '').includes('You are the Bug Hunter reviewer.')
                ? LLM_OUTPUT
                : 'NO_ISSUES',
            },
          },
        ],
      }),
      text: async () => '',
    });

    const before = await reviewOnce(dir);
    const report = before.teamLeadReport;
    // Two critical and three major singles: top3 holds both criticals and one major, and
    // the other two majors are buried in highSeveritySingles.
    assert.equal(report.consensusSummary.total, 5);
    assert.equal(report.top3Findings.length, 3);
    assert.equal(report.highSeveritySingles.length, 2);
    assert.ok(report.uncoveredAreas?.length > 0, 'the migration is not listed as uncovered');

    const fromTop3 = report.top3Findings[0];
    const fromBuried = report.highSeveritySingles[0];
    for (const target of [fromTop3, fromBuried]) {
      await suppress(
        dir,
        before.findings.find((f) => f.id === target.id)
      );
    }

    const after = await reviewOnce(dir);
    const suppressedIds = new Set(after.suppressedFindings.map((f) => f.id));
    assert.ok(suppressedIds.has(fromTop3.id) && suppressedIds.has(fromBuried.id));
    const issueIds = new Set(formatJsonOutput(after, 'midstream').issues.map((i) => i.id));

    const next = after.teamLeadReport;
    const reported = [...next.top3Findings, ...(next.highSeveritySingles ?? [])];
    for (const entry of reported) {
      assert.ok(!suppressedIds.has(entry.id), `suppressed ${entry.id} stayed in the report`);
      assert.ok(issueIds.has(entry.id), `${entry.id} is in the report but not in issues`);
    }
    // The three kept findings now all fit in top3, so nothing is buried.
    assert.equal(next.top3Findings.length, 3);
    assert.equal(next.highSeveritySingles, undefined);
    assert.equal(next.consensusSummary.total, 3);
    assert.deepEqual(next.blindSpots, report.blindSpots);
    assert.deepEqual(next.uncoveredAreas, report.uncoveredAreas);
  });
});
