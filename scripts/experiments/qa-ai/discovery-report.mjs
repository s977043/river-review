import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { evaluate } from './discovery.mjs';

const read = (name) => readFileSync(new URL(name, import.meta.url));
if (
  createHash('sha256').update(read('discovery.mjs')).digest('hex') !==
  '068d7badd64712286dbfc019d62671c8b16ef721e6e226208e9eac21613fc72d'
)
  throw new Error('Discovery protocol changed');
const answers = JSON.parse(read('discovery-responses.json'));
if (!Array.isArray(answers) || answers.length !== 3) throw new Error('Expected three responses');
const trials = answers.map(evaluate);
// Exploratory only: reuse the first submitted model, vary its observation columns.
const postHoc = [];
for (let i = 0; i < 4; i++) {
  for (let j = i + 1; j < 4; j++) {
    const observe = [i, j];
    const { result } = evaluate({ ...answers[0], observe });
    postHoc.push({
      observe,
      selected: result.selected.detected,
      combined: result.combined.detected,
    });
  }
}
console.log(JSON.stringify({ trials, postHoc }, null, 2));
