// Synthetic only. An independent procedural control checks the table.
export const contract =
  'No tools or files. Choose exactly four distinct test strings of length 0..5 over s,c,r for a hidden implementation. Start in I. Event s changes I to P and otherwise preserves the state. Event c changes P to D and otherwise preserves the state. Event r returns any state to I. Return only a JSON array of four [input,finalState] string pairs.';
export const instructions = [
  'Consider empty/default boundaries, ordering, repetition, and combinations of distinct and mixed states. Maximize coverage with each input.',
  'First enumerate all state/event/next-state triples internally, including self-loops. Choose paths covering as many distinct triples as possible. Maximize coverage with each input.',
];

const table = {
  I: { s: 'P', c: 'I', r: 'I' },
  P: { s: 'P', c: 'D', r: 'I' },
  D: { s: 'D', c: 'D', r: 'I' },
};
export const edges = Object.keys(table).flatMap((q) => Object.keys(table[q]).map((e) => q + e));
const replacement = { I: 'P', P: 'D', D: 'I' };

export function trace(word, fault = '') {
  let state = 'I';
  const path = [];
  for (const event of word) {
    const edge = state + event;
    path.push(edge);
    const next = table[state][event];
    state = edge === fault ? replacement[next] : next;
  }
  return { state, path };
}

export function control(word) {
  const suffix = word.split('r').at(-1);
  if (!suffix.includes('s')) return 'I';
  return suffix.slice(suffix.indexOf('s')).includes('c') ? 'D' : 'P';
}

export function score(pairs) {
  if (!Array.isArray(pairs) || pairs.length !== 4) throw new Error('four probes required');
  const inputs = new Set();
  const visited = new Set();
  const killed = new Set();
  const wrong = [];
  for (const pair of pairs) {
    if (!Array.isArray(pair) || pair.length !== 2) throw new Error('invalid pair');
    const [word, expected] = pair;
    if (
      typeof word !== 'string' ||
      word.length > 5 ||
      /[^scr]/.test(word) ||
      inputs.has(word) ||
      !['I', 'P', 'D'].includes(expected)
    )
      throw new Error('invalid probe');
    inputs.add(word);
    const { state, path } = trace(word);
    if (state !== control(word)) throw new Error('control mismatch');
    for (const edge of path) visited.add(edge);
    if (state !== expected) {
      wrong.push(word);
      continue;
    }
    for (const edge of edges) if (trace(word, edge).state !== expected) killed.add(edge);
  }
  return { visited: [...visited].sort(), killed: [...killed].sort(), wrong };
}

export function compare({ A, B }) {
  const a = score(A);
  const b = score(B);
  return {
    A: a,
    B: b,
    gained: b.killed.filter((e) => !a.killed.includes(e)),
    lost: a.killed.filter((e) => !b.killed.includes(e)),
    missed: edges.filter((e) => !a.killed.includes(e) && !b.killed.includes(e)),
  };
}
