import { evaluateRepeatedReview } from '../../../src/lib/repeated-review-ledger.mjs';
import { snapshotId, toRows } from './replay-check.mjs';

// rows have independent judgments. A valid execution is not an oracle match.
export function joinLedger(snapshot, packets, repeat, slots, condition, passes) {
  const rows = toRows(snapshot, packets, repeat, slots);
  const digest = snapshotId(snapshot);
  const executions = slots.filter((s) => s.row.status !== 'missing');
  if (!Array.isArray(passes) || passes.length !== executions.length)
    throw new Error('attempt count mismatch');
  const ledgers = {};
  let cursor = 0;
  for (const name of ['A3', 'B3']) {
    const group = [];
    for (const slot of slots.filter((s) => s.condition === name)) {
      const { row } = slot;
      if (row.status === 'missing') continue;
      const entry = passes[cursor++];
      const pass = entry.pass;
      if (
        entry.blockId !== slot.blockId ||
        entry.route !== slot.route ||
        entry.digest !== slot.digest ||
        entry.condition !== name ||
        entry.slot !== slot.pass ||
        pass.executionId !== row.executionRef ||
        pass.snapshotDigest !== digest ||
        entry.runId !== (row.evaluation?.metadata.runId ?? null) ||
        (row.evaluation && row.evaluation.executionContext.model !== condition.model)
      )
        throw new Error('unbound execution');
      if (row.status === 'timeout' && pass.status !== 'timed_out')
        throw new Error('timeout mismatch');
      if (row.status === 'failed' && pass.status !== 'failed') throw new Error('failure mismatch');
      if (
        row.status === 'ok' &&
        !pass.findings?.length &&
        (row.matches.length || row.falsePositives.length)
      )
        throw new Error('adjudication without findings');
      group.push(pass);
    }
    const ledger = evaluateRepeatedReview({
      config: { enabled: true, minimumSuccessfulReviewPasses: 3 },
      snapshot: { digest, condition },
      passes: group,
    });
    if (!ledger.excluded) throw new Error('invalid ledger');
    const executed = rows[name].filter((r) => r.status !== 'missing');
    for (const [i, row] of executed.entries()) {
      const excluded = ledger.excluded.find((x) => x.attempt === i + 1);
      if (
        excluded &&
        !(
          (row.status === 'timeout' && excluded.reason === 'timed-out') ||
          (row.status === 'failed' && excluded.reason === 'failed')
        )
      )
        throw new Error('ineligible execution: ' + excluded.reason);
    }
    ledgers[name] = ledger;
  }
  return { rows, ledgers };
}
