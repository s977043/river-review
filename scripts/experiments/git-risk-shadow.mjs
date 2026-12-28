// Trusted local checkout only. Compare distinct operation kinds across the
// entire PR. Never infer semantic labels or replace the base policy tier.
import { execFileSync } from 'node:child_process';
import { evaluateShadow } from './risk-shadow.mjs';

function classify(header, path) {
  const [oldMode, newMode, , , status] = header.slice(1).split(' ');
  if (!['000000', '100644'].includes(oldMode) || !['000000', '100644'].includes(newMode))
    return 'unknown';
  return classifyPath(status, path);
}

// Structural observations only. These new names deliberately have no
// permission mapping in risk-shadow. A test edit may weaken an assertion.
export function classifyPath(status, path) {
  if (!['A', 'M', 'D'].includes(status)) return 'unknown';
  if (path === 'scripts/build-plugin-dist.mjs') return 'protected';
  if (path.startsWith('plugin-dist/')) return status === 'D' ? 'delete-dist' : 'edit-dist';
  if (path.startsWith('tests/') && /\.test\.mjs$/.test(path)) {
    if (status === 'A') return 'add-test';
    if (status === 'D') return 'delete-test';
    return 'edit-test';
  }
  if (status === 'D') return 'unknown';
  const action = status === 'A' ? 'add' : 'edit';
  if (/^(docs|pages)\/.+\.md$/.test(path)) return action + '-docs';
  if (/^(scripts|src)\/.+\.mjs$/.test(path)) return action + '-code';
  if (/^runners\/github-action\/dist\/.+\.mjs(\.map)?$/.test(path)) return action + '-bundle';
  return 'unknown';
}

function inspect(cwd, { base, mergeBase, head }) {
  const git = (...args) =>
    execFileSync('git', ['--no-replace-objects', ...args], {
      cwd,
      env: { PATH: process.env.PATH, GIT_NO_LAZY_FETCH: '1' },
      encoding: 'utf8',
      timeout: 10000,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  if (![base, mergeBase, head].every((x) => typeof x === 'string' && /^[a-f0-9]{40}$/.test(x)))
    return [];
  if (git('merge-base', '--all', base, head).trim() !== mergeBase) return [];
  const parts = git(
    'diff-tree',
    '-r',
    '--no-commit-id',
    '--raw',
    '-z',
    '--no-renames',
    '--no-ext-diff',
    '--no-textconv',
    '--ignore-submodules=none',
    mergeBase,
    head,
    '--'
  ).split('\0');
  if (parts.pop() !== '' || parts.length % 2) return [];
  const kinds = new Set();
  for (let i = 0; i < parts.length; i += 2) kinds.add(classify(parts[i], parts[i + 1]));
  return [...kinds].sort();
}

export function observeGit(cwd, row) {
  let observed;
  try {
    observed = inspect(cwd, row);
  } catch {
    return { status: 'unavailable', observed: [], candidate: false };
  }
  const labels = row.operations;
  const status =
    !observed.length || observed.includes('unknown')
      ? 'unknown'
      : Array.isArray(labels) &&
          labels.every((x) => typeof x === 'string') &&
          JSON.stringify([...new Set(labels)].sort()) === JSON.stringify(observed)
        ? 'match'
        : 'mismatch';
  const candidate =
    status === 'match' &&
    evaluateShadow([row], cwd).some((group) => group.cases.some((c) => c.candidate));
  return { status, observed, candidate };
}
