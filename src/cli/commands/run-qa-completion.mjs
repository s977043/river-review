// `river run --qa-evidence … --entry <QA entry>` (ADR-017 D6, Experimental).
//
// After the review, the QA Flow the entry names runs in observe mode with the QA completion
// capability (`runQaCompletionFlow`), and its result is printed to stderr. Nothing here reaches
// the review output, the gate or the exit code: the run's exit code is decided before this
// module is called, and every failure here is reported and swallowed.
import { existsSync, lstatSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

import { FlowLoaderError, resolveFlowEntry } from '../../lib/flow-loader.mjs';
import { QA_FLOW_IDS, runQaCompletionFlow } from '../../lib/qa-flow-wiring.mjs';

/**
 * Resolve the entry and check `--qa-completion-output` before anything is reviewed. The output
 * is created, never overwritten, so an existing path (a symlink included), the evidence file and
 * the audit file are refused.
 *
 * @returns {{ document: object, outputPath: string | null } | null} null after printing why the
 *   run stops (exit 1)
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
  if (!QA_FLOW_IDS.includes(document.id)) {
    console.error(`Error: river run --entry accepts only a QA entry, not ${parsed.entry}.`);
    return null;
  }
  if (parsed.qaCompletionOutput === null) return { document, outputPath: null };
  try {
    return { document, outputPath: resolveCompletionOutput(parsed, auditOutputPath) };
  } catch (error) {
    console.error(`Error: --qa-completion-output is refused: ${error.message}`);
    return null;
  }
}

function resolveCompletionOutput(parsed, auditOutputPath) {
  const output = path.resolve(process.cwd(), parsed.qaCompletionOutput);
  if (output === path.resolve(process.cwd(), parsed.qaEvidenceFile)) {
    throw new Error('it is the --qa-evidence file');
  }
  if (lstatSync(output, { throwIfNoEntry: false })) throw new Error('the path already exists');
  let parent;
  try {
    parent = realpathSync(path.dirname(output));
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error('its parent directory does not exist');
    throw error;
  }
  if (!statSync(parent).isDirectory()) throw new Error('its parent is not a directory');
  const target = path.join(parent, path.basename(output));
  if (target === auditOutputPath) throw new Error('it is the --qa-audit-output file');
  return target;
}

// The Flow inputs this run can vouch for: the evidence file, the task record named by
// `--artifact tasks=<file>` when it is a file, and the reviewed files for a Flow that takes a diff.
function flowInputs(parsed, document, changedFiles) {
  const declared = new Set((document.inputs ?? []).map((input) => input?.name));
  const inputs = { 'qa-evidence': parsed.qaEvidenceFile };
  const tasks = parsed.cliArtifacts?.tasks;
  if (typeof tasks === 'string' && existsSync(tasks) && statSync(tasks).isFile()) {
    inputs.tasks = tasks;
  }
  if (declared.has('diff') && changedFiles.length > 0) inputs.diff = changedFiles;
  return inputs;
}

function describeStop(flow, parsed) {
  if (flow.missingInputs?.includes('tasks')) {
    const tasks = parsed.cliArtifacts?.tasks;
    return typeof tasks === 'string'
      ? `the Flow stopped: --artifact tasks=${tasks} is not a readable file`
      : 'the Flow stopped: its required tasks input was not supplied (--artifact tasks=<file>)';
  }
  return `the Flow stopped (${flow.stopReason ?? 'unknown reason'})`;
}

/**
 * Run the QA Flow and print its completion result. Never throws and never returns an exit code.
 *
 * @param {object} input
 * @param {object} input.parsed
 * @param {object} input.document - the QA Flow document `prepareQaCompletionEntry` resolved
 * @param {string | null} input.outputPath - the checked `--qa-completion-output` path
 * @param {object} input.finalAudit - the audit result as the audit file holds it
 * @param {Function} input.write - stores the final audit; see `prepareQaCompletionCapability`
 * @param {string[]} input.changedFiles - the files the review covered
 * @param {boolean} input.reviewed - whether the review ran on changes
 * @param {object} [input.judge] - the completion-judge parts; absent on the CLI path
 */
export async function reportQaCompletion({
  parsed,
  document,
  outputPath,
  finalAudit,
  write,
  changedFiles,
  reviewed,
  judge,
}) {
  const label = `QA completion (${parsed.entry})`;
  if (document.id === 'qa-only-review' && reviewed) {
    console.error(
      `Note: ${parsed.entry} does not skip the review; the changes were reviewed as river run ` +
        'reviews them without --entry.'
    );
  }
  let run;
  try {
    run = await runQaCompletionFlow({
      document,
      finalAudit,
      // The path the person named, as the audit messages print it.
      path: parsed.qaAuditOutput,
      judge,
      write,
      inputs: flowInputs(parsed, document, changedFiles),
    });
  } catch (error) {
    console.error(`${label}: not evaluated: ${error?.message ?? error}`);
    return;
  }
  const { prepared, flow, completion, assessment } = run;
  if (!prepared.ok) {
    console.error(`${label}: assessment not generated: ${prepared.reason}: ${prepared.message}`);
  }
  if (flow.stopped) {
    console.error(`${label}: not evaluated: ${describeStop(flow, parsed)}`);
  } else if (completion?.outcome === 'executed' && assessment !== null) {
    console.error(
      `${label}: ${assessment.state} (scope ${assessment.scope}; ` +
        `${assessment.reasonCodes.join(', ') || 'no reason codes'})`
    );
  } else if (completion && completion.outcome !== 'not-implemented') {
    console.error(`${label}: ${completion.outcome}: ${completion.reason ?? 'no reason recorded'}`);
  }
  if (outputPath === null) return;
  if (assessment === null) {
    console.error(`${label}: --qa-completion-output not written: no assessment was produced`);
    return;
  }
  try {
    writeFileSync(outputPath, `${JSON.stringify(assessment, null, 2)}\n`, { flag: 'wx' });
  } catch (error) {
    console.error(`Error: cannot write --qa-completion-output: ${error.message}`);
    return;
  }
  console.error(`${label}: assessment written: ${parsed.qaCompletionOutput}`);
}
