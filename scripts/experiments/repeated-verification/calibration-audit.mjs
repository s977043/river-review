// Evaluator only. A matching digest verifies bytes, not reviewer identity.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { normalizeEvidence, evidenceAgrees } from './vote-evidence.mjs';

const hash = (data) => createHash('sha256').update(data).digest('hex');
const inventory = readFileSync(new URL('./review-sources.json', import.meta.url));
const sources = JSON.parse(inventory);
const cases = ['C4', 'C6', 'C7'];
const keys = (o, list) =>
  o &&
  typeof o === 'object' &&
  !Array.isArray(o) &&
  Object.keys(o).sort().join() === list.split(' ').sort().join();
function ballot(v) {
  if (
    !keys(v, 'reviewer defect humanRequired rationale evidenceIds') ||
    !['one', 'two'].includes(v.reviewer) ||
    typeof v.rationale !== 'string' ||
    !v.rationale.trim() ||
    ![v.defect, v.humanRequired].every((x) => typeof x === 'boolean' || x === null) ||
    !Array.isArray(v.evidenceIds) ||
    !normalizeEvidence(v.defect, v.evidenceIds)
  )
    throw new Error('invalid ballot');
  return v;
}
export function encode(input, packetPin) {
  if (!Array.isArray(input) || input.length !== 3) throw new Error('invalid cohort');
  const records = cases.map((caseId) => {
    const row = input.find((x) => x?.caseId === caseId);
    if (
      !keys(row, 'caseId packetDigest ballots') ||
      typeof row.packetDigest !== 'string' ||
      !/^[a-f0-9]{64}$/.test(row.packetDigest) ||
      /^0+$/.test(row.packetDigest) ||
      !Array.isArray(row.ballots) ||
      row.ballots.length > 2
    )
      throw new Error('invalid record');
    const source = sources.find((x) => x.caseId === caseId);
    const ballots = Array.from(row.ballots, ballot);
    const [a, b] = ballots;
    if (b && a.reviewer === b.reviewer) throw new Error('duplicate reviewer');
    const complete = b && ballots.every((v) => v.defect !== null && v.humanRequired !== null);
    const agreement = complete && evidenceAgrees(a, b) && a.humanRequired === b.humanRequired;
    return {
      caseId,
      pr: source.pr,
      mergeBase: source.mergeBase,
      finalHead: source.finalHead,
      packetDigest: row.packetDigest,
      ballots,
      agreement: Boolean(agreement),
      label: 'unknown',
      eligible: false,
      reason: source.reason,
    };
  });
  if (new Set(records.map((r) => r.packetDigest)).size !== 3) throw new Error('duplicate packet');
  if (hash(records.map((r) => r.caseId + ':' + r.packetDigest).join('\n')) !== packetPin)
    throw new Error('packet binding mismatch');
  return (
    JSON.stringify(
      {
        version: 1,
        scope: 'calibration-only',
        provenance: 'transcribed-agent-exercise',
        inventoryDigest: hash(inventory),
        records,
      },
      null,
      2
    ) + '\n'
  );
}
function decode(data) {
  return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(data);
}
export function audit(bytes, pin, packetPin) {
  if (hash(bytes) !== pin) throw new Error('digest mismatch');
  const content = typeof bytes === 'string' ? bytes : decode(bytes);
  const raw = JSON.parse(content);
  const input = raw.records.map(({ caseId, packetDigest, ballots }) => ({
    caseId,
    packetDigest,
    ballots,
  }));
  if (encode(input, packetPin) !== content) throw new Error('inconsistent archive');
  return { records: 3, agreements: raw.records.filter((r) => r.agreement).length, eligible: 0 };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [mode, path, arg, packetPin] = process.argv.slice(2);
    if (mode === 'save') {
      const bytes = encode(JSON.parse(decode(readFileSync(arg))), packetPin);
      writeFileSync(path, bytes, { flag: 'wx', mode: 0o600 });
      console.log(hash(bytes));
    } else if (mode === 'verify')
      console.log(JSON.stringify(audit(readFileSync(path), arg, packetPin)));
    else throw new Error();
  } catch {
    console.error('Calibration archive operation failed');
    process.exitCode = 1;
  }
}
