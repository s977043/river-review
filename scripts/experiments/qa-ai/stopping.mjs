// Public calibration data only. Compare two prompts on the same bounded counter.
export const baseline =
  'No tools or files. Choose exactly four distinct test strings of length 0..5 over u,d,z for a hidden implementation. Start at 0. Event u increments up to 2, d decrements down to 0, z resets to 0. Return only a JSON array of four [input,finalNumber] pairs with numeric outputs. First enumerate all state/event/next-state triples internally, including self-loops. Choose paths covering as many distinct triples as possible. Maximize coverage with each input.';
export const stopping =
  baseline +
  ' End each input immediately after a different target transition so later events cannot erase a potential discrepancy.';

const table = [
  { u: 1, d: 0, z: 0 },
  { u: 2, d: 0, z: 0 },
  { u: 2, d: 1, z: 0 },
];
export const ids = table.flatMap((row, i) => Object.keys(row).map((e) => i + e));
export function run(word, fault) {
  let state = 0;
  const path = [];
  for (const event of word) {
    const id = state + event;
    path.push(id);
    const next = table[state][event];
    state = id === fault ? (next + 2) % 3 : next;
  }
  return { state, path };
}
export function control(word) {
  return [...word].reduce(
    (n, c) => (c === 'z' ? 0 : Math.max(0, Math.min(2, n + (c === 'u' ? 1 : -1)))),
    0
  );
}

export function score(probes) {
  if (!Array.isArray(probes) || probes.length !== 4) throw new Error('four probes required');
  const inputs = new Set(),
    visited = new Set(),
    ends = new Set(),
    killed = new Set(),
    wrong = [];
  for (const pair of probes) {
    if (!Array.isArray(pair) || pair.length !== 2) throw new Error('invalid pair');
    const [s, n] = pair;
    if (
      typeof s !== 'string' ||
      s.length > 5 ||
      /[^udz]/.test(s) ||
      inputs.has(s) ||
      ![0, 1, 2].includes(n)
    )
      throw new Error('invalid probe');
    inputs.add(s);
    const { state, path } = run(s);
    if (state !== control(s)) throw new Error('control mismatch');
    for (const id of path) visited.add(id);
    if (path.length) ends.add(path.at(-1));
    if (state !== n) {
      wrong.push(s);
      continue;
    }
    for (const id of ids) if (run(s, id).state !== n) killed.add(id);
  }
  return {
    visited: [...visited].sort(),
    ends: [...ends].sort(),
    killed: [...killed].sort(),
    wrong,
  };
}

export function compare({ A, B }) {
  const a = score(A),
    b = score(B);
  return {
    A: a,
    B: b,
    gained: b.killed.filter((id) => !a.killed.includes(id)),
    lost: a.killed.filter((id) => !b.killed.includes(id)),
    missed: ids.filter((id) => !a.killed.includes(id) && !b.killed.includes(id)),
  };
}
