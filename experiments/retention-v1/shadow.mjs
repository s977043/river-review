// P0 synthetic adapter. Caller supplies independent pins and a trusted plan.
const validText = (s) => typeof s === 'string' && s.length > 0 && s.trim() === s;
const validTarget = (x) => validText(x?.id) && ['add', 'remove', 'update'].includes(x.op);

export function compare(pin, plan, change) {
  if (change?.complete !== true) return 'unknown';
  if (
    typeof change.changed !== 'boolean' ||
    !validTarget(change) ||
    !['domain', 'dependency', 'contract'].includes(change.kind) ||
    !validText(pin?.planId) ||
    !Number.isSafeInteger(pin.revision) ||
    pin.revision < 1 ||
    !validText(pin.base) ||
    !/^[a-f0-9]{40}$/.test(pin.base) ||
    plan?.version !== 1 ||
    plan.planId !== pin.planId ||
    plan.revision !== pin.revision ||
    plan.base !== pin.base ||
    plan.kind !== change.kind ||
    typeof plan.exhaustive !== 'boolean' ||
    !Array.isArray(plan.items)
  )
    return 'unknown';

  const targets = new Map();
  for (const item of plan.items) {
    if (
      !validTarget(item) ||
      !validText(item.reason) ||
      !validText(item.ref) ||
      targets.has(item.id)
    ) {
      return 'unknown';
    }
    targets.set(item.id, item.op);
  }
  if (change.changed === false) return 'none';
  if (!targets.has(change.id)) return plan.exhaustive ? 'divergent' : 'unknown';

  return targets.get(change.id) === change.op ? 'aligned' : 'divergent';
}
