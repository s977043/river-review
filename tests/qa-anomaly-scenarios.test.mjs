// Anomaly scenarios expressed with the existing QA evidence contract
// (docs/development/qa-evidence-contract.md §11.1). H1 and H2 are host evidence written as one AC
// each; R1 is River Review's own anomaly, the audit output appearing between the create-only check
// and the link. Nothing here adds a schema field or changes a judgement.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs, { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { QA_COMPLETION_OUTCOMES, classifyQaAudit } from '../src/lib/qa-completion.mjs';
import {
  auditQaEvidence,
  checkQaEvidence,
  determineAcPopulation,
  judgeQaEvidence,
} from '../src/lib/qa-evidence.mjs';
import { runCliInProcess } from './helpers/cli.mjs';
import { cleanupTempDirAsync, createTempDir } from './helpers/temp-dir.mjs';
import { createRepoWithSilentCatchChange, runGit } from './helpers/temp-repo.mjs';

const FIXTURES = new URL('./fixtures/qa-anomaly/', import.meta.url);
const SCENARIOS = ['h1-environment-timeout-retry-cap', 'h2-state-duplicate-submit'].map((name) => ({
  name,
  ...JSON.parse(readFileSync(new URL(`${name}.json`, FIXTURES), 'utf8')),
}));

function applyPatch(target, ops = []) {
  for (const { path, value } of ops) {
    const segments = path.slice(1).split('/');
    const key = segments.pop();
    segments.reduce((node, segment) => node[segment], target)[key] = structuredClone(value);
  }
  return target;
}

function inputFor(scenario, evidencePatch = []) {
  const { context } = scenario;
  return {
    evidence: JSON.stringify(applyPatch(structuredClone(scenario.evidence), evidencePatch)),
    population: context.population,
    observed: context.observed,
    roots: { repository: fileURLToPath(new URL(context.roots.repository, FIXTURES)) },
    independence: context.independence,
    trustedSourceIds: context.trustedSourceIds,
  };
}

// The hashes the test computes, in place of the platform-dependent reader (as tests/qa-evidence.test.mjs).
function resolutions(refs, roots) {
  const map = new Map();
  for (const ref of refs) {
    const content = readFileSync(join(roots[ref.root], ref.path));
    const sha256 = createHash('sha256').update(content).digest('hex');
    map.set(ref.id, { state: 'ok', sha256, size: content.length });
  }
  return map;
}

// The injected path: independence and a trusted population come from the scenario context.
function judgeInjected(input) {
  const population = determineAcPopulation(input.population);
  const checked = checkQaEvidence(input.evidence, { population });
  return judgeQaEvidence({
    checked,
    population,
    observed: input.observed,
    artifactResolutions: resolutions(checked.evidence.artifacts.refs, input.roots),
    independence: input.independence,
    trustedSourceIds: input.trustedSourceIds,
  });
}

const criteriaOf = (result) =>
  result.criteria.map(({ acId, verified, reasonCodes, records }) => ({
    acId,
    verified,
    reasonCodes,
    records,
  }));

describe('host anomaly scenarios written as one AC each (§11.1)', () => {
  for (const scenario of SCENARIOS) {
    const acId = scenario.evidence.target.acceptanceCriteria[0].id;

    test(`${scenario.name}: the positive case is verified on the injected path`, () => {
      const result = judgeInjected(inputFor(scenario));
      assert.equal(result.accepted, true);
      assert.deepEqual(result.globalReasonCodes, []);
      assert.deepEqual(criteriaOf(result), [
        { acId, verified: true, reasonCodes: [], records: [] },
      ]);
      assert.deepEqual(result.projection, { total: 1, verified: 1, unverified: 0 });
    });

    test(`${scenario.name}: ${scenario.violation.description}`, () => {
      const result = judgeInjected(inputFor(scenario, scenario.violation.evidencePatch));
      assert.equal(result.accepted, true);
      assert.deepEqual(criteriaOf(result), [
        { acId, verified: false, reasonCodes: scenario.violation.reasonCodes, records: [] },
      ]);
      assert.deepEqual(result.projection, { total: 1, verified: 0, unverified: 1 });
    });

    test(`${scenario.name}: the production path verifies nothing and completion stays UNVERIFIED`, async () => {
      for (const patch of [[], scenario.violation.evidencePatch]) {
        const audit = await auditQaEvidence(inputFor(scenario, patch));
        assert.equal(audit.accepted, true);
        assert.equal(audit.projection, null);
        assert.deepEqual(
          audit.criteria.map((criterion) => ({
            acId: criterion.acId,
            verified: criterion.verified,
          })),
          [{ acId, verified: false }]
        );
        const { outcome } = classifyQaAudit(audit);
        assert.equal(outcome, 'population-undetermined');
        assert.equal(QA_COMPLETION_OUTCOMES[outcome], 'UNVERIFIED');
      }
    });

    test(`${scenario.name}: the AC id is the same in the redacted copy`, () => {
      const result = judgeInjected(inputFor(scenario));
      const copy = result.redaction.evidence;
      assert.equal(result.criteria[0].acId, acId);
      assert.equal(copy.target.acceptanceCriteria[0].id, acId);
      assert.equal(copy.verification[0].acId, acId);
    });
  }
});

describe('R1 concurrency.audit-output-toctou: the output appears after the check', () => {
  const ENV = {
    ANTHROPIC_API_KEY: undefined,
    OPENAI_API_KEY: undefined,
    GOOGLE_API_KEY: undefined,
    RIVER_ANTHROPIC_API_KEY: undefined,
    RIVER_OPENAI_API_KEY: undefined,
    RIVER_PR_BODY: undefined,
    GITHUB_EVENT_PATH: undefined,
  };

  test('the run fails, keeps the file it found and leaves no temporary file', async (t) => {
    const { dir, cleanup } = await createRepoWithSilentCatchChange();
    t.after(cleanup);
    const work = createTempDir({ prefix: 'river-qa-anomaly-' });
    t.after(() => cleanupTempDirAsync(work));
    const home = createTempDir({ prefix: 'river-qa-anomaly-home-' });
    t.after(() => cleanupTempDirAsync(home));
    const head = (await runGit(['rev-parse', 'HEAD'], dir)).stdout.trim();
    const evidence = structuredClone(SCENARIOS[0].evidence);
    evidence.target.subjectRevision = head;
    const evidencePath = join(work, 'evidence.json');
    const auditPath = join(work, 'audit.json');
    writeFileSync(evidencePath, JSON.stringify(evidence));

    // The temporary audit write runs after the create-only check and before the link, so a file
    // created here takes the output path in between, as a concurrent writer would.
    const real = fs.writeSync;
    let injected = 0;
    fs.writeSync = (fd, buffer, ...rest) => {
      const text = typeof buffer === 'string' ? buffer : Buffer.from(buffer).toString('utf8');
      if (injected === 0 && text.includes('"accepted"')) {
        injected += 1;
        writeFileSync(auditPath, 'someone else\n');
      }
      return real(fd, buffer, ...rest);
    };
    syncBuiltinESMExports();
    t.after(() => {
      fs.writeSync = real;
      syncBuiltinESMExports();
    });

    const run = await runCliInProcess(
      [
        'run',
        dir,
        '--dry-run',
        '--output',
        'json',
        '--qa-evidence',
        evidencePath,
        '--qa-audit-output',
        auditPath,
      ],
      { env: { ...ENV, HOME: home } }
    );

    assert.equal(injected, 1, 'the fault fired');
    assert.equal(run.code, 1);
    assert.match(run.stderr, /cannot write --qa-audit-output/);
    assert.equal(readFileSync(auditPath, 'utf8'), 'someone else\n');
    assert.deepEqual(readdirSync(work).sort(), ['audit.json', 'evidence.json']);
  });
});
