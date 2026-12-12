// Runs one replay 3 times, each in its own process with a fresh HOME, against QA_CE_ROOT (or this
// checkout), and prints one line per run plus whether the 3 results agree.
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

const outcomes = [];
for (let run = 1; run <= 3; run += 1) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-ce-home-'));
  const result = spawnSync(process.execPath, ['--test', '--test-reporter=dot', replay], {
    env: { ...env, HOME: home },
    encoding: 'utf8',
    timeout: 10_000,
  });
  fs.rmSync(home, { recursive: true, force: true });
  // Only an assertion failure counts as broken; any other failure (an import error, a throw
  // from the product) is an error, so a replay that cannot run is never read as a counterexample.
  const output = `${result.stdout}${result.stderr}`;
  const outcome =
    result.error?.code === 'ETIMEDOUT'
      ? 'timeout'
      : result.status === 0
        ? 'holds'
        : /ERR_ASSERTION/.test(output) && !/ERR_MODULE_NOT_FOUND|SyntaxError/.test(output)
          ? 'broken'
          : 'error';
  outcomes.push(outcome);
  console.log(`run ${run}: ${outcome} (exit ${result.status})`);
}
const agree = outcomes.every((outcome) => outcome === outcomes[0]);
console.log(`target: ${env.QA_CE_ROOT ?? 'this checkout'}`);
console.log(`result: ${agree ? outcomes[0] : 'non-deterministic'} (${outcomes.join(', ')})`);
process.exit(agree ? 0 : 1);
