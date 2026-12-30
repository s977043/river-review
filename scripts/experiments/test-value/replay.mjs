// Host supplies exactly three comparable, verified, sanitized snapshots in order.
// No I/O, timer, persistent state, or access to QA decisions.
import { monitor } from './monitor.mjs';

export function replay(snapshots) {
  if (!Array.isArray(snapshots) || snapshots.length !== 3)
    throw new Error('expected three snapshots');
  let baseline = null;
  let previous = null;
  return Array.from(snapshots, (snapshot) => {
    try {
      if (!Array.isArray(snapshot?.tests) || snapshot.tests.length > 200)
        throw new Error('missing');
      const result = monitor(baseline, snapshot, null, previous);
      previous = result;
      baseline = snapshot;
      return result;
    } catch {
      return { unknown: 'snapshot' };
    }
  });
}
