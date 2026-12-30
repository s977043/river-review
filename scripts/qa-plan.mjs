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
import { parseProjection, validProjection } from '../src/lib/qa-plan-input.mjs';
import { isDirectRun } from './lib/is-direct-run.mjs';

const INPUT_LIMIT = 1024 * 1024;
const USAGE =
  'Usage: node <qa-plan entry> --input <id-projection.json> --output <new qa-plan.json>';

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
