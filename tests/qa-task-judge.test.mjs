// deriveTaskJudge (ADR-017 D6, docs/development/qa-evidence-contract.md §8.3.2): the task-scope
// completion-judge parts derived from a task record's GFM task lines.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { buildQaCompletionAssessment } from '../src/lib/qa-completion.mjs';
import { deriveTaskJudge } from '../src/lib/qa-task-judge.mjs';

const claim = (ref) => ({ ref, claimSource: ['todo-checkbox'], missingEvidence: ['tests'] });

describe('deriveTaskJudge', () => {
  test('counts task lines and turns every checked box into an unsupported claim', () => {
    const { judge, reason } = deriveTaskJudge(
      [
        '# Tasks',
        '',
        '- [x] TASK-1: write the parser',
        '* [X] TASK-2 second',
        '+ [ ] TASK-3 third',
        '1. [x] Ship it without an id',
        '  - [ ] nested open task',
        '- plain list item',
        '- [x]',
      ].join('\r\n')
    );
    assert.equal(reason, null);
    assert.deepEqual(judge, {
      tasks: { total: 5, complete: 3, unsupportedClaims: 3 },
      unsupportedClaims: [claim('TASK-1'), claim('TASK-2'), claim('Ship it without an id')],
      reasonCodes: ['UNSUPPORTED_COMPLETION_CLAIM'],
      evidence: [{ kind: 'tasks', state: 'present' }],
    });
  });

  test('an all-open record has no claim and no reason code', () => {
    const { judge } = deriveTaskJudge('- [ ] TASK-1 a\n- [ ] TASK-2 b\n');
    assert.deepEqual(judge.tasks, { total: 2, complete: 0, unsupportedClaims: 0 });
    assert.deepEqual(judge.unsupportedClaims, []);
    assert.deepEqual(judge.reasonCodes, []);
  });

  test('task lines inside a fenced code block are not tasks', () => {
    const { judge } = deriveTaskJudge(
      '- [ ] TASK-1 real\n```md\n- [x] TASK-9 example\n```\n~~~\n- [x] TASK-8\n~~~\n'
    );
    assert.deepEqual(judge.tasks, { total: 1, complete: 0, unsupportedClaims: 0 });
  });

  test('a reference without an id is the text, cut to 200 code points', () => {
    const text = '🙂'.repeat(250);
    const { judge } = deriveTaskJudge(`- [x] ${text}\n`);
    assert.equal(Array.from(judge.unsupportedClaims[0].ref).length, 200);
  });

  test('the text is NFC-normalized, so composed and decomposed forms are one reference', () => {
    const { reason } = deriveTaskJudge('- [x] café\n- [x] café\n');
    assert.equal(reason, 'two checked task lines share the reference "café"');
  });

  test('no task line, or two checked lines with one reference, yields no judge', () => {
    assert.deepEqual(deriveTaskJudge('# Tasks\n\nnothing\n'), {
      judge: null,
      reason: 'the tasks file has no GFM task line (- [ ] or - [x])',
    });
    assert.deepEqual(deriveTaskJudge('- [x] TASK-1 a\n- [x] TASK-1 b\n'), {
      judge: null,
      reason: 'two checked task lines share the reference "TASK-1"',
    });
    // An open task may share the reference of a checked one: only claims must be unique.
    assert.equal(deriveTaskJudge('- [x] TASK-1 a\n- [ ] TASK-1 b\n').reason, null);
  });

  test('the parts build a valid task-scope assessment that is never COMPLETE', () => {
    const { judge } = deriveTaskJudge('- [x] TASK-1 a\n- [x] TASK-2 b\n');
    const { assessment } = buildQaCompletionAssessment({ scope: 'task', audit: null, judge });
    assert.equal(assessment.state, 'UNVERIFIED');
    assert.ok(assessment.reasonCodes.includes('UNSUPPORTED_COMPLETION_CLAIM'));
    assert.deepEqual(assessment.tasks, { total: 2, complete: 2, unsupportedClaims: 2 });
  });
});
