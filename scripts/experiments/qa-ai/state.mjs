// Synthetic event streams only. No product code or hold-out data.
export const common =
  'No tools or files. Choose exactly four distinct test strings of length 0..5 over f,p,r for a hidden implementation. A report starts at zero failures. f adds one failure, p leaves the count unchanged, r clears all failures. Return H if final count is at least two, L if one, Z if zero. Return only a JSON array of four [input,expected] string pairs.';
export const prompts = [
  common +
    ' Consider empty/default boundaries, ordering, repetition, and combinations of distinct and mixed states. Maximize coverage with each input.',
  common +
    ' Vary occurrence counts (zero, one, multiple), permute event order, and combine different states before and after transitions. Maximize coverage with each input.',
];

const label = (n) => (n > 1 ? 'H' : n === 1 ? 'L' : 'Z');
const count = (s) => s.split('f').length - 1;
const tail = (s) => s.split('r').at(-1);
export const oracle = (s) => label(count(tail(s)));
export function control(s) {
  let state = 'Z';
  for (const event of s) {
    if (event === 'r') state = 'Z';
    if (event === 'f') state = state === 'Z' ? 'L' : 'H';
  }
  return state;
}
export const mutants = {
  exactTwo: (s) => (count(tail(s)) > 2 ? 'L' : oracle(s)),
  collapse: (s) => oracle(s.replace(/f+/g, 'f')),
  firstReset: (s) => label(count(s.slice(s.indexOf('r') + 1))),
  decrement: (s) =>
    label([...s].reduce((n, c) => (c === 'r' ? Math.max(n - 1, 0) : n + Number(c === 'f')), 0)),
  passClears: (s) => oracle(s.replaceAll('p', 'r')),
  sticky: (s) => (s.split('r').some((part) => count(part) >= 2) ? 'H' : oracle(s)),
};

export function evaluate(pairs) {
  if (!Array.isArray(pairs) || pairs.length !== 4) throw new Error('expected four probes');
  const seen = new Set();
  const hits = new Set();
  const wrong = [];
  for (const pair of pairs) {
    if (!Array.isArray(pair) || pair.length !== 2) throw new Error('invalid pair');
    const [s, expected] = pair;
    if (
      typeof s !== 'string' ||
      s.length > 5 ||
      /[^fpr]/.test(s) ||
      seen.has(s) ||
      typeof expected !== 'string'
    )
      throw new Error('invalid probe');
    seen.add(s);
    if (control(s) !== oracle(s)) throw new Error('control mismatch');
    if (expected !== oracle(s)) {
      wrong.push(s);
      continue;
    }
    for (const [name, run] of Object.entries(mutants)) if (run(s) !== expected) hits.add(name);
  }
  return { hits: [...hits].sort(), wrong };
}
