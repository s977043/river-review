import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { evaluatePair } from './feedback-score.mjs';
const read = (name) => readFileSync(new URL(name, import.meta.url));
const hash = createHash('sha256');
for (const file of ['stopping.mjs', 'stopping-responses.json', 'feedback.mjs'])
  hash.update(read(file));
if (hash.digest('hex') !== '4046568348936a564818038e33b0130ec2eac797cd5754ddbdf2fad36081859b')
  throw new Error('Feedback protocol changed');
const drafts = JSON.parse(read('stopping-responses.json'));
const pairs = JSON.parse(read('feedback-responses.json'));
if (!Array.isArray(pairs) || pairs.length !== 2) throw new Error('Expected two pairs');
const results = pairs.map((pair, i) => evaluatePair(drafts[i].B, pair));
console.log(JSON.stringify(results));
