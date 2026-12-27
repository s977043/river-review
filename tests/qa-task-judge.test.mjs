// deriveTaskJudge (ADR-017 D6, docs/development/qa-evidence-contract.md §8.3.2): the task-scope
// completion-judge parts derived from a task record's GFM task lines.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { buildQaCompletionAssessment } from '../src/lib/qa-completion.mjs';
import { deriveTaskJudge, taskAcIdsMissingFromEvidence } from '../src/lib/qa-task-judge.mjs';

const asIs = (text) => ({ text });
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
      ].join('\r\n'),
      asIs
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
    const { judge } = deriveTaskJudge('- [ ] TASK-1 a\n- [ ] TASK-2 b\n', asIs);
    assert.deepEqual(judge.tasks, { total: 2, complete: 0, unsupportedClaims: 0 });
    assert.deepEqual(judge.unsupportedClaims, []);
    assert.deepEqual(judge.reasonCodes, []);
  });

  test('task lines inside a fenced code block are not tasks', () => {
    const { judge } = deriveTaskJudge(
      '- [ ] TASK-1 real\n```md\n- [x] TASK-9 example\n```\n~~~\n- [x] TASK-8\n~~~\n',
      asIs
    );
    assert.deepEqual(judge.tasks, { total: 1, complete: 0, unsupportedClaims: 0 });
  });

  test('a reference without an id is the text, cut to 200 code points', () => {
    const text = '🙂'.repeat(250);
    const { judge } = deriveTaskJudge(`- [x] ${text}\n`, asIs);
    assert.equal(Array.from(judge.unsupportedClaims[0].ref).length, 200);
  });

  test('the text is NFC-normalized, so composed and decomposed forms are one reference', () => {
    const { reason } = deriveTaskJudge('- [x] café\n- [x] café\n', asIs);
    assert.equal(reason, 'two checked task lines share the reference "café"');
  });

  describe('redaction', () => {
    const redact = (text) => ({ text: text.replace(/SECRET\d+/g, '<R>') });
    const refs = (content) =>
      deriveTaskJudge(content, redact).judge.unsupportedClaims.map(({ ref }) => ref);

    test('a reference is redacted before it is cut', () => {
      assert.deepEqual(refs(`- [x] ${'a'.repeat(195)} SECRET123456\n`), [`${'a'.repeat(195)} <R>`]);
    });

    test('an id is redacted too, and the text after it is not returned', () => {
      assert.deepEqual(refs('- [x] TASK-1 SECRET1\n'), ['TASK-1']);
      const whole = (text) => ({ text: text === 'KEY-123' ? '<R>' : text });
      const { judge } = deriveTaskJudge('- [x] KEY-123 a\n', whole);
      assert.equal(judge.unsupportedClaims[0].ref, '<R>');
    });

    test('different references that redact to the same text stay unique', () => {
      assert.deepEqual(
        refs('- [x] use SECRET1\n- [x] use SECRET2\n- [x] use <R> (2)\n- [x] use SECRET3\n'),
        ['use <R>', 'use <R> (2)', 'use <R> (2) (2)', 'use <R> (3)']
      );
      const long = 'a'.repeat(190);
      const longer = (text) => ({ text: text.replace(/SECRET\d+/g, 'R'.repeat(20)) });
      const { judge } = deriveTaskJudge(`- [x] ${long} SECRET1\n- [x] ${long} SECRET2\n`, longer);
      assert.deepEqual(
        judge.unsupportedClaims.map(({ ref }) => ref),
        [`${long} ${'R'.repeat(9)}`, `${'a'.repeat(188)} (2)`]
      );
    });

    test('many long references that differ only at the end are numbered in linear time', () => {
      const lines = Array.from({ length: 8000 }, (_, i) => {
        const pair = String(i >> 1).padStart(4, '0');
        return `- [x] SECRET${i} ${'a'.repeat(192)}${pair}`;
      });
      const started = Date.now();
      const all = refs(lines.join('\n'));
      assert.ok(Date.now() - started < 2000, `${Date.now() - started} ms`);
      assert.equal(new Set(all).size, 8000);
      assert.ok(all.every((ref) => ref.length <= 200));
    });

    test('an id cut out of a secret is not used as the reference', () => {
      const token = 'KQ7ZP2MX9-83aB3dE5fG7hJ9';
      const whole = (text) => ({ text: text.replaceAll(token, '<R>') });
      const line = `- [x] ${token} rotate\n`;
      assert.equal(deriveTaskJudge(line, whole).judge.unsupportedClaims[0].ref, '<R> rotate');
      assert.equal(
        deriveTaskJudge(line + line, whole).reason,
        'two checked task lines share the reference "<R> rotate"'
      );
    });

    test('the reason for a repeated reference is redacted', () => {
      const { judge, reason } = deriveTaskJudge('- [x] use SECRET1\n- [x] use SECRET1\n', redact);
      assert.equal(judge, null);
      assert.equal(reason, 'two checked task lines share the reference "use <R>"');
    });
  });

  test('no task line, or two checked lines with one reference, yields no judge', () => {
    assert.deepEqual(deriveTaskJudge('# Tasks\n\nnothing\n', asIs), {
      judge: null,
      reason: 'the tasks file has no GFM task line (- [ ] or - [x])',
    });
    assert.deepEqual(deriveTaskJudge('- [x] TASK-1 a\n- [x] TASK-1 b\n', asIs), {
      judge: null,
      reason: 'two checked task lines share the reference "TASK-1"',
    });
    // An open task may share the reference of a checked one: only claims must be unique.
    assert.equal(deriveTaskJudge('- [x] TASK-1 a\n- [ ] TASK-1 b\n', asIs).reason, null);
  });

  test('the parts build a valid task-scope assessment that is never COMPLETE', () => {
    const { judge } = deriveTaskJudge('- [x] TASK-1 a\n- [x] TASK-2 b\n', asIs);
    const { assessment } = buildQaCompletionAssessment({ scope: 'task', audit: null, judge });
    assert.equal(assessment.state, 'UNVERIFIED');
    assert.ok(assessment.reasonCodes.includes('UNSUPPORTED_COMPLETION_CLAIM'));
    assert.deepEqual(assessment.tasks, { total: 2, complete: 2, unsupportedClaims: 2 });
  });
});

describe('taskAcIdsMissingFromEvidence (#3174)', () => {
  const missingIds = (tasks, ids, redact = asIs) =>
    taskAcIdsMissingFromEvidence(tasks, ids, redact);
  const SIX = ['AC-1', 'AC-2', 'AC-3', 'AC-4', 'AC-5', 'AC-6'];

  test('AC-7 in the tasks but not in a map of AC-1..AC-6 is listed', () => {
    const tasks = [1, 2, 3, 4, 5, 6, 7].map((n) => `- [ ] TASK-${n}: AC-${n}`).join('\n');
    assert.deepEqual(missingIds(tasks, SIX), ['AC-7']);
  });

  test('the line is redacted before the ids are taken from it', () => {
    const redact = (text) => ({ text: text.replace(/PASSWORD=\S+/g, 'PASSWORD=<R>') });
    const tasks = '- [ ] set PASSWORD=AC-99887766 for AC-7';
    assert.deepEqual(missingIds(tasks, SIX, redact), ['AC-7']);
    const whole = (text) => ({ text: text === 'AC-7' ? '<R>' : text });
    assert.deepEqual(missingIds('- [ ] see AC-7', SIX, whole), ['<R>']);
  });

  test('nothing is listed when the tasks and the map agree', () => {
    const tasks = SIX.map((id, i) => `- [x] TASK-${i + 1}: ${id}`).join('\n');
    assert.deepEqual(missingIds(tasks, SIX), []);
  });

  test('IDs with another prefix, non-task lines and fenced lines are not compared', () => {
    const tasks = [
      '- [ ] TASK-9 covers AC-1, AC-12',
      'AC-20 in prose',
      '```',
      '- [ ] AC-30 inside a fence',
      '```',
      '- [ ] XAC-40 and AC-50x are not IDs',
    ].join('\n');
    assert.deepEqual(missingIds(tasks, ['AC-1']), ['AC-12']);
  });

  test('an id listed once is listed once, even when the tasks repeat it', () => {
    const tasks = ['- [ ] AC-7 first', '- [ ] AC-7 again', '- [ ] AC-8 and AC-7'].join('\n');
    assert.deepEqual(missingIds(tasks, ['AC-1']), ['AC-7', 'AC-8']);
  });

  test('ids with a part after the number match the evidence id as a whole', () => {
    for (const id of ['AC-7.1', 'AC-7_a', 'AC-7-a']) {
      const tasks = `- [ ] TASK-1: ${id}`;
      assert.deepEqual(missingIds(tasks, ['AC-1', id]), [], id);
    }
    assert.deepEqual(missingIds('- [ ] AC-7.1 and AC-7.2', ['AC-7.1']), ['AC-7.2']);
  });

  test('a prefix with a hyphen, lowercase or no separator is compared in the same form', () => {
    const cases = [
      ['LOGIN-AC-1', '- [ ] TASK-7: LOGIN-AC-7', ['LOGIN-AC-7']],
      ['ac-1', '- [ ] TASK-7: ac-7', ['ac-7']],
      ['AC1', '- [ ] TASK-7: AC7', ['AC7']],
    ];
    for (const [evidenceId, tasks, expected] of cases) {
      assert.deepEqual(missingIds(tasks, [evidenceId]), expected, evidenceId);
    }
    // The case and the form of the prefix must match: `AC-7` is not an `ac-` or `AC` id.
    assert.deepEqual(missingIds('- [ ] AC-7', ['ac-1', 'AC1']), []);
  });

  test('sentence punctuation and adjacent Japanese do not change the id', () => {
    const tasks = ['- [ ] 最後に AC-7.', '- [ ] AC-8を確認する', '- [ ] （AC-9）と AC-1。'].join(
      '\n'
    );
    assert.deepEqual(missingIds(tasks, ['AC-1']), ['AC-7', 'AC-8', 'AC-9']);
  });

  test('reads two or more dots as a separator and drops surrounding punctuation', () => {
    assert.deepEqual(missingIds('- [ ] AC-1..AC-7 を確認', ['AC-1']), ['AC-7']);
    assert.deepEqual(missingIds('- [ ] AC-1...AC-7', ['AC-1', 'AC-7']), []);
    assert.deepEqual(missingIds('- [ ] __AC-9__', ['AC-1']), ['AC-9']);
  });

  test('does not list an id joined to another by one separator', () => {
    assert.deepEqual(missingIds('- [ ] AC-1-AC-7', ['AC-1']), []);
  });

  test('reads `.` and a letter after the number as a file extension', () => {
    const tasks = '- [ ] AC-7.md を直す、tests/ac-1.test.mjs を足す';
    assert.deepEqual(missingIds(tasks, ['AC-7']), []);
    assert.deepEqual(missingIds(tasks, ['ac-1']), []);
    assert.deepEqual(missingIds('- [ ] AC-8.md', ['AC-7']), ['AC-8']);
  });

  test('a file name loses its extensions and the words after the number', () => {
    const tasks = '- [ ] AC-1_screenshot.png と AC-7.1.md と ac-1-login.test.mjs を見る';
    assert.deepEqual(missingIds(tasks, ['AC-1', 'AC-7.1', 'ac-1']), []);
    assert.deepEqual(missingIds('- [ ] AC-7.2.md', ['AC-7.1']), ['AC-7.2']);
  });

  test('a digit in the extension or in a word of a file name does not hide the id', () => {
    for (const name of ['AC-7.mp4', 'AC-7_step2.png', 'AC-7-v2.md', 'AC-7-.md']) {
      assert.deepEqual(missingIds(`- [ ] ${name}`, ['AC-1']), ['AC-7'], name);
      assert.deepEqual(missingIds(`- [ ] ${name}`, ['AC-7']), [], name);
    }
  });

  test('a file name without its extensions matches the evidence id as a whole', () => {
    const cases = [
      ['AC-7_a.md', 'AC-7_a'],
      ['ac-1-login.test.mjs', 'ac-1-login'],
      ['AC-7.a', 'AC-7.a'],
      ['AC-7.a.md', 'AC-7.a'],
      ['AC-7_a-.md', 'AC-7_a'],
    ];
    for (const [name, id] of cases) {
      assert.deepEqual(missingIds(`- [ ] ${name}`, [id]), [], name);
    }
  });

  test('a file name is read with the longest prefix the evidence uses', () => {
    const evidence = ['AC-1', 'AC-7-v1'];
    assert.deepEqual(missingIds('- [ ] AC-7-v2.md', evidence), ['AC-7-v2']);
  });

  test('a word with an extension-like part and no evidence prefix is ignored', () => {
    assert.deepEqual(missingIds('- [ ] node.v2 と AC-50x.png', ['AC-1']), []);
  });

  test('`_` before the number is part of the prefix', () => {
    assert.deepEqual(missingIds('- [ ] AC_7 と AC-8', ['AC_1']), ['AC_7']);
  });

  test('a token longer than a file name is skipped', () => {
    const name = `AC-7${'_a'.repeat(124)}.md`;
    assert.equal(name.length, 255);
    assert.deepEqual(missingIds(`- [ ] ${name}`, ['AC-1']), ['AC-7']);
    assert.deepEqual(missingIds(`- [ ] ${name}x`, ['AC-1']), []);
    // Long enough to overflow the regex stack when a run is matched with `+`.
    const long = `- [ ] AC-7${'-a'.repeat(3_000_000)} AC-8`;
    assert.deepEqual(missingIds(long, ['AC-1']), ['AC-8']);
  });

  test('a sequence number, date or size in a file name is not part of the id', () => {
    for (const name of ['AC-7_01.png', 'AC-7-2.png', 'AC-7_2026-12-26.png', 'AC-7_2x.png']) {
      assert.deepEqual(missingIds(`- [ ] ${name}`, ['AC-7']), [], name);
    }
    assert.deepEqual(missingIds('- [ ] AC-7-2.md', ['AC-7-2']), []);
  });

  test('words after the number without an extension stay, as the docs say', () => {
    const tasks = '- [ ] AC-1-login と AC-7-v2 と AC-1-7';
    assert.deepEqual(missingIds(tasks, ['AC-1']), ['AC-1-login', 'AC-1-7']);
  });

  test('a long run of separators is trimmed in linear time', () => {
    const tasks = `- [ ] AC-7${'-'.repeat(200_000)}x ${'-'.repeat(200_000)}AC-8${'-'.repeat(200_000)}`;
    const started = Date.now();
    assert.equal(missingIds(tasks, ['AC-1']).at(-1), 'AC-8');
    assert.ok(Date.now() - started < 1000, `${Date.now() - started} ms`);
  });

  test('takes the prefix up to the id number, not up to the first digit', () => {
    assert.deepEqual(missingIds('- [ ] S3 に保存する', ['S3-AC-1']), []);
    assert.deepEqual(missingIds('- [ ] S3-AC-2', ['S3-AC-1']), ['S3-AC-2']);
    assert.deepEqual(missingIds('- [ ] P0 と P1 と P0-3', ['P0-1']), ['P0-3']);
  });
});
