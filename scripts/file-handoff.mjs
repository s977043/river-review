import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { projectHandoff } from '../src/lib/file-handoff.mjs';
import { formatHandoff } from '../src/cli/file-handoff.mjs';

function changedFiles(base, head) {
  for (const sha of [base, head]) {
    if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(sha)) throw Error('Expected full commit IDs');
    if (
      execFileSync('git', ['rev-parse', '--verify', sha + '^{commit}'], {
        encoding: 'utf8',
      }).trim() !== sha
    )
      throw Error('Invalid commit');
  }
  const bytes = execFileSync(
    'git',
    [
      'diff',
      '--no-relative',
      '--no-ext-diff',
      '--no-textconv',
      '--ignore-submodules=none',
      '--name-status',
      '-z',
      '-M',
      base,
      head,
      '--',
    ],
    { maxBuffer: 64 * 1024 * 1024 }
  );
  const tokens = new TextDecoder('utf-8', { fatal: true }).decode(bytes).split('\0');
  const changes = [];
  for (let i = 0; i < tokens.length - 1;) {
    const status = tokens[i++];
    const previousPath = status.startsWith('R') ? tokens[i++] : undefined;
    changes.push({ status, previousPath, path: tokens[i++] });
  }
  return changes;
}
try {
  const [base, head, file, ...options] = process.argv.slice(2);
  if (!file || options.length > 1 || (options.length && options[0] !== '--markdown'))
    throw Error('Invalid arguments');
  const input = JSON.parse(readFileSync(file, 'utf8'));
  const report = projectHandoff(
    { base, head, runId: input.runId, changes: changedFiles(base, head), complete: true },
    input
  );
  console.log(options.length ? formatHandoff(report, input) : JSON.stringify(report));
} catch {
  console.error(
    'Cannot create file handoff. Check commit IDs, Git repository and input JSON. Usage: node scripts/file-handoff.mjs BASE HEAD input.json [--markdown]'
  );
  process.exitCode = 1;
}
