// `river run --qa-evidence … --entry <QA entry>` (ADR-017 D6, Beta).
//
// Once the audit is written, the QA Flow the entry names runs in observe mode with the QA
// completion capability (`runQaCompletionFlow`), and its result is printed to stderr. The
// completion-judge parts come from the task record (`--artifact tasks=<file>`, `deriveTaskJudge`).
// Nothing here reaches the review output, the gate or the exit code: the run's exit code is
// decided before this module is called, and every failure here is reported and swallowed.
import {
  constants as fsConstants,
  closeSync,
  fstatSync,
  openSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';

import { FlowLoaderError, resolveFlowEntry } from '../../lib/flow-loader.mjs';
import { runQaCompletionFlow } from '../../lib/qa-flow-wiring.mjs';
import { deriveTaskJudge, taskAcIdsMissingFromEvidence } from '../../lib/qa-task-judge.mjs';
import { resolveCreateOnlyOutput } from './qa-output-path.mjs';

const completionOutput = (parsed, auditOutputPath) =>
  resolveCreateOnlyOutput(parsed.qaCompletionOutput, parsed, [
    { path: auditOutputPath, flag: '--qa-audit-output' },
  ]);

/**
 * Resolve the entry and check `--qa-completion-output` before anything is reviewed. The parse
 * layer has already refused an entry that is not a QA entry.
 *
 * @returns {{ document: object, outputPath: string | null, auditOutputPath: string } | null} null
 *   after printing why the run stops (exit 1)
 */
export function prepareQaCompletionEntry(parsed, auditOutputPath) {
  let document;
  try {
    ({ document } = resolveFlowEntry(parsed.entry));
  } catch (error) {
    if (error instanceof FlowLoaderError) {
      console.error(`Error: ${error.message}`);
      return null;
    }
    throw error;
  }
  if (parsed.qaCompletionOutput === null) return { document, outputPath: null, auditOutputPath };
  try {
    return { document, outputPath: completionOutput(parsed, auditOutputPath), auditOutputPath };
  } catch (error) {
    console.error(`Error: --qa-completion-output is refused: ${error.message}`);
    return null;
  }
}

// The redactor takes quadratic time on a long run without white space (21 s for 100,000
// characters), and the tasks file has no size limit. A text with a longer run is replaced as a
// whole: the run can hold what marks the text around it as a secret (`password:`).
const TASK_WORD_MAX_LENGTH = 4096;
const taskRedactor = (redact) => (text) =>
  text.split(/\s/).some((word) => word.length > TASK_WORD_MAX_LENGTH)
    ? { text: '<REDACTED:tooLong>' }
    : redact(text);

/**
 * Read the task record once. A FIFO or a directory is refused before any read.
 *
 * @returns {{ file: string, content: string } | { file: null, reason: string }}
 */
function readTasks(parsed, targetPath) {
  const given = parsed.cliArtifacts?.tasks;
  if (typeof given !== 'string') {
    return {
      file: null,
      reason: 'its required tasks input was not supplied (--artifact tasks=<file>)',
    };
  }
  // Relative to the reviewed repository, as `review exec` resolves `--artifact`.
  const file = path.resolve(targetPath, given);
  let fd;
  try {
    fd = openSync(file, fsConstants.O_RDONLY | fsConstants.O_NONBLOCK);
  } catch {
    return { file: null, reason: `--artifact tasks=${given} is not a readable file` };
  }
  try {
    if (!fstatSync(fd).isFile()) {
      return { file: null, reason: `--artifact tasks=${given} is not a readable file` };
    }
    return { file, content: readFileSync(fd, 'utf8') };
  } catch {
    return { file: null, reason: `--artifact tasks=${given} is not a readable file` };
  } finally {
    closeSync(fd);
  }
}

/**
 * The Flow inputs this run can vouch for: the evidence file, the task record when it was read,
 * and the reviewed files for a Flow that takes a diff.
 *
 * @returns {Record<string, unknown>}
 */
export function qaFlowInputs({ parsed, document, tasksFile, changedFiles }) {
  const declared = new Set((document.inputs ?? []).map((input) => input?.name));
  const inputs = { 'qa-evidence': parsed.qaEvidenceFile };
  if (tasksFile !== null) inputs.tasks = tasksFile;
  if (declared.has('diff') && changedFiles?.length > 0) inputs.diff = changedFiles;
  return inputs;
}

// Why no assessment was produced, as the contract asks it to be shown (§8.3.1).
function whyNotAssessed({ flow, completion, prepared, tasks, derived }) {
  if (flow.stopped) {
    return tasks.file === null && flow.missingInputs?.includes('tasks')
      ? `the Flow stopped: ${tasks.reason}`
      : `the Flow stopped (${flow.stopReason ?? 'unknown reason'})`;
  }
  if (derived.reason !== null) return `no completion-judge parts: ${derived.reason}`;
  if (!prepared.ok) return `${prepared.reason}: ${prepared.message}`;
  return `${completion?.outcome ?? 'no evaluate-completion step'}: ${completion?.reason ?? 'no reason recorded'}`;
}

/**
 * Run the QA Flow and print its completion result. Never throws and never returns an exit code.
 *
 * @param {object} input
 * @param {object} input.parsed
 * @param {string} input.targetPath - the reviewed repository
 * @param {object} input.document - the QA Flow document `prepareQaCompletionEntry` resolved
 * @param {string | null} input.outputPath - the checked `--qa-completion-output` path
 * @param {string} input.auditOutputPath - the checked `--qa-audit-output` path
 * @param {string[] | null} input.changedFiles - the files the review covered, null without one
 * @param {object} input.finalAudit - the audit result as the audit file holds it
 * @param {(text: string) => { text: string }} input.redact - the redactor of the evidence strings;
 *   text from the tasks file goes through it before it is printed or stored
 * @param {Function} input.write - stores the final audit; see `prepareQaCompletionCapability`
 */
export async function reportQaCompletion({
  parsed,
  targetPath,
  document,
  outputPath,
  auditOutputPath,
  changedFiles,
  finalAudit,
  redact,
  write,
}) {
  const label = `QA completion (${parsed.entry})`;
  const tasks = readTasks(parsed, targetPath);
  const redactTask = taskRedactor(redact);
  const derived =
    tasks.file === null
      ? { judge: null, reason: null }
      : deriveTaskJudge(tasks.content, redactTask);
  if (tasks.file !== null && Array.isArray(finalAudit?.criteria)) {
    const missing = taskAcIdsMissingFromEvidence(
      tasks.content,
      finalAudit.criteria.map((criterion) => String(criterion.acId)),
      redactTask
    );
    if (missing.length > 0) {
      console.error(
        `QA tasks: in the tasks file but not in the evidence (guidance only; not the AC population): ${missing.join(', ')}`
      );
    }
  }
  let run;
  try {
    run = await runQaCompletionFlow({
      document,
      finalAudit,
      // The path the person named, as the audit messages print it.
      path: parsed.qaAuditOutput,
      judge: derived.judge ?? undefined,
      write,
      inputs: qaFlowInputs({ parsed, document, tasksFile: tasks.file, changedFiles }),
    });
  } catch (error) {
    console.error(`${label}: assessment not generated: ${error?.message ?? error}`);
    return;
  }
  const { assessment } = run;
  if (assessment === null) {
    console.error(
      `${label}: assessment not generated: ${whyNotAssessed({ ...run, tasks, derived })}`
    );
    if (outputPath !== null) {
      console.error(`${label}: --qa-completion-output not written: no assessment was produced`);
    }
    return;
  }
  console.error(
    `${label}: ${assessment.state} (scope ${assessment.scope}; ` +
      `${assessment.reasonCodes.join(', ') || 'no reason codes'})`
  );
  console.error('QA evidence alone cannot establish COMPLETE, even when every AC is verified.');
  if (outputPath === null) return;
  try {
    // Checked again here: the review ran between the first check and this write.
    if (completionOutput(parsed, auditOutputPath) !== outputPath) {
      throw new Error('the path now resolves to another file');
    }
    writeFileSync(outputPath, `${JSON.stringify(assessment, null, 2)}\n`, { flag: 'wx' });
  } catch (error) {
    const message = error.code === 'EEXIST' ? 'the path already exists' : error.message;
    console.error(`Error: cannot write --qa-completion-output: ${message}`);
    return;
  }
  console.error(`${label}: assessment written: ${parsed.qaCompletionOutput}`);
}
