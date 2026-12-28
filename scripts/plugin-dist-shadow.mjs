// Offline experiment only. Both the policy and the evidence come from the
// trusted replay harness. Never import or execute code from a measured tree.
const prefix = 'plugin-dist/river-review/';
const action = 'runners/github-action/dist/';
const digest = /^[0-9a-f]{40}$/;
const validId = (x) => typeof x === 'string' && digest.test(x) && x !== '0'.repeat(40);
const same = (a, b) => a?.sha === b?.sha && a?.mode === b?.mode;

function index(rows, reasons) {
  const tree = new Map();
  for (const [path, sha, mode] of rows) {
    if (
      !path ||
      path !== path.normalize('NFC') ||
      /[\\\x00-\x1f\x7f]/.test(path) ||
      path.split('/').some((x) => !x || x === '.' || x === '..') ||
      tree.has(path)
    )
      reasons.add('AMBIGUOUS_PATH');
    if (!validId(sha)) reasons.add('INCOMPLETE_EVIDENCE');
    if (!['100644', '100755'].includes(mode)) reasons.add('UNSUPPORTED_ENTRY');
    tree.set(path, { sha, mode });
  }
  return tree;
}

function sources(tree, roots, reasons) {
  const result = new Set();
  for (const root of roots) {
    let found = false;
    for (const path of tree.keys()) {
      if (path !== root && !path.startsWith(root + '/')) continue;
      if (
        path.split('/').some((x) => x === '.DS_Store' || x.endsWith('.bak')) ||
        /^runners\/github-action\/dist\/[^/]+\.map$/.test(path)
      )
        continue;
      if (result.has(path)) reasons.add('AMBIGUOUS_PATH');
      found = true;
      result.add(path);
    }
    if (!found) reasons.add('DISTRIBUTION_SET_CHANGED');
  }
  return result;
}

function inspect(tree, policy, reasons, base) {
  const inputs = sources(tree, policy.roots, reasons);
  const outputs = new Set([...tree.keys()].filter((p) => p.startsWith('plugin-dist/')));
  for (const path of inputs) {
    const src = tree.get(path),
      copy = tree.get(prefix + path);
    outputs.delete(prefix + path);
    if (!copy) reasons.add('DISTRIBUTION_SET_CHANGED');
    if (src.sha !== copy?.sha) reasons.add(base ? 'BASE_MISMATCH' : 'CONTENT_MISMATCH');
    if (src.mode !== copy?.mode) reasons.add('MODE_MISMATCH');
  }
  for (const path of policy.assets) {
    if (!outputs.delete(path)) reasons.add('UNVERIFIED_BUNDLE');
  }
  if (outputs.size) reasons.add('DISTRIBUTION_SET_CHANGED');
  return inputs;
}

function check(e, p, reasons) {
  if (p.enabled !== true) reasons.add('AUTONOMY_DISABLED');
  if (
    ![e.base, e.head, p.base, p.head].every(validId) ||
    e.base === e.head ||
    e.base !== p.base ||
    e.head !== p.head
  )
    reasons.add('REVISION_MISMATCH');
  // Narrower than the proposal: no exception for a diverged base.
  if (e.mergeBase !== e.base) reasons.add('BASE_AMBIGUOUS');
  if (e.complete !== true || e.files.length !== e.count || !e.count || e.count >= 3000)
    reasons.add('INCOMPLETE_EVIDENCE');
  const before = index(e.before, reasons),
    after = index(e.after, reasons);
  const changed = new Set(
    [...before.keys(), ...after.keys()].filter((x) => !same(before.get(x), after.get(x)))
  );
  const pending = new Set(changed);
  for (const { filename, status, patch } of e.files) {
    if (!pending.delete(filename) || patch !== true) reasons.add('INCOMPLETE_EVIDENCE');
    if (status === 'removed' || !after.has(filename)) reasons.add('DELETION');
    if (status !== 'modified' || !before.has(filename) || !after.has(filename))
      reasons.add('STATUS_UNSUPPORTED');
  }
  if (pending.size) reasons.add('INCOMPLETE_EVIDENCE');
  if (!p.roots.length || !p.generators.has(before.get('scripts/build-plugin-dist.mjs')?.sha))
    reasons.add('GENERATOR_CHANGED');
  const old = inspect(before, p, reasons, true),
    next = inspect(after, p, reasons, false);
  let touches = false;
  for (const path of changed) {
    if (old.has(path) !== next.has(path)) reasons.add('DISTRIBUTION_SET_CHANGED');
    if (path === 'scripts/build-plugin-dist.mjs') reasons.add('GENERATOR_CHANGED');
    if (p.controls.has(path)) reasons.add('POLICY_OR_SCOPE_CHANGED');
    if (p.assets.includes(path)) {
      touches = true;
      reasons.add('UNVERIFIED_BUNDLE');
      if (!before.has(path) || !after.has(path)) reasons.add('DISTRIBUTION_SET_CHANGED');
      continue;
    }
    if (path.startsWith(action) || path.startsWith(prefix + action))
      reasons.add('UNVERIFIED_UPSTREAM');
    if (path.startsWith(prefix)) {
      touches = true;
      const source = path.slice(prefix.length);
      if (!changed.has(source)) reasons.add('SOURCE_NOT_CHANGED');
      if (!old.has(source) || !next.has(source)) reasons.add('DISTRIBUTION_SET_CHANGED');
      continue;
    }
    const input = old.has(path) || next.has(path);
    if (input) touches = true;
    // Only exact paths classified by a trusted, revision-specific policy.
    if (!['field', 'hill'].includes(p.tiers.get(path)))
      reasons.add(input ? 'SOURCE_CLIFF' : 'EXISTING_CLIFF');
  }
  // Bind the reported list to an independently pinned policy, even when
  // only an upstream dependency changed and no output was regenerated.
  if (p.assets.length || [...old].some((x) => x.startsWith(action))) {
    const required = p.requiredInputs;
    if (
      !(required instanceof Set) ||
      p.inputsComplete !== true ||
      !Array.isArray(p.upstream) ||
      new Set(p.upstream).size !== p.upstream.length ||
      required.size !== p.upstream.length ||
      p.upstream.some((x) => !required.has(x)) ||
      !p.upstream.length ||
      p.upstream.some((x) => !before.has(x) || changed.has(x))
    )
      reasons.add('UNVERIFIED_UPSTREAM');
  }
  return touches ? 'VERIFIED_COPY' : 'EXISTING_RULES';
}

export function shadow(evidence, policy) {
  const reasons = new Set();
  let success;
  try {
    success = check(evidence, policy, reasons);
  } catch {
    reasons.add('INCOMPLETE_EVIDENCE');
  }
  return {
    candidateTier: reasons.size ? 'cliff' : 'hill',
    reasonCodes: reasons.size ? [...reasons].sort() : [success],
  };
}
