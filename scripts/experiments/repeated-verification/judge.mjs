// Judges every review finding with two separate `claude -p` roles.
// Usage: node judge.mjs <outDir>
//
// - Judge (oracle-blind): sees the case bundle and the case's distinct findings,
//   never the oracle, and rules each finding valid / invalid / uncertain.
// - Matcher (condition-blind): sees the oracle and the same distinct findings,
//   never the bundle, the pass, the trial or the judge's verdicts, and maps each
//   finding to at most one oracle ID.
// Findings are deduplicated per case by file, line and normalized message and
// shown in an order derived from a hash, so neither role can tell which pass,
// trial or prefix a finding came from.
// Writes <outDir>/judgments/<caseId>.json and <outDir>/labels.json.
// Stop rule: a call is launched only while run tokens + judge tokens + the
// largest judge call so far stays within 2,000,000.
import { spawnSync } from 'node:child_process';
import {
  readFileSync,
  writeFileSync,
  appendFileSync,
  mkdirSync,
  existsSync,
  readdirSync,
} from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TOKEN_BUDGET = 2_000_000;
const CALL_TIMEOUT_MS = 10 * 60 * 1000;

if (process.env.ANTHROPIC_API_KEY !== undefined) {
  console.error('ANTHROPIC_API_KEY is set; refusing to run.');
  process.exit(2);
}
const [outDir] = process.argv.slice(2);
const here = path.dirname(fileURLToPath(import.meta.url));
const { cases } = JSON.parse(readFileSync(path.join(here, 'cases.json'), 'utf8'));
const judgeDir = path.join(outDir, 'judgments');
mkdirSync(judgeDir, { recursive: true });
const workDir = path.join(outDir, 'empty-cwd');
mkdirSync(workDir, { recursive: true });
const readLog = (f) =>
  existsSync(f)
    ? readFileSync(f, 'utf8')
        .trim()
        .split('\n')
        .filter(Boolean)
        .map((l) => JSON.parse(l))
    : [];
const runSpent = readLog(path.join(outDir, 'run-log.jsonl')).reduce((s, r) => s + r.tokens, 0);
const judgeLogFile = path.join(outDir, 'judge-log.jsonl');
const judgeLog = readLog(judgeLogFile);
let judgeSpent = judgeLog.reduce((s, r) => s + r.tokens, 0);
let largest = judgeLog.reduce((m, r) => Math.max(m, r.tokens), 0);

function callClaude(label, prompt) {
  if (runSpent + judgeSpent + largest > TOKEN_BUDGET) return { stopped: true };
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
      'You are a careful reviewer of code review findings. Answer with JSON only.',
    ],
    { cwd: workDir, input: prompt, encoding: 'utf8', timeout: CALL_TIMEOUT_MS, maxBuffer: 1 << 26 }
  );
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
  judgeSpent += tokens;
  largest = Math.max(largest, tokens);
  appendFileSync(judgeLogFile, JSON.stringify({ label, tokens, ms: Date.now() - t0 }) + '\n');
  let parsed = null;
  if (res.status === 0 && envelope && !envelope.is_error && typeof envelope.result === 'string') {
    const text = envelope.result;
    try {
      parsed = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    } catch {
      parsed = null;
    }
  }
  console.log(`${label} tokens=${tokens} parsed=${parsed !== null}`);
  return { parsed, tokens };
}

const norm = (s) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
const records = readdirSync(outDir)
  .filter((n) => /^C\d+-t\d+-p\d+\.json$/.test(n))
  .map((n) => JSON.parse(readFileSync(path.join(outDir, n), 'utf8')));
const labels = {};
let stopped = false;

for (const c of cases) {
  const outFile = path.join(judgeDir, `${c.caseId}.json`);
  const distinct = new Map();
  for (const r of records.filter((x) => x.caseId === c.caseId)) {
    (r.findings ?? []).forEach((f, i) => {
      const key = `${f.file}|${f.line}|${norm(f.message)}`;
      const entry = distinct.get(key) ?? { key, finding: f, occurrences: [] };
      entry.occurrences.push(`${r.executionId}#${i}`);
      distinct.set(key, entry);
    });
  }
  const items = [...distinct.values()]
    .sort((a, b) =>
      createHash('sha256')
        .update(a.key)
        .digest('hex')
        .localeCompare(createHash('sha256').update(b.key).digest('hex'))
    )
    .map((e, i) => ({ ...e, id: `F${i + 1}` }));
  let judgment;
  if (existsSync(outFile)) {
    judgment = JSON.parse(readFileSync(outFile, 'utf8'));
  } else if (items.length === 0) {
    judgment = { caseId: c.caseId, items: [] };
    writeFileSync(outFile, JSON.stringify(judgment, null, 2));
  } else {
    if (stopped) continue;
    const list = items
      .map(
        (e) =>
          `${e.id}: ${e.finding.file}:${e.finding.line} [${e.finding.severity}] ${e.finding.message}\n   evidence: ${e.finding.evidence ?? ''}`
      )
      .join('\n');
    const bundle = readFileSync(path.join(here, 'bundles', `${c.caseId}.txt`), 'utf8');
    const judge = callClaude(
      `${c.caseId}-judge`,
      `Below is a commit (diff with whole-function context plus call sites) and a list of review findings about it. For each finding, decide from the material alone whether it describes a real defect in the code as shown: "valid" (the described behavior really happens), "invalid" (it does not happen, misreads the code, or is not a defect), or "uncertain" (the material cannot settle it). Judge each finding on its own merits.\n\nReply with exactly one JSON object: {"verdicts":[{"id":"F1","verdict":"valid|invalid|uncertain","reason":"<one sentence>"}]}\n\n## Findings\n\n${list}\n\n## Material\n\n${bundle}`
    );
    if (judge.stopped) {
      stopped = true;
      continue;
    }
    let matches = { matches: items.map((e) => ({ id: e.id, oracleId: null })) };
    if (c.oracle.length > 0) {
      const oracleList = c.oracle.map((o) => `${o.id}: ${o.description}`).join('\n');
      const matcher = callClaude(
        `${c.caseId}-match`,
        `Map each review finding to the known defect it describes, if any. A finding matches a known defect only when it states the same mechanism (the same faulty code path and consequence), not merely the same file or topic. Each finding gets at most one defect ID, or null.\n\nReply with exactly one JSON object: {"matches":[{"id":"F1","oracleId":"<defect ID or null>"}]}\n\n## Known defects\n\n${oracleList}\n\n## Findings\n\n${list}`
      );
      if (matcher.stopped) {
        stopped = true;
        continue;
      }
      matches = matcher.parsed ?? { matches: null };
    }
    judgment = {
      caseId: c.caseId,
      verdictsParsed: judge.parsed !== null,
      matchesParsed: matches.matches !== null,
      items: items.map((e) => ({
        id: e.id,
        finding: e.finding,
        occurrences: e.occurrences,
        verdict: judge.parsed?.verdicts?.find((v) => v.id === e.id) ?? null,
        oracleId: matches.matches?.find((m) => m.id === e.id)?.oracleId ?? null,
      })),
    };
    writeFileSync(outFile, JSON.stringify(judgment, null, 2));
  }
  for (const item of judgment.items) {
    const label = item.oracleId
      ? { oracleId: item.oracleId }
      : item.verdict?.verdict === 'invalid'
        ? { oracleVerdict: 'false-positive' }
        : {};
    for (const occ of item.occurrences)
      labels[occ] = { ...label, judgeVerdict: item.verdict?.verdict ?? null };
  }
}
writeFileSync(path.join(outDir, 'labels.json'), JSON.stringify(labels, null, 2));
console.log(JSON.stringify({ stopped, runSpent, judgeSpent, total: runSpent + judgeSpent }));
