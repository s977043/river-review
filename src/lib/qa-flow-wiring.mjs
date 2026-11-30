// Host-side wiring of the QA completion capability (ADR-017 T12,
// docs/development/qa-evidence-contract.md §8.3.1).
//
// Fixes the order the contract requires: the final audit result (with `skillFindings` and any
// other later field) is serialized once, that content is stored, the store is confirmed, and only
// then is the capability built from the same audit and `{ path, sha256 }`. Serialization and the
// hash come from `serializeQaArtifact`, the scope from `completionScopeForPurpose`, and the judge
// check is a dry run of `buildQaCompletionAssessment`, so none of them is re-derived here. This
// module writes nothing itself: the caller supplies the writer, and owns that the stored bytes are
// `content`.
import { loadFlowRegistry } from './flow-loader.mjs';
import { executeFlow } from './flow-runner.mjs';
import {
  COMPLETION_PURPOSES,
  buildQaCompletionAssessment,
  classifyQaAudit,
  completionScopeForPurpose,
  createQaCompletionCapability,
  serializeQaArtifact,
  validateCompletionAssessment,
} from './qa-completion.mjs';

/** The Flows the QA completion capability may be injected into (ADR-017 D6). */
export const QA_FLOW_IDS = Object.freeze(['qa-only-review', 'qa-review']);

/**
 * The entry names of the entry map that resolve to a QA Flow, sorted.
 *
 * @param {Parameters<typeof loadFlowRegistry>[0]} [options]
 * @returns {string[]}
 */
export function listQaEntryNames(options) {
  const { registry } = loadFlowRegistry(options);
  return Object.keys(registry.entries)
    .filter((name) => QA_FLOW_IDS.includes(registry.entries[name]?.flow))
    .sort();
}

function deepFreeze(value) {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(deepFreeze);
  }
  return value;
}

/**
 * Store the final QA audit result and build the `evaluate-completion` capability for it.
 *
 * `write({ path, content, sha256 })` must store `content` whole at `path` and return (or resolve
 * to) `true` once the store is complete. Any other value means it refused to store or replace
 * the file; a throw or rejection means the store failed. The writer is not called when
 * `finalAudit` is null (no QA evidence), and no QA artifact is then pinned.
 *
 * The audit is stored before the judge parts are checked, so a run whose judge parts are
 * incomplete still keeps its audit result; it only gets no capability. The judge is copied and
 * frozen before the check, and the capability uses that copy, so a later change to `judge` cannot
 * reach a capability that was checked against the earlier value. The capability runs only in a
 * Flow whose intent is `purpose`, the one the check used.
 *
 * Throws, instead of returning `judge-invalid`, when the failure does not come from the judge:
 * an unknown `purpose`, an audit whose projection disagrees with its criteria, or a completion
 * schema that cannot be read or compiled. All three throw before the writer is called, so nothing
 * is stored.
 *
 * @param {object} input
 * @param {object | null} input.finalAudit - the audit result after every later field was added
 * @param {string} input.path - the path the assessment records for the stored audit
 * @param {string} input.purpose - the Flow's `intent.purpose` (one of `COMPLETION_PURPOSES`)
 * @param {object} [input.judge] - the completion-judge parts (`tasks` for task scope, ...)
 * @param {(file: { path: string, content: string, sha256: string }) => unknown} input.write
 * @returns {Promise<
 *   | { ok: true, capability: Function, qaArtifact: { path: string, sha256: string } | undefined }
 *   | { ok: false, reason: 'write-failed' | 'write-refused' | 'judge-invalid', message: string,
 *       qaArtifact?: { path: string, sha256: string } }
 * >}
 */
export async function prepareQaCompletionCapability({
  finalAudit,
  path,
  purpose,
  judge = {},
  write,
}) {
  const scope = completionScopeForPurpose(purpose);
  if (scope === undefined) {
    throw new TypeError(`purpose must be one of ${COMPLETION_PURPOSES.join(', ')}: ${purpose}`);
  }
  if (typeof write !== 'function') throw new TypeError('write must be a function');
  // The checks that do not depend on the judge run before the store and throw, so an
  // inconsistent audit is not stored and whatever the dry run below throws comes from the judge.
  classifyQaAudit(finalAudit);
  validateCompletionAssessment({});

  let qaArtifact;
  if (finalAudit !== null && finalAudit !== undefined) {
    const { content, sha256 } = serializeQaArtifact(finalAudit);
    let stored;
    try {
      stored = await write({ path, content, sha256 });
    } catch (error) {
      return { ok: false, reason: 'write-failed', message: error?.message ?? String(error) };
    }
    if (stored !== true) {
      return {
        ok: false,
        reason: 'write-refused',
        message: 'the writer did not confirm that the QA audit result was stored',
      };
    }
    qaArtifact = { path, sha256 };
  }

  let checkedJudge;
  try {
    checkedJudge = deepFreeze(structuredClone(judge));
    buildQaCompletionAssessment({ scope, audit: finalAudit, qaArtifact, judge: checkedJudge });
  } catch (error) {
    return { ok: false, reason: 'judge-invalid', message: error.message, qaArtifact };
  }
  const evaluate = createQaCompletionCapability({
    audit: finalAudit,
    qaArtifact,
    judge: checkedJudge,
  });
  return {
    ok: true,
    capability: (context) => {
      const flowPurpose = context?.document?.intent?.purpose;
      if (flowPurpose !== purpose) {
        throw new Error(
          `evaluate-completion was prepared for a ${purpose} Flow, not ${flowPurpose}`
        );
      }
      return evaluate(context);
    },
    qaArtifact,
  };
}

/**
 * Run a QA Flow in observe mode with the completion capability `prepareQaCompletionCapability`
 * builds for it, and nothing else: the other steps stay `not-implemented` or `skipped`, and the
 * result feeds no gate. Throws for a Flow outside `QA_FLOW_IDS` before anything is stored, so
 * the capability is never injected into a Review Only Flow.
 *
 * `judge` undefined means the caller has no source for the completion-judge parts. The audit is
 * still pinned through `write`, and the failed check is then reported as `judge-unavailable`
 * rather than `judge-invalid`.
 *
 * @param {object} input
 * @param {object} input.document - a QA Flow document
 * @param {object | null} input.finalAudit
 * @param {string} input.path
 * @param {object} [input.judge]
 * @param {(file: { path: string, content: string, sha256: string }) => unknown} input.write
 * @param {Record<string, unknown>} [input.inputs] - the Flow inputs the caller can vouch for
 * @returns {Promise<{
 *   prepared: Awaited<ReturnType<typeof prepareQaCompletionCapability>>,
 *   flow: Awaited<ReturnType<typeof executeFlow>>,
 *   completion: object | undefined,
 *   assessment: object | null,
 * }>}
 */
export async function runQaCompletionFlow({
  document,
  finalAudit,
  path,
  judge,
  write,
  inputs = {},
}) {
  if (!QA_FLOW_IDS.includes(document?.id)) {
    throw new TypeError(
      `the QA completion capability runs only in ${QA_FLOW_IDS.join(', ')}: ${document?.id}`
    );
  }
  let prepared = await prepareQaCompletionCapability({
    finalAudit,
    path,
    purpose: document.intent?.purpose,
    judge: judge ?? {},
    write,
  });
  if (judge === undefined && prepared.reason === 'judge-invalid') {
    prepared = {
      ...prepared,
      reason: 'judge-unavailable',
      message: 'no source supplies the completion-judge parts on this path yet',
    };
  }
  const flow = await executeFlow({
    document,
    capabilities: prepared.ok ? { 'evaluate-completion': prepared.capability } : {},
    inputs,
    mode: 'observe',
  });
  const completion = flow.steps.find((step) => step.id === 'evaluate-completion');
  return {
    prepared,
    flow,
    completion,
    assessment: completion?.outcome === 'executed' ? (completion.result?.assessment ?? null) : null,
  };
}
