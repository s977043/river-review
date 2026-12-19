import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { shadow } from './plugin-dist-shadow.mjs';

// Historical policy for the two pinned comparisons only. No PR-supplied rules.
const pairs = {
  2989: ['2739e525e6449c7fe2cdc7463dce422f22713fbe', '2f120ff0d2e28ae3e169805b86dae43d305cd2e6'],
  3009: ['ae56eb621721527513ccda9699a4c6148494cdc6', 'e019cae6730969d727c1c0907e95cd4583a11293'],
};
// Fingerprints of ordered, normalized GitHub responses, including modes.
const fingerprints = {
  2989: '4d013263217d6df4e5dcfb3e17bc29606d1b98d8b11de6f9d84a30f048f7a7df',
  3009: '67b967082f2485066b1870e4345078e9f5d238eb67e333a5b38057b41d62e4b2',
};
const roots = [
  '.claude-plugin/plugin.json',
  '.claude-plugin/assets/icon.svg',
  '.codex-plugin/plugin.json',
  '.codex-plugin/assets/icon.svg',
  'commands',
  'agents/river-review.md',
  'skills',
  'hooks/hooks.json',
  'scripts/plugin-format-hook.sh',
  'scripts/plugin-task-checkpoint-hook.sh',
  'scripts/resolve-skill-id.mjs',
  'src/lib/skill-id-resolver.mjs',
  'docs/development/skill-id-resolution-contract.md',
  '.river/rules.template.md',
  'pages/reference/artifact-input-contract.md',
  'docs/review/output-format.md',
  'LICENSE',
  'LICENSE-CODE',
  'LICENSE-CONTENT',
  'scripts/plugin-river.mjs',
  'runners/github-action/dist',
  'schemas',
];
const hook = 'scripts/plugin-task-checkpoint-hook.sh';
const testPath = 'tests/plugin-task-checkpoint-hook.test.mjs';

export function replay(number, e) {
  const [base, head] = pairs[number];
  const fingerprint = createHash('sha256')
    .update(
      JSON.stringify([e.before, e.after, e.files.map((f) => [f.filename, f.status, f.patch])])
    )
    .digest('hex');
  e = { ...e, complete: e.complete === true && fingerprint === fingerprints[number] };
  // Conservative Action input superset for this historical experiment.
  // Exclude only the shell hook, its generated copy and its standalone test.
  const excluded = new Set([hook, 'plugin-dist/river-review/' + hook, testPath]);
  const policy = {
    base,
    head,
    enabled: true,
    roots,
    assets: [],
    generators: new Set(['37618800438f8d832d5db3047ddc9bcddb78e0a8']),
    controls: new Set(['.plugin-scanner.toml', '.claude-plugin/plugin.json']),
    tiers: new Map([
      [hook, 'hill'],
      [testPath, 'hill'],
    ]),
    inputsComplete: Number(number) === 2989, // conditional model only
    upstream: e.before.map(([path]) => path).filter((path) => !excluded.has(path)),
  };
  return {
    number,
    base,
    head,
    fingerprint,
    matched: fingerprint === fingerprints[number],
    files: e.files.length,
    outputs: [e.before, e.after].map(
      (rows) => rows.filter(([path]) => path.startsWith('plugin-dist/')).length
    ),
    ...shadow(e, policy),
    withoutInputAssumption: shadow(e, { ...policy, upstream: null }).candidateTier,
  };
}

if (process.argv[1] === import.meta.filename) {
  try {
    const data = JSON.parse(readFileSync(0, 'utf8'));
    const result = replay(process.argv[2], data);
    console.log(JSON.stringify(result));
    if (
      !result.matched ||
      data.complete !== true ||
      data.head !== result.head ||
      data.base !== result.base ||
      data.mergeBase !== result.base ||
      data.count !== result.files
    )
      process.exitCode = 1;
  } catch {
    console.log(JSON.stringify({ candidateTier: 'cliff', reasonCodes: ['INCOMPLETE_EVIDENCE'] }));
    process.exitCode = 1;
  }
}
