import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { compare, score } from './stopping.mjs';
const read = (name) => readFileSync(new URL(name, import.meta.url));
if (
  createHash('sha256').update(read('stopping.mjs')).digest('hex') !==
  '3480ac11bad304ab5691f0fe87b68e05bbc0189831db5dbbec60e9463932bc40'
)
  throw new Error('Stopping protocol changed');
const pairs = JSON.parse(read('stopping-responses.json'));
if (!Array.isArray(pairs) || pairs.length !== 2) throw new Error('Expected two pairs');
function evaluate(probes) {
  try {
    return score(probes);
  } catch (error) {
    if (!['four probes required', 'invalid pair', 'invalid probe'].includes(error.message))
      throw error;
    return { unmeasured: error.message };
  }
}
console.log(
  JSON.stringify(
    pairs.map((pair) => {
      const A = evaluate(pair?.A),
        B = evaluate(pair?.B);
      if (A.unmeasured || B.unmeasured) return { A, B, paired: false };
      return { ...compare(pair), paired: true };
    })
  )
);
