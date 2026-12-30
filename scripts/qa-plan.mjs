#!/usr/bin/env node
// Caller-provided ID projection -> existing QA plan. No test execution or trust assertion.
import {
  closeSync,
  constants as fsConstants,
  fstatSync,
  linkSync,
  mkdtempSync,
  openSync,
  readFileSync,
  readSync,
  rmdirSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import process from 'node:process';
import { parseArgs, TextDecoder } from 'node:util';

import Ajv2020 from 'ajv/dist/2020.js';

import { buildQaPlan } from '../src/lib/qa-plan.mjs';
import { isDirectRun } from './lib/is-direct-run.mjs';

const INPUT_LIMIT = 1024 * 1024;
const USAGE =
  'Usage: node scripts/qa-plan.mjs --input <id-projection.json> --output <new qa-plan.json>';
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
function validProjection(input) {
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
function parseProjection(text) {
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

function readProjection(inputPath) {
  // Fail closed if this platform cannot refuse a final symlink. O_NONBLOCK also avoids
  // hanging on a FIFO; bound even a file that grows after fstat.
  if (!Number.isInteger(fsConstants.O_NOFOLLOW) || !Number.isInteger(fsConstants.O_NONBLOCK)) {
    throw new Error('safe input open is not supported');
  }
  const fd = openSync(
    inputPath,
    fsConstants.O_RDONLY | fsConstants.O_NOFOLLOW | fsConstants.O_NONBLOCK
  );
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.size > INPUT_LIMIT) throw new Error('invalid input file');
    const buffer = Buffer.alloc(INPUT_LIMIT + 1);
    let offset = 0;
    while (offset < buffer.length) {
      const count = readSync(fd, buffer, offset, buffer.length - offset, null);
      if (count === 0) break;
      offset += count;
    }
    if (offset > INPUT_LIMIT) throw new Error('input too large');
    const text = new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, offset));
    return parseProjection(text);
  } finally {
    closeSync(fd);
  }
}

// The caller must supply its private, already-created run directory. Publish a full
// file atomically and exclusively; link cannot replace an existing regular file or symlink.
function publishPlan(outputPath, plan) {
  const output = resolve(outputPath);
  const scratch = mkdtempSync(join(dirname(output), '.rr-qa-plan-'));
  const staged = join(scratch, 'plan.json');
  let created = false;
  try {
    // Explicitly create the file before writing: even a failed write is cleaned up.
    const fd = openSync(staged, 'wx', 0o600);
    created = true;
    try {
      writeFileSync(fd, `${JSON.stringify(plan, null, 2)}\n`);
    } finally {
      closeSync(fd);
    }
    linkSync(staged, output);
  } finally {
    try {
      if (created) unlinkSync(staged);
    } finally {
      rmdirSync(scratch);
    }
  }
}

export function main(argv, io = {}) {
  const stderr = io.stderr ?? ((text) => process.stderr.write(text));
  let values;
  try {
    ({ values } = parseArgs({
      args: argv,
      options: {
        input: { type: 'string', multiple: true },
        output: { type: 'string', multiple: true },
      },
      strict: true,
    }));
    if (
      values.input?.length !== 1 ||
      values.output?.length !== 1 ||
      !values.input[0].trim() ||
      !values.output[0].trim()
    )
      throw new Error('usage');
  } catch {
    stderr(`qa-plan: invalid arguments\n${USAGE}\n`);
    return 2;
  }

  let input;
  try {
    input = readProjection(values.input[0]);
  } catch {
    stderr('qa-plan: cannot read a bounded UTF-8 JSON input file\n');
    return 1;
  }
  if (!validProjection(input)) {
    stderr('qa-plan: invalid ID projection\n');
    return 1;
  }

  let plan;
  try {
    plan = buildQaPlan(input);
    const schema = JSON.parse(
      readFileSync(new URL('../schemas/qa-plan.schema.json', import.meta.url), 'utf8')
    );
    const validate = new Ajv2020({ strict: true }).compile(schema);
    if (!validate(plan)) throw new Error('invalid plan');
  } catch {
    // Builder/JSON errors may contain caller-supplied data. Do not echo them.
    stderr('qa-plan: invalid IDs, duplicates, limits or plan schema\n');
    return 1;
  }

  try {
    publishPlan(values.output[0], plan);
  } catch {
    stderr('qa-plan: cannot create new plan file; output may already exist\n');
    return 1;
  }
  return 0;
}

if (isDirectRun(import.meta.url)) process.exitCode = main(process.argv.slice(2));
