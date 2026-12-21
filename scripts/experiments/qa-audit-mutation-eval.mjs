// #2987 PR-1: mutation evaluation of the QA evidence auditor and completion judge ("Verify the
// Verifier"). Development-time self-evaluation only: nothing here ships in the plugin or runs in
// the River Review runtime (ADR-017 D1 forbids generating mutants in the product).
//
// Every run works on `git archive <rev>` extracted under one root temporary directory. The working
// tree is never written; uncommitted changes are therefore not evaluated. Usage and the meaning of
// each result class: scripts/experiments/qa-audit-mutation-eval.md.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { release, tmpdir } from 'node:os';
import {
  basename,
  dirname,
  isAbsolute,
  join,
  relative,
  resolve,
  sep as pathSeparator,
} from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT_PREFIX = 'qa-audit-mutation-';
const DEFAULT_MUTATIONS = fileURLToPath(new URL('./qa-audit-mutations.json', import.meta.url));
const TEST_FLAGS = ['--experimental-test-isolation=none', '--test', '--test-reporter=tap'];
const MIN_TIMEOUT_MS = 60_000;
const IPC_FLAKE = /Unable to deserialize cloned data/;
const ENV_ALLOW = ['PATH', 'LANG', 'LC_ALL', 'LC_CTYPE', 'TZ', 'USER', 'LOGNAME', 'SHELL'];
const ENV_DENY = /(_API_KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL)/i;

const HELP = `Usage: node scripts/experiments/qa-audit-mutation-eval.mjs --out <file> [options]

  --out <file>          result JSON (required; must be outside the repository)
  --rev <rev>           revision to evaluate (default: origin/main)
  --repo <dir>          repository (default: the git toplevel of the current directory)
  --mutations <file>    mutation table (default: scripts/experiments/qa-audit-mutations.json)
  --only <ids>          comma-separated mutation ids
  --timeout-factor <n>  per-run timeout = n x the measured baseline (default: 3)
  --no-full-recheck     do not re-run the whole suite for a surviving mutation
  -h, --help            show this help

Exit codes: 0 EVALUATED (also when a mutation survived), 3 INCONCLUSIVE, 2 usage or environment error.`;

export function parseArgs(argv) {
  const options = {
    out: null,
    rev: 'origin/main',
    repo: null,
    mutations: DEFAULT_MUTATIONS,
    only: null,
    timeoutFactor: 3,
    fullRecheck: true,
    help: false,
  };
  const value = (index) => {
    if (index + 1 >= argv.length) throw new Error(`${argv[index]} needs a value`);
    return argv[index + 1];
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '-h' || arg === '--help') options.help = true;
    else if (arg === '--no-full-recheck') options.fullRecheck = false;
    else if (arg === '--out') options.out = value(index++);
    else if (arg === '--rev') options.rev = value(index++);
    else if (arg === '--repo') options.repo = value(index++);
    else if (arg === '--mutations') options.mutations = value(index++);
    else if (arg === '--only') {
      options.only = value(index++).split(',').filter(Boolean);
      if (options.only.length === 0) throw new Error('--only needs at least one mutation id');
    } else if (arg === '--timeout-factor') {
      options.timeoutFactor = Number(value(index++));
      if (!(options.timeoutFactor >= 1)) throw new Error('--timeout-factor must be >= 1');
    } else throw new Error(`unknown argument: ${arg}`);
  }
  if (!options.help && !options.out) throw new Error('--out is required');
  return options;
}

const countOccurrences = (text, needle) => {
  if (needle === '') return 0;
  let count = 0;
  for (let at = text.indexOf(needle); at !== -1; at = text.indexOf(needle, at + needle.length)) {
    count += 1;
  }
  return count;
};

/**
 * Apply one mutation to a source text. The replacement happens only when `before` occurs exactly
 * once, so a mutation that silently misses (or hits twice) is reported instead of measured.
 *
 * @returns {{ status: 'APPLIED' | 'INVALID', occurrences: number, text?: string }}
 */
export function applyMutation(source, { before, after }) {
  const occurrences = countOccurrences(source, before);
  if (occurrences !== 1 || before === after) return { status: 'INVALID', occurrences };
  return { status: 'APPLIED', occurrences, text: source.replace(before, () => after) };
}

/** Failing and passing test names from TAP, as `ancestor > ... > name`. */
export function parseTap(text) {
  const stack = [];
  const failed = [];
  const passed = [];
  let skipped = 0;
  const unescape = (name) => name.replace(/\\(.)/g, '$1');
  for (const line of text.split('\n')) {
    const subtest = /^(\s*)# Subtest: (.*)$/.exec(line);
    if (subtest) {
      const depth = subtest[1].length / 4;
      stack.length = depth;
      stack[depth] = unescape(subtest[2]);
      continue;
    }
    const result = /^(\s*)(not ok|ok) \d+ - (.*?)(?: # (SKIP|TODO)\b.*)?$/.exec(line);
    if (!result) continue;
    const depth = result[1].length / 4;
    const name = [...stack.slice(0, depth), unescape(result[3])].join(' > ');
    if (result[4] === 'SKIP') skipped += 1;
    else if (result[2] === 'ok') passed.push(name);
    else failed.push(name);
  }
  const leaves = (names) => names.filter((name) => !names.some((n) => n.startsWith(`${name} > `)));
  return { failed: leaves(failed), passed, skipped };
}

function scrubbedEnv(root) {
  const env = {};
  for (const key of ENV_ALLOW) {
    if (process.env[key] !== undefined && !ENV_DENY.test(key)) env[key] = process.env[key];
  }
  for (const name of ['home', 'tmp', 'xdg-config', 'xdg-cache', 'xdg-data', 'xdg-state']) {
    mkdirSync(join(root, 'env', name), { recursive: true });
  }
  return {
    ...env,
    HOME: join(root, 'env', 'home'),
    TMPDIR: join(root, 'env', 'tmp'),
    XDG_CONFIG_HOME: join(root, 'env', 'xdg-config'),
    XDG_CACHE_HOME: join(root, 'env', 'xdg-cache'),
    XDG_DATA_HOME: join(root, 'env', 'xdg-data'),
    XDG_STATE_HOME: join(root, 'env', 'xdg-state'),
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_TERMINAL_PROMPT: '0',
    NO_COLOR: '1',
  };
}

let activeChild = null;

/** Run a child in its own process group; on timeout the whole group is killed. */
function runChild(command, args, { cwd, env, timeoutMs }) {
  return new Promise((resolvePromise) => {
    const started = Date.now();
    const child = spawn(command, args, {
      cwd,
      env,
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    activeChild = child;
    const out = [];
    const err = [];
    let timedOut = false;
    child.stdout.on('data', (chunk) => out.push(chunk));
    child.stderr.on('data', (chunk) => err.push(chunk));
    const timer = setTimeout(() => {
      timedOut = true;
      killGroup(child);
    }, timeoutMs);
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      activeChild = null;
      resolvePromise({
        code,
        signal,
        timedOut,
        durationMs: Date.now() - started,
        stdout: Buffer.concat(out).toString('utf8'),
        stderr: Buffer.concat(err).toString('utf8'),
      });
    });
  });
}

function killGroup(child) {
  try {
    process.kill(-child.pid, 'SIGKILL');
  } catch {
    // The group is already gone.
  }
}

function git(repo, args) {
  const result = spawnSync('git', ['-C', repo, ...args], { encoding: 'utf8' });
  if (result.status !== 0) throw new Error(`git ${args.join(' ')} failed: ${result.stderr.trim()}`);
  return result.stdout.trim();
}

const sha256 = (data) => createHash('sha256').update(data).digest('hex');
const isInside = (child, parent) => {
  const rel = relative(parent, child);
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
};

// node_modules is linked entry by entry. A workspace link (`@river-review/*` -> `../../runners/*`)
// is recreated with its relative target, so a bare `@river-review/` import resolves into the
// extracted (mutated) tree instead of the repository's unmutated copy.
// ncc includes real paths in module ids. Materialize only the converter's npm
// dependencies in each archive, including their nested node_modules.
const BUNDLE_DEPS = new Set([
  '@vercel/ncc',
  'ajv',
  'ajv-formats',
  'fast-deep-equal',
  'fast-uri',
  'json-schema-traverse',
  'require-from-string',
  'minimatch',
  '@isaacs/nonrecursive-glob-match',
  'balanced-match',
  'brace-expansion',
  'concat-map',
]);

function linkNodeModules(repoNodeModules, dest) {
  const repo = dirname(repoNodeModules);
  const rebound = [];
  const linkDir = (from, to) => {
    mkdirSync(to, { recursive: true });
    for (const entry of readdirSync(from, { withFileTypes: true })) {
      const source = join(from, entry.name);
      const target = join(to, entry.name);
      if (entry.name.startsWith('@') && entry.isDirectory()) {
        linkDir(source, target);
        continue;
      }
      const packageName = relative(repoNodeModules, source).split(pathSeparator).join('/');
      if (entry.isDirectory() && BUNDLE_DEPS.has(packageName)) {
        cpSync(source, target, {
          recursive: true,
          verbatimSymlinks: true,
          errorOnExist: true,
          force: false,
        });
        continue;
      }
      if (entry.isSymbolicLink()) {
        const link = readlinkSync(source);
        const resolved = resolve(from, link);
        if (!isAbsolute(link) && isInside(resolved, repo) && !isInside(resolved, repoNodeModules)) {
          symlinkSync(link, target);
          rebound.push(relative(repoNodeModules, source));
          continue;
        }
      }
      symlinkSync(source, target);
    }
  };
  linkDir(repoNodeModules, join(dest, 'node_modules'));
  return rebound;
}

function extract(archive, dest, repoNodeModules) {
  mkdirSync(dest, { recursive: true });
  const tar = spawnSync('tar', ['-x', '-f', archive, '-C', dest], { encoding: 'utf8' });
  if (tar.status !== 0) throw new Error(`tar failed: ${tar.stderr.trim()}`);
  return existsSync(repoNodeModules) ? linkNodeModules(repoNodeModules, dest) : [];
}

function selectTests(tree, selection) {
  const dir = join(tree, selection.dir);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith(selection.suffix))
    .filter((name) => {
      const text = readFileSync(join(dir, name), 'utf8');
      return selection.patterns.some((pattern) => text.includes(pattern));
    })
    .sort()
    .map((name) => `${selection.dir}/${name}`);
}

/** The `@river-review/<name>` packages that code in the tree imports by bare specifier. */
function bareSelfImports(tree) {
  const names = new Set();
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(mjs|js|cjs)$/.test(entry.name)) {
        for (const match of readFileSync(full, 'utf8').matchAll(
          /from\s+['"](@river-review\/[^/'"]+)/g
        )) {
          names.add(match[1]);
        }
      }
    }
  };
  for (const top of ['src', 'tests', 'runners', 'scripts']) {
    if (existsSync(join(tree, top))) walk(join(tree, top));
  }
  return [...names].sort();
}

function lockfileDrift(tree, repo) {
  const revLock = join(tree, 'package-lock.json');
  const hidden = join(repo, 'node_modules', '.package-lock.json');
  if (!existsSync(revLock) || !existsSync(hidden)) {
    return { compared: false, reason: 'lockfile or node_modules/.package-lock.json missing' };
  }
  const want = JSON.parse(readFileSync(revLock, 'utf8')).packages ?? {};
  const have = JSON.parse(readFileSync(hidden, 'utf8')).packages ?? {};
  const mismatched = Object.keys(want).filter(
    (key) =>
      key !== '' &&
      have[key] !== undefined &&
      (have[key].version !== want[key].version || have[key].integrity !== want[key].integrity)
  );
  const missing = Object.keys(want).filter(
    (key) => key !== '' && have[key] === undefined && !want[key].optional && !want[key].dev
  );
  return {
    compared: true,
    lockfileSha256: sha256(readFileSync(revLock)),
    installedLockSha256: sha256(readFileSync(hidden)),
    mismatched: mismatched.length,
    missingProduction: missing.length,
  };
}

async function runTests(tree, files, { env, timeoutMs }) {
  let run = await runChild(process.execPath, [...TEST_FLAGS, ...files], {
    cwd: tree,
    env,
    timeoutMs,
  });
  let ipcRetried = false;
  if (!run.timedOut && run.code !== 0 && IPC_FLAKE.test(run.stdout + run.stderr)) {
    ipcRetried = true;
    run = await runChild(process.execPath, [...TEST_FLAGS, ...files], {
      cwd: tree,
      env,
      timeoutMs,
    });
  }
  return { ...run, ...parseTap(run.stdout), ipcRetried };
}

// The witness probe runs inside an extracted tree and imports that tree's modules, so the same
// input is judged by the unmutated and by the mutated code.
const PROBE_SOURCE = `import { linkSync, mkdtempSync, cpSync, readFileSync, renameSync, symlinkSync } from 'fs';
import { join } from 'path';
import { auditQaEvidence, evaluateQaEvidence } from '__TREE__/src/lib/qa-evidence.mjs';
import { QA_COMPLETION_OUTCOMES, classifyQaAudit } from '__TREE__/src/lib/qa-completion.mjs';

const witnesses = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const fixtures = new URL('__TREE__/tests/fixtures/qa-evidence/');
const readJson = (url) => JSON.parse(readFileSync(url, 'utf8'));
const base = readJson(new URL('base.json', fixtures));
function applyPatch(target, ops = []) {
  for (const { op, path, value } of ops) {
    const segments = path.slice(1).split('/');
    const key = segments.pop();
    const parent = segments.reduce((node, segment) => node[segment], target);
    if (op === 'set') parent[key] = structuredClone(value);
    else if (Array.isArray(parent)) parent.splice(Number(key), 1);
    else delete parent[key];
  }
  return target;
}
function summarize(audit) {
  let completion;
  try {
    const { outcome } = classifyQaAudit(audit);
    completion = { outcome, state: QA_COMPLETION_OUTCOMES[outcome] };
  } catch (error) {
    completion = { error: error.message };
  }
  return {
    accepted: audit.accepted,
    rejectReasons: audit.rejectReasons,
    globalReasonCodes: audit.globalReasonCodes,
    criteria: audit.criteria.map((c) => ({ acId: c.acId, verified: c.verified, reasonCodes: c.reasonCodes })),
    projection: audit.projection,
    artifacts: audit.artifacts.map((a) => ({ id: a.id, state: a.state })),
    completion,
  };
}
const results = {};
for (const [id, witness] of Object.entries(witnesses)) {
  const fixture = witness.case ? readJson(new URL(witness.case, fixtures)) : {};
  const evidence = applyPatch(applyPatch(structuredClone(base.evidence), fixture.evidencePatch), witness.evidencePatch);
  const context = applyPatch(applyPatch(structuredClone(base.context), fixture.contextPatch), witness.contextPatch);
  const dir = mkdtempSync(join(process.env.TMPDIR, 'witness-'));
  cpSync(new URL('repo', fixtures), join(dir, 'repo'), { recursive: true });
  cpSync(new URL('host-artifacts', fixtures), join(dir, 'host-artifacts'), { recursive: true });
  const logs = join(dir, 'repo', 'logs');
  let onBeforeOpen;
  if (witness.fs === 'hardlink-log-pass') linkSync(join(logs, 'pass.txt'), join(logs, 'pass-link.txt'));
  if (witness.fs === 'symlink-log-pass') {
    renameSync(join(logs, 'pass.txt'), join(logs, 'pass.real'));
    symlinkSync('pass.real', join(logs, 'pass.txt'));
  }
  if (witness.fs === 'swap-logs-before-open') {
    let swapped = false;
    onBeforeOpen = ({ path }) => {
      if (swapped || !path.startsWith('logs/')) return;
      swapped = true;
      renameSync(logs, join(dir, 'repo', 'logs-real'));
      symlinkSync('logs-real', logs);
    };
  }
  const roots = { repository: join(dir, 'repo'), artifacts: join(dir, 'host-artifacts') };
  const input = { evidence: JSON.stringify(evidence), population: context.population, observed: context.observed, roots };
  results[id] = {};
  for (const path of witness.paths) {
    const audit =
      path === 'injected'
        ? await evaluateQaEvidence({ ...input, independence: context.independence, trustedSourceIds: context.trustedSourceIds, ...(context.limits ? { limits: context.limits } : {}), ...(onBeforeOpen ? { onBeforeOpen } : {}) })
        : await auditQaEvidence(input);
    results[id][path] = summarize(audit);
  }
}
process.stdout.write(JSON.stringify(results));
`;

async function runProbe(tree, witnesses, { env, timeoutMs }) {
  const ids = Object.keys(witnesses);
  if (ids.length === 0) return {};
  // Written next to the tree, not into it, so the tests and the full-suite recheck see the
  // extracted archive unchanged.
  const probe = `${tree}-witness-probe.mjs`;
  const input = `${tree}-witness-input.json`;
  writeFileSync(probe, PROBE_SOURCE.replaceAll('__TREE__', pathToFileURL(tree).href));
  writeFileSync(input, JSON.stringify(witnesses));
  const run = await runChild(process.execPath, [probe, input], { cwd: tree, env, timeoutMs });
  rmSync(probe, { force: true });
  rmSync(input, { force: true });
  if (run.code !== 0)
    return { error: (run.stderr || run.stdout).trim().split('\n').slice(-3).join(' ') };
  return JSON.parse(run.stdout);
}

/**
 * What a mutation changed on one path, first match wins: verdict-flip, acceptance-change,
 * outcome-changed, reason-code-only, other-detail, none. Every class after verdict-flip leaves the
 * verified ACs, the verified count and the completion state unchanged.
 */
export function classifyEffect(before, after) {
  if (!before || !after) return 'unmeasured';
  const verdict = (s) =>
    JSON.stringify({
      // Only the verified ACs: criteria that appear unverified (a rejection lifted) change no verdict.
      verified: s.criteria.filter((c) => c.verified).map((c) => c.acId),
      // A projection that appears or disappears with 0 verified is an outcome change, not a verdict.
      projected: s.projection?.verified ?? 0,
      state: s.completion.state ?? s.completion.error,
    });
  const outcome = (s) =>
    JSON.stringify({ outcome: s.completion.outcome ?? null, projection: s.projection ?? null });
  const withoutReasons = (s) =>
    JSON.stringify({
      ...s,
      rejectReasons: null,
      globalReasonCodes: null,
      criteria: s.criteria.map(({ acId, verified }) => ({ acId, verified })),
    });
  if (verdict(before) !== verdict(after)) return 'verdict-flip';
  if (before.accepted !== after.accepted) return 'acceptance-change';
  if (outcome(before) !== outcome(after)) return 'outcome-changed';
  if (JSON.stringify(before) === JSON.stringify(after)) return 'none';
  return withoutReasons(before) === withoutReasons(after) ? 'reason-code-only' : 'other-detail';
}

function nodeCheck(file, env) {
  const result = spawnSync(process.execPath, ['--check', file], { env, encoding: 'utf8' });
  return result.status === 0 ? null : result.stderr.trim().split('\n').slice(0, 3).join(' ');
}

function pathNodeVersion(env) {
  const result = spawnSync('node', ['--version'], { env, encoding: 'utf8' });
  return result.status === 0 ? result.stdout.trim() : null;
}

const major = (version) => (version ? Number(/^v(\d+)/.exec(version)?.[1]) : null);

export async function evaluate(options) {
  const repo = realpathSync(options.repo ?? git(process.cwd(), ['rev-parse', '--show-toplevel']));
  const outPath = resolve(options.out);
  const outDir = dirname(outPath);
  const outReal = existsSync(outDir) ? join(realpathSync(outDir), basename(outPath)) : outPath;
  if (isInside(outReal, repo)) throw new Error('--out must be outside the repository');
  const table = JSON.parse(readFileSync(options.mutations, 'utf8'));
  const unknown = (options.only ?? []).filter(
    (id) => !table.mutations.some((mutation) => mutation.id === id)
  );
  if (unknown.length > 0)
    throw new Error(`--only names unknown mutation ids: ${unknown.join(', ')}`);
  const mutations = options.only
    ? table.mutations.filter((mutation) => options.only.includes(mutation.id))
    : table.mutations;
  const rev = git(repo, ['rev-parse', '--verify', `${options.rev}^{commit}`]);
  let originMain = null;
  try {
    originMain = git(repo, ['rev-parse', '--verify', 'origin/main^{commit}']);
  } catch {
    originMain = null;
  }

  const tmpBase = realpathSync(tmpdir());
  const root = mkdtempSync(join(tmpBase, ROOT_PREFIX));
  const cleanup = () => {
    if (activeChild) killGroup(activeChild);
    if (basename(root).startsWith(ROOT_PREFIX) && dirname(root) === tmpBase) {
      rmSync(root, { recursive: true, force: true });
    }
  };
  const onSignal = (signal) => {
    cleanup();
    process.exit(signal === 'SIGINT' ? 130 : 143);
  };
  process.once('SIGINT', onSignal);
  process.once('SIGTERM', onSignal);

  const result = {
    kind: 'qa-audit-mutation-eval/v1',
    verdict: null,
    inconclusiveReasons: [],
    rev,
    revIsOriginMain: originMain === rev,
    mutationTableRev: table.rev,
    mutationTableSha256: sha256(readFileSync(options.mutations)),
    environment: {
      platform: process.platform,
      osRelease: release(),
      node: process.version,
      pathNode: null,
      artifactReadSupported: process.platform === 'darwin' && Number.parseInt(release(), 10) >= 20,
    },
    checks: {},
    testFiles: [],
    baseline: null,
    fullBaseline: null,
    mutations: [],
  };
  try {
    const env = scrubbedEnv(root);
    result.environment.pathNode = pathNodeVersion(env);
    if (major(process.version) !== 22 || major(result.environment.pathNode) !== 22) {
      result.inconclusiveReasons.push('node-version: process and PATH node must both be v22');
    }
    const archive = join(root, 'archive.tar');
    git(repo, ['archive', '--format=tar', '-o', archive, rev]);
    const repoNodeModules = join(repo, 'node_modules');
    const baseTree = join(root, 'baseline');
    const rebound = extract(archive, baseTree, repoNodeModules);
    const insideGit = spawnSync('git', ['-C', baseTree, 'rev-parse', '--is-inside-work-tree'], {
      env,
      encoding: 'utf8',
    });
    result.checks.extractedOutsideGit = insideGit.status !== 0;
    const imported = bareSelfImports(baseTree);
    const unbound = imported.filter((name) => !rebound.includes(name));
    result.checks.bareSelfImports = { imported, reboundWorkspaceLinks: rebound, unbound };
    result.checks.lockfile = lockfileDrift(baseTree, repo);
    if (!result.checks.extractedOutsideGit) {
      result.inconclusiveReasons.push('extracted tree is inside a git work tree');
    }
    if (unbound.length > 0) {
      result.inconclusiveReasons.push(
        `bare imports resolve outside the extracted tree: ${unbound.join(', ')}`
      );
    }

    result.testFiles = selectTests(baseTree, table.testSelection);
    const witnesses = Object.fromEntries(
      mutations.filter((m) => m.witness).map((m) => [m.id, m.witness])
    );
    const baseline = await runTests(baseTree, result.testFiles, { env, timeoutMs: 30 * 60_000 });
    result.baseline = {
      code: baseline.code,
      durationMs: baseline.durationMs,
      passed: baseline.passed.length,
      failed: baseline.failed,
      skipped: baseline.skipped,
      ipcRetried: baseline.ipcRetried,
    };
    if (result.testFiles.length === 0 || baseline.code !== 0 || baseline.failed.length > 0) {
      result.inconclusiveReasons.push('baseline: the selected tests do not all pass unmutated');
    }
    const baseWitness = await runProbe(baseTree, witnesses, { env, timeoutMs: 120_000 });
    if (baseWitness.error)
      result.inconclusiveReasons.push(`baseline witness probe failed: ${baseWitness.error}`);
    rmSync(baseTree, { recursive: true, force: true });
    if (result.inconclusiveReasons.length > 0) {
      result.verdict = 'INCONCLUSIVE';
      return result;
    }

    const timeoutMs = Math.max(MIN_TIMEOUT_MS, baseline.durationMs * options.timeoutFactor);
    const basePassed = new Set(baseline.passed);
    const tautology = (table.tautologyTests ?? []).map((source) => new RegExp(source));
    let fullBaseline = null;

    for (const mutation of mutations) {
      const tree = join(root, `m-${mutation.id}`);
      extract(archive, tree, repoNodeModules);
      const entry = { id: mutation.id, file: mutation.file, threat: mutation.threat };
      const target = join(tree, mutation.file);
      const applied = existsSync(target)
        ? applyMutation(readFileSync(target, 'utf8'), mutation)
        : { status: 'INVALID', occurrences: 0 };
      entry.occurrences = applied.occurrences;
      if (applied.status === 'INVALID') {
        entry.result = 'INVALID';
        entry.detail = `before occurs ${applied.occurrences} times`;
      } else {
        writeFileSync(target, applied.text);
        const syntax = nodeCheck(target, env);
        if (syntax) {
          entry.result = 'INVALID';
          entry.detail = `node --check failed: ${syntax}`;
        }
      }
      if (entry.result === 'INVALID') {
        result.mutations.push(entry);
        rmSync(tree, { recursive: true, force: true });
        continue;
      }

      if (mutation.witness) {
        const probe = await runProbe(
          tree,
          { [mutation.id]: mutation.witness },
          { env, timeoutMs: 120_000 }
        );
        entry.effect = {};
        for (const path of mutation.witness.paths) {
          entry.effect[path] = probe.error
            ? 'unmeasured'
            : classifyEffect(baseWitness[mutation.id]?.[path], probe[mutation.id]?.[path]);
        }
        entry.effectSource = probe.error ? `probe failed: ${probe.error}` : 'measured';
        entry.witness = {
          before: baseWitness[mutation.id],
          after: probe.error ? null : probe[mutation.id],
        };
      } else if (mutation.declaredEffect) {
        entry.effect = { production: mutation.declaredEffect.production };
        entry.effectSource = `declared: ${mutation.declaredEffect.rationale}`;
      }

      const run = await runTests(tree, result.testFiles, { env, timeoutMs });
      entry.durationMs = run.durationMs;
      entry.ipcRetried = run.ipcRetried;
      if (run.timedOut) entry.result = 'TIMEOUT';
      else if (run.code === 0 && run.failed.length === 0) entry.result = 'survived';
      else if (run.failed.length === 0 || run.failed.some((name) => !basePassed.has(name))) {
        entry.result = 'ERROR';
        entry.failedTests = run.failed;
        entry.detail = (run.stderr || '').trim().split('\n').slice(-3).join(' ');
      } else {
        // The whole selection again, not only the failing names: some tests rely on fixtures an
        // earlier test in the same describe created, so a run by name can pass vacuously.
        const rerun = await runTests(tree, result.testFiles, { env, timeoutMs });
        const confirmed = run.failed.every((name) => rerun.failed.includes(name));
        entry.failedTests = run.failed;
        if (!confirmed) entry.result = 'killed-unconfirmed';
        else if (run.failed.every((name) => tautology.some((pattern) => pattern.test(name)))) {
          entry.result = 'tautology';
        } else entry.result = 'killed';
      }

      if (entry.result === 'survived' && options.fullRecheck) {
        if (fullBaseline === null) {
          const fullTree = join(root, 'full-baseline');
          extract(archive, fullTree, repoNodeModules);
          const full = await runTests(fullTree, [], { env, timeoutMs: 60 * 60_000 });
          fullBaseline = { ...full, passedSet: new Set(full.passed) };
          result.fullBaseline = {
            code: full.code,
            durationMs: full.durationMs,
            passed: full.passed.length,
            failed: full.failed,
            skipped: full.skipped,
          };
          rmSync(fullTree, { recursive: true, force: true });
        }
        const full = await runTests(tree, [], {
          env,
          timeoutMs: Math.max(MIN_TIMEOUT_MS, fullBaseline.durationMs * options.timeoutFactor),
        });
        const newFailures = full.failed.filter((name) => fullBaseline.passedSet.has(name));
        entry.fullRecheck = {
          code: full.code,
          durationMs: full.durationMs,
          timedOut: full.timedOut,
          newFailures,
        };
        if (full.timedOut) entry.result = 'TIMEOUT';
        else if (newFailures.length > 0) {
          entry.result = 'killed';
          entry.failedTests = newFailures;
          entry.killedBy = 'full-suite';
        }
      }
      if (entry.result === 'survived') {
        const differs = Object.values(entry.effect ?? {}).some(
          (e) => e !== 'none' && e !== 'unmeasured'
        );
        if (differs) entry.result = 'survived-non-equivalent';
        else if (
          mutation.equivalence ||
          (entry.effect && Object.values(entry.effect).every((e) => e === 'none'))
        ) {
          entry.result = 'survived-equivalent-on-witness';
        } else entry.result = 'survived-unclassified';
        if (mutation.equivalence) entry.equivalence = mutation.equivalence;
      }
      result.mutations.push(entry);
      rmSync(tree, { recursive: true, force: true });
    }

    if (result.mutations.some((m) => m.result === 'INVALID')) {
      result.inconclusiveReasons.push('at least one mutation is INVALID');
    }
    result.verdict = result.inconclusiveReasons.length > 0 ? 'INCONCLUSIVE' : 'EVALUATED';
    return result;
  } finally {
    process.removeListener('SIGINT', onSignal);
    process.removeListener('SIGTERM', onSignal);
    cleanup();
    result.checks.rootRemoved = !existsSync(root);
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, `${JSON.stringify(result, null, 2)}\n`);
  }
}

export function summaryTable(result) {
  const lines = [
    '| id | result | effect | failed tests |',
    '| -- | ------ | ------ | ------------ |',
  ];
  for (const m of result.mutations) {
    const effect = Object.entries(m.effect ?? {})
      .map(([path, value]) => `${path}: ${value}`)
      .join(', ');
    lines.push(`| ${m.id} | ${m.result} | ${effect || '-'} | ${(m.failedTests ?? []).length} |`);
  }
  return lines.join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error.message}\n${HELP}\n`);
    process.exit(2);
  }
  if (options.help) {
    process.stdout.write(`${HELP}\n`);
  } else {
    try {
      const result = await evaluate(options);
      process.stdout.write(`verdict: ${result.verdict}\n${summaryTable(result)}\n`);
      if (result.inconclusiveReasons.length > 0) {
        process.stdout.write(`inconclusive: ${result.inconclusiveReasons.join('; ')}\n`);
      }
      process.exitCode = result.verdict === 'EVALUATED' ? 0 : 3;
    } catch (error) {
      process.stderr.write(`error: ${error.message}\n`);
      process.exitCode = 2;
    }
  }
}
