// Runs the repeated-review passes with `claude -p`, one fresh process per pass.
// Usage: node run.mjs <snapshotsDir> <outDir>
// <snapshotsDir>/<caseId> must be a detached checkout of the case commit.
// Stop rule (fixed before the run): a pass is launched only while
//   spentTokens + largestPassTokens <= TOKEN_BUDGET and elapsed + largestPassMs <= TIME_BUDGET_MS.
// Tokens count input + cache creation + cache read + output.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, appendFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TOKEN_BUDGET = 2_000_000;
const TIME_BUDGET_MS = 3 * 60 * 60 * 1000;
const PASS_TIMEOUT_MS = 15 * 60 * 1000;
const TRIALS = 3;
const PASSES = 5;
const ALLOWED_TOOLS = 'Read Grep Glob Bash(git show:*) Bash(git log:*) Bash(git diff:*)';

if (process.env.ANTHROPIC_API_KEY !== undefined) {
  console.error('ANTHROPIC_API_KEY is set; refusing to run.');
  process.exit(2);
}
const [snapshotsDir, outDir] = process.argv.slice(2);
const here = path.dirname(fileURLToPath(import.meta.url));
const template = readFileSync(path.join(here, 'prompt-template.md'), 'utf8');
const instructionDigest = createHash('sha256').update(template).digest('hex');
const { cases } = JSON.parse(readFileSync(path.join(here, 'cases.json'), 'utf8'));
mkdirSync(outDir, { recursive: true });
const logFile = path.join(outDir, 'run-log.jsonl');

let spentTokens = 0;
let largestTokens = 0;
let largestMs = 0;
const started = Date.now();
let stopReason = null;

outer: for (let t = 1; t <= TRIALS; t++) {
  for (const c of cases) {
    for (let p = 1; p <= PASSES; p++) {
      const executionId = `${c.caseId}-t${t}-p${p}`;
      if (existsSync(path.join(outDir, `${executionId}.json`))) continue;
      if (spentTokens + largestTokens > TOKEN_BUDGET) {
        stopReason = 'token-budget';
        break outer;
      }
      if (Date.now() - started + largestMs > TIME_BUDGET_MS) {
        stopReason = 'time-budget';
        break outer;
      }
      const prompt = template.replaceAll('{{COMMIT}}', c.commit);
      const t0 = Date.now();
      const res = spawnSync(
        'claude',
        ['-p', prompt, '--output-format', 'json', '--allowedTools', ALLOWED_TOOLS],
        {
          cwd: path.join(snapshotsDir, c.caseId),
          encoding: 'utf8',
          timeout: PASS_TIMEOUT_MS,
          maxBuffer: 64 * 1024 * 1024,
        }
      );
      const ms = Date.now() - t0;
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
        costUsd: envelope?.total_cost_usd ?? null,
        model: envelope?.modelUsage ? Object.keys(envelope.modelUsage) : null,
      };
      writeFileSync(path.join(outDir, `${executionId}.json`), JSON.stringify(record, null, 2));
      appendFileSync(
        logFile,
        JSON.stringify({ executionId, status, tokens, ms, spentTokens }) + '\n'
      );
      console.log(
        `${executionId} ${status} findings=${findings?.length ?? '-'} tokens=${tokens} spent=${spentTokens} ms=${ms}`
      );
    }
  }
}
const summary = {
  stopReason: stopReason ?? 'completed',
  spentTokens,
  elapsedMs: Date.now() - started,
  instructionDigest,
};
writeFileSync(path.join(outDir, 'run-summary.json'), JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary));
