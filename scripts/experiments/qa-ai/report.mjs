import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { prompt } from './fixtures.mjs';
import { compare } from './score.mjs';

const hash = createHash('sha256');
for (const name of ['fixtures.mjs', 'score.mjs']) {
  hash.update(readFileSync(new URL(name, import.meta.url)));
}
const digest = hash.digest('hex');
if (digest !== '74c146b3d7202eb8b9ff0a1ab8096fe9392511b8ca28da1c5c556b9d58714561') {
  throw new Error('Calibration protocol changed. Register a new run.');
}
const [mode, ...extra] = process.argv.slice(2);
if (extra.length !== (mode === 'replay' ? 1 : 0))
  throw new Error('Expected plain, guided or replay <responses.json>');
if (mode === 'replay') {
  const pairs = JSON.parse(readFileSync(extra[0], 'utf8'));
  if (!Array.isArray(pairs) || pairs.length !== 2) throw new Error('Expected two pairs');
  const results = pairs.map(compare);
  console.log(JSON.stringify({ digest, results }, null, 2));
} else {
  console.log(prompt(mode));
}
