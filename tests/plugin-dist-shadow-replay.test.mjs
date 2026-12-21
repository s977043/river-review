import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { shadow } from '../scripts/plugin-dist-shadow.mjs';
import { replay } from '../scripts/replay-plugin-dist-shadow.mjs';

const dir = 'plugin-dist/river-review/';
const hook = 'scripts/plugin-task-checkpoint-hook.sh';
const generator = 'scripts/build-plugin-dist.mjs';
const other = 'tests/plugin-task-checkpoint-hook.test.mjs';
const scanner = '.plugin-scanner.toml';
const asset = dir + 'bundles/qa/index.mjs';
const dependency = 'src/lib/dependency.mjs';
const action = 'runners/github-action/dist/index.mjs';
const sha = (n) => String(n).repeat(40);
const originals = {
  3: 'skills/example.md',
  4: 'schemas/example.json',
  5: 'pages/reference/artifact-input-contract.md',
  6: 'agents/river-review.md',
  7: 'commands/qa.md',
  8: '.claude-plugin/plugin.json',
  9: 'skills/gate.md',
  24: action,
  42: '.river/rules.template.md',
};
const reasons = [
  'VERIFIED_COPY',
  'VERIFIED_COPY',
  'VERIFIED_COPY',
  'VERIFIED_COPY',
  'VERIFIED_COPY',
  'SOURCE_CLIFF',
  'SOURCE_CLIFF',
  'SOURCE_CLIFF',
  'SOURCE_CLIFF',
  'SOURCE_NOT_CHANGED',
  'CONTENT_MISMATCH',
  'MODE_MISMATCH',
  'DELETION',
  'DELETION',
  'GENERATOR_CHANGED',
  'GENERATOR_CHANGED',
  'GENERATOR_CHANGED',
  'POLICY_OR_SCOPE_CHANGED',
  'GENERATOR_CHANGED',
  'DISTRIBUTION_SET_CHANGED',
  'DISTRIBUTION_SET_CHANGED',
  'STATUS_UNSUPPORTED',
  'UNSUPPORTED_ENTRY',
  'UNVERIFIED_UPSTREAM',
  'UNVERIFIED_BUNDLE',
  'INCOMPLETE_EVIDENCE',
  'REVISION_MISMATCH',
  'INCOMPLETE_EVIDENCE',
  'AMBIGUOUS_PATH',
  'POLICY_OR_SCOPE_CHANGED',
  'EXISTING_CLIFF',
  'AUTONOMY_DISABLED',
  'REVISION_MISMATCH',
  'BASE_MISMATCH',
  'POLICY_OR_SCOPE_CHANGED',
  'BASE_AMBIGUOUS',
  'CONTENT_MISMATCH',
  'EXISTING_CLIFF',
  'INCOMPLETE_EVIDENCE',
  'CONTENT_MISMATCH',
  'EXISTING_RULES',
  'SOURCE_CLIFF',
  'UNVERIFIED_UPSTREAM',
  'VERIFIED_COPY',
  'UNVERIFIED_UPSTREAM',
];
const hills = new Set([1, 2, 3, 4, 5, 41, 44]);

function fixture(id, path = originals[id] ?? hook) {
  const base = sha(1),
    head = sha(2),
    copy = dir + path;
  const p = {
    base,
    head,
    enabled: true,
    roots: [path],
    assets: [],
    generators: new Set([base]),
    controls: new Set([scanner]),
    tiers: new Map([
      [other, 'hill'],
      [dependency, 'hill'],
    ]),
  };
  if (![6, 7, 8, 9, 42].includes(id)) p.tiers.set(path, id === 5 ? 'field' : 'hill');
  const before = new Map(),
    after = new Map();
  function put(tree, key, value = head, mode = '100644') {
    tree.set(key, [key, value, mode]);
  }
  function both(key) {
    put(before, key, base);
    put(after, key, base);
  }
  for (const key of [generator, path, copy, other, scanner]) both(key);
  put(after, path);
  put(after, copy);
  if ([25, 43, 44, 45].includes(id)) {
    p.assets.push(asset, asset + '.json');
    for (const key of [...p.assets, dependency, 'package-lock.json']) both(key);
    if (id >= 44) {
      p.requiredInputs = new Set([dependency, 'package-lock.json']);
      p.inputsComplete = true;
      p.upstream = [dependency, 'package-lock.json'];
    }
  }
  switch (id) {
    case 2:
      put(after, other);
      break;
    case 10:
      put(after, path, base);
      break;
    case 11:
      put(after, copy, sha(3));
      break;
    case 12:
      put(after, copy, head, '100755');
      break;
    case 14:
      after.delete(path);
      after.delete(copy);
      break;
    case 13:
      after.delete(copy);
      break;
    case 15:
    case 16:
    case 17:
    case 19:
      put(after, generator, sha((id % 7) + 2));
      break;
    case 18:
      put(after, asset);
      put(after, 'commands/qa.md');
      put(after, generator);
      put(after, scanner);
      break;
    case 20:
      put(after, dir + 'extra');
      break;
    case 21:
      p.roots = ['scripts'];
      both(dir + generator);
      put(after, 'scripts/new');
      put(after, dir + 'scripts/new');
      break;
    case 22:
      after.delete(copy);
      put(after, copy + '.new');
      break;
    case 23:
      put(after, copy, head, '120000');
      break;
    case 25:
      put(after, asset);
      break;
    case 29:
      put(after, 'e\u0301');
      put(after, 'é');
      break;
    case 30:
      put(after, generator);
      put(after, scanner);
      break;
    case 31:
      both('AGENTS.md');
      put(after, 'AGENTS.md');
      break;
    case 32:
      p.enabled = false;
      break;
    case 34:
      put(before, copy, sha(3));
      put(after, path, base);
      put(after, copy, base);
      break;
    case 35:
      put(after, scanner);
      break;
    case 37:
      p.roots.push('schemas/a');
      both('schemas/a');
      both(dir + 'schemas/a');
      put(after, 'schemas/a');
      break;
    case 38:
      both('package.json');
      put(after, 'package.json');
      break;
    case 40:
      put(after, copy, base);
      break;
    case 41:
      both(path);
      both(copy);
      put(after, other);
      break;
    case 45:
      put(after, dependency);
      break;
  }
  const files = [];
  for (const filename of new Set([...before.keys(), ...after.keys()])) {
    if (String(before.get(filename)) === String(after.get(filename))) continue;
    const status = !before.has(filename) ? 'added' : !after.has(filename) ? 'removed' : 'modified';
    files.push({ filename, status, patch: true });
  }
  const e = {
    before: [...before.values()],
    after: [...after.values()],
    base,
    head,
    mergeBase: base,
    complete: true,
    count: files.length,
    files,
  };
  if (id === 22) files[0].status = 'renamed';
  if (id === 26) e.complete = false;
  if (id === 27) e.head = sha(3);
  if (id === 28) files[0].patch = false;
  if (id === 33) p.head = sha(4);
  if (id === 36) e.mergeBase = sha(3);
  if (id === 39) e.files = files.filter((f) => f.filename !== copy);
  return [e, p];
}

for (const [index, reason] of reasons.entries()) {
  const id = index + 1;
  test('R' + String(id).padStart(2, '0') + ' ' + reason, () => {
    const paths =
      id === 42
        ? [originals[42], 'hooks/hooks.json', 'LICENSE', 'LICENSE-CODE', 'LICENSE-CONTENT']
        : [originals[id]];
    for (const path of paths) {
      const result = shadow(...fixture(id, path));
      assert.equal(result.candidateTier, hills.has(id) ? 'hill' : 'cliff');
      assert.ok(result.reasonCodes.includes(reason), JSON.stringify(result));
    }
  });
}
const historical = [
  [2989, 3, 723, 723, 'hill', ['VERIFIED_COPY']],
  [2990, 3, 723, 723, 'hill', ['VERIFIED_COPY']],
  [
    3009,
    18,
    723,
    726,
    'cliff',
    [
      'POLICY_OR_SCOPE_CHANGED',
      'GENERATOR_CHANGED',
      'DISTRIBUTION_SET_CHANGED',
      'INCOMPLETE_EVIDENCE',
    ],
  ],
  [3090, 7, 726, 726, 'cliff', ['UNVERIFIED_UPSTREAM', 'INCOMPLETE_EVIDENCE']],
  [3093, 6, 726, 726, 'cliff', ['UNVERIFIED_BUNDLE']],
];
for (const [number, count, before, after, tier, expected] of historical) {
  const file = process.env['RIVER_SHADOW_' + number];
  if (file)
    test('historical replay #' + number, () => {
      const result = replay(number, JSON.parse(readFileSync(file, 'utf8')));
      assert.equal(result.matched, true);
      assert.equal(result.candidateTier, tier);
      assert.equal(result.withoutInputAssumption, 'cliff');
      assert.deepEqual(result.outputs, [before, after]);
      assert.equal(result.files, count);
      for (const reason of expected) assert.ok(result.reasonCodes.includes(reason), reason);
      if (number === 3093) assert.ok(!result.reasonCodes.includes('DISTRIBUTION_SET_CHANGED'));
    });
}

test('Missing metadata, unset switch, duplicate mapping and submodules fail closed', () => {
  for (const mutate of [
    (e) => {
      delete e.count;
    },
    (e, p) => {
      delete p.enabled;
    },
    (e, p) => {
      p.roots.push(hook);
    },
    (e) => {
      e.after[1][2] = '160000';
    },
    (e) => {
      e.after[1][1] = '';
    },
    (e) => {
      e.files.push(e.files[0]);
      e.count++;
    },
    (e) => {
      e.after = null;
    },
  ]) {
    const pair = fixture(1);
    mutate(...pair);
    assert.equal(shadow(...pair).candidateTier, 'cliff');
  }
});

test('Contradictory revisions and missing input coverage never yield hill', () => {
  for (const mutate of [
    (e, p) => {
      e.head = p.head = e.base;
    },
    (e, p) => {
      e.head = p.head = sha(0);
    },
    (e, p) => {
      p.upstream = [dependency];
      p.inputsComplete = false;
    },
    (e, p) => {
      p.upstream = [dependency, dependency];
    },
  ]) {
    const pair = fixture(44);
    mutate(...pair);
    assert.equal(shadow(...pair).candidateTier, 'cliff');
  }
});

test('R20 variant: unchanged unexpected output in both snapshots is still rejected', () => {
  const [e, p] = fixture(1);
  for (const tree of [e.before, e.after]) tree.push([dir + 'extra', sha(3), '100644']);
  const result = shadow(e, p);
  assert.equal(result.candidateTier, 'cliff');
  assert.deepEqual(result.reasonCodes, ['DISTRIBUTION_SET_CHANGED']);
});

test('Changed bundle at a stable path is not a new distribution or a direct copy', () => {
  const [e, p] = fixture(25);
  const result = shadow(e, p);
  assert.equal(result.candidateTier, 'cliff');
  assert.ok(result.reasonCodes.includes('UNVERIFIED_BUNDLE'));
  for (const code of ['SOURCE_NOT_CHANGED', 'DISTRIBUTION_SET_CHANGED'])
    assert.ok(!result.reasonCodes.includes(code), code);
});

test('R45: omitted dependency cannot be hidden by a positive completeness flag', () => {
  for (const id of [44, 45]) {
    const [e, p] = fixture(id);
    p.upstream = ['package-lock.json'];
    assert.equal(shadow(e, p).candidateTier, 'cliff');
  }
});
test('Dependency-only changes require coverage even when output does not change', () => {
  const [e, p] = fixture(45);
  e.after = e.before.map((row) =>
    row[0] === dependency ? e.after.find((x) => x[0] === dependency) : row
  );
  e.files = e.files.filter((f) => f.filename === dependency);
  e.count = 1;
  delete p.upstream;
  p.inputsComplete = false;
  assert.equal(shadow(e, p).candidateTier, 'cliff');
});

test('Equal input counts cannot substitute a different file for a required dependency', () => {
  const [e, p] = fixture(45);
  p.upstream = [generator, 'package-lock.json'];
  const result = shadow(e, p);
  assert.equal(result.candidateTier, 'cliff');
  assert.ok(result.reasonCodes.includes('UNVERIFIED_UPSTREAM'));
});
