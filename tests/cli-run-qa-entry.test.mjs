// `river run --qa-evidence … --entry <QA entry>` (ADR-017 D6, Beta): once the audit is
// written the QA Flow runs with the QA completion capability and the task judge derived from
// `--artifact tasks=<file>`, and prints its result to stderr. Review + QA leaves the review
// output, the audit file and the exit code as the run without `--entry` produces them; QA Only
// reviews nothing.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  cpSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  readdirSync,
  renameSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { qaFlowInputs } from '../src/cli/commands/run-qa-completion.mjs';
import { qaFinalAuditWriter, replaceQaAuditFile } from '../src/cli/commands/run.mjs';
import { listFlowEntryNames } from '../src/lib/flow-loader.mjs';
import { executeFlow } from '../src/lib/flow-runner.mjs';
import {
  COMPLETION_PURPOSES,
  completionScopeForPurpose,
  serializeQaArtifact,
} from '../src/lib/qa-completion.mjs';
import { auditQaEvidence } from '../src/lib/qa-evidence.mjs';
import { prepareQaCompletionCapability, runQaCompletionFlow } from '../src/lib/qa-flow-wiring.mjs';
import { QA_FLOW_IDS } from '../src/lib/qa-flows.mjs';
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

function writeEvidence(work, revision, evidence = structuredClone(BASE.evidence)) {
  evidence.target.subjectRevision = revision;
  const file = join(work, 'evidence.json');
  writeFileSync(file, JSON.stringify(evidence));
  return file;
}

function writeTasks(work, content = '# Tasks\n\n- [x] TASK-1: AC-1, AC-2\n- [ ] TASK-2: AC-3\n') {
  const file = join(work, 'tasks.md');
  writeFileSync(file, content);
  return file;
}

const QA_LINES = (stderr) =>
  stderr
    .split('\n')
    .filter((line) => line.startsWith('QA completion') || line.startsWith('Review skipped'));

const ASSESSED = (entry) =>
  `QA completion (${entry}): UNVERIFIED (scope task; ACCEPTANCE_CRITERION_UNVERIFIED, ` +
  'UNSUPPORTED_COMPLETION_CLAIM, EVIDENCE_SOURCE_UNAVAILABLE)';

function taskJudge(requirements) {
  return {
    ...(requirements ? { requirements } : {}),
    tasks: { total: 1, complete: 1, unsupportedClaims: 0 },
    evidence: [{ kind: 'tasks', state: 'present' }],
  };
}

// The sha256 the assessment pins for the stored audit (`QA audit result: <path> (sha256 <hex>)`).
function pinnedAuditSha(assessment) {
  const note = assessment.evidence.find((entry) => entry.kind === 'acceptanceCriteria').note;
  return /\(sha256 ([0-9a-f]{64})\)$/.exec(note)[1];
}

const sha256 = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');

describe('river run --entry review-qa (Review + QA)', () => {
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
    const audit = join(work, 'entry.json');
    const completion = join(work, 'completion.json');
    const withEntry = await runCliAsSubprocess(
      [
        ...common,
        '--qa-audit-output',
        audit,
        '--entry',
        'review-qa',
        '--artifact',
        `tasks=${writeTasks(work)}`,
        '--qa-completion-output',
        completion,
      ],
      { cwd: dir }
    );
    assert.equal(withEntry.code, plain.code, withEntry.stderr);
    assert.equal(withEntry.stdout, plain.stdout);
    assert.equal(readFileSync(audit, 'utf8'), readFileSync(join(work, 'plain.json'), 'utf8'));
    assert.deepEqual(QA_LINES(withEntry.stderr), [
      ASSESSED('review-qa'),
      `QA completion (review-qa): assessment written: ${completion}`,
    ]);
    assert.deepEqual(QA_LINES(plain.stderr), []);
    assert.match(withEntry.stderr, /QA evidence alone cannot establish COMPLETE/);
    assert.doesNotMatch(plain.stderr, /QA evidence alone cannot establish COMPLETE/);

    const assessment = readJson(completion);
    assert.equal(validateAssessment(assessment), true);
    assert.deepEqual(assessment.tasks, {
      total: 2,
      complete: 1,
      unsupportedClaims: 1,
    });
    assert.deepEqual(assessment.unsupportedClaims, [
      {
        ref: 'TASK-1',
        claimSource: ['todo-checkbox'],
        missingEvidence: ['tests'],
      },
    ]);
    // The assessment pins the bytes the audit file holds after the run (T2).
    assert.equal(pinnedAuditSha(assessment), sha256(audit));
    assert.match(
      assessment.evidence.find((entry) => entry.kind === 'acceptanceCriteria').note,
      new RegExp(`^QA audit result: ${audit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} `)
    );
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
    const withEntry = await run(
      ['--entry', 'review-qa', '--artifact', `tasks=${writeTasks(work)}`],
      'b.json'
    );
    assert.equal(withEntry.code, plain.code);
    assert.equal(withEntry.stdout, plain.stdout);
    assert.deepEqual(QA_LINES(withEntry.stderr), [ASSESSED('review-qa')]);
  });

  test('a run without changes still assesses the task', async (t) => {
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
        'review-qa',
        '--artifact',
        `tasks=${writeTasks(work)}`,
        '--qa-completion-output',
        output,
      ],
      { cwd: dir }
    );
    assert.equal(run.code, 0, run.stderr);
    assert.match(run.stdout, /No changes to review/);
    assert.deepEqual(QA_LINES(run.stderr), [
      ASSESSED('review-qa'),
      `QA completion (review-qa): assessment written: ${output}`,
    ]);
    assert.equal(validateAssessment(readJson(output)), true);
  });

  test('a review skipped by PR labels still assesses the task', async (t) => {
    const { dir, cleanup } = await createRepoWithSilentCatchChange();
    t.after(cleanup);
    writeFileSync(
      join(dir, '.river-review.json'),
      JSON.stringify({ exclude: { prLabelsToIgnore: ['skip-review'] } })
    );
    const work = scratch(t);
    const run = await runCliAsSubprocess(
      [
        'run',
        '.',
        '--qa-evidence',
        writeEvidence(work, await head(dir)),
        '--qa-audit-output',
        join(work, 'a.json'),
        '--entry',
        'review-qa',
        '--artifact',
        `tasks=${writeTasks(work)}`,
      ],
      { cwd: dir, env: { RIVER_PR_LABELS: 'skip-review' } }
    );
    assert.equal(run.code, 0, run.stderr);
    assert.match(run.stdout, /Review skipped: PR labels matched exclude patterns/);
    assert.deepEqual(QA_LINES(run.stderr), [ASSESSED('review-qa')]);
  });

  test('a review stopped by --max-cost still reports the QA completion', async (t) => {
    const { dir, cleanup } = await createRepoWithSilentCatchChange();
    t.after(cleanup);
    const work = scratch(t);
    const run = await runCliAsSubprocess(
      [
        'run',
        '.',
        '--max-cost',
        '0.0000001',
        '--qa-evidence',
        writeEvidence(work, await head(dir)),
        '--qa-audit-output',
        join(work, 'a.json'),
        '--entry',
        'review-qa',
        '--artifact',
        `tasks=${writeTasks(work)}`,
      ],
      { cwd: dir }
    );
    assert.equal(run.code, 1, run.stderr);
    assert.match(run.stderr, /exceeds max-cost/);
    assert.deepEqual(QA_LINES(run.stderr), [ASSESSED('review-qa')]);
  });
});

describe('river run --entry review-qa-only (QA Only)', () => {
  test('selects no skill, reviews nothing, prints nothing to stdout and exits 0', async (t) => {
    const { dir, cleanup } = await createRepoWithSilentCatchChange();
    t.after(cleanup);
    const work = scratch(t);
    const audit = join(work, 'a.json');
    const run = await runCliAsSubprocess(
      [
        'run',
        '.',
        '--qa-evidence',
        writeEvidence(work, await head(dir)),
        '--qa-audit-output',
        audit,
        '--entry',
        'review-qa-only',
        '--artifact',
        `tasks=${writeTasks(work)}`,
      ],
      { cwd: dir, env: { OPENAI_API_KEY: '', RIVER_OPENAI_API_KEY: '' } }
    );
    assert.equal(run.code, 0, run.stderr);
    assert.equal(run.stdout, '');
    assert.doesNotMatch(run.stderr, /River Review \(local\)|Planner:/);
    assert.deepEqual(QA_LINES(run.stderr), [
      'Review skipped: review-qa-only runs no code review (QA Only).',
      ASSESSED('review-qa-only'),
    ]);
    assert.equal('skillFindings' in readJson(audit), false);
  });
});

describe('AC IDs in the tasks file that the evidence lacks (#3174)', () => {
  const TASKS_LINE = (stderr) => stderr.split('\n').filter((line) => line.startsWith('QA tasks:'));

  async function runWithTasks(t, content) {
    const { dir, cleanup } = await createRepoWithSilentCatchChange();
    t.after(cleanup);
    const work = scratch(t);
    return runCliAsSubprocess(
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
        `tasks=${writeTasks(work, content)}`,
      ],
      { cwd: dir, env: { OPENAI_API_KEY: '', RIVER_OPENAI_API_KEY: '' } }
    );
  }

  test('an AC the evidence has no entry for is listed, and the assessment is unchanged', async (t) => {
    const run = await runWithTasks(t, '- [x] TASK-1: AC-1\n- [ ] TASK-2: AC-7\n');
    assert.equal(run.code, 0, run.stderr);
    assert.deepEqual(TASKS_LINE(run.stderr), [
      'QA tasks: in the tasks file but not in the evidence (guidance only; not the AC population): AC-7',
    ]);
    assert.deepEqual(QA_LINES(run.stderr).slice(-1), [ASSESSED('review-qa-only')]);
  });

  test('nothing is printed when every AC in the tasks file has evidence', async (t) => {
    const run = await runWithTasks(t, '- [x] TASK-1: AC-1\n- [ ] TASK-2: AC-1\n');
    assert.equal(run.code, 0, run.stderr);
    assert.deepEqual(TASKS_LINE(run.stderr), []);
  });
});

describe('a secret in the tasks file (contract §8.3.2)', () => {
  const token = `ghp_${'A'.repeat(36)}`;

  async function runWithSecret(t, content) {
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
        `tasks=${writeTasks(work, content)}`,
        '--qa-completion-output',
        output,
      ],
      { cwd: dir }
    );
    assert.equal(run.code, 0, run.stderr);
    assert.ok(!run.stderr.includes(token), run.stderr);
    return { run, output };
  }

  test('does not reach the completion file', async (t) => {
    const { output } = await runWithSecret(t, `- [x] rotate ${token}\n`);
    const assessment = readJson(output);
    assert.equal(validateAssessment(assessment), true);
    assert.match(assessment.unsupportedClaims[0].ref, /^rotate <REDACTED/);
    assert.ok(!readFileSync(output, 'utf8').includes(token));
  });

  test('does not reach the QA tasks line', async (t) => {
    // Only the line as a whole shows that the value is a secret.
    const { run } = await runWithSecret(t, '- [ ] set PASSWORD=AC-99887766554433 for AC-7\n');
    assert.match(run.stderr, /^QA tasks: .*: AC-7$/m);
    assert.doesNotMatch(run.stderr, /99887766554433/);
  });

  test('a text with more than 4,096 characters without white space is replaced as a whole', async (t) => {
    // The long run ends in what marks the value after it as a secret.
    const long = `${'a,'.repeat(2048)}password:`;
    const { run, output } = await runWithSecret(t, `- [x] see ${long} AC-99887766554433\n`);
    assert.equal(readJson(output).unsupportedClaims[0].ref, '<REDACTED:tooLong>');
    assert.doesNotMatch(run.stderr, /99887766554433/);
  });

  test('does not reach stderr when the reference is repeated', async (t) => {
    const line = `- [x] rotate ${token}\n`;
    const { run, output } = await runWithSecret(t, line + line);
    assert.match(run.stderr, /share the reference "rotate <REDACTED/);
    assert.equal(existsSync(output), false);
  });
});

describe('the QA completion when no assessment can be made (contract §8.3.1)', () => {
  async function runEntry(t, artifactArgs, entry = 'review-qa-only') {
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
        entry,
        ...artifactArgs(work, dir),
        '--qa-completion-output',
        output,
      ],
      { cwd: dir }
    );
    assert.equal(run.code, 0, run.stderr);
    assert.equal(existsSync(output), false);
    assert.doesNotMatch(run.stderr, /QA evidence alone cannot establish COMPLETE/);
    return QA_LINES(run.stderr).filter((line) => line.startsWith('QA completion'));
  }
  const notWritten = (entry) =>
    `QA completion (${entry}): --qa-completion-output not written: no assessment was produced`;

  for (const [label, args, reason] of [
    [
      'without --artifact tasks',
      () => [],
      'the Flow stopped: its required tasks input was not supplied (--artifact tasks=<file>)',
    ],
    [
      'with a tasks path that does not exist',
      (work) => ['--artifact', `tasks=${join(work, 'missing.md')}`],
      null,
    ],
    [
      'with a tasks path that is a directory',
      (work) => {
        mkdirSync(join(work, 'tasks-dir'));
        return ['--artifact', `tasks=${join(work, 'tasks-dir')}`];
      },
      null,
    ],
    [
      'with a task record that has no task line',
      (work) => ['--artifact', `tasks=${writeTasks(work, '# Tasks\n\nNothing to do.\n')}`],
      'no completion-judge parts: the tasks file has no GFM task line (- [ ] or - [x])',
    ],
    [
      'with two checked task lines sharing a reference',
      (work) => ['--artifact', `tasks=${writeTasks(work, '- [x] TASK-1: a\n- [x] TASK-1: b\n')}`],
      'no completion-judge parts: two checked task lines share the reference "TASK-1"',
    ],
  ]) {
    test(label, async (t) => {
      let given = null;
      const lines = await runEntry(t, (work, dir) => {
        const extra = args(work, dir);
        given = extra[1]?.slice('tasks='.length) ?? null;
        return extra;
      });
      const why = reason ?? `the Flow stopped: --artifact tasks=${given} is not a readable file`;
      assert.deepEqual(lines, [
        `QA completion (review-qa-only): assessment not generated: ${why}`,
        notWritten('review-qa-only'),
      ]);
    });
  }

  test('a relative tasks path is read from the run target, not the working directory', async (t) => {
    const { dir, cleanup } = await createTempGitRepo({
      initialFiles: { 'src/app.js': 'export const value = 1;\n' },
    });
    t.after(cleanup);
    const work = scratch(t);
    writeTasks(dir);
    const run = await runCliAsSubprocess(
      [
        'run',
        dir,
        '--qa-evidence',
        writeEvidence(work, await head(dir)),
        '--qa-audit-output',
        join(work, 'a.json'),
        '--entry',
        'review-qa-only',
        '--artifact',
        'tasks=tasks.md',
      ],
      { cwd: work }
    );
    assert.equal(run.code, 0, run.stderr);
    assert.deepEqual(
      QA_LINES(run.stderr).filter((line) => line.startsWith('QA completion')),
      [ASSESSED('review-qa-only')]
    );
  });
});

// `purpose` is only pattern-checked by schemas/flow.schema.json, so the loader accepts this one and
// the throw comes from the wiring, after the review and the audit are done (#2972).
describe('a QA Flow whose purpose is schema-valid but unknown', () => {
  const UNKNOWN_PURPOSE = 'qa-onl';

  // `--fail-on` makes the Review + QA run fail, so an exit code reset to 0 shows. QA Only refuses it.
  for (const [entry, flowFile, reviewArgs, code] of [
    ['review-qa', 'qa-review.flow.json', ['--fail-on', 'minor'], 1],
    ['review-qa-only', 'qa-only-review.flow.json', [], 0],
  ]) {
    test(`${entry}: only the assessment is lost`, async (t) => {
      const { dir, cleanup } = await createRepoWithSilentCatchChange();
      t.after(cleanup);
      const work = scratch(t);
      const flows = join(work, 'flows');
      cpSync(FLOWS, flows, { recursive: true });
      const flow = readFlow(flowFile);
      flow.intent.purpose = UNKNOWN_PURPOSE;
      writeFileSync(join(flows, flowFile), JSON.stringify(flow));
      const evidence = writeEvidence(work, await head(dir));
      const tasks = `tasks=${writeTasks(work)}`;
      const run = (audit, entryArgs, env) =>
        runCliAsSubprocess(
          [
            'run',
            '.',
            '--dry-run',
            ...reviewArgs,
            '--qa-evidence',
            evidence,
            '--qa-audit-output',
            join(work, audit),
            ...entryArgs,
          ],
          { cwd: dir, env }
        );
      const entryArgs = ['--entry', entry, '--artifact', tasks];
      // QA Only reviews nothing, so its reference is the same entry with the shipped Flow.
      const reference = await run('reference.json', entry === 'review-qa' ? [] : entryArgs, {});
      const completion = join(work, 'completion.json');
      const broken = await run('a.json', [...entryArgs, '--qa-completion-output', completion], {
        RIVER_FLOWS_DIR: flows,
      });

      assert.equal(reference.code, code, reference.stderr);
      assert.equal(broken.code, code, broken.stderr);
      assert.equal(broken.stdout, reference.stdout);
      assert.equal(
        readFileSync(join(work, 'a.json'), 'utf8'),
        readFileSync(join(work, 'reference.json'), 'utf8')
      );
      assert.deepEqual(
        QA_LINES(broken.stderr).filter((line) => line.startsWith('QA completion')),
        [
          `QA completion (${entry}): assessment not generated: purpose must be one of ` +
            `${COMPLETION_PURPOSES.join(', ')}: ${UNKNOWN_PURPOSE}`,
        ]
      );
      assert.equal(existsSync(completion), false);
    });
  }
});

describe('--qa-completion-output is created only, and never names what the QA audits', () => {
  test('refused paths stop the run before the review', async (t) => {
    const { dir, cleanup } = await createRepoWithSilentCatchChange();
    t.after(cleanup);
    const work = scratch(t);
    const evidence = writeEvidence(work, await head(dir));
    const existing = join(work, 'existing.json');
    writeFileSync(existing, '{}\n');
    const dangling = join(work, 'dangling.json');
    symlinkSync(join(work, 'nowhere.json'), dangling);
    const artifacts = join(work, 'artifacts');
    mkdirSync(artifacts);
    for (const [output, message] of [
      [existing, 'the path already exists'],
      [dangling, 'the path already exists'],
      [join(work, 'a.json'), 'it is the --qa-audit-output file'],
      [join(work, 'A.JSON'), 'it is the --qa-audit-output file'],
      [evidence, 'it is the --qa-evidence file'],
      [join(work, 'missing', 'c.json'), 'its parent directory does not exist'],
      // As for --qa-audit-output (tests/cli-qa-evidence-intake.test.mjs pins the original error).
      [join(existing, 'c.json'), 'ENOTDIR'],
      [join(artifacts, 'c.json'), 'it is inside --qa-artifacts'],
    ]) {
      const run = await runCliAsSubprocess(
        [
          'run',
          '.',
          '--dry-run',
          '--qa-evidence',
          evidence,
          '--qa-artifacts',
          artifacts,
          '--qa-audit-output',
          join(work, 'a.json'),
          '--entry',
          'review-qa',
          '--qa-completion-output',
          output,
        ],
        { cwd: dir }
      );
      assert.equal(run.code, 1, output);
      assert.match(run.stderr, new RegExp(`--qa-completion-output is refused: ${message}`));
      assert.equal(existsSync(join(work, 'a.json')), false, 'nothing is audited');
      assert.doesNotMatch(run.stdout, /River Review \(local\)/);
    }
  });
});

describe('the Flow inputs the run vouches for', () => {
  const parsed = { qaEvidenceFile: 'e.json' };
  test('a diff only for a Flow that declares one, and only with reviewed files', () => {
    assert.deepEqual(
      qaFlowInputs({
        parsed,
        document: QA_REVIEW_FLOW,
        tasksFile: '/r/t.md',
        changedFiles: ['src/a.js'],
      }),
      { 'qa-evidence': 'e.json', tasks: '/r/t.md', diff: ['src/a.js'] }
    );
    assert.deepEqual(
      qaFlowInputs({
        parsed,
        document: QA_REVIEW_FLOW,
        tasksFile: null,
        changedFiles: [],
      }),
      { 'qa-evidence': 'e.json' }
    );
    assert.deepEqual(
      qaFlowInputs({
        parsed,
        document: QA_ONLY_FLOW,
        tasksFile: '/r/t.md',
        changedFiles: ['src/a.js'],
      }),
      { 'qa-evidence': 'e.json', tasks: '/r/t.md' }
    );
  });
});

describe('the T4 valid fixtures through the CLI', () => {
  const valid = readdirSync(new URL('valid/', FIXTURES))
    .filter((name) => name.endsWith('.json'))
    .sort();

  test('7 fixtures x 2 QA entries are assessed at task scope, and none is COMPLETE', async (t) => {
    assert.equal(valid.length, 7);
    const { dir, cleanup } = await createRepoWithSilentCatchChange();
    t.after(cleanup);
    const work = scratch(t);
    const tasks = writeTasks(work);
    const revision = await head(dir);
    const states = [];
    for (const name of valid) {
      const fixture = readJson(new URL(`valid/${name}`, FIXTURES));
      const evidence = applyPatch(structuredClone(BASE.evidence), fixture.evidencePatch);
      for (const entry of ['review-qa-only', 'review-qa']) {
        const out = join(work, `${name}.${entry}`);
        mkdirSync(out);
        const run = await runCliAsSubprocess(
          [
            'run',
            '.',
            '--dry-run',
            '--qa-evidence',
            writeEvidence(out, revision, structuredClone(evidence)),
            '--qa-audit-output',
            join(out, 'audit.json'),
            '--entry',
            entry,
            '--artifact',
            `tasks=${tasks}`,
            '--qa-completion-output',
            join(out, 'completion.json'),
          ],
          { cwd: dir }
        );
        assert.equal(run.code, 0, `${name} ${entry}: ${run.stderr}`);
        const assessment = readJson(join(out, 'completion.json'));
        assert.equal(validateAssessment(assessment), true, `${name} ${entry}`);
        assert.equal(assessment.scope, 'task');
        assert.equal(pinnedAuditSha(assessment), sha256(join(out, 'audit.json')));
        states.push(assessment.state);
      }
    }
    assert.equal(states.length, 14);
    assert.equal(states.filter((state) => state === 'COMPLETE').length, 0);
  });
});

describe('the QA completion capability goes only to QA Flows', () => {
  test('the QA entries are the entries whose Flow id is in QA_FLOW_IDS', () => {
    assert.deepEqual(QA_FLOW_IDS, ['qa-only-review', 'qa-review']);
    assert.deepEqual(listFlowEntryNames(undefined, { flowIds: QA_FLOW_IDS }), [
      'review-qa',
      'review-qa-only',
    ]);
    // The QA Flows are exactly the Flows whose purpose is a QA purpose.
    const qaPurposes = readdirSync(FLOWS)
      .filter((name) => name.endsWith('.flow.json'))
      .map((name) => readFlow(name))
      .filter((document) => ['qa-only', 'review-qa'].includes(document.intent.purpose))
      .map((document) => document.id)
      .sort();
    assert.deepEqual(qaPurposes, QA_FLOW_IDS);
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

  test('a file edited in place (same inode, same recorded sha256) is rewritten, not confirmed', (t) => {
    const audit = { accepted: true };
    const { file } = storedAudit(t, audit);
    const before = statSync(file.path).ino;
    writeFileSync(file.path, 'edited in place\n');
    assert.equal(statSync(file.path).ino, before);
    const stored = serializeQaArtifact(audit);
    assert.equal(qaFinalAuditWriter(file)(stored), true);
    assert.equal(readFileSync(file.path, 'utf8'), stored.content);
  });

  test('a path swapped after the audit was written is refused by the writer too', (t) => {
    const audit = { accepted: true };
    const { work, file } = storedAudit(t, audit);
    const other = join(work, 'other.json');
    writeFileSync(other, serializeQaArtifact(audit).content);
    renameSync(other, file.path);
    assert.equal(qaFinalAuditWriter(file)(serializeQaArtifact(audit)), false);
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
