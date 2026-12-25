// Preparation only. No provider, gate, or approval side effects.
import { open, realpath, stat } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import Ajv from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { minimatch } from 'minimatch';
import { CWD_DEFAULTS, resolveAllArtifacts } from '../config/artifact-resolver.mjs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { detectDefaultBranch, findMergeBaseCandidate } from './git.mjs';
import { redactText, shouldExcludeForContext } from './secret-redactor.mjs';

function failure(code, message) {
  return Object.assign(new Error(message), { code });
}

// Keep source material out of logs, including errors from the filesystem and JSON parser.
async function readInput(file, id, { target, maxBytes, redaction }, isReplay = false) {
  try {
    const path = await realpath(file);
    for (const candidate of [file, path]) {
      if (
        candidate.split(/[\\/]/).includes('secrets') ||
        shouldExcludeForContext(relative(target, candidate), redaction)
      )
        throw new Error();
    }
    if (!(await stat(path)).isFile()) throw new Error();
    const handle = await open(path, 'r');
    try {
      const info = await handle.stat();
      if (!info.isFile() || info.size > maxBytes) throw new Error();
      const data = Buffer.alloc(info.size + 1);
      let n = 0;
      while (n < data.length) {
        const { bytesRead } = await handle.read(data, n, data.length - n, null);
        if (!bytesRead) break;
        n += bytesRead;
      }
      if (n !== info.size) throw new Error();
      const text = new TextDecoder('utf-8', { fatal: true }).decode(data.subarray(0, n));
      if ((id !== 'diff' && !text.trim()) || text.includes('\0')) throw new Error();
      return isReplay ? JSON.parse(text) : redactText(text, redaction).text;
    } finally {
      await handle.close();
    }
  } catch {
    throw failure('invalid-input', 'Invalid or unreadable verify input: ' + id);
  }
}

async function committedDiff({ target, maxBytes, redaction }) {
  try {
    const git = async (args) =>
      (await promisify(execFile)('git', args, { cwd: target, maxBuffer: Math.max(4096, maxBytes) }))
        .stdout;
    // Preserve nested remote names (release/main) and reject HEAD fallback.
    const remote = await git(['symbolic-ref', '-q', 'refs/remotes/origin/HEAD']).catch((error) => {
      if (error.code === 1) return '';
      throw error;
    });
    let mergeBase;
    if (remote) {
      mergeBase = (await git(['merge-base', 'HEAD', 'refs/remotes/origin/HEAD'])).trim();
    } else {
      const branch = await detectDefaultBranch(target);
      if (branch === 'HEAD') throw new Error();
      const candidate = await findMergeBaseCandidate(target, branch);
      if (!candidate.ref) throw new Error();
      mergeBase = candidate.mergeBase;
    }
    const diff = await git([
      'diff',
      '--no-ext-diff',
      '--no-textconv',
      '--no-color',
      mergeBase + '..HEAD',
      '--',
    ]);
    if (Buffer.byteLength(diff) > maxBytes) throw new Error();
    return redactText(diff, redaction).text;
  } catch {
    throw failure('diff-unavailable', 'Cannot resolve verify diff');
  }
}

let validate;
function replayIds(source, phase) {
  if (!validate) {
    const schema = JSON.parse(
      readFileSync(new URL('../../schemas/review-artifact.schema.json', import.meta.url), 'utf8')
    );
    validate = addFormats(new Ajv({ strict: false })).compile(schema);
  }
  const full = source && typeof source === 'object' && Object.hasOwn(source, 'plan');
  const artifact = full
    ? source
    : { version: '1', timestamp: new Date(0).toISOString(), phase, status: 'ok', plan: source };
  if (
    !validate(artifact) ||
    artifact.status !== 'ok' ||
    artifact.phase !== phase ||
    !Array.isArray(artifact.plan?.selectedSkills)
  ) {
    throw failure('invalid-plan', 'Invalid verify plan');
  }
  return artifact.plan.selectedSkills.map((s) => s.id);
}

function exclusion(skill, phase, artifacts, capabilities) {
  if (
    !skill.id.startsWith('plangate-verification-') &&
    !(Array.isArray(skill.outputKind) && skill.outputKind.includes('review-audit'))
  )
    return 'not-verify-skill';
  if (
    ![skill.phase ?? skill.trigger?.phase ?? skill.category].flat().includes(phase) ||
    (skill.trigger?.phase && ![skill.trigger.phase].flat().includes(phase))
  )
    return 'phase-mismatch';
  if (skill.dependencies?.some((dep) => !capabilities.includes(dep))) return 'missing-dependency';
  // Match canonical artifact names, even when --artifact points to arbitrary files.
  for (const patterns of [
    skill.applyTo,
    skill.path_patterns,
    skill.trigger?.files,
    skill.trigger?.applyTo,
    skill.trigger?.path_patterns,
  ]) {
    if (
      patterns?.length &&
      !Object.keys(artifacts).some((id) =>
        [patterns].flat().some((pattern) => minimatch(CWD_DEFAULTS[id], pattern))
      )
    )
      return 'missing-artifact';
  }
  return null;
}

function select(ids, skills, phase, artifacts, capabilities) {
  const registry = new Map(skills.map((skill) => [skill.id, skill]));
  if (registry.size !== skills.length || new Set(ids).size !== ids.length)
    throw failure('duplicate-id', 'duplicate skill in verify plan or registry');
  const selectedSkills = [],
    skippedSkills = [];
  for (const id of ids) {
    const skill = registry.get(id);
    if (!skill) throw failure('unknown-skill', 'unknown skill in verify plan');
    const reason = exclusion(skill, phase, artifacts, capabilities);
    if (reason) skippedSkills.push({ id, reasons: [reason] });
    else selectedSkills.push({ id, name: skill.name, phase });
  }
  if (!selectedSkills.length)
    throw Object.assign(failure('no-eligible-skill', 'No eligible verify skill'), {
      plan: { selectedSkills, skippedSkills },
    });
  return { selectedSkills, skippedSkills };
}

// skills: trusted, normalized registry. Replay supplies IDs only, never metadata or paths.
export async function prepareVerify({
  target = process.cwd(),
  skills,
  phase = 'upstream',
  capabilities = [],
  cliArtifacts = {},
  configArtifacts = {},
  configDir,
  planFile,
  maxBytes = 5 * 1024 * 1024,
  redaction = {},
}) {
  target = resolve(target);
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) throw new RangeError('Invalid maxBytes');
  for (const [id, value] of Object.entries({ ...configArtifacts, ...cliArtifacts })) {
    const file = Object.hasOwn(cliArtifacts, id) || typeof value === 'string' ? value : value?.path;
    if (!Object.hasOwn(CWD_DEFAULTS, id) || typeof file !== 'string' || !file.trim())
      throw failure('invalid-input', 'Invalid artifact: ' + id);
  }
  const options = { target, maxBytes, redaction };
  const resolved = await resolveAllArtifacts({
    cwd: target,
    configDir,
    cliArgs: cliArtifacts,
    configArtifacts,
  });
  const artifacts = {};
  for (const entry of Object.values(resolved)) {
    if (!entry.exists && entry.optional) continue;
    artifacts[entry.id] = await readInput(entry.path, entry.id, options);
  }
  if (!artifacts['review-self'] && !artifacts['review-external'])
    throw failure(
      'no-review-input',
      'rr-cli-verify: review-self / review-external のいずれも解決できませんでした'
    );
  artifacts.diff ??= await committedDiff(options);
  const ids =
    planFile == null
      ? skills.map((s) => s.id)
      : replayIds(await readInput(resolve(target, planFile), '--plan', options, true), phase);
  const plan = select(ids, skills, phase, artifacts, capabilities);
  return { phase, plan, artifacts: Object.freeze(artifacts) };
}

// Recheck the entire batch before handing any data to a future runner.
export function buildAuditInputs({ plan, phase, artifacts }, skills, capabilities = []) {
  const current = select(
    plan.selectedSkills.map((s) => s.id),
    skills,
    phase,
    artifacts,
    capabilities
  );
  if (current.skippedSkills.length)
    throw failure('changed-plan', 'Ineligible skill at verify dispatch');
  return current.selectedSkills.map(({ id }) => ({ id, artifacts }));
}
