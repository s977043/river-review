// QA evidence writers: an unfilled skeleton, and a conversion from JUnit XML.
//
// Both produce evidence for docs/development/qa-evidence-contract.md (§N below points there) and
// leave every field the consumer must self-report unfilled: `expected`, `basis`, `command`,
// `exitCode`, `execution.runner` and `environment.os` are left out or null. They are
// recorded only when supplied (the skeleton takes only `expected`), and never inferred.
// `assertions` stays null, so no output is counted as verified.
// Each output is checked with `checkQaEvidence` before it is returned.
//
// The JUnit reader handles only the elements a JUnit report needs (testsuites / testsuite /
// testcase / failure / error / skipped). It refuses DOCTYPE and entity declarations instead of
// expanding them, and returns errors instead of throwing.
import {
  BASIS_VALUES,
  SOURCE_VALUES,
  STATUS_SEVERITY,
  checkQaEvidence,
  determineAcPopulation,
  isArtifactPathRejected,
  normalizeQaId,
} from './qa-evidence.mjs';
import { sha256Hex } from './shadow-aggregate.mjs';

export const JUNIT_LIMITS = Object.freeze({
  bytes: 16_777_216,
  depth: 64,
  testcases: 100_000,
  // Each testcase keeps its own `suite > ... > name` string, so suite names are bounded by
  // length and the strings by their sum; otherwise a long suite name copied into every
  // testcase exhausts the heap well inside the byte limit.
  nameLength: 1_024,
  fullNameChars: 16_777_216,
  mappingBytes: 2_097_152,
  mappingEntries: 1_000,
  mappingEntryLength: 1_024,
  expectedValueLength: 4_096,
  // Mapping entries times testcases: every entry is compared with every testcase.
  matchPairs: 10_000_000,
  acceptanceCriteria: 200,
  gapItems: 100,
  gapItemLength: 2_048,
  // §2.1: the attempt `command` length and the `exitCode` range.
  environmentLabelLength: 128,
  commandLength: 8_192,
  exitCodeMin: -2_147_483_648,
  exitCodeMax: 4_294_967_295,
});

export const JUNIT_ARTIFACT_ID = 'junit';

const SUITE_ELEMENTS = new Set(['testsuites', 'testsuite']);
const OUTCOME_RANK = Object.freeze({ pass: 0, skipped: 1, failure: 2, error: 3 });
// testcase status / result values that mean the test ran (GoogleTest: status="run",
// result="completed"). Any other value keeps the testcase from counting as PASS.
const RAN_VALUES = new Set(['run', 'ran', 'pass', 'passed', 'success', 'successful', 'completed']);
const RFC3339_WITH_OFFSET =
  /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/i;
const NAME_START = /[A-Za-z_:]/;
const NAME_CHAR = /[-A-Za-z0-9._:]/;
const NAMED_ENTITIES = Object.freeze({ lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" });
const EXIT_CODE_SOURCE = 'JUnit XML does not record the exit code';
const GIVEN_EXIT_CODE_SOURCE =
  'Given by the caller as the exit code of the whole test run, not of this AC';
const SUITE_SEPARATOR = ' > ';

const failure = (code, message) => ({ ok: false, errors: [{ code, message }] });
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

export function isRfc3339WithOffset(value) {
  if (
    typeof value !== 'string' ||
    !RFC3339_WITH_OFFSET.test(value) ||
    Number.isNaN(Date.parse(value))
  ) {
    return false;
  }
  // Date.parse can roll February 30 into March. Round-trip only the written
  // date at UTC midnight: the original offset can legitimately cross midnight.
  const date = value.slice(0, 10);
  const midnight = new Date(date);
  return !Number.isNaN(midnight.getTime()) && midnight.toISOString().slice(0, 10) === date;
}

/** An attempt `command`: not blank and at most `commandLength` code points, as the schema counts. */
export const isValidCommand = (value) =>
  typeof value === 'string' &&
  value.trim() !== '' &&
  [...value].length <= JUNIT_LIMITS.commandLength;

export const isValidEnvironmentLabel = (value) =>
  typeof value === 'string' &&
  value.trim() !== '' &&
  [...value].length <= JUNIT_LIMITS.environmentLabelLength;

/** An attempt `exitCode`: an integer in the §2.1 range. */
export const isValidExitCode = (value) =>
  Number.isInteger(value) && value >= JUNIT_LIMITS.exitCodeMin && value <= JUNIT_LIMITS.exitCodeMax;

function decodeEntities(raw) {
  let out = '';
  let index = 0;
  while (index < raw.length) {
    const amp = raw.indexOf('&', index);
    if (amp === -1) return out + raw.slice(index);
    out += raw.slice(index, amp);
    const semi = raw.indexOf(';', amp);
    if (semi === -1) return null;
    const entity = raw.slice(amp + 1, semi);
    let decoded;
    if (/^#[0-9]{1,7}$/.test(entity)) decoded = Number.parseInt(entity.slice(1), 10);
    else if (/^#x[0-9A-Fa-f]{1,6}$/.test(entity)) decoded = Number.parseInt(entity.slice(2), 16);
    else if (Object.hasOwn(NAMED_ENTITIES, entity)) decoded = NAMED_ENTITIES[entity];
    else return null;
    if (typeof decoded === 'number') {
      if (decoded === 0 || decoded > 0x10ffff || (decoded >= 0xd800 && decoded <= 0xdfff)) {
        return null;
      }
      decoded = String.fromCodePoint(decoded);
    }
    out += decoded;
    index = semi + 1;
  }
  return out;
}

function readName(xml, start) {
  if (start >= xml.length || !NAME_START.test(xml[start])) return null;
  let end = start + 1;
  while (end < xml.length && NAME_CHAR.test(xml[end])) end += 1;
  return xml.slice(start, end);
}

function skipSpace(xml, index) {
  let at = index;
  while (at < xml.length && /\s/.test(xml[at])) at += 1;
  return at;
}

// Parses one start or empty-element tag beginning at `<`. Returns null when it is malformed.
function readStartTag(xml, start) {
  const name = readName(xml, start + 1);
  if (name === null) return null;
  const attributes = new Map();
  let at = start + 1 + name.length;
  for (;;) {
    const before = at;
    at = skipSpace(xml, at);
    if (xml.startsWith('/>', at)) return { name, attributes, selfClosing: true, end: at + 2 };
    if (xml[at] === '>') return { name, attributes, selfClosing: false, end: at + 1 };
    if (at === before) return null;
    const attribute = readName(xml, at);
    if (attribute === null || attributes.has(attribute)) return null;
    at = skipSpace(xml, at + attribute.length);
    if (xml[at] !== '=') return null;
    at = skipSpace(xml, at + 1);
    const quote = xml[at];
    if (quote !== '"' && quote !== "'") return null;
    const close = xml.indexOf(quote, at + 1);
    if (close === -1) return null;
    const raw = xml.slice(at + 1, close);
    if (raw.includes('<')) return null;
    const value = decodeEntities(raw);
    if (value === null) return null;
    attributes.set(attribute, value);
    at = close + 1;
  }
}

/**
 * Read the testcases of a JUnit XML report. Never throws.
 *
 * @param {string | Buffer} input
 * @returns {{ ok: true, testcases: Array<{ name: string, fullName: string,
 *   outcome: 'pass' | 'failure' | 'error' | 'skipped', startedAt: string | null }> }
 *   | { ok: false, errors: Array<{ code: string, message: string }> }}
 */
export function parseJunitXml(input) {
  if (typeof input !== 'string' && !Buffer.isBuffer(input)) {
    return failure('JUNIT_INPUT_INVALID', 'JUnit input must be a string or a Buffer');
  }
  const bytes = typeof input === 'string' ? Buffer.byteLength(input, 'utf8') : input.length;
  if (bytes > JUNIT_LIMITS.bytes) {
    return failure('JUNIT_TOO_LARGE', `JUnit XML is larger than ${JUNIT_LIMITS.bytes} bytes`);
  }
  const text = typeof input === 'string' ? input : input.toString('utf8');
  const xml = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const malformed = (at) =>
    failure('JUNIT_MALFORMED', `JUnit XML is not well-formed near offset ${at}`);

  const nameTooLong = () =>
    failure(
      'JUNIT_TOO_LARGE',
      `A testsuite or testcase name is longer than ${JUNIT_LIMITS.nameLength} characters`
    );

  const stack = [];
  const testcases = [];
  let fullNameChars = 0;
  let rootSeen = false;
  let index = 0;
  while (index < xml.length) {
    const lt = xml.indexOf('<', index);
    if (lt === -1) {
      if (stack.length === 0 && xml.slice(index).trim() !== '') return malformed(index);
      break;
    }
    if (stack.length === 0 && xml.slice(index, lt).trim() !== '') return malformed(index);
    if (xml.startsWith('<!--', lt)) {
      const end = xml.indexOf('-->', lt + 4);
      if (end === -1) return malformed(lt);
      index = end + 3;
      continue;
    }
    if (xml.startsWith('<![CDATA[', lt)) {
      const end = xml.indexOf(']]>', lt + 9);
      if (stack.length === 0 || end === -1) return malformed(lt);
      index = end + 3;
      continue;
    }
    if (xml.startsWith('<!', lt)) {
      return failure(
        'JUNIT_DOCTYPE_REJECTED',
        'JUnit XML must not contain DOCTYPE or other declarations; entities are not expanded'
      );
    }
    if (xml.startsWith('<?', lt)) {
      const end = xml.indexOf('?>', lt + 2);
      if (end === -1) return malformed(lt);
      index = end + 2;
      continue;
    }
    if (xml[lt + 1] === '/') {
      const name = readName(xml, lt + 2);
      const end = name === null ? -1 : skipSpace(xml, lt + 2 + name.length);
      if (name === null || xml[end] !== '>' || stack.at(-1)?.name !== name) return malformed(lt);
      const closed = stack.pop();
      if (closed.testcase) testcases.push(closed.testcase);
      index = end + 1;
      continue;
    }

    const tag = readStartTag(xml, lt);
    if (tag === null) return malformed(lt);
    if (stack.length === 0) {
      if (rootSeen || (tag.name !== 'testsuites' && tag.name !== 'testsuite')) {
        return failure('JUNIT_MALFORMED', 'The root element must be <testsuites> or <testsuite>');
      }
      rootSeen = true;
    }
    if (stack.length >= JUNIT_LIMITS.depth) {
      return failure('JUNIT_TOO_LARGE', `JUnit XML nests deeper than ${JUNIT_LIMITS.depth}`);
    }
    const parent = stack.at(-1);
    const frame = {
      name: tag.name,
      suites: parent?.suites ?? [],
      startedAt: parent?.startedAt,
      suite: parent?.suite ?? null,
    };
    if (SUITE_ELEMENTS.has(tag.name)) frame.suite = { failed: false, parent: frame.suite };
    if (tag.name === 'testsuite') {
      const suiteName = tag.attributes.get('name');
      if (suiteName && suiteName.length > JUNIT_LIMITS.nameLength) return nameTooLong();
      if (suiteName) frame.suites = [...frame.suites, suiteName];
      const timestamp = tag.attributes.get('timestamp');
      if (isRfc3339WithOffset(timestamp)) frame.startedAt = timestamp;
    } else if (tag.name === 'testcase') {
      if (testcases.length >= JUNIT_LIMITS.testcases) {
        return failure(
          'JUNIT_TOO_LARGE',
          `JUnit XML has more than ${JUNIT_LIMITS.testcases} testcases`
        );
      }
      const name = tag.attributes.get('name') ?? '';
      if (name.length > JUNIT_LIMITS.nameLength) return nameTooLong();
      const fullName = [...frame.suites, name].join(SUITE_SEPARATOR);
      fullNameChars += fullName.length;
      if (fullNameChars > JUNIT_LIMITS.fullNameChars) {
        return failure(
          'JUNIT_TOO_LARGE',
          `The testcase names add up to more than ${JUNIT_LIMITS.fullNameChars} characters`
        );
      }
      // A status / result attribute that does not say the test ran and passed (GoogleTest writes
      // status="notrun", result="suppressed" / "skipped") never lets the testcase count as PASS.
      const declared = ['status', 'result']
        .map((key) => tag.attributes.get(key))
        .filter((value) => value !== undefined);
      const notRun = declared.some((value) => !RAN_VALUES.has(value.trim().toLowerCase()));
      frame.testcase = {
        name,
        fullName,
        outcome: notRun ? 'skipped' : 'pass',
        startedAt: frame.startedAt ?? null,
        suite: frame.suite,
      };
    } else if (OUTCOME_RANK[tag.name] !== undefined && tag.name !== 'pass') {
      if (parent?.testcase) {
        if (OUTCOME_RANK[tag.name] > OUTCOME_RANK[parent.testcase.outcome]) {
          parent.testcase.outcome = tag.name;
        }
      } else if (SUITE_ELEMENTS.has(parent?.name) && tag.name !== 'skipped') {
        parent.suite.failed = true;
      }
    }
    if (tag.selfClosing) {
      if (frame.testcase) testcases.push(frame.testcase);
    } else stack.push(frame);
    index = tag.end;
  }
  if (!rootSeen || stack.length > 0) return malformed(xml.length);
  // A <failure> / <error> directly under a suite (for example a failed setup hook) fails every
  // testcase in that suite, wherever it appears among them.
  return {
    ok: true,
    testcases: testcases.map(({ suite, ...testcase }) => {
      for (let ref = suite; ref !== null; ref = ref.parent) {
        if (ref.failed) {
          const outcome = testcase.outcome === 'error' ? 'error' : 'failure';
          return { ...testcase, outcome, suiteFailed: true };
        }
      }
      return testcase;
    }),
  };
}

// `*` matches any run of characters; everything else matches itself.
function globMatches(pattern, text) {
  let p = 0;
  let t = 0;
  let star = -1;
  let resume = 0;
  while (t < text.length) {
    if (p < pattern.length && pattern[p] !== '*' && pattern[p] === text[t]) {
      p += 1;
      t += 1;
    } else if (p < pattern.length && pattern[p] === '*') {
      star = p;
      p += 1;
      resume = t;
    } else if (star !== -1) {
      p = star + 1;
      resume += 1;
      t = resume;
    } else return false;
  }
  while (p < pattern.length && pattern[p] === '*') p += 1;
  return p === pattern.length;
}

function entryMatches(entry, testcase) {
  if (typeof entry === 'string') return entry === testcase.name || entry === testcase.fullName;
  return globMatches(entry.glob, testcase.name) || globMatches(entry.glob, testcase.fullName);
}

const describeEntry = (entry) => (typeof entry === 'string' ? entry : `glob ${entry.glob}`);

const CRITERION_KEYS = new Set(['tests', 'expected', 'basis']);
const EXPECTED_KEYS = new Set(['value', 'source', 'sourcePath']);
const onlyKeys = (value, keys) => Object.keys(value).every((key) => keys.has(key));

// An AC maps to its tests, or to an object that also holds the caller's claims about it.
const testsOf = (value) => (isObject(value) ? value.tests : value);

// Why the claims of an AC are refused, or null.
function claimsProblem({ expected, basis }) {
  if (basis !== undefined && !BASIS_VALUES.has(basis)) {
    return `basis must be one of ${[...BASIS_VALUES].join(', ')}`;
  }
  if (expected === undefined) return null;
  if (!isObject(expected) || !onlyKeys(expected, EXPECTED_KEYS)) {
    return `expected must be an object with only ${[...EXPECTED_KEYS].join(', ')}`;
  }
  const { value, source, sourcePath } = expected;
  if (
    typeof value !== 'string' ||
    value.trim() === '' ||
    [...value].length > JUNIT_LIMITS.expectedValueLength
  ) {
    return `expected.value must be a non-blank string of at most ${JUNIT_LIMITS.expectedValueLength} characters`;
  }
  if (source !== undefined && !SOURCE_VALUES.has(source)) {
    return `expected.source must be one of ${[...SOURCE_VALUES].join(', ')}`;
  }
  if (sourcePath !== undefined && (source === undefined || isArtifactPathRejected(sourcePath))) {
    return 'expected.sourcePath needs expected.source and a relative path the audit can read';
  }
  return null;
}

function normalizeMapping(mapping) {
  if (!isObject(mapping)) {
    return failure('JUNIT_MAPPING_INVALID', 'The mapping must be an object of AC id to entries');
  }
  const keys = Object.keys(mapping);
  if (keys.length === 0 || keys.length > JUNIT_LIMITS.acceptanceCriteria) {
    return failure(
      'JUNIT_MAPPING_INVALID',
      `The mapping must name 1 to ${JUNIT_LIMITS.acceptanceCriteria} acceptance criteria`
    );
  }
  const criteria = [];
  const seen = new Set();
  const total = keys.reduce(
    (sum, key) => sum + (Array.isArray(testsOf(mapping[key])) ? testsOf(mapping[key]).length : 0),
    0
  );
  if (total > JUNIT_LIMITS.mappingEntries) {
    return failure(
      'JUNIT_MAPPING_INVALID',
      `The mapping has more than ${JUNIT_LIMITS.mappingEntries} entries in total`
    );
  }
  for (const key of keys) {
    const acId = normalizeQaId(key);
    if (acId === null || seen.has(acId)) {
      return failure('JUNIT_MAPPING_INVALID', `Invalid or duplicate AC id in the mapping: ${key}`);
    }
    seen.add(acId);
    const claims = isObject(mapping[key]) ? mapping[key] : {};
    if (!onlyKeys(claims, CRITERION_KEYS)) {
      return failure(
        'JUNIT_MAPPING_INVALID',
        `The object for ${acId} can have only ${[...CRITERION_KEYS].join(', ')}`
      );
    }
    const problem = claimsProblem(claims);
    if (problem !== null) return failure('JUNIT_MAPPING_INVALID', `${acId}: ${problem}`);
    const entries = testsOf(mapping[key]);
    const valid =
      Array.isArray(entries) &&
      entries.every((entry) => {
        const text = typeof entry === 'string' ? entry : isObject(entry) ? entry.glob : undefined;
        const shapeOk =
          typeof entry === 'string' || (isObject(entry) && Object.keys(entry).length === 1);
        return (
          shapeOk &&
          typeof text === 'string' &&
          text !== '' &&
          text.length <= JUNIT_LIMITS.mappingEntryLength
        );
      });
    if (!valid) {
      return failure(
        'JUNIT_MAPPING_INVALID',
        `Entries for ${acId} (the array, or \`tests\` in the object form) must be an array of ` +
          'test names or { "glob": "..." } objects'
      );
    }
    criteria.push({ acId, entries, expected: claims.expected, basis: claims.basis });
  }
  return { ok: true, criteria };
}

function validated(evidence) {
  const checked = checkQaEvidence(JSON.stringify(evidence), {
    population: determineAcPopulation(null),
  });
  if (!checked.accepted) {
    return {
      ok: false,
      errors: checked.violations.map(({ code, path }) => ({
        code,
        message: `The generated evidence is rejected by the validator at ${path || '/'}`,
      })),
    };
  }
  return { ok: true, evidence };
}

function boundedGaps(items) {
  const clipped = items.map((item) =>
    item.length > JUNIT_LIMITS.gapItemLength
      ? `${item.slice(0, JUNIT_LIMITS.gapItemLength - 3)}...`
      : item
  );
  if (clipped.length <= JUNIT_LIMITS.gapItems) return clipped;
  const kept = clipped.slice(0, JUNIT_LIMITS.gapItems - 1);
  kept.push(`${clipped.length - kept.length} more gap items were omitted`);
  return kept;
}

function targetFor(repository, subjectRevision, acIds) {
  return {
    repository,
    subjectRevision:
      typeof subjectRevision === 'string' ? subjectRevision.toLowerCase() : subjectRevision,
    acceptanceCriteria: acIds.map((id) => ({ id })),
  };
}

// One artifact per distinct `expected.sourcePath`, keyed by that path.
function readSourceRefs(criteria, readSource) {
  const sourceRefs = new Map();
  for (const { expected } of criteria) {
    const path = expected?.sourcePath;
    if (path === undefined || sourceRefs.has(path)) continue;
    let sha256;
    try {
      sha256 = sha256Hex(readSource(path));
    } catch (error) {
      return failure(
        'JUNIT_SOURCE_UNREADABLE',
        `Cannot read expected.sourcePath: ${error.message}`
      );
    }
    const id = `expected-source-${sourceRefs.size + 1}`;
    sourceRefs.set(path, { id, root: 'repository', path, sha256 });
  }
  return { ok: true, sourceRefs };
}

function targetWithExpected(repository, subjectRevision, criteria, sourceRefs) {
  const target = targetFor(
    repository,
    subjectRevision,
    criteria.map(({ acId }) => acId)
  );
  criteria.forEach(({ expected }, index) => {
    if (expected === undefined) return;
    const { sourcePath, ...given } = expected;
    target.acceptanceCriteria[index].expected =
      sourcePath === undefined ? given : { ...given, sourceRef: sourceRefs.get(sourcePath).id };
  });
  return target;
}

function buildSkeletonFromMapping({ repository, subjectRevision, mapping, readSource }) {
  const normalized = normalizeMapping(mapping);
  if (!normalized.ok) return normalized;
  const { criteria } = normalized;
  const sources = readSourceRefs(criteria, readSource);
  if (!sources.ok) return sources;
  const { sourceRefs } = sources;
  return validated({
    schemaVersion: '1',
    target: targetWithExpected(repository, subjectRevision, criteria, sourceRefs),
    verification: criteria.map(({ acId }) => ({ acId, status: 'NOT_RUN' })),
    ...(sourceRefs.size === 0 ? {} : { artifacts: { refs: [...sourceRefs.values()] } }),
    gaps: {
      items: boundedGaps([
        'Skeleton from the mapping: no QA result is recorded yet, and no test report was read. ' +
          'Fill each AC with its status, basis, attempts or notRunReason, any missing expected ' +
          'value and source, and execution.runner and environment.os.' +
          (criteria.some(({ basis }) => basis !== undefined)
            ? ' The basis in the mapping is not recorded, because no AC has run.'
            : ''),
        ...criteria.map(({ acId, entries }) =>
          entries.length === 0
            ? `${acId}: NOT_RUN. no test is mapped`
            : `${acId}: NOT_RUN. mapped tests: ${entries.map(describeEntry).join('; ')}`
        ),
      ]),
    },
  });
}

/**
 * Evidence with every AC `NOT_RUN`. The ACs come from `acIds`, or from `mapping` (the one
 * `convertJunitToQaEvidence` takes), whose tests go to `gaps` and whose `expected` is kept.
 *
 * @param {{ repository: string, subjectRevision: string, acIds?: string[], mapping?: object,
 *   readSource?: (path: string) => Buffer }} input
 */
export function buildQaEvidenceSkeleton({
  repository,
  subjectRevision,
  acIds,
  mapping,
  readSource,
}) {
  if (mapping !== undefined) {
    return buildSkeletonFromMapping({ repository, subjectRevision, mapping, readSource });
  }
  if (
    !Array.isArray(acIds) ||
    acIds.length === 0 ||
    acIds.length > JUNIT_LIMITS.acceptanceCriteria
  ) {
    return failure(
      'SKELETON_AC_INVALID',
      `Give 1 to ${JUNIT_LIMITS.acceptanceCriteria} acceptance criterion ids`
    );
  }
  const ids = [];
  for (const raw of acIds) {
    const id = normalizeQaId(raw);
    if (id === null || ids.includes(id)) {
      return failure('SKELETON_AC_INVALID', `Invalid or duplicate AC id: ${raw}`);
    }
    ids.push(id);
  }
  return validated({
    schemaVersion: '1',
    target: targetFor(repository, subjectRevision, ids),
    verification: ids.map((acId) => ({ acId, status: 'NOT_RUN' })),
    gaps: {
      items: boundedGaps([
        'Skeleton: no QA result is recorded yet. Fill each AC with its status, basis, attempts ' +
          'or notRunReason, its expected value and source, and execution.runner and environment.os.',
      ]),
    },
  });
}

/**
 * Convert a JUnit XML report into QA evidence. The AC to test association comes only from
 * `mapping`; tests that no entry names are not used.
 *
 * @param {object} input
 * @param {string | Buffer} input.junit - the report bytes; the artifact sha256 is taken from them
 * @param {Record<string, Array<string | { glob: string }> | { tests: Array<string |
 *   { glob: string }>, expected?: { value: string, source?: string, sourcePath?: string },
 *   basis?: string }>} input.mapping - AC id to test names (exact `name` or
 *   `suite > ... > name`) or `{ glob }` patterns where `*` matches anything. The object form adds
 *   the caller's claims, written as given
 * @param {(path: string) => Buffer} [input.readSource] - reads an `expected.sourcePath`, relative to
 *   the repository; only its sha256 is written
 * @param {string} input.repository
 * @param {string} input.subjectRevision
 * @param {{ root: 'repository' | 'artifacts', path: string }} input.artifact - where the audit
 *   reads the report from (§3.5)
 * @param {string} [input.runner] - caller-reported test runner
 * @param {string} [input.os] - caller-reported test OS, never inferred from the converter
 * @param {boolean} [input.showMatchExamples] - include up to three report names on a complete AC miss
 * @param {string} [input.startedAt] - the run's start time, RFC 3339 with an offset, used only
 *   for testcases whose testsuite has no usable `timestamp` (node:test writes none). Never
 *   defaulted: without it such testcases give no attempt.
 * @param {string} [input.command] - the command that ran the tests, written to every attempt
 * @param {number} [input.exitCode] - the exit code of that whole run, written to every attempt
 *   as is. It is one value for the run, not per AC, so a run with a failing test gives a
 *   non-zero code that the audit reports as a mismatch on the passing ACs (§3.4). Neither is
 *   defaulted: without them `command` is left out and `exitCode` is null.
 */
export function convertJunitToQaEvidence({
  junit,
  mapping,
  repository,
  subjectRevision,
  artifact,
  readSource,
  runner,
  os,
  showMatchExamples = false,
  startedAt,
  command,
  exitCode,
}) {
  for (const [key, value] of Object.entries({ runner, os })) {
    if (value !== undefined && !isValidEnvironmentLabel(value)) {
      return failure(
        'JUNIT_ENVIRONMENT_INVALID',
        key +
          ' must be a non-blank string of at most ' +
          JUNIT_LIMITS.environmentLabelLength +
          ' characters'
      );
    }
  }
  if (startedAt !== undefined && !isRfc3339WithOffset(startedAt)) {
    return failure(
      'JUNIT_STARTED_AT_INVALID',
      'startedAt must be an RFC 3339 date-time with a time-zone offset, such as 2026-12-01T10:00:00Z'
    );
  }
  if (command !== undefined && !isValidCommand(command)) {
    return failure(
      'JUNIT_COMMAND_INVALID',
      `command must be a non-blank string of at most ${JUNIT_LIMITS.commandLength} characters`
    );
  }
  if (exitCode !== undefined && !isValidExitCode(exitCode)) {
    return failure(
      'JUNIT_EXIT_CODE_INVALID',
      `exitCode must be an integer from ${JUNIT_LIMITS.exitCodeMin} to ${JUNIT_LIMITS.exitCodeMax}`
    );
  }
  const parsed = parseJunitXml(junit);
  if (!parsed.ok) return parsed;
  const normalized = normalizeMapping(mapping);
  if (!normalized.ok) return normalized;
  if (
    !isObject(artifact) ||
    (artifact.root !== 'repository' && artifact.root !== 'artifacts') ||
    isArtifactPathRejected(artifact.path)
  ) {
    return failure(
      'JUNIT_ARTIFACT_PATH_INVALID',
      'The artifact needs root "repository" or "artifacts" and a relative path the audit can read'
    );
  }

  const entryCount = normalized.criteria.reduce((sum, { entries }) => sum + entries.length, 0);
  if (entryCount * parsed.testcases.length > JUNIT_LIMITS.matchPairs) {
    return failure(
      'JUNIT_TOO_LARGE',
      `Mapping entries times testcases exceeds ${JUNIT_LIMITS.matchPairs}; narrow the mapping`
    );
  }

  const sources = readSourceRefs(normalized.criteria, readSource);
  if (!sources.ok) return sources;
  const { sourceRefs } = sources;

  const gaps = [];
  const matchedLines = [];
  const used = new Set();
  let hasUnmatchedAc = false;
  let attemptsLeftOut = 0;
  let attemptsWritten = 0;
  const verification = normalized.criteria.map(({ acId, entries, basis }) => {
    const matched = new Set();
    const missing = [];
    for (const entry of entries) {
      const hits = parsed.testcases.filter((testcase) => entryMatches(entry, testcase));
      if (hits.length === 0) missing.push(describeEntry(entry));
      for (const hit of hits) {
        matched.add(hit);
        used.add(hit);
      }
    }
    if (missing.length > 0 && matched.size === 0) hasUnmatchedAc = true;
    const statuses = [...matched].map((testcase) =>
      testcase.outcome === 'pass' ? 'PASS' : testcase.outcome === 'skipped' ? 'SKIP' : 'FAIL'
    );
    if (missing.length > 0 || matched.size === 0) statuses.push('NOT_RUN');
    const status = statuses.reduce((worst, next) =>
      STATUS_SEVERITY[next] < STATUS_SEVERITY[worst] ? next : worst
    );

    const notPassing = [...matched].filter((testcase) => testcase.outcome !== 'pass');
    if (missing.length > 0 || notPassing.length > 0 || entries.length === 0) {
      const parts = [`${acId}: ${status}`];
      if (entries.length === 0) parts.push('no test is mapped');
      if (missing.length > 0) parts.push(`not in the JUnit report: ${missing.join('; ')}`);
      for (const outcome of ['failure', 'error', 'skipped']) {
        const names = notPassing
          .filter((t) => t.outcome === outcome)
          .map((t) => (t.suiteFailed ? `${t.fullName} (suite-level ${outcome})` : t.fullName));
        if (names.length > 0) parts.push(`${outcome}: ${names.join('; ')}`);
      }
      gaps.push(parts.join('. '));
    }
    if (matched.size > 0) {
      const names = [...matched].map((testcase) => testcase.fullName).join('; ');
      matchedLines.push(`${acId} matched ${matched.size} testcases: ${names}`);
    }

    const result = { acId, status };
    if (status === 'PASS' || status === 'FAIL') {
      if (basis !== undefined) result.basis = basis;
      const times = [...matched]
        .map((testcase) => testcase.startedAt ?? startedAt ?? null)
        .filter((time) => time !== null)
        .sort((a, b) => Date.parse(a) - Date.parse(b));
      if (times.length < matched.size) {
        attemptsLeftOut += 1;
        gaps.push(
          `${acId}: attempts are left out because ${matched.size - times.length} of ` +
            `${matched.size} matched testcases have no valid testsuite timestamp with a time-zone ` +
            'offset. Give the run start time with --started-at to record them.'
        );
      } else {
        attemptsWritten += 1;
        result.attempts = [
          {
            startedAt: times[0],
            status,
            logRef: JUNIT_ARTIFACT_ID,
            assertions: null,
            ...(command === undefined ? {} : { command }),
            exitCode: exitCode ?? null,
            exitCodeSource: exitCode === undefined ? EXIT_CODE_SOURCE : GIVEN_EXIT_CODE_SOURCE,
          },
        ];
      }
    }
    return result;
  });

  const unused = parsed.testcases.length - used.size;
  // command and exitCode live only in attempts, so they are dropped when a PASS / FAIL AC has no
  // attempts or when no AC has any.
  const dropping = attemptsLeftOut > 0 || attemptsWritten === 0;
  const dropped = [
    ...(command !== undefined && dropping ? ['command'] : []),
    ...(exitCode !== undefined && dropping ? ['exit code'] : []),
  ];
  const droppedFor =
    attemptsLeftOut > 0
      ? `the ${attemptsLeftOut} ${attemptsLeftOut === 1 ? 'AC' : 'ACs'} whose attempts are left out` +
        (attemptsWritten > 0 ? ' (recorded in the attempts of the other ACs)' : '')
      : 'any AC, because no AC has an attempt';
  // Per-AC gaps may be clipped. Keep the recovery step in the first item.
  const missingTime =
    attemptsLeftOut > 0
      ? ` Missing startedAt for ${attemptsLeftOut} ${attemptsLeftOut === 1 ? 'AC' : 'ACs'}. Supply --started-at.`
      : '';
  const total = normalized.criteria.length;
  const expectedWritten = normalized.criteria.filter(({ expected }) => expected).length;
  const withoutSource = normalized.criteria.filter(
    ({ expected }) => expected && expected.source === undefined
  ).length;
  // A given basis is not written for a SKIP / NOT_RUN AC, so count the results.
  const basisWritten = verification.filter(({ basis }) => basis).length;
  // The name of a field that some ACs lack, with their number unless it is all of them.
  const lacking = (name, written) => {
    if (written === total) return [];
    return [written === 0 ? name : `${name} for ${total - written} of ${total} ACs`];
  };
  const claimed = [
    ...(expectedWritten > 0 ? ['expected values'] : []),
    ...(basisWritten > 0 ? ['basis'] : []),
  ];
  const unfilled = [
    ...lacking('Expected values', expectedWritten),
    ...(withoutSource > 0 ? [`expected.source for ${withoutSource} of ${total} ACs`] : []),
    ...lacking('basis', basisWritten),
    'assertions',
    ...(command === undefined || dropped.includes('command') ? ['command'] : []),
    ...(exitCode === undefined || dropped.includes('exit code') ? ['exit code'] : []),
    ...(runner === undefined ? ['execution.runner'] : []),
    ...(os === undefined ? ['environment.os'] : []),
  ];
  gaps.unshift(
    `Converted from JUnit XML. ${unfilled.length > 1 ? `${unfilled.slice(0, -1).join(', ')} and ` : ''}` +
      `${unfilled.at(-1)} are not in JUnit and are left unfilled.` +
      (claimed.length > 0 ? ` Self-reported by the caller: ${claimed.join(' and ')}.` : '') +
      missingTime +
      (dropped.length === 0
        ? ''
        : ` The given ${dropped.join(' and ')} ${dropped.length === 1 ? 'is' : 'are'} not ` +
          `recorded for ${droppedFor}.`)
  );
  if (showMatchExamples === true && hasUnmatchedAc && parsed.testcases.length > 0) {
    // Unmapped names may be sensitive. Include them once, only by request.
    const examples = parsed.testcases
      .slice(0, 3)
      .map(({ fullName }) =>
        fullName.length > 96
          ? fullName.slice(0, 93).replace(/[\uD800-\uDBFF]$/, '') + '...'
          : fullName
      );
    gaps.splice(
      1,
      0,
      'JUnit examples (first names, possibly truncated): ' + JSON.stringify(examples)
    );
  }
  if (unused > 0) gaps.push(`${unused} testcases in the JUnit report are not mapped to any AC`);
  // Problems come first so that clipping to the gap limit drops the matched lists before them.
  gaps.push(...matchedLines);

  const target = targetWithExpected(repository, subjectRevision, normalized.criteria, sourceRefs);

  const result = validated({
    schemaVersion: '1',
    target,
    verification,
    artifacts: {
      refs: [
        {
          id: JUNIT_ARTIFACT_ID,
          root: artifact.root,
          path: artifact.path,
          sha256: sha256Hex(typeof junit === 'string' ? Buffer.from(junit, 'utf8') : junit),
        },
        ...sourceRefs.values(),
      ],
    },
    ...(runner === undefined ? {} : { execution: { runner } }),
    ...(os === undefined ? {} : { environment: { os } }),
    gaps: { items: boundedGaps(gaps) },
  });
  if (result.ok && entryCount > 0 && used.size === 0) result.noMappingHits = true;
  return result;
}
