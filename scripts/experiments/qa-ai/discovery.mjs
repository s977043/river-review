// Calibration only. AI outputs are bounded JSON data, never executable code.
export const prompt =
  'No tools or files. Derive a finite state model and a useful invariant from this synthetic contract. A dispenser starts with two free tokens. h holds one free token, c consumes one held token permanently, r releases one held token back to free. Impossible operations do nothing. After every event it emits [free,held,used,ok] where used counts consumed tokens and ok is 1 for success, 0 otherwise. A separate final read returns free. A deterministic tester already checks final free. Choose exactly two distinct emitted column indices (0..3) to observe after every step to complement it. Return only JSON {"weights":[a,b,c],"constant":k,"observe":[i,j],"rows":[...]}. The nonzero integer weight vector defines a*free+b*held+c*used=k. Enumerate all reachable states once, initial first. Each row is [free,held,used,hNext,cNext,rNext] with zero-based next row indices.';
const events = 'hcr';
export const words = [''];
for (const word of words) if (word.length < 4) for (const event of events) words.push(word + event);

export const faults = [
  'hold',
  'consume',
  'release',
  'emptyOk',
  'busyOk',
  'used',
  'held',
  'swap',
  'stale',
  'read',
];
export function simulate(word, fault = null) {
  let free = 2,
    held = 0,
    used = 0;
  const trace = [];
  for (const e of word) {
    const previous = free;
    let ok = 0;
    if (e === 'h' && free > 0 && !(fault === 'hold' && free === 1)) {
      free--;
      held++;
      ok = 1;
    }
    if (e === 'c' && held > 0 && !(fault === 'consume' && used === 1)) {
      held--;
      used++;
      ok = 1;
    }
    if (e === 'r' && held > 0 && !(fault === 'release' && held === 2)) {
      held--;
      free++;
      ok = 1;
    }
    const row = [free, held, used, ok];
    if (fault === 'emptyOk' && e === 'c' && !ok) row[3] = 1;
    if (fault === 'busyOk' && e === 'h' && !ok) row[3] = 1;
    if (fault === 'used' && e === 'c' && ok) row[2]--;
    if (fault === 'held' && e === 'r' && ok) row[1]++;
    if (fault === 'swap' && e === 'c' && ok) {
      row[1]++;
      row[2]--;
    }
    if (fault === 'stale' && e === 'h' && ok) {
      row[0] = previous;
      row[1]--;
    }
    trace.push(row);
  }
  return { trace, final: fault === 'read' && used === 2 ? 1 : free };
}

// Independent token representation for deterministic reference checks.
export function reference(word) {
  const tokens = ['f', 'f'];
  const trace = [];
  for (const event of word) {
    const pos = tokens.indexOf(event === 'h' ? 'f' : 'h');
    if (pos >= 0) tokens[pos] = { h: 'h', c: 'u', r: 'f' }[event];
    trace.push([
      ...['f', 'h', 'u'].map((t) => tokens.filter((v) => v === t).length),
      Number(pos >= 0),
    ]);
  }
  return { trace, final: tokens.filter((t) => t === 'f').length };
}

function vector(v, length, max, min = 0) {
  return (
    Array.isArray(v) &&
    v.length === length &&
    v.every((x) => Number.isInteger(x) && x >= min && x <= max)
  );
}
export function validate(answer) {
  const { weights, constant, observe, rows } = answer;
  if (
    !vector(weights, 3, 100, -100) ||
    !weights.some(Boolean) ||
    !vector([constant], 1, 300, -300) ||
    !vector(observe, 2, 3) ||
    new Set(observe).size !== 2 ||
    !Array.isArray(rows) ||
    !rows.length ||
    rows.length > 27 ||
    !rows.every(
      (r) =>
        Array.isArray(r) &&
        r.length === 6 &&
        vector(r.slice(0, 3), 3, 2) &&
        vector(r.slice(3), 3, rows.length - 1)
    )
  )
    throw new Error('invalid model data');
}

export function predict(word, rows) {
  let state = 0;
  return [...word].map((e) => {
    const next = rows[state][3 + events.indexOf(e)];
    const output = [...rows[next].slice(0, 3), Number(state !== next)];
    state = next;
    return output;
  });
}

export function evaluate(answer) {
  validate(answer);
  const { weights, constant, observe, rows } = answer;
  const modes = ['final', 'invariant', 'selected', 'model', 'combined', 'full'];
  const result = Object.fromEntries(
    modes.map((key) => [key, { falsePositives: 0, witnesses: {} }])
  );
  let modelErrors = 0;
  for (const word of words) {
    const expected = reference(word);
    const predictions = predict(word, rows);
    if (predictions.some((r, i) => r.some((v, j) => v !== expected.trace[i][j]))) modelErrors++;
    for (const fault of [null, ...faults]) {
      const { trace, final } = simulate(word, fault);
      const mismatch = (rows, cols) => trace.some((r, i) => cols.some((j) => r[j] !== rows[i][j]));
      const base = final !== expected.final;
      const invariant = trace.some(
        (r) => weights.reduce((sum, w, i) => sum + w * r[i], 0) !== constant
      );
      const selected = mismatch(expected.trace, observe);
      const model = mismatch(predictions, observe);
      const flags = {
        final: base,
        invariant: base || invariant,
        selected: base || selected,
        model: base || model,
        combined: base || invariant || model,
        full: base || mismatch(expected.trace, [0, 1, 2, 3]),
      };
      if (!fault && flags.full) throw new Error('clean reference mismatch');
      for (const key of modes) {
        if (!flags[key]) continue;
        if (!fault) result[key].falsePositives++;
        else result[key].witnesses[fault] ??= word;
      }
    }
  }
  for (const row of Object.values(result)) {
    row.detected = row.falsePositives ? null : Object.keys(row.witnesses).length;
  }
  const states = new Set(rows.map((row) => row.slice(0, 3).join()));
  const validStates =
    rows.length === 6 &&
    states.size === 6 &&
    rows[0].slice(0, 3).join() === '2,0,0' &&
    rows.every(([f, h, u]) => f + h + u === 2);
  return { validStates, modelErrors, result };
}
