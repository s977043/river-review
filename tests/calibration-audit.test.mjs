import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  audit as verify,
  encode as serialize,
} from '../scripts/experiments/repeated-verification/calibration-audit.mjs';
const hash = (s) => createHash('sha256').update(s).digest('hex');
const sample = () =>
  ['C4', 'C6', 'C7'].map((caseId) => ({
    caseId,
    packetDigest: hash(caseId),
    ballots: ['one', 'two'].map((reviewer) => ({
      reviewer,
      defect: false,
      humanRequired: true,
      rationale: 'control',
      evidenceIds: [],
    })),
  }));
function check(rows) {
  const data = encode(rows);
  return audit(data, hash(data));
}
test('agreement remains unknown and never eligible', () => {
  const rows = sample();
  assert.deepEqual(check(rows), { records: 3, agreements: 3, eligible: 0 });
  assert.equal(encode(rows), encode(rows.reverse()));
});
test('missing, uncertain and disputed votes are preserved without agreement', () => {
  const rows = sample();
  rows[0].ballots.pop();
  rows[1].ballots[0].defect = null;
  rows[2].ballots[0].humanRequired = false;
  assert.equal(check(rows).agreements, 0);
});
test('positive votes require the same nonempty evidence', () => {
  const rows = sample();
  for (const v of rows[0].ballots) v.defect = true;
  assert.equal(check(rows).agreements, 2);
  rows[0].ballots[0].evidenceIds = ['a', 'b'];
  rows[0].ballots[1].evidenceIds = ['b', 'c'];
  assert.equal(check(rows).agreements, 2);
  rows[0].ballots[1].evidenceIds = ['b', 'a'];
  assert.equal(check(rows).agreements, 3);
});
test('reject duplicate identities, unlisted cases, duplicate packets and extra fields', () => {
  for (const change of [
    (r) => (r[0].ballots[0].reviewer = 'two'),
    (r) => (r[0].caseId = 'C8'),
    (r) => (r[0].packetDigest = r[1].packetDigest),
    (r) => (r[0].label = 'clean'),
    (r) => (r[0].ballots[1].rationale = ' '),
  ]) {
    const rows = sample();
    change(rows);
    assert.throws(() => encode(rows));
  }
});
test('verify independent pin and recompute derived fields', () => {
  const data = encode(sample());
  assert.throws(() => audit(data.replace('control', 'other'), hash(data)));
  for (const key of ['eligible', 'agreement', 'label', 'pr', 'finalHead']) {
    const obj = JSON.parse(data);
    obj.records[0][key] = 'changed';
    const bytes = JSON.stringify(obj, null, 2) + '\n';
    assert.throws(() => audit(bytes, hash(bytes)));
  }
});

const pin = hash(['C4', 'C6', 'C7'].map((c) => c + ':' + hash(c)).join('\n'));
function encode(rows) {
  return serialize(rows, pin);
}
function audit(bytes, digest) {
  return verify(bytes, digest, pin);
}
test('reject swapped packets even with an updated archive digest', () => {
  const rows = sample();
  [rows[0].packetDigest, rows[1].packetDigest] = [rows[1].packetDigest, rows[0].packetDigest];
  assert.throws(() => encode(rows), /binding/);
});
test('verify raw bytes before strict decoding', () => {
  const data = encode(sample()).replace('control', '�');
  const bytes = Buffer.from(data);
  assert.equal(audit(bytes, hash(bytes)).agreements, 3);
  const invalid = Buffer.concat([
    bytes.subarray(0, bytes.indexOf('�')),
    Buffer.from([255]),
    bytes.subarray(bytes.indexOf('�') + 3),
  ]);
  assert.throws(() => audit(invalid, hash(bytes)), /digest/);
  assert.throws(() => audit(invalid, hash(invalid)));
});
