import path from 'node:path';
import { access, constants, lstat, writeFile } from 'node:fs/promises';
import { loadSkills } from '../../../runners/core/skill-loader.mjs';
import { loadConfig } from '../../config/loader.mjs';
import { prepareVerify, buildAuditInputs } from '../../lib/review-verify.mjs';
import { executeAudit } from '../../lib/review-verify-execution.mjs';
import { callChatCompletion } from '../../lib/llm-pipeline.mjs';
import { isOfflineMode } from '../../lib/utils.mjs';
import { resolvePullRequestLabels } from '../../lib/pr-context.mjs';
import { shouldSkipByLabel } from '../../lib/local-runner.mjs';
import { resolveRedactOptions, shouldExcludeForContext } from '../../lib/secret-redactor.mjs';
import { parseUnifiedDiff } from '../../lib/diff-processor.mjs';
import { formatReviewPlanSummaryMarkdown } from '../../lib/review-plan-summary.mjs';

async function audit(parsed, artifact) {
  const target = path.resolve(parsed.target);
  const config = await loadConfig(target);
  if (
    shouldSkipByLabel(await resolvePullRequestLabels(), config.exclude?.prLabelsToIgnore ?? [])
      .shouldSkip
  ) {
    artifact.status = 'skipped-by-label';
    return;
  }
  if (parsed.planOnly || (!parsed.planFile && parsed.plannerMode && parsed.plannerMode !== 'off'))
    throw new Error();
  const registry = await loadSkills();
  const skills = registry.map((s) => s.metadata);
  const redaction = {
    ...resolveRedactOptions(config),
    allowlist: [],
    extraDenyGlobs: ['**/secrets/**', ...(config.exclude?.files ?? [])],
  };
  const prepared = await prepareVerify({
    target,
    redaction,
    skills,
    phase: artifact.phase,
    cliArtifacts: parsed.cliArtifacts,
    configArtifacts: config.artifacts ?? {},
    planFile: parsed.planFile,
  });
  // A partial diff would invalidate the source line references. Refuse excluded paths.
  const diff = prepared.artifacts.diff;
  const { files } = parseUnifiedDiff(diff);
  // Rename-only, mode and binary changes have no hunk. Check Git headers
  // independently and reject ambiguous paths if the parser cannot verify them.
  for (const section of diff.split(/^(?=diff )/m)) {
    if (!section.startsWith('diff ')) continue;
    const header = section.split('\n', 1)[0].replace(/\r$/, '');
    const paths = header.startsWith('diff --git a/')
      ? header.slice('diff --git a/'.length).split(' b/')
      : [];
    if (paths.length === 2 && paths.every((name) => name && !name.includes('"'))) {
      if (paths.some((name) => shouldExcludeForContext(name, redaction))) throw new Error();
    } else if (!parseUnifiedDiff(section).files.length) throw new Error();
  }
  if (
    files.some((f) =>
      [f.oldPath, f.newPath].some(
        (name) => name && name !== '/dev/null' && shouldExcludeForContext(name, redaction)
      )
    )
  )
    throw new Error();
  const allowed = new Set([
    'review-self',
    'review-external',
    'diff',
    'plan',
    'test-cases',
    ...Object.keys(parsed.cliArtifacts ?? {}),
  ]);
  prepared.artifacts = Object.freeze(
    Object.fromEntries(Object.entries(prepared.artifacts).filter(([id]) => allowed.has(id)))
  );
  artifact.plan = prepared.plan;
  const bodies = new Map(registry.map((s) => [s.metadata.id, s.body]));
  const inputs = buildAuditInputs(prepared, skills).map((input) => ({
    ...input,
    body: bodies.get(input.id),
  }));
  const model =
    process.env.RIVER_OPENAI_MODEL || process.env.OPENAI_MODEL || config.model?.modelName;
  const apiKey = process.env.RIVER_OPENAI_API_KEY || process.env.OPENAI_API_KEY;
  if (
    !parsed.estimate &&
    !parsed.dryRun &&
    (!apiKey || isOfflineMode() || parsed.offline || config.model?.provider !== 'openai')
  ) {
    artifact.debug.reason = 'provider-unavailable';
    console.error('rr-cli-verify: provider-unavailable');
    return;
  }
  const result = await executeAudit({
    inputs,
    phase: artifact.phase,
    model,
    maxTokens: config.model?.maxTokens ?? 600,
    estimate: parsed.estimate,
    dryRun: parsed.dryRun,
    maxCost: parsed.maxCost,
    call: (request) => {
      if (!apiKey || isOfflineMode() || parsed.offline || config.model?.provider !== 'openai')
        throw new Error();
      return callChatCompletion({
        ...request,
        requireComplete: true,
        temperature: 0,
        apiKey,
        endpoint: process.env.RIVER_OPENAI_BASE_URL || 'https://api.openai.com/v1/chat/completions',
      });
    },
  });
  artifact.debug.verifyOutcome = result.outcome;
  artifact.debug.estimatedCost = result.cost;
  artifact.findings = result.findings;
  artifact.plan.skippedSkills.push(...result.skipped);
  if (result.error) {
    artifact.debug.reason = result.error;
    console.error('rr-cli-verify: ' + result.error);
  } else artifact.status = 'ok';
}

export async function runVerify(parsed, format) {
  const destination =
    parsed.outputFile && parsed.outputFile !== '-' && !parsed.noWrite ? parsed.outputFile : null;
  if (destination) {
    try {
      await access(path.dirname(destination), constants.W_OK);
      const exists = await lstat(destination).catch((e) => {
        if (e.code !== 'ENOENT') throw e;
        return null;
      });
      if (exists) throw new Error();
    } catch {
      console.error('rr-cli-verify: cannot create output file');
      return 1;
    }
  }
  const phase = parsed.phaseExplicit || process.env.RIVER_PHASE ? parsed.phase : 'upstream';
  const artifact = {
    version: '1',
    phase,
    status: 'error',
    findings: [],
    debug: { verifyOutcome: 'not-run' },
  };
  try {
    await audit(parsed, artifact);
  } catch (err) {
    const known = [
      'no-review-input',
      'no-eligible-skill',
      'invalid-input',
      'invalid-plan',
      'diff-unavailable',
      'unknown-skill',
      'duplicate-id',
    ];
    const reason = known.includes(err.code) ? err.code : 'preparation-failed';
    if (reason === 'no-eligible-skill') artifact.plan = err.plan;
    artifact.debug.reason = reason;
    console.error(reason === 'no-review-input' ? err.message : 'rr-cli-verify: ' + reason);
  }
  artifact.timestamp = new Date().toISOString();
  const output =
    format === 'markdown'
      ? formatReviewPlanSummaryMarkdown({ ...artifact, findings: [] }).replace(
          '# river review plan',
          '# river review verify'
        ) +
        artifact.findings
          .map(
            (f) =>
              '\n    [' +
              f.severity +
              '] ' +
              (f.evidence ?? []).join(' / ') +
              ' ' +
              f.message.replace(/\s+/g, ' ')
          )
          .join('') +
        '\n\nAudit outcome: ' +
        artifact.debug.verifyOutcome +
        '\nEstimated USD: ' +
        (artifact.debug.estimatedCost?.usd ?? 'unknown')
      : JSON.stringify(artifact, null, 2);
  if (destination) {
    try {
      await writeFile(parsed.outputFile, output + '\n', { flag: 'wx', mode: 0o600 });
    } catch {
      console.error('rr-cli-verify: cannot create output file');
      return 1;
    }
  } else process.stdout.write(output + '\n');
  return artifact.status === 'error' ? 1 : 0;
}
