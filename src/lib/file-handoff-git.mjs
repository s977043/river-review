import { execFileSync } from 'node:child_process';

export function changedFiles(base, head, cwd = process.cwd()) {
  for (const sha of [base, head]) {
    if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(sha)) throw Error('Expected full commit IDs');
    if (
      execFileSync('git', ['rev-parse', '--verify', sha + '^{commit}'], {
        cwd,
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
    { cwd, maxBuffer: 64 * 1024 * 1024 }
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
