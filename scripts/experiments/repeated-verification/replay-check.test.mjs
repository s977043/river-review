import { checkCollectedRoutes, checkRoutes, renderRoutes } from './replay-routes.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { snapshotId, toRows, verifyPackets } from './replay-check.mjs';
import { execFileSync } from 'node:child_process';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { applyPackets } from './replay-apply.mjs';
import { readFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';

const read = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));
const s = {
  caseId: 'C1',
  pr: 1,
  base: '1'.repeat(40),
  head: '2'.repeat(40),
  mergeBase: '3'.repeat(40),
  reviewAt: '2026-01-01T00:00:00Z',
  spec: 'v1',
  diffDigest: '4'.repeat(64),
};
test('source inventory is not an approved snapshot', () => {
  const sources = read('review-sources.json');
  assert.deepEqual(
    sources.map((x) => x.caseId),
    read('cases.json').cases.map((x) => x.caseId)
  );
  for (const x of sources) {
    assert.equal(x.status, 'unknown');
    assert.throws(() => snapshotId(x));
  }
});
test('reject incomplete and oracle-bearing snapshots', () => {
  for (const delta of [{ head: '1234' }, { fixedBy: 'later' }, { reviewAt: 'bad' }, { spec: '' }])
    assert.throws(() => snapshotId({ ...s, ...delta }));
  assert.notEqual(snapshotId(s), snapshotId({ ...s, spec: 'v2' }));
});
const digest = 'a'.repeat(64);
const tree = 'a'.repeat(40);
const routes = ['git', 'git-u0', 'unified', 'manual'];
const packets = routes.map((route, i) => ({
  route,
  digest: String(i + 4).repeat(64),
  startTree: tree,
  endTree: 'b'.repeat(40),
}));
test('reject altered results, duplicate routes and leaked fields', () => {
  assert.equal(verifyPackets(s, packets).length, 4);
  const duplicate = { ...packets[3], digest: packets[1].digest };
  assert.throws(() => verifyPackets(s, [...packets.slice(0, 3), duplicate]), /indistinguishable/);
  for (const delta of [
    { endTree: tree },
    { startTree: 'c'.repeat(40) },
    { route: 'git' },
    { oracle: [] },
    { digest: digest.slice(1) },
  ])
    assert.throws(() => verifyPackets(s, [...packets.slice(0, 3), { ...packets[3], ...delta }]));
});
function slots() {
  const blockId = snapshotId(s) + '-r1';
  return [0, 0, 0, 1, 2, 3].map((k, i) => {
    const condition = i < 3 ? 'A3' : 'B3';
    return {
      blockId,
      condition,
      pass: (i % 3) + 1,
      attempt: 1,
      route: routes[k],
      digest: packets[k].digest,
      row: {
        status: 'ok',
        executionRef: String(i),
        matches: [],
        falsePositives: [],
        evaluation: { metadata: { condition, blockId, runId: String(i) } },
      },
    };
  });
}
test('six slots only, preserving missing and timeout', () => {
  const a = slots();
  a[4].row = { status: 'missing' };
  a[4].attempt = 0;
  a[5].row = { status: 'timeout', executionRef: 'late' };
  const result = toRows(s, packets, 1, a);
  assert.deepEqual(Object.keys(result), ['A3', 'B3']);
  assert.deepEqual(
    result.B3.map((x) => x.status),
    ['ok', 'missing', 'timeout']
  );
});
test('reject retries, reused executions, stale blocks and wrong packet', () => {
  for (const delta of [
    { attempt: 2 },
    { row: slots()[0].row },
    { blockId: 'bad' },
    { digest },
    { pass: 3 },
    { route: 'manual' },
  ]) {
    const a = slots();
    Object.assign(a[1], delta);
    assert.throws(() => toRows(s, packets, 1, a));
  }
});

test('apply real git, zero-context and hand-written patches without changing index', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'rr-test-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) =>
    execFileSync(
      'git',
      [
        '-c',
        'user.name=test',
        '-c',
        'user.email=test@example.invalid',
        '-c',
        'commit.gpgsign=false',
        '-c',
        'core.hooksPath=/dev/null',
        ...args,
      ],
      { cwd }
    );
  git('init', '-q', '--object-format=sha1');
  function commit(value) {
    writeFileSync(join(cwd, 'file'), value);
    git('add', 'file');
    git('commit', '-qm', 'test');
    return git('rev-parse', 'HEAD').toString().trim();
  }
  const base = commit('x\ny\n');
  const head = commit('x\nz\n');
  const diff = git('diff', base, head);
  const snapshot = {
    ...s,
    base,
    head,
    mergeBase: base,
    diffDigest: createHash('sha256').update(diff).digest('hex'),
  };
  const plain = Buffer.from('--- a/file\n+++ b/file\n@@ -1,2 +1,2 @@\n x\n-y\n+z\n');
  const inputs = [
    diff,
    git('diff', '-U0', base, head),
    plain,
    Buffer.concat([Buffer.from('manual patch\n'), plain]),
  ];
  assert.equal(applyPackets(cwd, snapshot, inputs).length, 4);
  git('replace', head, base);
  assert.equal(applyPackets(cwd, snapshot, inputs).length, 4);
  git('replace', '-d', head);
  inputs[3] = Buffer.from(plain.toString().replace('+z', '+w'));
  assert.throws(() => applyPackets(cwd, snapshot, inputs), /unexpected patched tree/);
  assert.equal(git('status', '--porcelain').toString(), '');
});

test('canonical packet bytes reject equivalent patches carrying extra information', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'rr-input-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) =>
    execFileSync(
      'git',
      [
        '-c',
        'user.name=test',
        '-c',
        'user.email=test@example.invalid',
        '-c',
        'commit.gpgsign=false',
        '-c',
        'core.hooksPath=/dev/null',
        ...args,
      ],
      { cwd }
    );
  git('init', '-q', '--object-format=sha1');
  const commit = (v) => {
    writeFileSync(join(cwd, 'file.js'), 'a\nb\nc\n' + v + '\nd\ne\nf\n');
    git('add', 'file.js');
    git('commit', '-qm', 'fixture');
    return git('rev-parse', 'HEAD').toString().trim();
  };
  const base = commit('old'),
    head = commit('new');
  const snap = { ...s, base, head, mergeBase: base };
  const inputs = renderRoutes(cwd, snap);
  snap.diffDigest = createHash('sha256').update(inputs[0]).digest('hex');
  inputs[3] = Buffer.from('--- a/file.js\n+++ b/file.js\n@@ -3,3 +3,3 @@\n c\n-old\n+new\n d\n');
  assert.equal(checkRoutes(cwd, snap, inputs, ['C6-D1']).length, 4);
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const author = 'fixture-author';
  const record = 'fixture-record';
  const capturedAt = '2026-01-01T00:00:00.000Z';
  const payload = JSON.stringify([
    'rr/manual/v1',
    snapshotId(snap),
    createHash('sha256').update(inputs[3]).digest('hex'),
    author,
    record,
    capturedAt,
    'independent-no-generated-reference',
  ]);
  const signature = sign(null, Buffer.from(payload), privateKey);
  const claim = { author, record, capturedAt, signature };
  const collect = (c, key = publicKey, source = snap) =>
    checkCollectedRoutes(cwd, source, inputs, ['C6-D1'], c, key);
  assert.equal(collect(claim).receipts.length, 4);
  assert.throws(() => collect(null), /provenance/);
  assert.throws(() => collect({ ...claim, record: 'substitute' }), /provenance/);
  assert.throws(() => collect({ ...claim, capturedAt: 'invalid' }), /provenance/);
  assert.throws(() => collect(claim, generateKeyPairSync('ed25519').publicKey), /provenance/);
  assert.throws(() => collect(claim, publicKey, { ...snap, pr: 99999 }), /provenance/);
  assert.throws(() => checkRoutes(cwd, snap, inputs, ['+new']), /marker/);
  assert.throws(() => checkRoutes(cwd, snap, inputs, []), /missing/);
  assert.throws(() => checkRoutes(cwd, snap, inputs, Array(1)), /missing/);
  assert.throws(
    () => checkRoutes(cwd, snap, [inputs[1], inputs[0], ...inputs.slice(2)], ['C6-D1']),
    /noncanonical/
  );
  inputs[3] = Buffer.concat([Buffer.from('fixedBy: later\n'), inputs[3]]);
  assert.throws(() => checkRoutes(cwd, snap, inputs, ['C6-D1']), /noncanonical/);
});
