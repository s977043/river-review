// Runs one replay 3 times, each in its own process with a fresh HOME, against QA_CE_ROOT (or this
// checkout), and prints one line per run plus whether the 3 results agree.
// A run is "broken" only when tests whose names start with [break] fail and every other test
// (controls) passes. Any other failure, including a precondition that throws, is "error", so a
// replay that cannot set up its state is never read as a counterexample.
// Usage: node tests/fixtures/qa-counterexample/run-replay.mjs <replay file> [target root]
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';

const [replay, root] = process.argv.slice(2);
if (!replay) {
  console.error('usage: run-replay.mjs <replay file> [target root]');
  process.exit(2);
}

const env = { ...process.env };
for (const name of Object.keys(env)) {
  if (
    /_API_KEY$/.test(name) ||
    ['GITHUB_ACTIONS', 'GITHUB_EVENT_PATH', 'RIVER_PR_BODY'].includes(name)
  ) {
    delete env[name];
  }
}
env.RIVER_REVIEW_DISABLE_GLOBAL_CONFIG = '1';
env.RIVER_AUTO_SAVE = 'false';
if (root) env.QA_CE_ROOT = path.resolve(root);

function classify(result) {
  if (result.error?.code === 'ETIMEDOUT') return 'timeout';
  const failed = result.stdout
    .split('\n')
    .filter((line) => /^not ok \d+ - /.test(line))
    .map((line) => line.replace(/^not ok \d+ - /, ''));
  if (result.status === 0 && failed.length === 0) return 'holds';
  if (failed.length > 0 && failed.every((name) => name.startsWith('[break]'))) {
    // A precondition inside a [break] test throws a plain Error, not an assertion error.
    return /ERR_ASSERTION/.test(result.stdout) ? 'broken' : 'error';
  }
  return 'error';
}

const outcomes = [];
for (let run = 1; run <= 3; run += 1) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-ce-home-'));
  const result = spawnSync(process.execPath, ['--test', '--test-reporter=tap', replay], {
    env: { ...env, HOME: home },
    encoding: 'utf8',
    timeout: 10_000,
  });
  fs.rmSync(home, { recursive: true, force: true });
  const outcome = classify(result);
  outcomes.push(outcome);
  console.log(`run ${run}: ${outcome} (exit ${result.status})`);
}
const agree = outcomes.every((outcome) => outcome === outcomes[0]);
console.log(`target: ${root ? path.resolve(root) : 'this checkout'}`);
console.log(`result: ${agree ? outcomes[0] : 'non-deterministic'} (${outcomes.join(', ')})`);
process.exit(agree ? 0 : 1);
