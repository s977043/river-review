import { measure } from './axes.mjs';
import { reference, words } from './discovery.mjs';

export const prompt =
  'No tools. Two tokens start free. h holds one free, c permanently consumes one held, r releases one held to free. Impossible operations do nothing. Each step reports free,held,used (consumed count), ok success bit, reason code, audit log of successes, notice count of consumptions. Final free, step held, reason, audit already checked. Discover nonzero integer invariant a*free+b*held+c*used=k and choose two additional checks from used,ok,notice,monotone (used never decreases) to catch errors alongside invariant. Only JSON {"weights":[a,b,c],"constant":k,"pair":["id","id"]}.';

const initial = ['held', 'reason', 'audit', 'sum'];
const reads = {
  held: ['held'],
  reason: ['reason'],
  audit: ['audit'],
  sum: ['free', 'held', 'used'],
  used: ['used'],
  ok: ['ok'],
  notice: ['notice'],
  monotone: ['used'],
};
const candidates = ['used', 'ok', 'notice', 'monotone'];

export function choose({ weights, constant, pair }) {
  if (
    !Array.isArray(weights) ||
    weights.length !== 3 ||
    ![...weights].every((x) => Number.isInteger(x) && Math.abs(x) <= 100) ||
    !weights.some(Boolean)
  )
    throw new Error('invalid weights');
  const holds = (row) => weights.reduce((s, w, i) => s + w * row[i], 0) === constant;
  const states = new Set();
  for (const word of words) {
    const row = reference(word).trace.at(-1) ?? [2, 0, 0];
    states.add(row.slice(0, 3).join(','));
    if (!holds(row)) throw new Error('invalid invariant');
  }
  // Six nonnegative triples sum to two. The three pure states force equal weights.
  if (states.size !== 6) throw new Error('incomplete domain');
  if (
    !Array.isArray(pair) ||
    pair.length !== 2 ||
    new Set(pair).size !== 2 ||
    ![...pair].every((id) => candidates.includes(id))
  )
    throw new Error('invalid pair');
  const covered = new Set(initial.flatMap((id) => reads[id]));
  const overlap = candidates.filter((id) => reads[id].every((field) => covered.has(field)));
  const machine = [];
  while (machine.length < 2) {
    const gain = (id) => reads[id].filter((field) => !covered.has(field)).length;
    const next = candidates
      .filter((id) => !machine.includes(id))
      .sort((a, b) => gain(b) - gain(a))[0];
    machine.push(next);
    for (const field of reads[next]) covered.add(field);
  }
  return { overlap, machine };
}

export function compare(answer) {
  const { overlap, machine } = choose(answer);
  const baseline = measure(initial);
  function score(pair) {
    const row = measure([...initial, ...pair]);
    return {
      ...row,
      gained: baseline.missed.filter((id) => !row.missed.includes(id)),
      lost: row.missed.filter((id) => !baseline.missed.includes(id)),
    };
  }
  return { overlap, baseline, ai: score(answer.pair), machine: score(machine) };
}

// For hr, keep held, reason, audit and final free correct. Vary only the
// reported split of free/used while preserving sum. This probes implication
// outside the scored mutants; internal state follows the reference.
export function counterexamples() {
  const trace = reference('hr').trace;
  const examples = {};
  for (let first = 0; first <= 1; first++) {
    for (let last = 0; last <= 2; last++) {
      const rows = [first, last].map((used, i) => [2 - trace[i][1] - used, trace[i][1], used]);
      if (rows[1][0] !== reference('hr').final) continue;
      if (rows.some((row, i) => row[2] !== trace[i][2])) examples.used ??= rows;
      if (last < first) examples.monotone ??= rows;
    }
  }
  return examples;
}
