#!/usr/bin/env node
// Write QA evidence (schemas/qa-evidence.schema.json) as an unfilled skeleton or from JUnit XML.
// The conversion rules live in src/lib/qa-evidence-junit.mjs.
//
//   node scripts/qa-evidence-from-junit.mjs --skeleton --repository owner/name \
//     --revision <40-hex> --ac AC-1 --ac AC-2 [--output qa-evidence.json]
//   node scripts/qa-evidence-from-junit.mjs --map map.json --repository owner/name \
//     --revision <40-hex> [--junit junit.xml] [--artifact-root repository|artifacts]
//     [--artifact-path <path>] [--output qa-evidence.json]
//
// Exit codes: 0 written, 1 the input could not be converted, 2 usage error.
import { closeSync, fstatSync, openSync, readFileSync, writeFileSync } from 'node:fs';
import process from 'node:process';
import { parseArgs } from 'node:util';

import { CWD_DEFAULTS } from '../src/config/artifact-resolver.mjs';
import {
  JUNIT_LIMITS,
  buildQaEvidenceSkeleton,
  convertJunitToQaEvidence,
} from '../src/lib/qa-evidence-junit.mjs';
import { isDirectRun } from './lib/is-direct-run.mjs';

const OPTIONS = {
  skeleton: { type: 'boolean', default: false },
  repository: { type: 'string' },
  revision: { type: 'string' },
  ac: { type: 'string', multiple: true, default: [] },
  junit: { type: 'string' },
  map: { type: 'string' },
  'artifact-root': { type: 'string', default: 'repository' },
  'artifact-path': { type: 'string' },
  output: { type: 'string' },
  help: { type: 'boolean', default: false },
};

const USAGE = [
  'Usage:',
  '  qa-evidence-from-junit --skeleton --repository <owner/name> --revision <sha> --ac <id>...',
  '  qa-evidence-from-junit --map <map.json> --repository <owner/name> --revision <sha>',
  '    [--junit <file>] [--artifact-root repository|artifacts] [--artifact-path <path>]',
  'Common: [--output <new file>] (default: stdout)',
].join('\n');

function readBounded(file) {
  const fd = openSync(file, 'r');
  try {
    if (fstatSync(fd).size > JUNIT_LIMITS.bytes) return null;
    return readFileSync(fd);
  } finally {
    closeSync(fd);
  }
}

/**
 * @param {string[]} argv
 * @param {{ stdout?: (text: string) => void, stderr?: (text: string) => void }} [io]
 * @returns {number} exit code
 */
export function main(argv, io = {}) {
  const stdout = io.stdout ?? ((text) => process.stdout.write(text));
  const stderr = io.stderr ?? ((text) => process.stderr.write(text));
  let values;
  try {
    ({ values } = parseArgs({ args: argv, options: OPTIONS, strict: true }));
  } catch (error) {
    stderr(`${error.message}\n${USAGE}\n`);
    return 2;
  }
  if (values.help) {
    stdout(`${USAGE}\n`);
    return 0;
  }
  if (!values.repository || !values.revision) {
    stderr(`--repository and --revision are required\n${USAGE}\n`);
    return 2;
  }
  if (values.skeleton === Boolean(values.map)) {
    stderr(`Give exactly one of --skeleton and --map\n${USAGE}\n`);
    return 2;
  }

  let result;
  if (values.skeleton) {
    result = buildQaEvidenceSkeleton({
      repository: values.repository,
      subjectRevision: values.revision,
      acIds: values.ac,
    });
  } else {
    const junitPath = values.junit ?? CWD_DEFAULTS.junit;
    let junit;
    let mapping;
    try {
      junit = readBounded(junitPath);
      mapping = JSON.parse(readFileSync(values.map, 'utf8'));
    } catch (error) {
      stderr(`Cannot read the input: ${error.message}\n`);
      return 1;
    }
    if (junit === null) {
      stderr(`${junitPath} is larger than ${JUNIT_LIMITS.bytes} bytes\n`);
      return 1;
    }
    result = convertJunitToQaEvidence({
      junit,
      mapping,
      repository: values.repository,
      subjectRevision: values.revision,
      artifact: { root: values['artifact-root'], path: values['artifact-path'] ?? junitPath },
    });
  }

  if (!result.ok) {
    for (const { code, message } of result.errors) stderr(`${code}: ${message}\n`);
    return 1;
  }
  const text = `${JSON.stringify(result.evidence, null, 2)}\n`;
  if (!values.output) {
    stdout(text);
    return 0;
  }
  try {
    writeFileSync(values.output, text, { flag: 'wx' });
  } catch (error) {
    stderr(`Cannot write ${values.output}: ${error.message}\n`);
    return 1;
  }
  return 0;
}

if (isDirectRun(import.meta.url)) process.exitCode = main(process.argv.slice(2));
