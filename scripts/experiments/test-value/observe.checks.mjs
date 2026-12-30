import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { observe } from './observe.mjs';
const digest = (raw) => createHash('sha256').update(raw).digest('hex');
const sha = 'a'.repeat(40);
const raw = JSON.stringify({
  version: 1,
  base: null,
  head: { revision: sha, tests: [] },
  attempt: 'r1',
  spec: digest('spec'),
  expectation: digest('oracle'),
  history: digest('history'),
});
const host = {
  digest: digest(raw),
  attempt: 'r1',
  base: null,
  head: sha,
  checked: { accepted: true },
  audit: {
    accepted: true,
    revision: { observedHead: sha, dirty: false },
    globalReasonCodes: [],
    criteria: [],
  },
};
test('first snapshot, no mutation of the supplied QA result', () => {
  const before = structuredClone(host);
  assert.equal(observe(raw, host).monitor.baseline, false);
  assert.deepEqual(host, before);
});
test('invalid, stale or unresolved evidence stays out of observations', () => {
  for (const patch of [
    { digest: 'bad' },
    { attempt: 'r2' },
    { head: 'b'.repeat(40) },
    { checked: { accepted: false } },
    { audit: { ...host.audit, globalReasonCodes: ['QA_ARTIFACT_UNRESOLVED'] } },
  ]) {
    assert.deepEqual(observe(raw, { ...host, ...patch }), { unknown: 'evidence' });
  }
  for (const value of [null, '{', 'restricted/path', 'x'.repeat(1048577)])
    assert.deepEqual(observe(value, host), { unknown: 'evidence' });
});

test('one scope joins only matching QA and test IDs', () => {
  const id = digest('test'),
    mutant = digest('mutation');
  function snapshot(status) {
    return {
      revision: sha,
      tests: [{ id, ac: 'ac1', condition: 'c', steps: ['edit'], skip: false, strength: 1 }],
      matrix: {
        implementation: 'fixed',
        environment: 'env',
        scope: 's',
        mutantSet: digest('definitions'),
        revisionMatched: true,
        baselinePassed: true,
        historyKnown: true,
        evidenceVerified: true,
        tests: [id],
        mutants: [
          {
            id: mutant,
            reason: 'assert',
            results: [
              {
                reached: true,
                test: id,
                status,
                ...(status === 'FAIL' ? { reason: 'assert' } : {}),
              },
            ],
          },
        ],
      },
    };
  }
  const data = { ...JSON.parse(raw), base: snapshot('FAIL'), head: snapshot('PASS') };
  function run(audit) {
    const payload = JSON.stringify(data);
    return observe(payload, {
      ...host,
      base: sha,
      digest: digest(payload),
      audit: {
        ...host.audit,
        criteria: [{ acId: 'ac1', status: 'PASS', reasonCodes: [] }],
        ...audit,
      },
    });
  }
  assert.deepEqual(run({}).mutations.lost, [mutant]);
  assert.equal(run({ accepted: false }).unknown, 'evidence');
  assert.equal(run({ criteria: [] }).unknown, 'evidence');
  data.head.matrix.mutants[0].results[0].reached = false;
  assert.equal(run({}).mutations.unknown, 'INVESTIGATE');
  data.head.matrix.mutants[0].results[0].reached = true;
  data.head.tests[0].skip = true;
  assert.equal(run({}).mutations.unknown, 'INVESTIGATE');
  data.head.tests[0].skip = false;
  data.head.matrix.tests = ['other'];
  assert.equal(run({}).mutations.unknown, 'INVESTIGATE');
});
