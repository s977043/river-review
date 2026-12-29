#!/usr/bin/env node
// Write QA evidence (schemas/qa-evidence.schema.json) as an unfilled skeleton or from JUnit XML.
// The conversion rules live in src/lib/qa-evidence-junit.mjs.
//
//   node scripts/qa-evidence-from-junit.mjs --skeleton --repository owner/name \
//     --revision <40-hex> (--ac AC-1 --ac AC-2 | --map map.json) [--output qa-evidence.json]
//   node scripts/qa-evidence-from-junit.mjs --map map.json --repository owner/name \
//     --revision <40-hex> [--junit junit.xml] [--artifact-root repository|artifacts]
//     [--artifact-path <path>] [--started-at <RFC 3339 with offset>] [--command <string>]
//     [--exit-code <integer>] [--runner <name>] [--os <name>] [--output qa-evidence.json]
//
// --skeleton with --map reads no JUnit report: every AC in the map is NOT_RUN, with its mapped
// tests in gaps.
// --started-at is the run's start time for testcases whose testsuite has no timestamp (the
// node:test reporter writes none). It is never defaulted; without it those give no attempts.
// --command and --exit-code are the command that ran the tests and the exit code of that whole
// run, written to every attempt. Neither is defaulted.
// An AC in the map is an array of tests, or { "tests": [...], "expected": { "value", "source",
// "sourcePath" }, "basis" } to record the caller's claims about it as well.
//
// Exit codes: 0 written, 1 the input could not be converted, 2 usage error.
import {
  closeSync,
  constants as fsConstants,
  fstatSync,
  openSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import process from 'node:process';
import { parseArgs } from 'node:util';

import { CWD_DEFAULTS } from '../src/config/artifact-resolver.mjs';
import {
  JUNIT_LIMITS,
  buildQaEvidenceSkeleton,
  convertJunitToQaEvidence,
  isRfc3339WithOffset,
  isValidCommand,
  isValidEnvironmentLabel,
  isValidExitCode,
} from '../src/lib/qa-evidence-junit.mjs';
import { isDirectRun } from './lib/is-direct-run.mjs';

const OPTIONS = {
  skeleton: { type: 'boolean', default: false },
  repository: { type: 'string' },
  revision: { type: 'string' },
  ac: { type: 'string', multiple: true, default: [] },
  // `multiple` only so that a repeat is seen and refused: parseArgs otherwise keeps the last one.
  junit: { type: 'string', multiple: true },
  map: { type: 'string' },
  'artifact-root': { type: 'string' },
  'artifact-path': { type: 'string' },
  runner: { type: 'string' },
  os: { type: 'string' },
  'show-match-examples': { type: 'boolean' },
  'started-at': { type: 'string' },
  command: { type: 'string' },
  'exit-code': { type: 'string' },
  output: { type: 'string' },
  help: { type: 'boolean', default: false },
};

const USAGE = [
  'Usage:',
  '  qa-evidence-from-junit --skeleton --repository <owner/name> --revision <sha>',
  '    (--ac <id>... | --map <map.json>)  with --map, list its ACs and tests as not run',
  '  qa-evidence-from-junit --map <map.json> --repository <owner/name> --revision <sha>',
  '    [--junit <file>] [--artifact-root repository|artifacts] [--artifact-path <path>]',
  '    [--runner <name>] [--os <name>]  actual test environment, never inferred from this host',
  '    [--show-match-examples]  include up to three potentially sensitive report names in gaps on a complete AC miss',
  '    [--started-at <RFC 3339 with offset>]  fallback only when no usable zoned suite timestamp exists',
  '    [--command <string>] [--exit-code <integer>]  command and exit code of the whole run',
  'Common: [--output <new file>] (default: stdout)',
].join('\n');

// O_NONBLOCK keeps a FIFO from blocking the open; the type and size come from the same
// descriptor that is then read.
function readBounded(file, limit) {
  const fd = openSync(file, fsConstants.O_RDONLY | fsConstants.O_NONBLOCK);
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile()) throw new Error(`${file} is not a regular file`);
    if (stat.size > limit) throw new Error(`${file} is larger than ${limit} bytes`);
    const content = readFileSync(fd);
    if (content.length > limit) throw new Error(`${file} is larger than ${limit} bytes`);
    return content;
  } finally {
    closeSync(fd);
  }
}

const CONFLICTS = [
  ['map', 'ac'],
  ['skeleton', 'junit'],
  ['skeleton', 'artifact-root'],
  ['skeleton', 'artifact-path'],
  ['skeleton', 'runner'],
  ['skeleton', 'os'],
  ['skeleton', 'show-match-examples'],
  ['skeleton', 'started-at'],
  ['skeleton', 'command'],
  ['skeleton', 'exit-code'],
];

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
  if (values.map === '' || (!values.skeleton && values.map === undefined)) {
    stderr(`Give --skeleton or --map <file>\n${USAGE}\n`);
    return 2;
  }
  const given = (name) =>
    Array.isArray(values[name]) ? values[name].length > 0 : values[name] !== undefined;
  for (const [mode, option] of CONFLICTS) {
    if (values[mode] && given(option)) {
      stderr(`--${option} cannot be used with --${mode}\n${USAGE}\n`);
      return 2;
    }
  }
  if (values.junit?.length > 1) {
    stderr(`--junit can be given only once; merge the reports into one file\n${USAGE}\n`);
    return 2;
  }
  for (const key of ['runner', 'os']) {
    if (values[key] !== undefined && !isValidEnvironmentLabel(values[key])) {
      stderr(
        `--${key} must be a non-blank string of at most ${JUNIT_LIMITS.environmentLabelLength} characters\n${USAGE}\n`
      );
      return 2;
    }
  }
  const startedAt = values['started-at'];
  if (startedAt !== undefined && !isRfc3339WithOffset(startedAt)) {
    stderr(`--started-at must be RFC 3339 with a time-zone offset, got: ${startedAt}\n${USAGE}\n`);
    return 2;
  }
  const command = values.command;
  if (command !== undefined && !isValidCommand(command)) {
    stderr(
      `--command must be a non-blank string of at most ${JUNIT_LIMITS.commandLength} characters\n${USAGE}\n`
    );
    return 2;
  }
  const exitCodeText = values['exit-code'];
  // Only a plain decimal integer: Number() would also read "1.0", " 1", "0x1" and "".
  const exitCode = exitCodeText === undefined ? undefined : Number(exitCodeText);
  if (exitCodeText !== undefined && (!/^-?\d+$/.test(exitCodeText) || !isValidExitCode(exitCode))) {
    stderr(
      `--exit-code must be a decimal integer from ${JUNIT_LIMITS.exitCodeMin} to ` +
        `${JUNIT_LIMITS.exitCodeMax}, got: ${exitCodeText}\n${USAGE}\n`
    );
    return 2;
  }

  const junitPath = values.junit?.[0] ?? CWD_DEFAULTS.junit;
  let junit;
  let mapping;
  try {
    if (!values.skeleton) junit = readBounded(junitPath, JUNIT_LIMITS.bytes);
    if (values.map !== undefined) {
      mapping = JSON.parse(readBounded(values.map, JUNIT_LIMITS.mappingBytes).toString('utf8'));
    }
  } catch (error) {
    stderr(`Cannot read the input: ${error.message}\n`);
    return 1;
  }
  const readSource = (file) => readBounded(file, JUNIT_LIMITS.bytes);

  let result;
  if (values.skeleton) {
    result = buildQaEvidenceSkeleton({
      repository: values.repository,
      subjectRevision: values.revision,
      acIds: values.ac,
      mapping,
      readSource,
    });
  } else {
    result = convertJunitToQaEvidence({
      junit,
      mapping,
      repository: values.repository,
      subjectRevision: values.revision,
      artifact: {
        root: values['artifact-root'] ?? 'repository',
        path: values['artifact-path'] ?? junitPath,
      },
      readSource,
      runner: values.runner,
      os: values.os,
      showMatchExamples: values['show-match-examples'],
      startedAt,
      command,
      exitCode,
    });
  }

  if (!result.ok) {
    for (const { code, message } of result.errors) stderr(`${code}: ${message}\n`);
    return 1;
  }
  if (result.noMappingHits) {
    stderr(
      'Warning: No mapped entry matched a JUnit testcase. Check name or suite > name (not classname). Use --show-match-examples to include report names in gaps.\n'
    );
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
