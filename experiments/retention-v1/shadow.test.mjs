import test from 'node:test';
import assert from 'node:assert/strict';
import { compare } from './shadow.mjs';

const pin = { planId: 'demo', revision: 1, base: 'a'.repeat(40) };
for (const [kind, id] of [
  ['domain', 'discount'],
  ['dependency', 'A->B'],
  ['contract', 'GET /orders'],
]) {
  const other = { domain: 'tax', dependency: 'A->C', contract: 'GET /users' }[kind];
  const plan = {
    ...pin,
    version: 1,
    kind,
    exhaustive: true,
    items: [{ id, op: 'add', reason: 'rule', ref: 'plan#2' }],
  };
  const change = { kind, id, op: 'add', complete: true, changed: true };
  for (const [label, p, delta, expected] of [
    ['match', plan, {}, 'aligned'],
    ['outside', plan, { id: other }, 'divergent'],
    ['no change', plan, { changed: false }, 'none'],
    ['bad kind', plan, { changed: false, kind: 'bad' }, 'unknown'],
    ['bad version', { ...plan, version: 2 }, { changed: false }, 'unknown'],
    ['missing', null, {}, 'unknown'],
    ['partial', plan, { complete: false }, 'unknown'],
    ['old', { ...plan, revision: 2 }, {}, 'unknown'],
    ['base', { ...plan, base: 'b'.repeat(40) }, {}, 'unknown'],
    ['version', { ...plan, version: 2 }, {}, 'unknown'],
    ['ambiguous', { ...plan, items: plan.items.concat(plan.items) }, {}, 'unknown'],
    ['open list', { ...plan, exhaustive: false }, { id: other }, 'unknown'],
    ['op', plan, { op: 'remove' }, 'divergent'],
  ]) {
    test(kind + ' ' + label, () =>
      assert.equal(compare(pin, p, { ...change, ...delta }), expected)
    );
  }
}
