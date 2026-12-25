// Restricted to modified text files in a disposable, trusted clone.
import { verify } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { snapshotId } from './replay-check.mjs';
import { applyPackets } from './replay-apply.mjs';

export function renderRoutes(cwd, snapshot) {
  snapshotId(snapshot);
  const options = {
    cwd,
    timeout: 15000,
    maxBuffer: 8 * 1024 * 1024,
    env: {
      PATH: process.env.PATH,
      LC_ALL: 'C',
      GIT_NO_REPLACE_OBJECTS: '1',
      GIT_NO_LAZY_FETCH: '1',
    },
  };
  const git = (...args) => execFileSync('git', args, options);
  const range = [snapshot.mergeBase, snapshot.head, '--'];
  const diff = [
    'diff',
    '--no-ext-diff',
    '--no-textconv',
    '--no-color',
    '--no-renames',
    '--src-prefix=a/',
    '--dst-prefix=b/',
  ];
  const names = git(...diff, '--name-status', '-z', ...range)
    .toString()
    .split('\0');
  names.pop();
  if (!names.length || names.length % 2) throw new Error('empty or malformed change');
  const dir = mkdtempSync(join(tmpdir(), 'rr-unified-'));
  try {
    const parts = [[], []];
    for (let i = 0; i < names.length; i += 2) {
      const path = names[i + 1];
      if (
        names[i] !== 'M' ||
        !/^([a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-][a-zA-Z0-9._-]*\.(mjs|js|ts|json|md)$/.test(path)
      )
        throw new Error('unsupported change');
      const files = [snapshot.mergeBase, snapshot.head].map((rev, k) => {
        if (!/^100(644|755) blob /.test(git('ls-tree', rev, '--', path).toString()))
          throw new Error('not regular file');
        const data = git('show', rev + ':' + path);
        if (data.includes(0) || !Buffer.from(data.toString()).equals(data))
          throw new Error('not UTF-8 text');
        const file = join(dir, String(k));
        writeFileSync(file, data);
        return file;
      });
      for (const [j, lines] of [3, 1].entries()) {
        const r = spawnSync(
          'diff',
          ['-U', String(lines), '-L', 'a/' + path, '-L', 'b/' + path, ...files],
          options
        );
        if (r.error || r.status !== 1 || !r.stdout.length)
          throw new Error('cannot reproduce unified diff');
        parts[j].push(r.stdout);
      }
    }
    return [
      git(...diff, '-U3', ...range),
      git(...diff, '-U0', ...range),
      ...parts.map((p) => Buffer.concat(p)),
    ];
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// The last reference is a content constraint, not proof of manual authorship.
export function checkRoutes(cwd, snapshot, inputs, forbidden) {
  if (
    !Array.isArray(forbidden) ||
    !forbidden.length ||
    Array.from(forbidden).some((x) => typeof x !== 'string' || !x.trim())
  )
    throw new Error('missing evaluator markers');
  const expected = renderRoutes(cwd, snapshot);
  if (!Array.isArray(inputs) || inputs.length !== 4) throw new Error('missing input');
  for (const [i, ref] of expected.entries()) {
    if (!Buffer.isBuffer(inputs[i]) || !ref.equals(inputs[i]))
      throw new Error('noncanonical route');
    if (forbidden.some((marker) => ref.includes(marker)))
      throw new Error('evaluator marker in packet');
  }
  if (new Set(inputs.map((b) => b.toString())).size !== 4)
    throw new Error('indistinguishable routes');
  return applyPackets(cwd, snapshot, inputs);
}

// Evaluator pins the independent custodian's public key outside the packet.
// A signed claim binds a record to bytes. It cannot establish human authorship.
export function checkCollectedRoutes(cwd, snapshot, inputs, forbidden, claim, trustedKey) {
  const receipts = checkRoutes(cwd, snapshot, inputs, forbidden);
  const id = snapshotId(snapshot);
  const { author, record, capturedAt, signature } = claim ?? {};
  if (
    trustedKey?.type !== 'public' ||
    trustedKey.asymmetricKeyType !== 'ed25519' ||
    ![author, record].every((v) => typeof v === 'string' && v.trim() && v === v.trim()) ||
    typeof capturedAt !== 'string' ||
    !Number.isFinite(Date.parse(capturedAt)) ||
    new Date(capturedAt).toISOString() !== capturedAt ||
    Date.parse(capturedAt) > Date.now() ||
    !Buffer.isBuffer(signature)
  )
    throw new Error('missing manual provenance');
  const payload = JSON.stringify([
    'rr/manual/v1',
    id,
    receipts[3].digest,
    author,
    record,
    capturedAt,
    'independent-no-generated-reference',
  ]);
  if (!verify(null, Buffer.from(payload), trustedKey, signature))
    throw new Error('invalid manual provenance');
  return { receipts, snapshotId: id, author, record, capturedAt };
}
