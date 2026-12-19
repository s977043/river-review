// #3023: isolated copy-only fixtures. No build of PR code or change to ADR-016.
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { diffDist, PLUGIN_INPUTS } from '../scripts/build-plugin-dist.mjs';

const hill = 'scripts/resolve-skill-id.mjs';
const cliff = 'agents/river-review.md';
const sourceTiers = new Map([
  [hill, 'hill'],
  [cliff, 'cliff'],
  ['synthetic-field', 'field'],
]);

// Compare the output rule at file level with inheritance, then apply the
// highest changed source tier at PR level. Neither proposal is a permission.
function compare(problems, inputs, sources) {
  const scopeChanged =
    !inputs.every((input, i) => input === PLUGIN_INPUTS[i]) ||
    inputs.length !== PLUGIN_INPUTS.length;
  const reason =
    problems === null
      ? 'generation failed'
      : scopeChanged
        ? 'scope changed'
        : (problems[0] ?? 'match');
  const output = problems === null ? 'unknown' : reason === 'match' ? 'hill' : 'cliff';
  const highest = sources.some((name) => !['hill', 'field'].includes(sourceTiers.get(name)))
    ? 'cliff'
    : 'hill';
  // Inheritance starts from each copied source, independent of output tier.
  const inherited = inherit(problems, scopeChanged, sources);
  const outputPR = highest === 'cliff' ? 'cliff' : output;
  return { current: 'cliff', output, outputPR, inherited, reason };
}

function inherit(problems, scopeChanged, sources) {
  if (scopeChanged || !sources.length) return 'cliff';
  if (sources.some((name) => !sourceTiers.has(name) || sourceTiers.get(name) === 'cliff'))
    return 'cliff';
  if (problems === null) return 'unknown';
  if (problems.length) return 'cliff';
  return sources.some((name) => sourceTiers.get(name) === 'hill') ? 'hill' : 'field';
}

const cases = [
  ['regenerated', 'hill', 'hill', 'match'],
  ['direct edit', 'cliff', 'cliff', 'differs: ' + hill],
  ['deleted', 'cliff', 'cliff', 'missing: ' + hill],
  ['scope', 'cliff', 'cliff', 'scope changed'],
  ['mixed', 'hill', 'cliff', 'match'],
  ['failure', 'unknown', 'unknown', 'generation failed'],
];

for (const [operation, output, prTier, reason] of cases) {
  test('plugin-dist shadow: ' + operation, async (t) => {
    const dir = await mkdtemp(join(tmpdir(), 'rr-copy-shadow-'));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const dist = join(dir, 'dist');
    const sources = operation === 'mixed' ? [hill, cliff] : [hill];
    const inputs = operation === 'scope' ? [...PLUGIN_INPUTS, 'extra'] : PLUGIN_INPUTS;
    const expected = new Map();
    for (const name of sources) {
      assert.ok(PLUGIN_INPUTS.includes(name));
      const src = join(dir, 'src', name);
      const dest = join(dist, name);
      await mkdir(dirname(src), { recursive: true });
      await mkdir(dirname(dest), { recursive: true });
      if (operation === 'failure') {
        await assert.rejects(readFile(src), { code: 'ENOENT' });
        break;
      }
      await writeFile(src, Buffer.from('synthetic ' + name));
      const content = await readFile(src);
      expected.set(name, { content, executable: false });
      if (operation !== 'deleted') {
        await writeFile(dest, operation === 'direct edit' ? 'edited' : content);
      }
    }
    const problems = expected.size === sources.length ? await diffDist(expected, dist) : null;
    const observed = compare(problems, inputs, sources);
    assert.deepEqual(observed, {
      current: 'cliff',
      output,
      outputPR: prTier,
      inherited: prTier,
      reason,
    });
    t.diagnostic(JSON.stringify(observed));
  });
}

test('known cliff source survives generation failure', () => {
  assert.deepEqual(compare(null, PLUGIN_INPUTS, [hill, cliff]), {
    current: 'cliff',
    output: 'unknown',
    outputPR: 'cliff',
    inherited: 'cliff',
    reason: 'generation failed',
  });
});

test('hypothetical field source distinguishes the two proposals', () => {
  // Not a real plugin input or an ADR change.
  const result = compare([], PLUGIN_INPUTS, ['synthetic-field']);
  assert.equal(result.outputPR, 'hill');
  assert.equal(result.inherited, 'field');
  assert.equal(result.current, 'cliff');
});
