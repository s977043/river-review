import { inspect } from './feedback.mjs';
import { compare, score } from './stopping.mjs';

function evaluate(rows) {
  const issues = inspect(rows);
  try {
    return { issues, complete: issues.length === 0, ...score(rows) };
  } catch (error) {
    if (!['four probes required', 'invalid pair', 'invalid probe'].includes(error.message))
      throw error;
    return { issues, complete: false, unmeasured: error.message };
  }
}
export function evaluatePair(original, pair) {
  const draft = evaluate(original);
  const A = evaluate(pair?.A),
    B = evaluate(pair?.B);
  if (A.unmeasured || B.unmeasured) return { draft, A, B, paired: false };
  const { gained, lost, missed } = compare(pair);
  return { draft, A, B, paired: true, gained, lost, missed };
}
