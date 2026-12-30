// Offline projection only. Host authenticates comparable snapshots and previous outputs.
import { createHash } from 'node:crypto';

const hash = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
function check(ok) {
  if (!ok) throw new Error('invalid monitoring evidence');
}
function label(s) {
  check(typeof s === 'string' && s.length && s.trim() === s);
  return s;
}
const scope = (t) => hash([label(t.ac), label(t.condition)]);

function project(snapshot) {
  const seen = new Set();
  check(Array.isArray(snapshot.tests));
  return snapshot.tests.map((t) => {
    const id = hash(label(t.id));
    check(
      !seen.has(id) &&
        Array.isArray(t.steps) &&
        t.steps.length &&
        Number.isSafeInteger(t.strength) &&
        t.strength > 0 &&
        typeof t.skip === 'boolean'
    );
    seen.add(id);
    return {
      id,
      scope: scope(t),
      order: hash(t.steps.map(label)),
      strength: t.strength,
      skip: t.skip,
    };
  });
}

function assessment(r) {
  if (r === null) return { status: 'not-run' };
  check(
    typeof r.independent === 'boolean' &&
      typeof r.disagree === 'boolean' &&
      Array.isArray(r.examples) &&
      Array.isArray(r.limits)
  );
  const refs = (list) => list.map((x) => hash(label(x)));
  return {
    status:
      !r.independent || (!r.examples.length && !r.limits.length)
        ? 'unverified'
        : r.disagree
          ? 'disagreement'
          : 'observed',
    disagree: r.disagree,
    examples: refs(r.examples),
    limits: refs(r.limits),
  };
}

export function monitor(base, head, review = null, previous = null) {
  const before = base === null ? [] : project(base);
  const after = project(head);
  const retired = new Set((head.retired === undefined ? [] : head.retired).map(scope));
  check(!after.some((t) => retired.has(t.scope)));
  const assessmentResult = assessment(review);
  const fingerprint = hash([base !== null, before, after, [...retired], assessmentResult]);
  if (previous !== null) {
    check(Array.isArray(previous.active));
    if (previous.fingerprint === fingerprint) return previous;
  }
  const old = previous?.active ?? [];
  const diff = [];
  const current = new Map();
  function add(requirement, reason) {
    const key = hash([requirement.scope, reason]);
    if (!current.has(key))
      current.set(key, {
        key,
        reason,
        state: old.some((x) => x.key === key) ? 'continued' : 'new',
        requirements: [],
      });
    const items = current.get(key).requirements;
    if (!items.some((x) => hash(x) === hash(requirement))) items.push(requirement);
  }
  if (base === null) {
    for (const entry of old)
      for (const requirement of entry.requirements) add(requirement, entry.reason);
  } else {
    const renamed = new Set();
    for (const t of before) {
      const peer = after.find((x) => x.id === t.id && x.scope === t.scope);
      const alias = after.find(
        (x) =>
          x.scope === t.scope &&
          x.order === t.order &&
          x.strength === t.strength &&
          x.skip === t.skip &&
          !renamed.has(x.id) &&
          !before.some((b) => b.id === x.id)
      );
      const emit = (kind) => diff.push({ kind, id: t.id, scope: t.scope });
      if (retired.has(t.scope)) emit('retired');
      else if (!peer && alias) {
        renamed.add(alias.id);
        emit('rename');
      } else if (!peer) emit('deleted');
      else {
        if (peer.skip !== t.skip) emit(peer.skip ? 'skip' : 'enabled');
        if (peer.order !== t.order) emit('operation-order');
        if (peer.strength !== t.strength)
          emit(peer.strength < t.strength ? 'weakened' : 'strengthened');
      }
    }
    for (const t of after) {
      if (!renamed.has(t.id) && !before.some((b) => b.id === t.id && b.scope === t.scope))
        diff.push({ kind: 'added', id: t.id, scope: t.scope });
    }
    // Compare whole protection sets, including unresolved prior obligations.
    for (const req of [...before, ...old.flatMap((x) => x.requirements)]) {
      if (req.skip || retired.has(req.scope)) continue;
      const peers = after.filter((x) => x.scope === req.scope);
      const enabled = peers.filter((x) => !x.skip);
      const matching = enabled.filter((x) => x.order === req.order);
      if (!peers.length) add(req, 'deleted');
      else if (!enabled.length) add(req, 'skip');
      else if (!matching.length) add(req, 'operation-order');
      else if (!matching.some((x) => x.strength >= req.strength)) add(req, 'weakened');
    }
  }
  return {
    fingerprint,
    baseline: base !== null,
    diff,
    active: [...current.values()],
    resolved: old.filter((x) => !current.has(x.key)).map((x) => x.key),
    review: assessmentResult,
  };
}
