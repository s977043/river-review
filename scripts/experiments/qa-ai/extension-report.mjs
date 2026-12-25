import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { report } from './extension.mjs';
const read = (name) => readFileSync(new URL(name, import.meta.url));
const digest = createHash('sha256')
  .update(read('discovery.mjs'))
  .update(read('axes.mjs'))
  .digest('hex');
if (digest !== 'e068d6d06e1449722bec38c1e35c8469ef74295b6c7c69c368208f3b65784e25')
  throw new Error('Axes protocol changed');
const trials = JSON.parse(read('extension-responses.json'));
console.log(JSON.stringify(report(trials), null, 2));
