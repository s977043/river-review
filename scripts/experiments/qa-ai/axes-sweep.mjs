// Post hoc sensitivity check. Never use these labels to guide the AI or repair.
import { audit, catalog, measure } from './axes.mjs';
export function sweep() {
  const cache = new Map();
  function misses(selection) {
    const key = [...selection].sort().join(',');
    if (!cache.has(key)) cache.set(key, measure(selection).missed);
    return cache.get(key);
  }
  const tally = { complete: 0, improved: 0, sameIds: 0, swappedIds: 0, worse: 0 };
  function visit(selected, available) {
    if (selected.length < 4) {
      for (const id of available)
        visit(
          [...selected, id],
          available.filter((x) => x !== id)
        );
      return;
    }
    const { missing, repaired } = audit(selected);
    if (audit(repaired).missing.length) throw new Error('repair incomplete');
    const before = misses(selected),
      after = misses(repaired);
    const delta = before.length - after.length;
    if (!missing.length) tally.complete++;
    else if (delta > 0) tally.improved++;
    else if (delta < 0) tally.worse++;
    else if (before.every((id) => after.includes(id))) tally.sameIds++;
    else tally.swappedIds++;
  }
  visit([], Object.values(catalog).flat());
  return tally;
}
