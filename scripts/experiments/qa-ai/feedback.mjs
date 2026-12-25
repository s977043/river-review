import { run } from './stopping.mjs';

// Only structural diagnostics. Never reveal a target output or mutation result.
export function inspect(rows) {
  if (!Array.isArray(rows) || rows.length !== 4) return ['expected four rows'];
  const issues = [];
  const words = new Map();
  const ends = new Map();
  for (const [index, row] of rows.entries()) {
    const key = 'row ' + (index + 1);
    if (!Array.isArray(row) || row.length !== 2) {
      issues.push(key + ' invalid pair');
      continue;
    }
    const [word, n] = row;
    if (![0, 1, 2].includes(n)) issues.push(key + ' invalid output format');
    if (typeof word !== 'string' || word.length > 5 || /[^udz]/.test(word)) {
      issues.push(key + ' invalid alphabet or length');
      continue;
    }
    if (words.has(word)) issues.push(key + ' repeats input of ' + words.get(word));
    else words.set(word, key);
    if (!word.length) {
      issues.push(key + ' no final transition');
      continue;
    }
    const last = run(word).path.at(-1);
    if (ends.has(last)) issues.push(key + ' repeats final transition of ' + ends.get(last));
    else ends.set(last, key);
  }
  return issues;
}

export function prompt(rows, assisted) {
  const base =
    'No tools or files. Review this draft once. Return only a JSON array of four distinct [input,finalNumber] pairs with numeric outputs. Inputs are strings of length 0..5 over u,d,z. Start at 0. Event u increments up to 2, d decrements down to 0, z resets to 0. Check format and end each input on a different (pre-state,event) transition. Preserve correct rows where possible. Draft: ' +
    JSON.stringify(rows);
  return assisted ? base + ' Checker: ' + JSON.stringify(inspect(rows)) : base;
}
