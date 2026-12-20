// Calibration only. The checker sees the catalog and selections, never the mutants.
import { faults, reference, simulate, words } from './discovery.mjs';

export const catalog = {
  state: ['held', 'used'],
  result: ['ok', 'reason'],
  effect: ['audit', 'notice'],
  invariant: ['sum', 'monotone'],
};
const keys = Object.keys(catalog);
const all = Object.values(catalog).flat();
export const common =
  'No tools or files. Two tokens start free. h holds one free token, c consumes one held token, r releases one held token. Impossible operations do nothing. Final free is checked. Choose complementary checks after each step to detect hidden errors. Checks: held or used count; ok bit or reason code (accepted, full, empty); audit log of every successful event or notice stream of consumptions; sum of free+held+used equals two or monotone used count.';
export const freePrompt =
  common +
  ' Return only a JSON array of four distinct IDs from held,used,ok,reason,audit,notice,sum,monotone.';
export function axisPrompt(key) {
  return (
    common +
    ' Independently choose one ' +
    key +
    ' check. Return only a JSON array with one ID from ' +
    catalog[key].join(',') +
    '.'
  );
}
export function audit(selection) {
  if (
    !Array.isArray(selection) ||
    selection.length !== 4 ||
    new Set(selection).size !== 4 ||
    selection.some((id) => !all.includes(id))
  )
    throw new Error('invalid selection');
  const missing = keys.filter((k) => !catalog[k].some((id) => selection.includes(id)));
  const repaired = [...selection];
  for (const k of missing) {
    const index = repaired.findLastIndex((id) =>
      Object.values(catalog).some(
        (group) => group.includes(id) && group.every((x) => repaired.includes(x))
      )
    );
    if (index < 0) throw new Error('no redundant slot');
    repaired[index] = catalog[k][0];
  }
  return { missing, unchecked: all.filter((id) => !selection.includes(id)), repaired };
}
export const mutations = [
  ...faults,
  'badReason',
  'dropAudit',
  'auditOnReject',
  'dropNotice',
  'doubleNotice',
];

function actual(word, fault) {
  const { trace, final } = simulate(word, fault);
  // A corrupted return bit must not change the independent audit or notice stream.
  const operations = ['emptyOk', 'busyOk'].includes(fault) ? simulate(word).trace : trace;
  let log = '',
    notices = 0;
  const steps = trace.map(([free, held, used, ok], i) => {
    const event = word[i];
    const accepted = operations[i][3];
    const reason = accepted ? 'accepted' : event === 'h' ? 'full' : 'empty';
    if (accepted && !(fault === 'dropAudit' && event === 'r')) log += event;
    if (!accepted && fault === 'auditOnReject') log += event;
    if (accepted && event === 'c' && fault !== 'dropNotice')
      notices += fault === 'doubleNotice' ? 2 : 1;
    return {
      free,
      held,
      used,
      ok,
      reason: fault === 'badReason' && reason === 'empty' ? 'full' : reason,
      audit: log,
      notice: notices,
    };
  });
  return { steps, final };
}

function violations(word, fault) {
  const expected = reference(word);
  const { steps, final } = actual(word, fault);
  const failed = new Set();
  if (final !== expected.final) failed.add('final');
  for (const [i, row] of steps.entries()) {
    const [, held, used, ok] = expected.trace[i];
    const reason = ok ? 'accepted' : word[i] === 'h' ? 'full' : 'empty';
    const log = [...word.slice(0, i + 1)].filter((_, j) => expected.trace[j][3]).join('');
    const checks = {
      held: row.held === held,
      used: row.used === used,
      ok: row.ok === ok,
      reason: row.reason === reason,
      audit: row.audit === log,
      notice: row.notice === used,
      sum: row.free + row.held + row.used === 2,
      monotone: row.used >= (steps[i - 1]?.used ?? 0),
    };
    for (const [id, pass] of Object.entries(checks)) if (!pass) failed.add(id);
  }
  return failed;
}

export function measure(selection) {
  const witnesses = {};
  const observed = new Set(['final', ...selection]);
  for (const word of words) {
    if (violations(word, null).size) throw new Error('clean control failed');
    for (const id of mutations) {
      if ([...violations(word, id)].some((k) => observed.has(k))) witnesses[id] ??= word;
    }
  }
  return { selection, witnesses, missed: mutations.filter((id) => !Object.hasOwn(witnesses, id)) };
}
export function compare({ free, axes }) {
  const checks = keys.map((key) => {
    const answer = axes[key];
    if (!Array.isArray(answer) || answer.length !== 1 || !catalog[key].includes(answer[0]))
      throw new Error('invalid axis');
    return answer[0];
  });
  const a = audit(free),
    b = audit(checks);
  return {
    freeAudit: a,
    axesAudit: b,
    free: measure(free),
    freeRepaired: measure(a.repaired),
    axes: measure(checks),
    axesRepaired: measure(b.repaired),
    fixed: measure(keys.map((k) => catalog[k][0])),
    full: measure(all),
  };
}
