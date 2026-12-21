import { changedFiles } from '../src/lib/file-handoff-git.mjs';
import { readFileSync } from 'node:fs';
import { projectHandoff } from '../src/lib/file-handoff.mjs';
import { formatHandoff } from '../src/cli/file-handoff.mjs';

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
