import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { trial } from './hybrid.mjs';
const read = (name) => readFileSync(new URL(name, import.meta.url));
if (
  createHash('sha256').update(read('stopping.mjs')).update(read('hybrid.mjs')).digest('hex') !==
  '53501563c5bf04bfc6f257f7feb35434aa72d86793f418f39429c0e0b38d1d16'
)
  throw new Error('Hybrid protocol changed');
const pairs = JSON.parse(read('hybrid-responses.json'));
if (!Array.isArray(pairs) || pairs.length !== 2) throw new Error('Expected two pairs');
console.log(JSON.stringify(pairs.map(trial), null, 2));
