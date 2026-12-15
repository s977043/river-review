// Runs the repeated-review passes with `claude -p`, one fresh process per pass.
// Usage: node run.mjs <outDir> [maxPassesThisInvocation]
// Each pass gets the fixed bundle of its case in a single turn with no tools,
// customizations off (--safe-mode) and a short system prompt.
// The run can be continued across invocations: budget state is restored
// from <outDir>/run-log.jsonl, and passes already recorded are skipped.
// Stop rules (fixed before the run):
//   - calibration: if the first pass of the run uses more than 30,000 tokens, stop.
//   - a pass is launched only while spentTokens + largestPassTokens <= 2,000,000
//     and elapsed + largestPassMs <= 3 hours (elapsed counts from the first pass).
// Tokens count input + cache creation + cache read + output.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, appendFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TOKEN_BUDGET = 2_000_000;
const CALIBRATION_LIMIT = 30_000;
const TIME_BUDGET_MS = 3 * 60 * 60 * 1000;
const PASS_TIMEOUT_MS = 10 * 60 * 1000;
const TRIALS = 3;
const PASSES = 5;
const SYSTEM_PROMPT = 'You are a careful code reviewer. Answer with JSON only.';

if (process.env.ANTHROPIC_API_KEY !== undefined) {
  console.error('ANTHROPIC_API_KEY is set; refusing to run.');
  process.exit(2);
}
const [outDir, maxArg] = process.argv.slice(2);
const maxPasses = maxArg ? Number(maxArg) : Infinity;
const here = path.dirname(fileURLToPath(import.meta.url));
const template = readFileSync(path.join(here, 'prompt-template.md'), 'utf8');
const instructionDigest = createHash('sha256').update(template).digest('hex');
const { cases } = JSON.parse(readFileSync(path.join(here, 'cases.json'), 'utf8'));
mkdirSync(outDir, { recursive: true });
const workDir = path.join(outDir, 'empty-cwd');
mkdirSync(workDir, { recursive: true });
const logFile = path.join(outDir, 'run-log.jsonl');

const prior = existsSync(logFile)
  ? readFileSync(logFile, 'utf8')
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((l) => JSON.parse(l))
  : [];
let spentTokens = prior.reduce((s, r) => s + r.tokens, 0);
let largestTokens = prior.reduce((m, r) => Math.max(m, r.tokens), 0);
let largestMs = prior.reduce((m, r) => Math.max(m, r.ms), 0);
const startedAt = prior.length ? prior[0].startedAt : Date.now();
let stopReason = null;
let launched = 0;

if (prior.length && prior[0].tokens > CALIBRATION_LIMIT) stopReason = 'calibration-exceeded';

outer: for (let t = 1; t <= TRIALS && !stopReason; t++) {
  for (const c of cases) {
    const prompt = template.replace(
      '{{BUNDLE}}',
      readFileSync(path.join(here, 'bundles', `${c.caseId}.txt`), 'utf8')
    );
    for (let p = 1; p <= PASSES; p++) {
      const executionId = `${c.caseId}-t${t}-p${p}`;
      if (existsSync(path.join(outDir, `${executionId}.json`))) continue;
      if (launched >= maxPasses) {
        stopReason = 'invocation-limit';
        break outer;
      }
      if (spentTokens + largestTokens > TOKEN_BUDGET) {
        stopReason = 'token-budget';
        break outer;
      }
      if (Date.now() - startedAt + largestMs > TIME_BUDGET_MS) {
        stopReason = 'time-budget';
        break outer;
      }
      const t0 = Date.now();
      const res = spawnSync(
        'claude',
        [
          '-p',
          '--output-format',
          'json',
          '--safe-mode',
          '--tools',
          '',
          '--strict-mcp-config',
          '--no-session-persistence',
          '--system-prompt',
          SYSTEM_PROMPT,
        ],
        {
          cwd: workDir,
          input: prompt,
          encoding: 'utf8',
          timeout: PASS_TIMEOUT_MS,
          maxBuffer: 64 * 1024 * 1024,
        }
      );
      const ms = Date.now() - t0;
      launched += 1;
      let envelope = null;
      try {
        envelope = JSON.parse(res.stdout);
      } catch {
        envelope = null;
      }
      const u = envelope?.usage ?? {};
      const tokens =
        (u.input_tokens ?? 0) +
        (u.cache_creation_input_tokens ?? 0) +
        (u.cache_read_input_tokens ?? 0) +
        (u.output_tokens ?? 0);
      spentTokens += tokens;
      largestTokens = Math.max(largestTokens, tokens);
      largestMs = Math.max(largestMs, ms);
      let findings = null;
      let status = 'failed';
      if (
        res.status === 0 &&
        envelope &&
        !envelope.is_error &&
        typeof envelope.result === 'string'
      ) {
        const text = envelope.result;
        try {
          const parsed = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
          if (Array.isArray(parsed.findings)) {
            findings = parsed.findings;
            status = 'completed';
          }
        } catch {
          /* stays failed */
        }
      } else if (res.error?.code === 'ETIMEDOUT') status = 'timed_out';
      const record = {
        executionId,
        caseId: c.caseId,
        trial: t,
        pass: p,
        commit: c.commit,
        instructionDigest,
        status,
        findings,
        exitCode: res.status,
        tokens,
        usage: u,
        ms,
        numTurns: envelope?.num_turns ?? null,
        costUsd: envelope?.total_cost_usd ?? null,
        model: envelope?.modelUsage ? Object.keys(envelope.modelUsage) : null,
      };
      writeFileSync(path.join(outDir, `${executionId}.json`), JSON.stringify(record, null, 2));
      appendFileSync(
        logFile,
        JSON.stringify({ executionId, status, tokens, ms, spentTokens, startedAt }) + '\n'
      );
      console.log(
        `${executionId} ${status} findings=${findings?.length ?? '-'} tokens=${tokens} spent=${spentTokens} ms=${ms}`
      );
      if (prior.length === 0 && launched === 1 && tokens > CALIBRATION_LIMIT) {
        stopReason = 'calibration-exceeded';
        break outer;
      }
    }
  }
}
const summary = {
  stopReason: stopReason ?? 'completed',
  spentTokens,
  elapsedMs: Date.now() - startedAt,
  instructionDigest,
};
writeFileSync(path.join(outDir, 'run-summary.json'), JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary));
