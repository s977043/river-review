// Builds the fixed review bundle for each case. No LLM call.
// Usage: node build-bundles.mjs <snapshotsDir>
// <snapshotsDir>/<caseId> must be a detached checkout of the case commit.
// Bundle rule (fixed before the run, applied to every case alike):
//   1. `git show -W HEAD` limited to src/ and scripts/ (tests and dist excluded).
//   2. For each exported function declared in that diff, `git grep -n -w -C 2`
//      call sites in src/, scripts/ and runners/core/, excluding its own file
//      and tests.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const [snapshotsDir] = process.argv.slice(2);
const { cases } = JSON.parse(readFileSync(path.join(here, 'cases.json'), 'utf8'));
mkdirSync(path.join(here, 'bundles'), { recursive: true });

for (const c of cases) {
  const cwd = path.join(snapshotsDir, c.caseId);
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 1 << 26 });
  const diff = git('show', '-W', '--format=commit %h%n%n%s%n%n%b', 'HEAD', '--', 'src', 'scripts');
  const declared = new Map();
  let file = null;
  for (const line of diff.split('\n')) {
    const f = line.match(/^\+\+\+ b\/(.+)$/);
    if (f) file = f[1];
    const m = line.match(/^[ +-]export (?:async )?function\s+([A-Za-z_$][\w$]*)/);
    if (m && file) declared.set(m[1], file);
  }
  let callSites = '';
  for (const [name, own] of declared) {
    let hits = '';
    try {
      hits = git(
        'grep',
        '-n',
        '-w',
        '-C',
        '2',
        name,
        '--',
        'src',
        'scripts',
        'runners/core',
        `:(exclude)${own}`,
        ':(exclude)tests'
      );
    } catch {
      hits = '';
    }
    callSites += `### call sites of ${name} (declared in ${own})\n${hits || '(none)\n'}\n`;
  }
  const bundle = `## Diff (git show -W, src/ and scripts/)\n\n${diff}\n## Call sites of exported functions in the diff\n\n${callSites}`;
  writeFileSync(path.join(here, 'bundles', `${c.caseId}.txt`), bundle);
  console.log(
    `${c.caseId} chars=${bundle.length} functions=${[...declared.keys()].join(',') || '-'}`
  );
}
