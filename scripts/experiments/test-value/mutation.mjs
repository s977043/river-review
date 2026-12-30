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
