import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { evaluate, mutants } from './state.mjs';

const read = (name) => readFileSync(new URL(name, import.meta.url));
const hash = createHash('sha256').update(read('state.mjs')).digest('hex');
if (hash !== '9af479edd738bb68dbd47ef625edea267ad6c3233134bfcac029c011fc79fc5a')
  throw new Error('State protocol changed');
const pairs = JSON.parse(read('state-responses.json'));
if (!Array.isArray(pairs) || pairs.length !== 2) throw new Error('Expected two pairs');
const results = pairs.map((pair) => {
  const A = evaluate(pair.A);
  const B = evaluate(pair.B);
  return {
    A,
    B,
    gained: B.hits.filter((id) => !A.hits.includes(id)),
    lost: A.hits.filter((id) => !B.hits.includes(id)),
    missed: Object.keys(mutants).filter((id) => !A.hits.includes(id) && !B.hits.includes(id)),
  };
});
console.log(JSON.stringify(results));
