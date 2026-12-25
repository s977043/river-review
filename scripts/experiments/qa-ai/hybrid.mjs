import { control, ids, run } from './stopping.mjs';

const contract =
  'No tools or files. Start at 0. Event u increments up to 2, d decrements down to 0, z resets to 0. Choose test inputs to expose hidden implementation errors using only this contract.';
export const directPrompt =
  contract + ' Return only a JSON array of four distinct strings of length 0..5 over u,d,z.';
export const patternPrompt =
  contract +
  ' Generate four distinct test perspectives as patterns of length 1..5 over u,d,z,?. Each must include at least one ? matching exactly one event. Patterns are expanded round-robin with wildcard choices u then d then z, skipping duplicates. Prioritize the first four distinct expansions. Return only a JSON array of four pattern strings.';

function words(n) {
  if (!n) return [''];
  return words(n - 1).flatMap((prefix) => ['u', 'd', 'z'].map((c) => prefix + c));
}
export const domain = Array.from({ length: 6 }, (_, n) => words(n)).flat();

export function edgeFirst() {
  const seen = new Set();
  const first = [],
    rest = [];
  for (const word of domain) {
    const end = run(word).path.at(-1);
    if (end && !seen.has(end)) {
      seen.add(end);
      first.push(word);
    } else rest.push(word);
  }
  return first.concat(rest);
}

function validate(items, patterns) {
  if (!Array.isArray(items) || items.length !== 4 || new Set(items).size !== 4)
    throw new Error('expected four distinct strings');
  for (const s of items) {
    if (
      typeof s !== 'string' ||
      s.length > 5 ||
      (patterns ? !s.includes('?') || /[^udz?]/.test(s) : /[^udz]/.test(s))
    )
      throw new Error('invalid input');
  }
}
export function expand(patterns) {
  validate(patterns, true);
  const lists = patterns.map((p) =>
    domain.filter((w) => w.length === p.length && [...p].every((c, i) => c === '?' || c === w[i]))
  );
  const unique = new Set();
  let duplicates = 0;
  for (let i = 0; i < Math.max(...lists.map((l) => l.length)); i++) {
    for (const list of lists) {
      if (i >= list.length) continue;
      if (unique.has(list[i])) duplicates++;
      unique.add(list[i]);
    }
  }
  const preferred = unique.size;
  for (const word of domain) unique.add(word);
  return { order: [...unique], preferred, duplicates };
}

function differs(word, id) {
  const expected = control(word);
  if (run(word).state !== expected) throw new Error('control mismatch');
  return run(word, id).state !== expected;
}

// Freeze first witnesses before any extra calls to minimize them.
export function search(order, budget) {
  if (!Number.isInteger(budget) || budget < 1 || budget > order.length)
    throw new Error('invalid budget');
  const inputs = order.slice(0, budget);
  if (new Set(inputs).size !== budget || inputs.some((s) => !domain.includes(s)))
    throw new Error('invalid search order');
  const first = new Map();
  let observations = 0;
  for (const word of inputs) {
    for (const id of ids) {
      if (!differs(word, id)) continue;
      observations++;
      if (!first.has(id)) first.set(id, word);
    }
  }
  let extra = 0;
  const witnesses = [...first].map(([id, word]) => {
    const shortest = domain.find((candidate) => {
      extra++;
      return differs(candidate, id);
    });
    if (shortest === undefined) throw new Error('missing witness');
    return { id, word, shortest, expected: control(shortest), actual: run(shortest, id).state };
  });
  return {
    budget,
    checks: budget * ids.length,
    observations,
    repeated: observations - first.size,
    extra,
    witnesses,
    missed: ids.filter((id) => !first.has(id)),
  };
}

export function trial({ direct, patterns }) {
  validate(direct, false);
  const { order, preferred, duplicates } = expand(patterns);
  const budgets = (sequence) => [4, 12, domain.length].map((n) => search(sequence, n));
  return {
    preferred,
    duplicates,
    direct: search(direct, 4),
    short: budgets(domain),
    edge: budgets(edgeFirst()),
    hybrid: budgets(order),
  };
}
