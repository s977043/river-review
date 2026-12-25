import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { compare } from './transitions.mjs';

const read = (name) => readFileSync(new URL(name, import.meta.url));
const hash = createHash('sha256').update(read('transitions.mjs')).digest('hex');
if (hash !== '4869070da79a53dc259aea45f927f283278c59afcd6f3c4e5af1869f8e4c035a')
  throw new Error('Transition protocol changed');
const pairs = JSON.parse(read('transitions-responses.json'));
if (!Array.isArray(pairs) || pairs.length !== 2) throw new Error('Expected two pairs');
console.log(JSON.stringify(pairs.map(compare)));
