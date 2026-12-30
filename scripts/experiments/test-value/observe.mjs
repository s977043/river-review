// Experimental Host-only projection. Never imported by the CLI.
import { createHash } from 'node:crypto';
import { monitor } from './monitor.mjs';
import { compareMutations, diagnose } from './mutation.mjs';

const hash = (value) => createHash('sha256').update(value).digest('hex');
const hex = (value, length) =>
  typeof value === 'string' && value.length === length && /^[a-f0-9]+$/.test(value);

function depth(value, level = 0) {
  if (level > 16) throw new Error('depth');
  if (value && typeof value === 'object')
    for (const child of Object.values(value)) depth(child, level + 1);
}

function mutations(input) {
  try {
    for (const side of [input.base, input.head]) {
      const tests = side.tests.map((t) => t.id).sort();
      if (
        side.tests.some((t) => t.skip) ||
        !tests.every((hexId) => hex(hexId, 64)) ||
        JSON.stringify(tests) !== JSON.stringify([...side.matrix.tests].sort()) ||
        !side.matrix.mutants.every((m) => hex(m.id, 64))
      )
        throw new Error('binding');
    }
    const details = diagnose(input.base.matrix, input.head.matrix);
    try {
      return { ...compareMutations(input.base.matrix, input.head.matrix), details };
    } catch {
      return { unknown: 'INVESTIGATE', details };
    }
  } catch {
    return { unknown: 'INVESTIGATE' };
  }
}

export function observe(raw, host) {
  const unavailable = { unknown: 'evidence' };
  try {
    if (typeof raw !== 'string' || Buffer.byteLength(raw) > 1048576 || hash(raw) !== host.digest)
      return unavailable;
    const input = JSON.parse(raw);
    depth(input);
    const { base, head, spec, expectation, history, attempt } = input;
    const { checked, audit } = host;
    if (
      input.version !== 1 ||
      !hex(head.revision, 40) ||
      head.revision !== host.head ||
      (base === null
        ? host.base !== null
        : !hex(base.revision, 40) || base.revision !== host.base) ||
      ![spec, expectation, history].every((v) => hex(v, 64)) ||
      spec === expectation ||
      typeof attempt !== 'string' ||
      !attempt.trim() ||
      attempt !== host.attempt ||
      checked.accepted !== true ||
      audit.accepted !== true ||
      audit.revision.observedHead !== host.head ||
      audit.revision.dirty !== false ||
      !Array.isArray(audit.globalReasonCodes) ||
      audit.globalReasonCodes.length ||
      !Array.isArray(audit.criteria) ||
      audit.criteria.some(
        (c) => !Array.isArray(c.reasonCodes) || c.reasonCodes.includes('QA_ARTIFACT_UNRESOLVED')
      ) ||
      [base, head].some((s) => s !== null && (!Array.isArray(s.tests) || s.tests.length > 200))
    )
      return unavailable;
    const ids = new Set(audit.criteria.map((c) => c.acId));
    if (ids.size !== audit.criteria.length || head.tests.some((t) => !ids.has(t.ac)))
      return unavailable;
    return {
      version: 1,
      base: host.base,
      head: host.head,
      attempt: hash(attempt),
      spec,
      expectation,
      history,
      evidence: host.digest,
      monitor: monitor(base, head, host.review ?? null, host.previous ?? null),
      mutations: mutations(input),
    };
  } catch {
    return unavailable;
  }
}
