// `river run` (default local review) subcommand handler.
//
// Extracted verbatim from src/cli.mjs main() as part of the CLI dispatch
// refactor (split main() into per-subcommand handlers). Behavior, messages,
// and exit codes are unchanged; only the enclosing function and the relative
// import depth (static and dynamic imports) differ from the original inline
// block. The shared render helpers live in src/cli/render.mjs.
import { createHash, randomBytes } from 'node:crypto';
import {
  closeSync,
  constants as fsConstants,
  fstatSync,
  fsyncSync,
  linkSync,
  lstatSync,
  openSync,
  readFileSync,
  readSync,
  renameSync,
  unlinkSync,
  writeSync,
} from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { ensureGitRepo, getHeadSha, listTrackedChanges } from '../../lib/git.mjs';
import { ConfigLoader } from '../../config/loader.mjs';
import { planLocalReview, qaEvidenceForReview, runLocalReview } from '../../lib/local-runner.mjs';
import { createRedactionPrimitives } from '../../lib/repo-context.mjs';
import {
  QA_EVIDENCE_LIMITS,
  auditQaEvidence,
  qaEvidenceSkillInput,
} from '../../lib/qa-evidence.mjs';
import { formatQaAuditSummary } from '../../lib/qa-audit-summary.mjs';
import { serializeQaArtifact } from '../../lib/qa-completion.mjs';
import { QA_ONLY_FLOW_ID } from '../../lib/qa-flows.mjs';
import { resolveCreateOnlyOutput } from './qa-output-path.mjs';
import { prepareQaCompletionEntry, reportQaCompletion } from './run-qa-completion.mjs';
import { SkillLoaderError, resolveSkillSet } from '../../../runners/core/skill-loader.mjs';
import CostEstimator from '../../core/cost-estimator.mjs';
import { resolveDepthToReviewMode } from '../../lib/review-plan-generator.mjs';
import { deriveRunGate } from '../../lib/run-gate.mjs';
import {
  formatComparisonScopeMarkdown,
  printPlan,
  printComments,
  printMarkdownReport,
  printDebugInfo,
  printExplain,
  formatJsonOutput,
  formatPlannerStatus,
  countChangedLines,
} from '../render.mjs';

/**
 * Warn when `--baseline` was given but the run returned before the comparison (#1936).
 *
 * The regression comparison lives at the very end of `runRunCommand`, so every
 * early return above it drops `--baseline` on the floor: `no-changes` and
 * `skipped-by-label` print their own one-liner and exit 0, and `--estimate`
 * prints a cost table and exits 0. In all three the person asked for a
 * comparison against a baseline and got a successful-looking run in which no
 * comparison happened — with `no-changes` the worst case, because "No changes
 * to review" reads as "compared, and nothing regressed".
 *
 * Advisory only: stderr, exit code untouched, and it fires ONLY when the flag
 * was actually passed — same shape as `warnWhenFingerprintMatchesNoFinding`
 * (src/cli/commands/feedback.mjs, #1823 残件2). Unlike the `evolve aggregate`
 * warning it does not test the file for existence: what went wrong here is that
 * the comparison never ran, which is true whether or not the baseline file is
 * there. A baseline that exists but was never read is exactly as silent.
 *
 * The `--max-cost` overrun is deliberately NOT covered: it exits 1 with its own
 * "Aborting." message, so nothing about it is silent.
 *
 * @param {Record<string, unknown>} parsed - parseArgs() result.
 * @param {string} reason - why the run ended before the comparison.
 */
function warnBaselineNotCompared(parsed, reason) {
  if (!parsed.baseline) return;
  console.warn(
    `Warning: --baseline "${parsed.baseline}" was not used: ${reason}, ` +
      'so no regression comparison ran.'
  );
}

/**
 * Emit the finished review result in the requested `--output` format.
 *
 * Extracted verbatim from `runRunCommand` (#1594 follow-up, step 1): the block
 * is the presentation stage of the run pipeline — it starts after the optional
 * `--baseline` comparison and ends before the gate exit-code resolution, and it
 * neither returns a value nor alters control flow. Both branches it owns key off
 * the same `parsed.output`, which is why the `--debug` dump travels with it: its
 * stream routing is the same inverted `!== 'text'` check as the format dispatch
 * (#1695), so splitting them would put one input's two consumers in two places.
 *
 * Kept module-local rather than moved to `src/cli/render.mjs` because the block
 * is `run`-specific glue (format dispatch + debug routing), not a reusable
 * renderer, and `src/cli/commands/evolve.mjs` already keeps its per-stage
 * functions (`runPromptCompare` / `runAggregate` / `runReplay`) module-local.
 *
 * @param {Record<string, unknown>} result - runLocalReview() result.
 * @param {Record<string, unknown>} parsed - parseArgs() result.
 * @returns {Promise<void>}
 */
async function renderRunResult(result, parsed) {
  if (parsed.output === 'json') {
    console.log(JSON.stringify(formatJsonOutput(result, parsed.phase), null, 2));
  } else if (parsed.output === 'markdown') {
    printMarkdownReport(result, parsed.phase);
  } else if (parsed.output === 'yaml') {
    const { formatYamlOutput } = await import('../../lib/output-formatters/yaml.mjs');
    const jsonOutput = formatJsonOutput(result, parsed.phase);
    const artifact = {
      phase: parsed.phase,
      timestamp: new Date().toISOString(),
      findings: jsonOutput.issues,
      plan: result.plan,
      // Propagate the canonical verdict so YAML matches JSON (#1170 F3).
      ...(jsonOutput.decision !== undefined ? { decision: jsonOutput.decision } : {}),
    };
    console.log(formatYamlOutput(artifact));
  } else if (parsed.output === 'html') {
    const { formatHtmlOutput } = await import('../../lib/output-formatters/html.mjs');
    const jsonOutput = formatJsonOutput(result, parsed.phase);
    const htmlResult = {
      findings: result.findings ?? [],
      plan: result.plan,
      timestamp: new Date().toISOString(),
      // Propagate the canonical verdict so HTML matches JSON (#1170 F3).
      ...(jsonOutput.decision !== undefined ? { decision: jsonOutput.decision } : {}),
      ...(result.llmNotExecuted === true ? { llmNotExecuted: true } : {}),
    };
    console.log(
      formatHtmlOutput(htmlResult, parsed.phase, {
        planFeedback: parsed.planFeedbackProjection,
      })
    );
  } else {
    printPlan(result.plan);
    printComments(result.comments);
  }

  if (parsed.debug) {
    // #1695: same inverted check as logRunHeader in runRunCommand. The previous
    // enumeration already covered every structured format, so this is
    // behavior-identical — it just removes the second place a newly added
    // --output value would silently fall through to stdout.
    if (parsed.output !== 'text') {
      console.error('\nDebug info (not included in output):');
      printDebugInfo(result, { log: console.error });
    } else {
      printDebugInfo(result);
    }
  }
}

/**
 * Persist the finished run and publish its digest to the CI job summary.
 *
 * Extracted verbatim from `runRunCommand` (#1594 follow-up, step 2): the two
 * blocks are adjacent, share the `isGithubActions` decision, and are both gated
 * on `result.status === 'ok'` — together they are the one durability stage of
 * the run pipeline (write the audit record, then surface it where a human is
 * forced to see it, Epic #1347 S3). Neither returns a value nor alters control
 * flow, and both are fail-soft: a failure warns on stderr and the review result
 * is still emitted.
 *
 * Kept module-local for the same reason as `renderRunResult` above: this is
 * `run`-specific glue over `src/lib/result-store.mjs` and
 * `src/lib/runs-digest.mjs`, not a reusable service, and
 * `src/cli/commands/evolve.mjs` already keeps its per-stage functions
 * module-local.
 *
 * @param {Record<string, unknown>} result - runLocalReview() result.
 * @param {Record<string, unknown>} parsed - parseArgs() result.
 * @param {string} targetPath - resolved repo target path.
 * @returns {Promise<void>}
 */
async function persistRunArtifacts(result, parsed, targetPath) {
  // Persist run to result store when --save is provided. Under GitHub
  // Actions the save is AUTOMATIC (Epic #1347 S3, adversarial design
  // review Blocker 1: an opt-in store never accumulates the audit trail),
  // and the digest is appended to the job summary as the forced display
  // point — supervision that requires someone to remember a command is
  // not supervision.
  // M1 (#1372 review): RIVER_AUTO_SAVE=false opts out of the CI auto-save
  // (documented in the contract doc; the write target is .river/runs/).
  const isGithubActions =
    process.env.GITHUB_ACTIONS === 'true' && process.env.RIVER_AUTO_SAVE !== 'false';
  if ((parsed.save || isGithubActions) && result.status === 'ok') {
    try {
      const { buildRunProvenance, buildRunRecord, saveRunRecord, resolveStoreDir } =
        await import('../../lib/result-store.mjs');
      const { decision: runDecision, gate: runGate } = deriveRunGate(result);
      const record = buildRunRecord(result, {
        phase: parsed.phase,
        gate: runGate,
        decision: runDecision,
        // #1715 (#1574 producer Slice 2): attach the 契約1 provenance so
        // `river evolve aggregate` can tie this evidence to a commit. Purely
        // observational — it raises no trust, see buildRunProvenance. `dirty`
        // travels with the sha because a local run normally reviews the working
        // tree, so the sha alone does not identify the reviewed code.
        provenance: buildRunProvenance({
          commitSha: result.commitSha,
          dirty: result.dirty,
        }),
      });
      // #2054 PR-4 (Epic #2011 AC6): pin what this run used — river-review
      // version, selected skill checksums, gate policy digest — as an
      // Execution Manifest on the persisted record. Additive: `attach` returns a
      // new object with one extra top-level key, and every other key keeps the
      // value and order it had (tests/cli-run-execution-manifest pins that
      // against a manifest-less record). The manifest carries no judgment:
      // gate / decision above are computed before it exists and never read it.
      // `river run` accepts no `--entry`, so `flow` stays `missing` here.
      //
      // Its own try: a producer failure must cost the MANIFEST, never the
      // record (#2111 review major 2 — nested inside the save's try it lost the
      // whole record). `attach(record, null)` returns the record itself, so the
      // fallback is exactly the pre-#2054 write.
      let manifest = null;
      try {
        const { produceExecutionManifest, runRecordArtifactView } =
          await import('../../lib/execution-manifest-producer.mjs');
        manifest = await produceExecutionManifest({
          artifact: runRecordArtifactView(result, record),
          runRecord: record,
        });
      } catch (err) {
        console.error(`Warning: execution manifest not attached: ${err.message}`);
      }
      const { attachExecutionManifest } = await import('../../lib/execution-manifest.mjs');
      const recordWithManifest = attachExecutionManifest(record, manifest);
      // Use targetPath (not result.repoRoot) so --save and runs list resolve the same storeDir
      const savedPath = await saveRunRecord(recordWithManifest, {
        storeDir: resolveStoreDir(targetPath),
      });
      console.error(`Run saved: ${record.runId} → ${savedPath}`);
    } catch (err) {
      console.error(`Warning: --save failed: ${err.message}`);
    }
  }

  // Forced display point (Epic #1347 S3): under GitHub Actions, append the
  // runs digest to the job summary. Fail-soft — the review result must
  // never break on digest generation.
  if (isGithubActions && process.env.GITHUB_STEP_SUMMARY && result.status === 'ok') {
    try {
      // C1 (#1372 review): the digest needs FULL records — the light
      // listRunRecords metadata has no gate/findings and silently produced
      // an empty digest here.
      const { loadAllRunRecords, resolveStoreDir } = await import('../../lib/result-store.mjs');
      const { buildRunsDigest, formatDigestMarkdown } = await import('../../lib/runs-digest.mjs');
      const records = await loadAllRunRecords(resolveStoreDir(targetPath));
      const digest = buildRunsDigest(records, { now: () => new Date() });
      const fs = await import('node:fs/promises');
      await fs.appendFile(process.env.GITHUB_STEP_SUMMARY, '\n' + formatDigestMarkdown(digest));
    } catch (err) {
      console.error(`Warning: job summary digest failed: ${err.message}`);
    }
  }
}

/**
 * Read the QA evidence file for `auditQaEvidence`.
 *
 * Reads at most one byte past the evidence limit, so an oversized file still reaches the
 * validator and is rejected there as `QA_EVIDENCE_TOO_LARGE` without being loaded whole. A
 * non-regular file is refused before any read, so a FIFO cannot block the run.
 *
 * @param {string} file
 * @returns {Buffer}
 */
function readQaEvidenceFile(file) {
  const fd = openSync(file, fsConstants.O_RDONLY | fsConstants.O_NONBLOCK);
  try {
    if (!fstatSync(fd).isFile()) throw new Error('not a regular file');
    const buffer = Buffer.alloc(QA_EVIDENCE_LIMITS.evidenceBytes + 1);
    let length = 0;
    while (length < buffer.length) {
      const bytesRead = readSync(fd, buffer, length, buffer.length - length, null);
      if (bytesRead === 0) break;
      length += bytesRead;
    }
    return buffer.subarray(0, length);
  } finally {
    closeSync(fd);
  }
}

// The redactor's default `entropyThreshold` (schemas/redaction-config.schema.json).
const DEFAULT_ENTROPY_THRESHOLD = 4.5;

/**
 * The redactor for QA evidence strings and task text, with the count the audit records. It is the
 * default redactor of the repo context the prompt receives (`createRedactionPrimitives`). The
 * config is read from the reviewed working tree, so no `security.redact` setting that would redact
 * less (`enabled: false`, `allowlist`, `categories.highEntropy: false`, a higher
 * `entropyThreshold`) is followed: the change under review could otherwise send its evidence
 * unredacted (contract §8.4). A lower `entropyThreshold` redacts more and is followed.
 *
 * @param {object | undefined} security - the loaded config's `security` section.
 * @returns {(text: string) => { text: string, count: number }}
 */
export function qaEvidenceRedactor(security) {
  const threshold = security?.redact?.entropyThreshold;
  const { maybeRedact, totalHits } = createRedactionPrimitives({
    redact: threshold < DEFAULT_ENTROPY_THRESHOLD ? { entropyThreshold: threshold } : {},
  });
  const hitCount = () => [...totalHits.values()].reduce((sum, count) => sum + count, 0);
  return (text) => {
    const before = hitCount();
    const redacted = maybeRedact(text);
    return { text: redacted, count: hitCount() - before };
  };
}

/**
 * Audit the QA evidence against what this run observed and write the result.
 *
 * Runs before `planLocalReview`, so a failed write stops the run before the review. The caller
 * turns an accepted result into the skill input that makes the `qaEvidence` context available
 * (ADR-017 rollout step 5); a rejected result leaves it unavailable. The repository root and
 * HEAD come from the same `ensureGitRepo` / `getHeadSha` calls `planLocalReview` makes. `dirty` and
 * `changedFiles` come from tracked files only (`listTrackedChanges`), per §5 condition 5; the
 * review's own `dirty` (`isWorkingTreeDirty`) is left as it is. The AC population and
 * independence stay at the production defaults inside `auditQaEvidence`: no population is
 * passed, so it is undetermined.
 *
 * The content is written whole to a temporary `wx` file and hard-linked to the output path, so
 * the path appears only complete and an existing path is never overwritten. The descriptor is
 * kept open, so `replaceQaAuditFile` can check that the path still names this file.
 *
 * @returns {Promise<{ audit: object, file: { fd: number, redact: Function } } | null>} null when
 *   the result could not be written
 */
async function writeQaEvidenceAudit(parsed, evidence, targetPath, outputPath) {
  const repoRoot = await ensureGitRepo(targetPath);
  const trackedChanges = await listTrackedChanges(repoRoot);
  const { config } = await new ConfigLoader().load(repoRoot);
  const redact = qaEvidenceRedactor(config.security);
  const result = await auditQaEvidence({
    evidence,
    redact,
    population: null,
    observed: {
      head: await getHeadSha(repoRoot),
      dirty: trackedChanges === null ? null : trackedChanges.length > 0,
      changedFiles: trackedChanges ?? [],
    },
    roots: {
      repository: repoRoot,
      ...(parsed.qaArtifactsDir !== null
        ? { artifacts: path.resolve(process.cwd(), parsed.qaArtifactsDir) }
        : {}),
    },
  });
  const stored = serializeQaArtifact(result);
  let fd;
  try {
    const temp = writeTempFile(outputPath, stored.content);
    try {
      // link, unlike rename, fails on an existing path, so the output is still never overwritten.
      linkSync(temp.path, outputPath);
    } catch (error) {
      closeSync(temp.fd);
      throw error;
    } finally {
      unlinkQuietly(temp.path);
    }
    fd = temp.fd;
  } catch (error) {
    console.error(`Error: cannot write --qa-audit-output: ${error.message}`);
    return null;
  }
  console.error(
    `QA evidence audit (${result.accepted ? 'accepted' : 'rejected'}) written: ${parsed.qaAuditOutput}`
  );
  printQaAuditSummary(result);
  return {
    audit: result,
    file: { fd, path: outputPath, redact, sha256: stored.sha256 },
  };
}

/**
 * Print the audit summary to stderr. The summary is informational only, so a failure to build it
 * prints one warning instead of the summary and never reaches the exit code or the audit file.
 */
export function printQaAuditSummary(audit, format = formatQaAuditSummary) {
  let lines;
  try {
    lines = format(audit);
  } catch (error) {
    console.error(`Warning: cannot summarize the QA evidence audit: ${error?.message ?? error}`);
    return;
  }
  for (const line of lines) console.error(line);
}

function unlinkQuietly(file) {
  try {
    unlinkSync(file);
  } catch {
    // Already gone, or not removable: the output path is decided either way.
  }
}

function writeAll(fd, text) {
  const buffer = Buffer.from(text, 'utf8');
  let offset = 0;
  while (offset < buffer.length) {
    const written = writeSync(fd, buffer, offset, buffer.length - offset, offset);
    if (!(written > 0)) throw new Error(`short write (${offset} of ${buffer.length} bytes)`);
    offset += written;
  }
}

/**
 * Write `text` whole to a new file (`wx`) next to `outputPath` and flush it, so the audit file
 * is only ever published complete. On failure the temporary file is removed.
 *
 * @returns {{ fd: number, path: string }}
 */
function writeTempFile(outputPath, text) {
  const file = path.join(
    path.dirname(outputPath),
    `.${path.basename(outputPath)}.${process.pid}.${randomBytes(6).toString('hex')}.tmp`
  );
  const fd = openSync(file, 'wx');
  try {
    writeAll(fd, text);
    fsyncSync(fd);
  } catch (error) {
    closeSync(fd);
    unlinkQuietly(file);
    throw error;
  }
  return { fd, path: file };
}

function redactStrings(value, redact) {
  if (typeof value === 'string') return redact(value).text;
  if (Array.isArray(value)) return value.map((item) => redactStrings(item, redact));
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, redactStrings(item, redact)])
    );
  }
  return value;
}

/**
 * The `skillFindings` entries of the audit result: the review's findings on the QA evidence
 * (ADR-017 D2), with every string redacted. `target` is the AC id of a `QA-EVIDENCE:<AC id>`
 * anchor, or null for `QA-EVIDENCE` (the evidence as a whole).
 */
export function qaSkillFindingsForAudit(findings, redact) {
  return (findings ?? []).map((finding) =>
    redactStrings(
      {
        target: String(finding.file ?? '').replace(/^QA-EVIDENCE:?/, '') || null,
        severity: finding.severity ?? null,
        confidence: finding.confidence ?? null,
        title: finding.title ?? null,
        message: finding.message ?? null,
        evidence: finding.evidence ?? null,
        suggestion: finding.suggestion ?? null,
      },
      redact
    )
  );
}

/**
 * True when every review unit finished its LLM call (Review Coverage, #2212). Every unit receives
 * the QA evidence, so a skipped, failed or timed-out unit (one `--reviewers` role is enough)
 * leaves the read incomplete, and `skillFindings: []` would not mean that the read found nothing.
 */
function qaSkillReadCompleted(result) {
  const coverage = result.reviewCoverage;
  return (
    result.status === 'ok' &&
    coverage?.expectedUnits > 0 &&
    coverage.completedUnits === coverage.expectedUnits
  );
}

/**
 * Replace the audit file with `content` (the `serializeQaArtifact` form of the new audit).
 *
 * The content is written whole to a temporary file and renamed over the audit file, so the
 * audit written before stays until the replacement is complete. The rename happens only while the
 * path still names the file `writeQaEvidenceAudit` created (same device and inode as the
 * descriptor it kept). The check is best effort: Node has no compare-and-rename, so a file swapped
 * in between the check and the rename is overwritten.
 *
 * @returns {boolean} false when the file could not be replaced
 */
export function replaceQaAuditFile(file, { content, sha256 }) {
  try {
    const temp = writeTempFile(file.path, content);
    try {
      const current = lstatSync(file.path, { bigint: true, throwIfNoEntry: false });
      const own = fstatSync(file.fd, { bigint: true });
      if (!current || current.dev !== own.dev || current.ino !== own.ino) {
        throw new Error('the file was replaced after the audit was written');
      }
      renameSync(temp.path, file.path);
    } catch (error) {
      closeSync(temp.fd);
      unlinkQuietly(temp.path);
      throw error;
    }
    closeSync(file.fd);
    file.fd = temp.fd;
    file.sha256 = sha256;
  } catch (error) {
    console.error(`Error: cannot write --qa-audit-output: ${error.message}`);
    return false;
  }
  return true;
}

/**
 * Replace the audit file with one that adds `skillFindings`. Called only when the review passed
 * the evidence to a skill and every LLM call completed, so an absent `skillFindings` means no
 * skill finished reading the evidence.
 *
 * @returns {object | null} the audit as the file now holds it, null when it could not be replaced
 */
function writeQaSkillFindings(parsed, file, audit, findings) {
  const content = { ...audit, skillFindings: qaSkillFindingsForAudit(findings, file.redact) };
  if (!replaceQaAuditFile(file, serializeQaArtifact(content))) return null;
  console.error(
    `QA evidence skill findings (${content.skillFindings.length}) written: ${parsed.qaAuditOutput}`
  );
  return content;
}

/**
 * True when the path still names the file `writeQaEvidenceAudit` created and its bytes hash to
 * `sha256`, so a file edited in place (same inode) is not taken as the stored audit.
 */
function qaAuditFileHolds(file, sha256) {
  let fd;
  try {
    fd = openSync(file.path, fsConstants.O_RDONLY | fsConstants.O_NOFOLLOW);
  } catch {
    return false;
  }
  try {
    const current = fstatSync(fd, { bigint: true });
    const own = fstatSync(file.fd, { bigint: true });
    if (current.dev !== own.dev || current.ino !== own.ino) return false;
    return createHash('sha256').update(readFileSync(fd)).digest('hex') === sha256;
  } finally {
    closeSync(fd);
  }
}

/**
 * The writer `prepareQaCompletionCapability` stores the final audit with. The file already holds
 * the final audit unless a later field was added without being written, so a file whose bytes
 * still hash to it is confirmed without a write; anything else goes through `replaceQaAuditFile`,
 * which refuses a path that no longer names the audit file.
 */
export function qaFinalAuditWriter(file) {
  return (stored) =>
    (stored.sha256 === file.sha256 && qaAuditFileHolds(file, stored.sha256)) ||
    replaceQaAuditFile(file, stored);
}

/**
 * Handle the default `run` command (local review against the git repo).
 *
 * @param {Record<string, unknown>} parsed - parseArgs() result.
 * @param {string} targetPath - resolved repo target path.
 * @returns {Promise<number>} process exit code.
 */
export async function runRunCommand(parsed, targetPath) {
  // The QA audit file's descriptor stays open from the audit to the QA completion, so every
  // replacement can check that the path still names it. `completion` is set only by a run with
  // a QA entry; the QA Flow runs once the audit is written, after the exit code is decided.
  const qa = { file: null, audit: null, completion: null };
  try {
    const code = await runRunCommandWithQa(parsed, targetPath, qa);
    if (qa.completion !== null && qa.file !== null) {
      await reportQaCompletion({
        parsed,
        targetPath,
        ...qa.completion,
        finalAudit: qa.audit,
        redact: qa.file.redact,
        write: qaFinalAuditWriter(qa.file),
      });
    }
    return code;
  } finally {
    if (qa.file !== null) closeSync(qa.file.fd);
  }
}

async function runRunCommandWithQa(parsed, targetPath, qa) {
  if (parsed.planFeedbackFile !== null) {
    try {
      const { loadPlanFeedbackProjection } = await import('../../lib/plan-feedback-projection.mjs');
      parsed.planFeedbackProjection = loadPlanFeedbackProjection({
        feedbackPath: parsed.planFeedbackFile,
        workDir: parsed.planFeedbackWorkdir,
        taskId: parsed.planFeedbackTask,
      });
    } catch (error) {
      console.error('Error: invalid source-matched plan feedback: ' + error.message);
      return 2;
    }
  }
  let qaEvidence = null;
  let qaAuditOutputPath = null;
  if (parsed.qaEvidenceFile !== null) {
    // Input and output problems stop the run here, before HEAD is observed or anything reviewed.
    try {
      qaEvidence = readQaEvidenceFile(parsed.qaEvidenceFile);
    } catch (error) {
      console.error(`Error: cannot read --qa-evidence: ${error.message}`);
      return 1;
    }
    try {
      qaAuditOutputPath = resolveCreateOnlyOutput(parsed.qaAuditOutput, parsed);
    } catch (error) {
      console.error(`Error: --qa-audit-output is refused: ${error.message}`);
      return 1;
    }
    if (parsed.entry !== null) {
      const entry = prepareQaCompletionEntry(parsed, qaAuditOutputPath);
      if (entry === null) return 1;
      qa.completion = { ...entry, changedFiles: null };
    }
  }
  // Resolve --skill-set to its skill ids up front so an unknown name fails
  // fast with a clear message before any review work begins.
  let skillIds = null;
  if (parsed.skillSet) {
    try {
      skillIds = await resolveSkillSet(parsed.skillSet);
    } catch (err) {
      if (err instanceof SkillLoaderError) {
        console.error(`Error: ${err.message}`);
        return 1;
      }
      throw err;
    }
  }

  const manualReviewMode = resolveDepthToReviewMode(parsed.depth);

  // Before planLocalReview (and so before its early returns), so the audit is written even when
  // there is nothing to review.
  let qaSkillInput = null;
  if (qaEvidence !== null) {
    const written = await writeQaEvidenceAudit(parsed, qaEvidence, targetPath, qaAuditOutputPath);
    if (written === null) return 1;
    qa.file = written.file;
    qa.audit = written.audit;
    qaSkillInput = qaEvidenceSkillInput(qa.audit);
  }
  // QA Only has no code review (ADR-017 D6): no skill is selected and nothing is reviewed. The
  // parse layer refused the flags that only a review reads.
  if (qa.completion?.document.id === QA_ONLY_FLOW_ID) {
    console.error(`Review skipped: ${parsed.entry} runs no code review (QA Only).`);
    return 0;
  }

  const context = await planLocalReview({
    cwd: targetPath,
    phase: parsed.phase,
    dryRun: parsed.dryRun,
    debug: parsed.debug,
    availableContexts: parsed.availableContexts,
    availableDependencies: parsed.availableDependencies,
    plannerMode: parsed.plannerMode,
    baseRef: parsed.base,
    skillIds,
    manualReviewMode,
    qaEvidence: qaSkillInput,
  });
  if (qa.completion !== null) qa.completion.changedFiles = context.changedFiles ?? [];

  const estimator = new CostEstimator(
    process.env.OPENAI_MODEL || process.env.RIVER_OPENAI_MODEL || undefined
  );
  const estimatedCost =
    context.status === 'ok'
      ? estimator.estimateFromDiff(context.diff, context.plan?.selected ?? [])
      : null;

  // #1695: any --output other than `text` makes stdout a machine-consumed
  // artifact (markdown comment body / JSON / YAML / a full HTML document), so
  // the human-facing run header must go to stderr. This is deliberately an
  // inverted check rather than an allow-list of structured formats: the
  // previous enumeration (`markdown || json || yaml`) silently leaked the
  // header onto stdout every time a new format was added — `html` shipped
  // that way and broke `--output html > report.html` at the DOCTYPE.
  const logRunHeader = parsed.output !== 'text' ? console.error : console.log;
  logRunHeader(`River Review (local)
Phase: ${parsed.phase}
Repo: ${context.repoRoot}
Base branch: ${context.defaultBranch}
Merge base: ${context.mergeBase}
Dry run: ${parsed.dryRun ? 'yes' : 'no'}
Debug: ${parsed.debug ? 'yes' : 'no'}
Planner: ${formatPlannerStatus(context.plan ?? {})}
Contexts: ${(context.availableContexts || []).join(', ') || 'none'}
Dependencies: ${
    context.availableDependencies
      ? context.availableDependencies.join(', ')
      : 'not specified (skip disabled)'
  }`);

  if (context.status === 'skipped-by-label') {
    const labels = context.matchedLabels?.length
      ? context.matchedLabels.join(', ')
      : '(not specified)';
    console.log(`Review skipped: PR labels matched exclude patterns (${labels}).`);
    warnBaselineNotCompared(parsed, 'the review was skipped by PR labels');
    return 0;
  }

  if (context.status === 'no-changes') {
    // Same inverted check as logRunHeader (#1695): only `text` keeps these on stdout.
    const logNoChanges = parsed.output !== 'text' ? console.error : console.log;
    logNoChanges(`No changes to review compared to ${context.defaultBranch}.`);
    logNoChanges(formatComparisonScopeMarkdown(context));
    await observeHandoff(context);
    warnBaselineNotCompared(
      parsed,
      `there are no changes to review against ${context.defaultBranch}`
    );
    return 0;
  }

  if (estimatedCost && parsed.maxCost !== null && estimatedCost.usd > parsed.maxCost) {
    console.log(estimator.formatCost(estimatedCost));
    console.error(
      `Estimated cost $${estimatedCost.usd.toFixed(4)} exceeds max-cost ${parsed.maxCost}. Aborting.`
    );
    return 1;
  }

  if (parsed.estimate) {
    warnBaselineNotCompared(parsed, '--estimate only estimates cost and never runs the review');
    if (!estimatedCost) {
      console.log('Cost estimation skipped (no changes or skipped by label).');
      return 0;
    }
    console.log('Cost Estimate:');
    console.log(estimator.formatCost(estimatedCost));
    console.log(`Files to review: ${context.changedFiles.length}`);
    console.log(
      `Lines changed (approx): ${countChangedLines(context.diff.filesForReview ?? context.diff.files)}`
    );
    return 0;
  }

  const result = await runLocalReview({
    cwd: targetPath,
    phase: parsed.phase,
    dryRun: parsed.dryRun,
    debug: parsed.debug,
    context,
    // #1975: redundant on this path, kept on purpose. `context` is always
    // passed here (built by the `planLocalReview` call above, which is the
    // call that actually applies `--context` / `--dependency`), and
    // `runLocalReview` reads these two top-level arguments ONLY when `context`
    // is absent — downstream it reads `context.availableContexts` /
    // `context.availableDependencies`. So these two lines are currently a
    // no-op. They stay as a safety net for the fallback path: dropping them
    // would silently disable `--context` / `--dependency` the day this call
    // stops passing `context`.
    availableContexts: parsed.availableContexts,
    availableDependencies: parsed.availableDependencies,
    plannerMode: parsed.plannerMode,
    reviewers: parsed.reviewers,
    baseRef: parsed.base,
    skillIds,
    manualReviewMode,
    // #1689: propagate --quiet so the reviewer-orchestration progress lines can
    // be silenced in CI. Previously parsed but never consumed.
    quiet: parsed.quiet,
  });

  // ADR-017 D2: the review's findings on the QA evidence go to the audit result, never to the
  // issues. Written only when a skill received the evidence and every LLM call of the review
  // completed, before any output.
  if (qa.file !== null && qaEvidenceForReview(context) !== undefined) {
    if (!qaSkillReadCompleted(result)) {
      console.error(
        'QA evidence skill findings not written: the LLM review did not complete for every reviewer'
      );
    } else {
      const replaced = writeQaSkillFindings(parsed, qa.file, qa.audit, result.qaEvidenceFindings);
      if (replaced === null) return 1;
      qa.audit = replaced;
    }
  }

  if (parsed.explain) {
    printExplain(result);
  }

  // CI auto-save can create untracked .river/runs files after a clean review.
  await observeHandoff(context, result);
  await persistRunArtifacts(result, parsed, targetPath);

  // Regression comparison when --baseline is provided
  if (parsed.baseline && result.status === 'ok') {
    try {
      const { diffReviews, formatRegressionSummary } = await import('../../lib/review-differ.mjs');
      const baselineRaw = await import('node:fs/promises').then((fs) =>
        fs.readFile(parsed.baseline, 'utf8')
      );
      const baselineFindings = JSON.parse(baselineRaw);
      const regSummary = formatBaselineRegression(
        result,
        baselineFindings,
        diffReviews,
        formatRegressionSummary
      );
      // #1706: the summary is a Markdown block printed BEFORE the structured
      // output, so on stdout it corrupts every machine-readable format —
      // `--output html --baseline > report.html` put text ahead of the
      // doctype, and json / yaml became unparseable. Same inverted check as
      // the run header (#1695/#1703): `text` keeps it on stdout, every other
      // format sends it to stderr where the run header already goes.
      // This is a deliberate behavior change for markdown / json / yaml.
      const logRegressionSummary = parsed.output !== 'text' ? console.error : console.log;
      logRegressionSummary(regSummary);
    } catch (err) {
      console.error(`Warning: --baseline comparison failed: ${err.message}`);
    }
  }

  await renderRunResult(result, parsed);

  // #1066 self-review: honor --fail-on / --warn-on / --advisory-only on
  // `river run` too. Previously these were parsed but silently ignored on
  // the run path (only `river review` gated), so agents that relied on the
  // exit code never actually gated. Opt-in: exit 0 unless a gate flag is set.
  if (parsed.failOn || parsed.warnOn || parsed.advisoryOnly || parsed.gate) {
    const { resolveGateExitCode } = await import('../../lib/gate-exit.mjs');
    return await resolveGateExitCode({
      failOn: parsed.failOn,
      warnOn: parsed.warnOn,
      advisoryOnly: parsed.advisoryOnly,
      gate: parsed.gate,
      // Derived the same way as the JSON-output gate so the exit code and the
      // emitted artifact agree. deriveRunGate is statically imported above.
      getGateInput: () => ({ findings: formatJsonOutput(result, parsed.phase).issues }),
      getGateObject: () => deriveRunGate(result).gate,
    });
  }

  return 0;
}

/**
 * Build the `--baseline` regression summary for one completed run.
 *
 * Split out of the inline block so the wiring this function performs is
 * testable without executing a review: passing the current run's
 * `reviewCoverage` into `diffReviews` is the whole point of #2325, and a
 * mutation that drops it has to fail a test. The differ functions are injected
 * because `run.mjs` imports them lazily.
 *
 * @param {object} result — completed run result (`findings`, `reviewCoverage`).
 * @param {object|object[]} baselineFindings — parsed baseline artifact.
 * @param {Function} diffReviews
 * @param {Function} formatRegressionSummary
 * @returns {string} Markdown summary block.
 */
export function formatBaselineRegression(
  result,
  baselineFindings,
  diffReviews,
  formatRegressionSummary
) {
  const prevFindings = Array.isArray(baselineFindings)
    ? baselineFindings
    : (baselineFindings?.findings ?? baselineFindings?.issues ?? []);
  const diff = diffReviews(prevFindings, result?.findings ?? [], {
    // The current run's coverage qualifies its absences (#2325).
    currentCoverage: result?.reviewCoverage ?? null,
    currentLlmNotExecuted: result?.llmNotExecuted,
  });
  return formatRegressionSummary(diff);
}

async function observeHandoff(context, result) {
  const target = process.env.RIVER_FILE_HANDOFF;
  if (!target) return;
  try {
    const { writeRunHandoff } = await import('../run-handoff.mjs');
    await writeRunHandoff(target, context, result);
  } catch {
    console.error(
      'File handoff unavailable. Check the clean revision and use a new absolute .json or .md path.'
    );
  }
}
