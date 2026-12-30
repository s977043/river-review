import assert from 'node:assert/strict';
import test from 'node:test';
import { replay } from './replay.mjs';

const t = {
  id: 'a',
  ac: 'search',
  condition: 'empty',
  steps: ['enter', 'clear'],
  strength: 1,
  skip: false,
};
const first = { tests: [t] };
const dropped = { tests: [] };
test('missing middle snapshot never clears prior protection', () => {
  const rows = replay([first, null, dropped]);
  assert.equal(rows[1].unknown, 'snapshot');
  assert.equal(rows[2].active[0].reason, 'deleted');
});
test('three saved snapshots, deterministic recovery and no mutation', () => {
  const input = [first, dropped, first];
  const before = structuredClone(input);
  const rows = replay(input);
  assert.equal(rows[1].active.length, 1);
  assert.deepEqual(rows[2].resolved, [rows[1].active[0].key]);
  assert.deepEqual(replay(input), rows);
  assert.deepEqual(before, input);
  assert.throws(() => replay([]));
});
