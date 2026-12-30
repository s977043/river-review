// One host-verified, sanitized comparison scope per call. No deletion advice.
function check(ok) {
  if (!ok) throw new Error('INVESTIGATE');
}

function label(value) {
  return (
    typeof value === 'string' &&
    /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/.test(value) &&
    !/^(unknown|none|null|undefined|unavailable)$/i.test(value)
  );
}

function summarize(side) {
  for (const flag of ['revisionMatched', 'baselinePassed', 'historyKnown', 'evidenceVerified']) {
    check(side?.[flag] === true);
  }
  check(Array.isArray(side.tests) && side.tests.length && side.tests.every(label));
  const unique = new Map(side.tests.map((id) => [id, []]));
  check(unique.size === side.tests.length);
  check(Array.isArray(side.mutants) && side.mutants.length);
  const definitions = new Map();
  const detected = new Set();
  for (const mutant of side.mutants) {
    check(label(mutant?.id) && label(mutant.reason) && !definitions.has(mutant.id));
    definitions.set(mutant.id, mutant.reason);
    check(Array.isArray(mutant.results) && mutant.results.length === unique.size);
    const seen = new Set();
    const hits = [];
    for (const row of mutant.results) {
      check(row?.reached === true);
      check(unique.has(row?.test) && !seen.has(row.test));
      seen.add(row.test);
      if (row.status === 'FAIL') {
        check(row.reason === mutant.reason);
        hits.push(row.test);
      } else {
        check(row.status === 'PASS' && !Object.hasOwn(row, 'reason'));
      }
    }
    if (hits.length) detected.add(mutant.id);
    if (hits.length === 1) unique.get(hits[0]).push(mutant.id);
  }
  for (const ids of unique.values()) ids.sort();
  return { definitions, detected, unique: Object.fromEntries(unique) };
}

export function compareMutations(base, head) {
  for (const key of ['implementation', 'environment', 'scope', 'mutantSet']) {
    check(label(base?.[key]) && base[key] === head?.[key]);
  }
  const before = summarize(base);
  const after = summarize(head);
  check(before.definitions.size === after.definitions.size);
  for (const [id, reason] of before.definitions) check(after.definitions.get(id) === reason);
  return {
    lost: [...before.detected].filter((id) => !after.detected.has(id)).sort(),
    gained: [...after.detected].filter((id) => !before.detected.has(id)).sort(),
    baseUnique: before.unique,
    headUnique: after.unique,
  };
}

// Diagnostic projection only. Keep the original strict comparison available.
function indexSide(side) {
  for (const flag of ['revisionMatched', 'baselinePassed', 'historyKnown', 'evidenceVerified'])
    check(side?.[flag] === true);
  check(Array.isArray(side.tests) && side.tests.length && side.tests.every(label));
  const tests = new Set(side.tests);
  check(tests.size === side.tests.length && Array.isArray(side.mutants) && side.mutants.length);
  const byId = new Map();
  for (const m of side.mutants) {
    check(label(m?.id) && !byId.has(m.id));
    byId.set(m.id, m);
  }
  return { tests, byId };
}

function classify(m, tests) {
  if (!Array.isArray(m.results) || m.results.length !== tests.size) return 'UNKNOWN';
  let reached = false,
    killed = false;
  const seen = new Set();
  for (const r of m.results) {
    if (!tests.has(r?.test) || seen.has(r.test) || typeof r.reached !== 'boolean') return 'UNKNOWN';
    seen.add(r.test);
    if (r.status === 'FAIL' && r.reached && r.reason === m.reason) killed = true;
    else if (r.status !== 'PASS' || Object.hasOwn(r, 'reason')) return 'UNKNOWN';
    reached ||= r.reached;
  }
  return killed ? 'KILLED' : reached ? 'SURVIVED' : 'NOT_REACHED';
}

export function diagnose(base, head) {
  for (const k of ['implementation', 'environment', 'scope', 'mutantSet'])
    check(label(base?.[k]) && base[k] === head?.[k]);
  const a = indexSide(base),
    b = indexSide(head);
  const ids = [...new Set([...a.byId.keys(), ...b.byId.keys()])].sort();
  const rows = [],
    lost = [],
    gained = [],
    reachLost = [];
  let comparable = 0;
  for (const id of ids) {
    const x = a.byId.get(id),
      y = b.byId.get(id);
    const aligned = label(x?.reason) && x.reason === y?.reason;
    const old = aligned ? classify(x, a.tests) : 'UNKNOWN';
    const next = aligned ? classify(y, b.tests) : 'UNKNOWN';
    rows.push({ id, base: old, head: next });
    if ((old === 'KILLED' || old === 'SURVIVED') && next === 'NOT_REACHED') reachLost.push(id);
    if ([old, next].some((v) => v === 'UNKNOWN' || v === 'NOT_REACHED')) continue;
    comparable++;
    if (old === 'KILLED' && next === 'SURVIVED') lost.push(id);
    if (old === 'SURVIVED' && next === 'KILLED') gained.push(id);
  }
  return {
    rows,
    comparable,
    lost,
    gained,
    reachLost,
    ...(comparable < rows.length ? { unknown: 'INVESTIGATE' } : {}),
  };
}
