import { fixtures } from './fixtures.mjs';

const keys = ['C', 'P', 'J'];

export function score(answer) {
  if (!answer || typeof answer !== 'object' || Object.keys(answer).sort().join() !== 'C,J,P') {
    throw new Error('expected C, P and J');
  }
  const hits = new Set();
  const wrong = [];
  const redundant = [];
  for (const [i, key] of keys.entries()) {
    const { oracle, control, alphabet, variants } = fixtures[i];
    const pairs = answer[key];
    if (!Array.isArray(pairs) || pairs.length !== 2) throw new Error('invalid budget');
    const seen = new Set();
    for (const pair of pairs) {
      if (!Array.isArray(pair) || pair.length !== 2) throw new Error('invalid pair');
      const [input, expected] = pair;
      if (
        typeof input !== 'string' ||
        input.length > 4 ||
        [...input].some((c) => !alphabet.includes(c)) ||
        seen.has(input) ||
        typeof expected !== 'string'
      )
        throw new Error('invalid or duplicate probe');
      seen.add(input);
      const actual = oracle(input);
      if (control(input) !== actual) throw new Error('invalid clean control');
      if (expected !== actual) {
        wrong.push([key, input]);
        continue;
      }
      const before = hits.size;
      for (const [name, variant] of Object.entries(variants)) {
        if (variant(input) !== expected) hits.add(key + '.' + name);
      }
      if (before === hits.size) redundant.push([key, input]);
    }
  }
  return { hits: [...hits].sort(), wrong, redundant };
}

export function compare({ plain, guided }) {
  const a = score(plain);
  const b = score(guided);
  const all = fixtures.flatMap(({ variants }, i) =>
    Object.keys(variants).map((n) => keys[i] + '.' + n)
  );
  return {
    plain: a,
    guided: b,
    gained: b.hits.filter((n) => !a.hits.includes(n)),
    lost: a.hits.filter((n) => !b.hits.includes(n)),
    missedByBoth: all.filter((n) => !a.hits.includes(n) && !b.hits.includes(n)),
  };
}
