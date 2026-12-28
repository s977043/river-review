// #2987: test-only trusted Host. No worker-supplied ID selects a stored version.
// This checks crash recovery, not authentication of the Host or rollback resistance.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { auditQaEvidence } from '../src/lib/qa-evidence.mjs';
import { prepareQaCompletionCapability } from '../src/lib/qa-flow-wiring.mjs';

const fixtures = new URL('./fixtures/qa-evidence/', import.meta.url);
const { context, evidence } = JSON.parse(readFileSync(new URL('base.json', fixtures), 'utf8'));
const roots = Object.fromEntries(
  Object.entries(context.roots).map(([key, dir]) => [key, fileURLToPath(new URL(dir, fixtures))])
);
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');

// The writer dies before acknowledging storage. Only the parent survives.
const writer = `
  const { DatabaseSync } = require('node:sqlite');
  const { readFileSync } = require('node:fs');
  const [path, stop] = process.argv.slice(1);
  const row = JSON.parse(readFileSync(0, 'utf8'));
  const db = new DatabaseSync(path);
  db.exec('PRAGMA synchronous=FULL; PRAGMA cache_size=5; BEGIN IMMEDIATE');
  const result = db.prepare('INSERT INTO captures VALUES (?, ?, ?, ?) ON CONFLICT(slot) DO NOTHING')
    .run(...row);
  if (!result.changes) {
    db.exec('ROLLBACK');
    db.close();
    process.exitCode = 24;
  } else {
    // Force dirty pages out before interruption so recovery needs the rollback journal.
    if (stop === 'before') db.exec("UPDATE captures SET bytes=zeroblob(262144) WHERE slot='B'");
    if (stop === 'after') db.exec('COMMIT');
    process.kill(process.pid, 'SIGKILL');
  }
`;

function capture(path, row, stop, duplicate = false) {
  const child = spawnSync(process.execPath, ['-e', writer, path, stop], {
    input: JSON.stringify(row),
    timeout: 10000,
    encoding: 'utf8',
  });
  assert.ifError(child.error);
  assert.equal(child.status, duplicate ? 24 : null, child.stderr);
  assert.equal(child.signal, duplicate ? null : 'SIGKILL', child.stderr);
}

function read(path, slot, version) {
  // SQLite may need to roll back an interrupted writer before the first SELECT.
  const db = new DatabaseSync(path);
  try {
    const row = db.prepare('SELECT * FROM captures WHERE slot = ?').get(slot);
    if (!row || row.version !== version || digest(row.bytes) !== row.sha) return null;
    return row.bytes;
  } finally {
    db.close();
  }
}

async function checkCompletion(bytes, expected) {
  const finalAudit =
    bytes === null
      ? null
      : await auditQaEvidence({
          evidence: bytes,
          population: context.population,
          observed: context.observed,
          roots,
        });
  if (expected !== null) {
    assert.equal(finalAudit.accepted, true);
    assert.equal(finalAudit.criteria[0].status, expected);
    assert.equal(finalAudit.criteria[0].verified, false);
  } else {
    assert.equal(finalAudit, null);
  }
  const scopes = [];
  for (const purpose of ['task-completion', 'final-convergence']) {
    const task = purpose === 'task-completion';
    const parts = task
      ? { tasks: { total: 1, complete: 1, unsupportedClaims: 0 } }
      : { validation: { state: 'GOAL_MET', rationale: 'synthetic control' } };
    const prepared = await prepareQaCompletionCapability({
      finalAudit,
      purpose,
      path: 'qa/audit.json',
      judge: {
        ...parts,
        requirements: { total: 1, satisfied: 1, violated: 0, unverified: 0 },
        acceptanceCriteria: { total: 1, verified: 0, unverified: 1 },
        evidence: (task ? ['diff', 'tests', 'tasks'] : ['diff', 'tests']).map((kind) => ({
          kind,
          state: 'present',
        })),
      },
      write: () => true,
    });
    assert.equal(prepared.ok, true, prepared.message);
    assert.equal(Boolean(prepared.qaArtifact), expected !== null);
    const { assessment } = prepared.capability({ document: { intent: { purpose } } });
    scopes.push(assessment.scope);
    assert.equal(assessment.state, 'UNVERIFIED');
    assert.equal(assessment.verification.acceptanceCriteria.verified, 0);
  }
  assert.deepEqual(scopes, ['task', 'final']);
}

test('restart keeps B failure across a duplicate commit without falling back to A', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'rr-resume-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'host.db');
  const db = new DatabaseSync(path);
  db.exec(
    'CREATE TABLE captures(slot TEXT PRIMARY KEY, version TEXT UNIQUE, bytes TEXT, sha TEXT)'
  );
  db.close();

  const pass = JSON.stringify(evidence);
  const failed = structuredClone(evidence);
  const result = failed.verification[0];
  result.status = 'FAIL';
  Object.assign(result.attempts[0], {
    status: 'FAIL',
    logRef: 'log-fail',
    assertions: { total: 3, passed: 2 },
    exitCode: 1,
  });
  const fail = JSON.stringify(failed);
  capture(path, ['A', 'vA', pass, digest(pass)], 'after');
  await checkCompletion(read(path, 'A', 'vA'), 'PASS');
  capture(path, ['B', 'vB', fail, digest(fail)], 'before');
  await checkCompletion(read(path, 'B', 'vB'), null);
  capture(path, ['B', 'vB', fail, digest(fail)], 'after');
  capture(path, ['B', 'retry', pass, digest(pass)], 'after', true);
  await checkCompletion(read(path, 'B', 'vB'), 'FAIL');
  await checkCompletion(read(path, 'B', 'vA'), null);
  const reopened = new DatabaseSync(path);
  try {
    assert.throws(
      () =>
        reopened
          .prepare('INSERT INTO captures VALUES (?, ?, ?, ?)')
          .run('C', 'vB', pass, digest(pass)),
      /UNIQUE constraint failed: captures.version/
    );
  } finally {
    reopened.close();
  }
  capture(path, ['C', 'vC', pass, digest(fail)], 'after');
  await checkCompletion(read(path, 'C', 'vC'), null);
});
