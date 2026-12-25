import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { domain, expand, search, trial, edgeFirst } from '../scripts/experiments/qa-ai/hybrid.mjs';
import { run, control, ids } from '../scripts/experiments/qa-ai/stopping.mjs';

test('overlapping perspectives spend budget only on distinct inputs', () => {
  const { order, preferred, duplicates } = expand(['??', 'u?', '?u', '?']);
  assert.equal(preferred, 12);
  assert.equal(duplicates, 6);
  assert.deepEqual(order.slice(0, 5), ['uu', 'u', 'ud', 'du', 'd']);
  assert.equal(order.length, 364);
  assert.equal(new Set(order).size, 364);
  assert.deepEqual(new Set(order), new Set(domain));
  assert.deepEqual(new Set(edgeFirst()), new Set(domain));
});

test('invalid perspectives and out-of-contract probes cannot earn a score', () => {
  for (const x of ['uu', '???x', '?', '??????', null])
    assert.throws(() => expand(['?', '?u', 'u?', x]));
  assert.throws(() => trial({ direct: ['u', 'd', 'z', 'z'], patterns: ['?', '?u', '?z', '?d'] }));
  assert.throws(() => search(['u', 'u'], 2));
  assert.throws(() => search(['x'], 1));
  assert.throws(() => search(domain, 365));
});

test('minimization preserves the fault and cannot introduce a new kill', () => {
  const r = search(['uuuud'], 1);
  assert.equal(r.checks, 9);
  assert.deepEqual(
    r.witnesses.map((w) => [w.id, w.shortest]),
    [
      ['0u', 'u'],
      ['1u', 'uu'],
      ['2d', 'uud'],
    ]
  );
  assert.ok(r.missed.includes('2u'));
});

test('frozen pairs reproduce budgeted detection, deduplication and shortest witnesses', () => {
  const report = fileURLToPath(
    new URL('../scripts/experiments/qa-ai/hybrid-report.mjs', import.meta.url)
  );
  const rows = JSON.parse(execFileSync(process.execPath, [report], { encoding: 'utf8' }));
  for (const [i, row] of rows.entries()) {
    assert.equal(row.preferred, 12);
    assert.equal(row.duplicates, 0);
    assert.equal(row.direct.witnesses.length, 6);
    assert.deepEqual(
      row.short.map((r) => r.witnesses.length),
      [3, 6, 9]
    );
    assert.deepEqual(
      row.edge.map((r) => r.witnesses.length),
      [4, 9, 9]
    );
    assert.deepEqual(
      row.hybrid.map((r) => r.witnesses.length),
      i === 0 ? [5, 8, 9] : [6, 9, 9]
    );
    for (const result of [row.direct, ...row.short, ...row.edge, ...row.hybrid]) {
      const { witnesses, observations, repeated, extra, checks, budget } = result;
      assert.equal(checks, budget * ids.length);
      assert.equal(new Set(witnesses.map((w) => w.id)).size, witnesses.length);
      assert.equal(observations - repeated, witnesses.length);
      assert.equal(
        extra,
        witnesses.reduce((sum, w) => sum + domain.indexOf(w.shortest) + 1, 0)
      );
      for (const { id, word, shortest, expected, actual } of witnesses) {
        assert.notEqual(run(word, id).state, control(word));
        assert.equal(expected, control(shortest));
        assert.equal(actual, run(shortest, id).state);
        assert.notEqual(actual, expected);
        assert.ok(
          domain
            .filter((s) => s.length < shortest.length)
            .every((s) => run(s, id).state === control(s))
        );
      }
    }
  }
});
