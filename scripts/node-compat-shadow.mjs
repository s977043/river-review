// Run manually from an isolated checkout after npm ci. No CI or product hooks.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const digest = (data) => createHash('sha256').update(data).digest('hex');
const probes = [
  ['cli', 'src/cli.mjs', '--help'],
  ['action', 'runners/github-action/dist/index.mjs', '--help'],
  ['junit', 'plugin-dist/river-review/bundles/qa-evidence-from-junit/index.mjs', '--help'],
  ['manifest', 'scripts/validate-plugin-manifest.mjs'],
  ['dist', 'scripts/build-plugin-dist.mjs', '--check'],
];
const results = probes.map(([name, ...args]) => {
  const run = spawnSync(process.execPath, args, { timeout: 60000, maxBuffer: 8388608 });
  return {
    name,
    exit: run.status,
    signal: run.signal,
    error: run.error?.message,
    stdout: digest(run.stdout ?? ''),
    stderr: digest(run.stderr ?? ''),
  };
});
const report = {
  node: process.version,
  lock: digest(readFileSync('package-lock.json')),
  results,
};
console.log(JSON.stringify(report, null, 2));
if (results.some((r) => r.exit !== 0 || r.error)) process.exitCode = 1;
