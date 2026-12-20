import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  freeze as encode,
  reserve as draw,
  verify,
} from '../scripts/experiments/repeated-verification/reserve-cases.mjs';

const hash = (s) => createHash('sha256').update(s).digest('hex');
const sample = () =>
  Array.from({ length: 40 }, (_, i) => ({
    pr: i + 10000,
    head: (i + 10).toString(16).padStart(40, '0'),
    merge: (i + 300).toString(16).padStart(40, '0'),
    mergedAt: '2026-10-15T01:00:00Z',
  }));
test('all nine historical PRs stay calibration only', () => {
  const p = sample();
  const ids = [2518, 2339, 2428, 2678, 2435, 2561, 2863, 2602, 2290];
  ids.forEach((pr, i) => {
    p[i].pr = pr;
  });
  const s = reserve(p);
  assert.deepEqual(
    s.calibrationOnly.map((c) => c.pr),
    ids
  );
  assert.equal(s.reserved.length, 16);
  assert.ok(
    s.reserved.every((c) => !ids.includes(c.pr) && c.label === 'unknown' && c.rootCause === null)
  );
  assert.deepEqual(s.eligible, []);
});
test('deterministic across permutations and rejects altered split even with new pin', () => {
  const p = sample(),
    bytes = freeze(p);
  assert.equal(bytes, freeze(p.reverse()));
  verify(bytes, hash(bytes));
  assert.throws(() => verify(bytes, ''));
  const changed = bytes.replace('unknown', 'clean');
  assert.throws(() => verify(changed, hash(changed)));
});
test('reject partial results, duplicate PRs, leaked labels and invalid metadata', () => {
  assert.throws(() => reserve(sample().slice(1)));
  for (const change of [
    { pr: 10001 },
    { pr: 0 },
    { label: 'clean' },
    { head: 'main' },
    { head: '0'.repeat(40) },
    { merge: '0'.repeat(40) },
    { mergedAt: '2026-10-21T24:00:00Z' },
  ]) {
    const p = sample();
    Object.assign(p[0], change);
    assert.throws(() => reserve(p));
  }
});
test('reject insufficient distinct revisions', () => {
  const p = sample();
  for (const c of p) c.head = p[0].head;
  assert.throws(() => reserve(p), /insufficient/);
});

function freeze(p) {
  return encode(p, '1'.repeat(64));
}
function reserve(p) {
  return draw(p, '1'.repeat(64));
}
test('requires a private draw seed', () => {
  assert.throws(() => draw(sample()), /seed/);
  assert.notDeepEqual(reserve(sample()).reserved, draw(sample(), '2'.repeat(64)).reserved);
});

test('reject malformed private JSON without logging any content', (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'private-draw-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const input = join(folder, 'private.json');
  const data = '{"pr":123,"SYNTHETIC_SECRET":bad}';
  writeFileSync(input, data);
  const tool = fileURLToPath(
    new URL('../scripts/experiments/repeated-verification/reserve-cases.mjs', import.meta.url)
  );
  for (const args of [
    ['verify', input, hash(data)],
    ['freeze', join(folder, 'out'), input],
  ]) {
    const r = spawnSync(process.execPath, [tool, ...args], { encoding: 'utf8', timeout: 10000 });
    assert.equal(r.status, 1);
    assert.equal(r.stdout, '');
    assert.doesNotMatch(r.stderr, /SYNTHETIC_SECRET|private\.json/);
    assert.match(r.stderr, /reservation failed/);
  }
  assert.throws(() => verify(data, 'wrong'), /reservation mismatch/);
  assert.throws(() => verify(data, hash(data)), /invalid private JSON/);
});
