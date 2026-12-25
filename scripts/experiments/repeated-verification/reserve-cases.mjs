import { createHash, randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const query =
  'repo:s977043/river-review is:pr is:merged merged:2026-10-15..2026-10-21 -author:app/dependabot -author:app/github-actions';
const source = readFileSync(new URL('./review-sources.json', import.meta.url), 'utf8');
const calibration = JSON.parse(source);
const sha = (value) => createHash('sha256').update(value).digest('hex');
if (sha(source) !== '8bb966d99328f7cb95789e66999ce52313a78f822afb8c8abbd3ef123e0ac615')
  throw new Error('calibration inventory changed');

export function reserve(pool, seed) {
  if (typeof seed !== 'string' || !/^[a-f0-9]{64}$/.test(seed))
    throw new Error('invalid draw seed');
  const rank = (pr) => sha(seed + ':' + pr);
  const excluded = new Set(calibration.map((c) => c.pr));
  const heads = new Set(calibration.flatMap((c) => [c.finalHead, c.source, c.merged]));
  const seen = new Set();
  if (!Array.isArray(pool) || pool.length !== 40) throw new Error('unexpected cohort size');
  const candidates = [];
  for (const row of pool) {
    const { pr, head, merge, mergedAt } = row;
    if (
      Object.keys(row).sort().join() !== 'head,merge,mergedAt,pr' ||
      !Number.isSafeInteger(pr) ||
      pr < 1 ||
      seen.has(pr) ||
      [head, merge].includes('0'.repeat(40)) ||
      ![head, merge].every((v) => typeof v === 'string' && /^[a-f0-9]{40}$/.test(v)) ||
      typeof mergedAt !== 'string' ||
      !/^2026-10-(1[5-9]|2[01])T\d\d:\d\d:\d\dZ$/.test(mergedAt) ||
      !Number.isFinite(Date.parse(mergedAt)) ||
      new Date(mergedAt).toISOString() !== mergedAt.replace('Z', '.000Z')
    )
      throw new Error('invalid metadata');
    seen.add(pr);
    if (excluded.has(pr) || heads.has(head) || heads.has(merge)) continue;
    candidates.push({ pr, head, merge, mergedAt });
  }
  candidates.sort((a, b) => (rank(a.pr) < rank(b.pr) ? -1 : rank(a.pr) > rank(b.pr) ? 1 : 0));
  const reserved = [];
  for (const c of candidates) {
    if (heads.has(c.head) || heads.has(c.merge)) continue;
    heads.add(c.head);
    heads.add(c.merge);
    reserved.push({ ...c, caseId: 'R' + c.pr, label: 'unknown', rootCause: null });
    if (reserved.length === 16) break;
  }
  if (reserved.length !== 16) throw new Error('insufficient candidates');
  return {
    version: 1,
    query,
    inventoryDigest: sha(source),
    calibrationOnly: calibration.map(({ caseId, pr }) => ({ caseId, pr })),
    reserved,
    eligible: [],
    status: 'BLOCKED_PENDING_EVIDENCE',
  };
}

function collect() {
  const gh = (...args) =>
    JSON.parse(
      execFileSync('gh', ['api', '--hostname', 'github.com', ...args], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
        timeout: 30000,
      })
    );
  const result = gh('-X', 'GET', 'search/issues', '-f', 'q=' + query, '-f', 'per_page=100');
  if (result.incomplete_results || result.total_count !== 40 || result.items.length !== 40)
    throw new Error('incomplete or changed search');
  return result.items.map(({ number: pr }) => {
    const p = gh('repos/s977043/river-review/pulls/' + pr);
    if (p.number !== pr || p.base.repo.full_name !== 's977043/river-review' || !p.merged)
      throw new Error('unexpected PR');
    return { pr, head: p.head.sha, merge: p.merge_commit_sha, mergedAt: p.merged_at };
  });
}

export function freeze(pool, seed) {
  const split = reserve(pool, seed);
  const records = pool
    .map(({ pr, head, merge, mergedAt }) => ({ pr, head, merge, mergedAt }))
    .sort((a, b) => a.pr - b.pr);
  return JSON.stringify({ seed, records, split }, null, 2) + '\n';
}
export function verify(bytes, pin) {
  if (sha(bytes) !== pin) throw new Error('reservation mismatch');
  let parsed;
  try {
    parsed = JSON.parse(bytes);
  } catch {
    throw new Error('invalid private JSON');
  }
  const { seed, records } = parsed;
  if (freeze(records, seed) !== bytes) throw new Error('reservation mismatch');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [mode, path, pin] = process.argv.slice(2);
    if (mode === 'verify') verify(readFileSync(path, 'utf8'), pin);
    else if (mode === 'collect' || mode === 'freeze') {
      const bytes = freeze(
        mode === 'collect' ? collect() : JSON.parse(readFileSync(pin, 'utf8')),
        randomBytes(32).toString('hex')
      );
      writeFileSync(path, bytes, { flag: 'wx', mode: 0o600 });
      console.log(sha(bytes));
    } else throw new Error('expected collect, freeze or verify');
  } catch {
    console.error('reservation failed');
    process.exitCode = 1;
  }
}
