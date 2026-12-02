import assert from 'node:assert/strict';
import test, { describe } from 'node:test';

import { formatReviewPlanSummaryMarkdown } from '../src/lib/review-plan-summary.mjs';

describe('formatReviewPlanSummaryMarkdown (#802 Phase 3)', () => {
  test('renders status, phase, planner mode and skill lists', () => {
    const md = formatReviewPlanSummaryMarkdown({
      status: 'ok',
      phase: 'upstream',
      plan: {
        plannerMode: 'off',
        selectedSkills: [{ id: 's1', name: 'Skill One' }],
        skippedSkills: [{ id: 's2', reasons: ['phase mismatch', 'no match'] }],
      },
    });
    assert.match(md, /^# river review plan/m);
    assert.match(md, /Status: `ok`/);
    assert.match(md, /Phase: `upstream`/);
    assert.match(md, /Planner mode: `off`/);
    assert.match(md, /## Selected skills \(1\)/);
    assert.match(md, /`s1` — Skill One/);
    assert.match(md, /## Skipped skills \(1\)/);
    assert.match(md, /`s2`: phase mismatch; no match/);
  });

  test('handles empty / missing plan fields without throwing', () => {
    const md = formatReviewPlanSummaryMarkdown({ status: 'no-changes', phase: 'midstream' });
    assert.match(md, /Status: `no-changes`/);
    assert.match(md, /## Selected skills \(0\)/);
    assert.match(md, /_None\._/);
  });

  test('renders a Findings section when findings are present (#976)', () => {
    const md = formatReviewPlanSummaryMarkdown({
      status: 'ok',
      phase: 'midstream',
      plan: { plannerMode: 'off', selectedSkills: [], skippedSkills: [] },
      findings: [
        { severity: 'major', file: 'src/a.ts', line: 12, title: 'Null deref risk' },
        { severity: 'minor', file: 'src/b.ts', message: 'Unused import' },
      ],
    });
    assert.match(md, /## Findings \(2\)/);
    assert.match(md, /\[major\] `src\/a\.ts:12` — Null deref risk/);
    assert.match(md, /\[minor\] `src\/b\.ts` — Unused import/);
  });

  test('a QA entry says the Flow is recorded only; other entries add nothing (ADR-017 D6)', () => {
    const base = { status: 'ok', phase: 'midstream', plan: { plannerMode: 'off' } };
    const pinned = (entry, id) => ({ ...base, flow: { entry, id, version: '1', sha256: 'x' } });
    const qa = formatReviewPlanSummaryMarkdown(pinned('review-qa-only', 'qa-only-review'));
    assert.match(qa, /## QA Flow \(Experimental\)/);
    assert.match(qa, /Entry: `review-qa-only` \(`qa-only-review`\)/);
    assert.match(qa, /no QA completion is assessed here/);
    assert.match(
      formatReviewPlanSummaryMarkdown(pinned('review-qa', 'qa-review')),
      /## QA Flow \(Experimental\)/
    );
    assert.equal(
      formatReviewPlanSummaryMarkdown(pinned('review-task', 'task-completion-review')),
      formatReviewPlanSummaryMarkdown(base)
    );
  });

  test('omits the Findings section when there are no findings', () => {
    const md = formatReviewPlanSummaryMarkdown({ status: 'ok', phase: 'midstream', findings: [] });
    assert.doesNotMatch(md, /## Findings/);
  });
});
