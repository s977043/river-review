// Pure JSON ID projection parsing and validation shared by source and bundled QA plan CLI.
const own = (value, key) => Object.hasOwn(value, key);

function onlyFields(value, allowed) {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).every((key) => allowed.includes(key))
  );
}

// Reject unknown fields rather than copying commands, prose or claimed provenance into a plan.
export function validProjection(input) {
  if (!onlyFields(input, ['acceptanceCriteria', 'findings'])) return false;
  if (!own(input, 'acceptanceCriteria') || !Array.isArray(input.acceptanceCriteria)) return false;
  if (
    !input.acceptanceCriteria.every(
      (ac) =>
        onlyFields(ac, ['id', 'required']) &&
        own(ac, 'id') &&
        typeof ac.id === 'string' &&
        (!own(ac, 'required') || typeof ac.required === 'boolean')
    )
  )
    return false;
  if (!own(input, 'findings')) return true;
  return (
    Array.isArray(input.findings) &&
    input.findings.every(
      (finding) =>
        onlyFields(finding, ['id', 'severity', 'criterionRefs']) &&
        own(finding, 'id') &&
        typeof finding.id === 'string' &&
        (!own(finding, 'severity') || typeof finding.severity === 'string') &&
        (!own(finding, 'criterionRefs') ||
          (Array.isArray(finding.criterionRefs) &&
            finding.criterionRefs.every((ref) => typeof ref === 'string')))
    )
  );
}

// Follow the duplicate-key rejection used in src/lib/plan-feedback-projection.mjs.
// Keep JSON.parse as the grammar authority; this pass preserves the information
// JSON.parse otherwise discards (including escaped-equivalent property names).
export function parseProjection(text) {
  const stack = [];
  let start = -1;
  let escaped = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (start >= 0) {
      if (escaped) {
        escaped = false;
        continue;
      }
      if (c === '\\') {
        escaped = true;
        continue;
      }
      if (c !== '"') continue;
      const token = JSON.parse(text.slice(start, i + 1));
      let next = i + 1;
      while (next < text.length && /\s/.test(text[next])) next++;
      const frame = stack[stack.length - 1];
      if (text[next] === ':' && frame?.type === 'object') {
        if (frame.keys.has(token)) throw new Error('duplicate JSON property');
        frame.keys.add(token);
      }
      start = -1;
    } else if (c === '"') start = i;
    else if (c === '{') stack.push({ type: 'object', keys: new Set() });
    else if (c === '[') stack.push({ type: 'array' });
    else if (c === '}' || c === ']') stack.pop();
    // The ID projection is shallow; reject malformed or deeply nested input early.
    if (stack.length > 64) throw new Error('input nesting too deep');
  }
  return JSON.parse(text);
}
