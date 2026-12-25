import { audit, common, measure } from './axes.mjs';

const initial = ['held', 'reason', 'audit', 'sum'];
const { unchecked } = audit(initial);

export function prompt(hint) {
  return (
    common +
    ' Already checked: ' +
    initial.join(',') +
    '.' +
    (hint ? ' Unchecked: ' + unchecked.join(',') + '.' : '') +
    ' Return only a JSON array of two distinct additional IDs.'
  );
}

function extend(pair, baseline) {
  if (
    !Array.isArray(pair) ||
    pair.length !== 2 ||
    new Set(pair).size !== 2 ||
    ![...pair].every((id) => unchecked.includes(id))
  )
    return { pair, invalid: true };
  const result = measure([...initial, ...pair]);
  return {
    pair,
    ...result,
    gained: baseline.missed.filter((id) => !result.missed.includes(id)),
    lost: result.missed.filter((id) => !baseline.missed.includes(id)),
  };
}

export function report({ plain, hinted }) {
  const baseline = measure(initial);
  function score(rows) {
    if (!Array.isArray(rows) || rows.length !== 2) throw new Error('Expected two trials');
    return [...rows].map((pair) => extend(pair, baseline));
  }
  const pairs = unchecked.flatMap((id, i) => unchecked.slice(i + 1).map((other) => [id, other]));
  return {
    baseline,
    plain: score(plain),
    hinted: score(hinted),
    sweep: pairs.map((pair) => extend(pair, baseline)),
  };
}
