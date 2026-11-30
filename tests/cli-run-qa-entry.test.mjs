// `river run --qa-evidence … --entry <QA entry>` (ADR-017 D6, Experimental): the QA Flow runs
// after the review with the QA completion capability, prints its result to stderr, and leaves the
// review output, the audit file and the exit code as the run without `--entry` produces them.
import assert from 'node:assert/strict';
import {
  existsSync,
  openSync,
  readFileSync,
  readdirSync,
  renameSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { qaFinalAuditWriter, replaceQaAuditFile } from '../src/cli/commands/run.mjs';
import { executeFlow } from '../src/lib/flow-runner.mjs';
import { completionScopeForPurpose, serializeQaArtifact } from '../src/lib/qa-completion.mjs';
import { auditQaEvidence } from '../src/lib/qa-evidence.mjs';
import {
  QA_FLOW_IDS,
  listQaEntryNames,
  prepareQaCompletionCapability,
  runQaCompletionFlow,
} from '../src/lib/qa-flow-wiring.mjs';
import { runCliAsSubprocess } from './helpers/cli.mjs';
import { compileCompletionAssessmentValidator } from './helpers/schema-validator.mjs';
import { cleanupTempDirAsync, createTempDir } from './helpers/temp-dir.mjs';
import {
  createRepoWithSilentCatchChange,
  createTempGitRepo,
  runGit,
} from './helpers/temp-repo.mjs';

const FIXTURES = new URL('./fixtures/qa-evidence/', import.meta.url);
const FLOWS = new URL('../flows/', import.meta.url);
const readJson = (url) => JSON.parse(readFileSync(url, 'utf8'));
const BASE = readJson(new URL('base.json', FIXTURES));
const readFlow = (name) => readJson(new URL(name, FLOWS));
const QA_ONLY_FLOW = readFlow('qa-only-review.flow.json');
const QA_REVIEW_FLOW = readFlow('qa-review.flow.json');
const validateAssessment = compileCompletionAssessmentValidator();

function scratch(t) {
  const dir = createTempDir({ prefix: 'river-qa-entry-' });
  t.after(() => cleanupTempDirAsync(dir));
  return dir;
}

async function head(dir) {
  return (await runGit(['rev-parse', 'HEAD'], dir)).stdout.trim();
}

function writeEvidence(work, revision) {
  const evidence = structuredClone(BASE.evidence);
  evidence.target.subjectRevision = revision;
  const file = join(work, 'evidence.json');
  writeFileSync(file, JSON.stringify(evidence));
  return file;
}

function writeTasks(work) {
  const file = join(work, 'tasks.md');
  writeFileSync(file, '# Tasks\n\n- [x] TASK-1: AC-1, AC-2\n');
  return file;
}

const QA_LINES = (stderr) =>
  stderr.split('\n').filter((line) => line.startsWith('QA completion') || line.startsWith('Note:'));

function taskJudge(requirements) {
  return {
    ...(requirements ? { requirements } : {}),
    tasks: { total: 1, complete: 1, unsupportedClaims: 0 },
    evidence: [{ kind: 'tasks', state: 'present' }],
  };
}

describe('river run --entry with a QA entry', () => {
  test('the review output, the audit bytes and the exit code equal the run without --entry', async (t) => {
    const { dir, cleanup } = await createRepoWithSilentCatchChange();
    t.after(cleanup);
    const work = scratch(t);
    const evidence = writeEvidence(work, await head(dir));
    const common = ['run', '.', '--dry-run', '--output', 'json', '--qa-evidence', evidence];

    const plain = await runCliAsSubprocess(
      [...common, '--qa-audit-output', join(work, 'plain.json')],
      { cwd: dir }
    );
    for (const entry of ['review-qa', 'review-qa-only']) {
      const audit = join(work, `${entry}.json`);
      const withEntry = await runCliAsSubprocess(
        [
          ...common,
          '--qa-audit-output',
          audit,
          '--entry',
          entry,
          '--artifact',
          `tasks=${writeTasks(work)}`,
        ],
        { cwd: dir }
      );
      assert.equal(withEntry.code, plain.code, withEntry.stderr);
      assert.equal(withEntry.stdout, plain.stdout);
      assert.equal(readFileSync(audit, 'utf8'), readFileSync(join(work, 'plain.json'), 'utf8'));
      const lines = QA_LINES(withEntry.stderr);
      assert.ok(
        lines.includes(
          `QA completion (${entry}): assessment not generated: judge-unavailable: ` +
            'no source supplies the completion-judge parts on this path yet'
        ),
        lines.join('\n')
      );
    }
    assert.deepEqual(QA_LINES(plain.stderr), []);
  });

  test('the exit code of a gated run does not change with --entry', async (t) => {
    const { dir, cleanup } = await createRepoWithSilentCatchChange();
    t.after(cleanup);
    const work = scratch(t);
    const evidence = writeEvidence(work, await head(dir));
    const run = (extra, audit) =>
      runCliAsSubprocess(
        [
          'run',
          '.',
          '--dry-run',
          '--fail-on',
          'minor',
          '--qa-evidence',
          evidence,
          '--qa-audit-output',
          join(work, audit),
          ...extra,
        ],
        { cwd: dir }
      );
    const plain = await run([], 'a.json');
    const withEntry = await run(['--entry', 'review-qa'], 'b.json');
    assert.equal(withEntry.code, plain.code);
    assert.equal(withEntry.stdout, plain.stdout);
  });

  test('QA Only on a branch with changes says the review still ran', async (t) => {
    const { dir, cleanup } = await createRepoWithSilentCatchChange();
    t.after(cleanup);
    const work = scratch(t);
    const run = await runCliAsSubprocess(
      [
        'run',
        '.',
        '--dry-run',
        '--qa-evidence',
        writeEvidence(work, await head(dir)),
        '--qa-audit-output',
        join(work, 'a.json'),
        '--entry',
        'review-qa-only',
      ],
      { cwd: dir }
    );
    assert.equal(run.code, 0, run.stderr);
    assert.match(run.stderr, /Note: review-qa-only does not skip the review/);
    assert.match(run.stderr, /not evaluated: the Flow stopped: its required tasks input/);
  });

  test('a run without changes reaches the QA Flow and writes no assessment', async (t) => {
    const { dir, cleanup } = await createTempGitRepo({
      initialFiles: { 'src/app.js': 'export const value = 1;\n' },
    });
    t.after(cleanup);
    const work = scratch(t);
    const output = join(work, 'completion.json');
    const run = await runCliAsSubprocess(
      [
        'run',
        '.',
        '--qa-evidence',
        writeEvidence(work, await head(dir)),
        '--qa-audit-output',
        join(work, 'a.json'),
        '--entry',
        'review-qa-only',
        '--artifact',
        `tasks=${writeTasks(work)}`,
        '--qa-completion-output',
        output,
      ],
      { cwd: dir }
    );
    assert.equal(run.code, 0, run.stderr);
    assert.match(run.stdout, /No changes to review/);
    assert.doesNotMatch(run.stderr, /Note:/);
    assert.deepEqual(QA_LINES(run.stderr), [
      'QA completion (review-qa-only): assessment not generated: judge-unavailable: ' +
        'no source supplies the completion-judge parts on this path yet',
      'QA completion (review-qa-only): --qa-completion-output not written: no assessment was produced',
    ]);
    assert.equal(existsSync(output), false);
  });

  test('a --qa-completion-output that exists, or names the audit file, stops before the review', async (t) => {
    const { dir, cleanup } = await createRepoWithSilentCatchChange();
    t.after(cleanup);
    const work = scratch(t);
    const evidence = writeEvidence(work, await head(dir));
    const existing = join(work, 'existing.json');
    writeFileSync(existing, '{}\n');
    for (const [output, message] of [
      [existing, 'the path already exists'],
      [join(work, 'a.json'), 'it is the --qa-audit-output file'],
      [evidence, 'it is the --qa-evidence file'],
      [join(work, 'missing', 'c.json'), 'its parent directory does not exist'],
    ]) {
      const run = await runCliAsSubprocess(
        [
          'run',
          '.',
          '--dry-run',
          '--qa-evidence',
          evidence,
          '--qa-audit-output',
          join(work, 'a.json'),
          '--entry',
          'review-qa',
          '--qa-completion-output',
          output,
        ],
        { cwd: dir }
      );
      assert.equal(run.code, 1);
      assert.match(run.stderr, new RegExp(`--qa-completion-output is refused: ${message}`));
      assert.equal(existsSync(join(work, 'a.json')), false, 'nothing is audited');
      assert.doesNotMatch(run.stdout, /River Review \(local\)/);
    }
  });
});

describe('the QA completion capability goes only to QA Flows', () => {
  test('the QA entries are the entries whose Flow id is in QA_FLOW_IDS', () => {
    assert.deepEqual(QA_FLOW_IDS, ['qa-only-review', 'qa-review']);
    assert.deepEqual(listQaEntryNames(), ['review-qa', 'review-qa-only']);
  });

  test('every Flow with an evaluate-completion step has a purpose with a completion scope', () => {
    const files = readdirSync(FLOWS).filter((name) => name.endsWith('.flow.json'));
    const withCompletion = files
      .map((name) => readFlow(name))
      .filter((document) => document.steps.some((step) => step.use === 'evaluate-completion'));
    assert.ok(withCompletion.length >= 4);
    for (const document of withCompletion) {
      assert.notEqual(
        completionScopeForPurpose(document.intent.purpose),
        undefined,
        `${document.id}: ${document.intent.purpose}`
      );
    }
    assert.equal(completionScopeForPurpose(QA_ONLY_FLOW.intent.purpose), 'task');
    assert.equal(completionScopeForPurpose(QA_REVIEW_FLOW.intent.purpose), 'task');
  });

  test('a Review Only Flow is refused before anything is stored', async () => {
    const calls = [];
    await assert.rejects(
      runQaCompletionFlow({
        document: readFlow('task-completion-review.flow.json'),
        finalAudit: null,
        path: 'a.json',
        judge: taskJudge(),
        write: (file) => calls.push(file),
      }),
      /runs only in qa-only-review, qa-review/
    );
    assert.equal(calls.length, 0);
  });

  test('without judge parts the Flow runs with no capability and derive-gate stays unwired', async () => {
    const { prepared, flow, completion, assessment } = await runQaCompletionFlow({
      document: QA_ONLY_FLOW,
      finalAudit: null,
      path: 'a.json',
      write: () => true,
      inputs: { tasks: 'tasks.md' },
    });
    assert.equal(prepared.reason, 'judge-unavailable');
    assert.equal(completion.outcome, 'not-implemented');
    assert.equal(assessment, null);
    assert.equal(flow.steps.find((step) => step.id === 'derive-gate').outcome, 'not-implemented');
  });
});

// The T4 positive fixtures, audited by the production entry point, through both QA Flows with a
// task judge: QA evidence alone never yields COMPLETE (contract §8.2).
function applyPatch(target, ops = []) {
  for (const { op, path, value } of ops) {
    const segments = path.slice(1).split('/');
    const key = segments.pop();
    const parent = segments.reduce((node, segment) => node[segment], target);
    if (op === 'set') parent[key] = structuredClone(value);
    else if (Array.isArray(parent)) parent.splice(Number(key), 1);
    else delete parent[key];
  }
  return target;
}

async function validFixtureAudit(fixture) {
  const evidence = applyPatch(structuredClone(BASE.evidence), fixture.evidencePatch);
  const context = applyPatch(structuredClone(BASE.context), fixture.contextPatch);
  return auditQaEvidence({
    evidence: JSON.stringify(evidence),
    population: context.population,
    observed: context.observed,
    roots: Object.fromEntries(
      Object.entries(context.roots).map(([name, root]) => [
        name,
        fileURLToPath(new URL(root, FIXTURES)),
      ])
    ),
  });
}

describe('the T4 valid fixtures through the QA entries', () => {
  const valid = readdirSync(new URL('valid/', FIXTURES))
    .filter((name) => name.endsWith('.json'))
    .sort();
  test('all 7 positive fixtures are covered', () => assert.equal(valid.length, 7));

  for (const name of valid) {
    for (const document of [QA_ONLY_FLOW, QA_REVIEW_FLOW]) {
      test(`${name} through ${document.id} is assessed, at task scope, and not COMPLETE`, async () => {
        const audit = await validFixtureAudit(readJson(new URL(`valid/${name}`, FIXTURES)));
        const requirements = audit.projection
          ? { total: 1, satisfied: 0, violated: 0, unverified: 1 }
          : undefined;
        const { completion, assessment } = await runQaCompletionFlow({
          document,
          finalAudit: audit,
          path: 'qa/audit.json',
          judge: taskJudge(requirements),
          write: () => true,
          inputs: { tasks: 'tasks.md', 'qa-evidence': 'evidence.json' },
        });
        assert.equal(completion.outcome, 'executed', completion.reason);
        assert.equal(validateAssessment(assessment), true);
        assert.equal(assessment.scope, 'task');
        assert.notEqual(assessment.state, 'COMPLETE');
      });
    }
  }
});

describe('Review + QA with a diff runs the diff steps once they have capabilities', () => {
  const stub = (id) => () => ({ ran: id });
  const capabilities = (completion) => ({
    'select-skills': stub('select-skills'),
    'select-agents': stub('select-agents'),
    reviewer: stub('reviewer'),
    'evaluate-completion': completion,
  });
  for (const [label, inputs, expected] of [
    ['with a diff', { tasks: 't.md', diff: ['src/app.js'] }, 'executed'],
    ['without a diff', { tasks: 't.md' }, 'skipped'],
  ]) {
    test(label, async () => {
      const prepared = await prepareQaCompletionCapability({
        finalAudit: null,
        path: 'a.json',
        purpose: QA_REVIEW_FLOW.intent.purpose,
        judge: taskJudge(),
        write: () => true,
      });
      assert.equal(prepared.ok, true, prepared.message);
      const { steps } = await executeFlow({
        document: QA_REVIEW_FLOW,
        capabilities: capabilities(prepared.capability),
        inputs,
        mode: 'observe',
      });
      for (const id of ['select-skills', 'select-agents', 'bug-hunter', 'test-gap']) {
        assert.equal(steps.find((step) => step.id === id).outcome, expected, id);
      }
      const completion = steps.find((step) => step.id === 'evaluate-completion');
      assert.equal(completion.outcome, 'executed');
      assert.equal(completion.result.assessment.state, 'UNVERIFIED');
    });
  }
});

describe('the final audit writer (rename with an inode check)', () => {
  function storedAudit(t, audit) {
    const work = scratch(t);
    const file = join(work, 'audit.json');
    const stored = serializeQaArtifact(audit);
    writeFileSync(file, stored.content);
    return { work, file: { fd: openSync(file, 'r'), path: file, sha256: stored.sha256 } };
  }

  test('an equal sha256 is confirmed without a write', (t) => {
    const audit = { accepted: true };
    const { file } = storedAudit(t, audit);
    const before = statSync(file.path).ino;
    assert.equal(qaFinalAuditWriter(file)(serializeQaArtifact(audit)), true);
    assert.equal(statSync(file.path).ino, before);
  });

  test('a different audit replaces the file and records its sha256', (t) => {
    const { file } = storedAudit(t, { accepted: true });
    const next = serializeQaArtifact({ accepted: true, skillFindings: [] });
    assert.equal(qaFinalAuditWriter(file)(next), true);
    assert.equal(readFileSync(file.path, 'utf8'), next.content);
    assert.equal(file.sha256, next.sha256);
    // The writer's confirmation is what prepare pins: the stored bytes hash to it.
    assert.equal(
      serializeQaArtifact(JSON.parse(readFileSync(file.path, 'utf8'))).sha256,
      next.sha256
    );
  });

  test('a path swapped after the audit was written is refused, not replaced', (t) => {
    const { work, file } = storedAudit(t, { accepted: true });
    const other = join(work, 'other.json');
    writeFileSync(other, 'swapped\n');
    renameSync(other, file.path);
    const before = file.sha256;
    assert.equal(replaceQaAuditFile(file, serializeQaArtifact({ accepted: false })), false);
    assert.equal(readFileSync(file.path, 'utf8'), 'swapped\n');
    assert.equal(file.sha256, before);
  });
});

// ncc rewrites the schema's `new URL(…, import.meta.url)` into a bundled asset, so the committed
// Action dist must hold the same schema the source reads (plan risk: the lazy read in the bundle).
describe('the Action dist carries the completion-assessment schema', () => {
  test('as an asset equal to schemas/completion-assessment.schema.json, read by the bundle', () => {
    const dist = new URL('../runners/github-action/dist/', import.meta.url);
    assert.equal(
      readFileSync(new URL('completion-assessment.schema.json', dist), 'utf8'),
      readFileSync(new URL('../schemas/completion-assessment.schema.json', import.meta.url), 'utf8')
    );
    assert.match(
      readFileSync(new URL('index.mjs', dist), 'utf8'),
      /__nccwpck_require__\.ab \+ "completion-assessment\.schema\.json"/
    );
  });
});
