// Trusted host only. No caller-supplied vote or identity at the issuance boundary.
import { createHash, createPublicKey, sign } from 'node:crypto';
import { closeSync, openSync, lstatSync } from 'node:fs';
import { isAbsolute } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { encode } from './calibration-audit.mjs';
import { auditReviewers, receiptPayload } from './reviewer-receipts.mjs';

const hash = (value) => createHash('sha256').update(value).digest('hex');
const cases = ['C4', 'C6', 'C7'];

export function openIssuer({
  path,
  initialize = false,
  privateKey,
  hostKey,
  exercise,
  inventoryDigest,
  packetPin,
  packets,
  roster,
  readSealedSession,
}) {
  if (
    typeof path !== 'string' ||
    !isAbsolute(path) ||
    typeof initialize !== 'boolean' ||
    privateKey?.type !== 'private' ||
    !createPublicKey(privateKey).equals(hostKey) ||
    typeof readSealedSession !== 'function'
  )
    throw new Error('invalid issuer configuration');
  const trust = { hostKey, exercise, packetPin, roster: { one: roster.one, two: roster.two } };
  const rows = cases.map((caseId) => ({ caseId, packetDigest: packets[caseId], ballots: [] }));
  const archive = Buffer.from(encode(rows, packetPin));
  if (JSON.parse(archive).inventoryDigest !== inventoryDigest) throw new Error('inventory changed');
  auditReviewers(archive, { ...trust, pin: hash(archive) }, []);
  const policy = hash(
    JSON.stringify([
      exercise,
      inventoryDigest,
      packetPin,
      trust.roster,
      hostKey.export({ format: 'der', type: 'spki' }).toString('hex'),
    ])
  );
  if (initialize) closeSync(openSync(path, 'wx', 0o600));
  if (!lstatSync(path).isFile()) throw new Error('invalid ledger');
  const db = new DatabaseSync(path);
  try {
    if (initialize) {
      db.exec(`CREATE TABLE exercises (id TEXT PRIMARY KEY, policy TEXT NOT NULL);
      CREATE TABLE issued (exercise TEXT, slot TEXT, session TEXT UNIQUE, evidence TEXT NOT NULL, PRIMARY KEY(exercise,slot));`);
      db.prepare('INSERT INTO exercises VALUES (?,?)').run(exercise, policy);
    }
    if (db.prepare('SELECT policy FROM exercises WHERE id=?').get(exercise)?.policy !== policy)
      throw new Error('exercise policy changed');
  } catch (error) {
    db.close();
    throw error;
  }
  return {
    close: () => db.close(),
    issue(handle) {
      const event = JSON.parse(readSealedSession(handle));
      const row = rows.find((r) => r.caseId === event.caseId);
      if (
        !row ||
        event.exercise !== exercise ||
        event.inventoryDigest !== inventoryDigest ||
        event.packetDigest !== row.packetDigest ||
        event.authenticated !== true ||
        event.sealed !== true ||
        event.isolated !== true ||
        event.peerVisible !== false ||
        event.answerVisible !== false
      )
        throw new Error('untrusted session');
      const reviewer = Object.keys(trust.roster).find((key) => trust.roster[key] === event.subject);
      if (!reviewer || event.vote?.reviewer !== reviewer) throw new Error('identity mismatch');
      const bytes = Buffer.from(
        encode(
          rows.map((r) => (r === row ? { ...r, ballots: [event.vote] } : r)),
          packetPin
        )
      );
      const { caseId, subject, session, isolated, peerVisible, answerVisible } = event;
      const receipt = { caseId, reviewer, subject, session, isolated, peerVisible, answerVisible };
      receipt.signature = sign(
        null,
        receiptPayload(exercise, inventoryDigest, caseId, row.packetDigest, event.vote, receipt),
        privateKey
      ).toString('hex');
      auditReviewers(bytes, { ...trust, pin: hash(bytes) }, [receipt]);
      db.prepare('INSERT INTO issued VALUES (?,?,?,?)').run(
        exercise,
        caseId + ':' + reviewer,
        session,
        JSON.stringify(receipt)
      );
      return receipt;
    },
  };
}
