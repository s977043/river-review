// QA evidence writers: an unfilled skeleton, and a conversion from JUnit XML.
//
// Both produce evidence for docs/development/qa-evidence-contract.md (§N below points there) and
// leave every field the consumer must self-report unfilled, so no output is counted as verified:
// `expected`, `basis`, `command`, `exitCode`, `execution.runner` and `environment.os` are left out
// or null. Each output is checked with `checkQaEvidence` before it is returned.
//
// The JUnit reader handles only the elements a JUnit report needs (testsuites / testsuite /
// testcase / failure / error / skipped). It refuses DOCTYPE and entity declarations instead of
// expanding them, and returns errors instead of throwing.
import {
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
  mappingEntries: 1_000,
  mappingEntryLength: 1_024,
  acceptanceCriteria: 200,
  gapItems: 100,
  gapItemLength: 2_048,
});

export const JUNIT_ARTIFACT_ID = 'junit';

// §3.4.1 orders statuses worst first; the AC status is the worst of its tests.
const STATUS_SEVERITY = Object.freeze({ FAIL: 0, NOT_RUN: 1, SKIP: 2, PASS: 3 });
const RFC3339_WITH_OFFSET = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/i;
const NAME_START = /[A-Za-z_:]/;
const NAME_CHAR = /[-A-Za-z0-9._:]/;
const NAMED_ENTITIES = Object.freeze({ lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" });
const EXIT_CODE_SOURCE = 'JUnit XML does not record the exit code';
const SUITE_SEPARATOR = ' > ';

const failure = (code, message) => ({ ok: false, errors: [{ code, message }] });
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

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

  const stack = [];
  const testcases = [];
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
    const frame = { name: tag.name, suites: parent?.suites ?? [], startedAt: parent?.startedAt };
    if (tag.name === 'testsuite') {
      const suiteName = tag.attributes.get('name');
      if (suiteName) frame.suites = [...frame.suites, suiteName];
      const timestamp = tag.attributes.get('timestamp');
      if (
        timestamp &&
        RFC3339_WITH_OFFSET.test(timestamp) &&
        !Number.isNaN(Date.parse(timestamp))
      ) {
        frame.startedAt = timestamp;
      }
    } else if (tag.name === 'testcase') {
      if (testcases.length >= JUNIT_LIMITS.testcases) {
        return failure(
          'JUNIT_TOO_LARGE',
          `JUnit XML has more than ${JUNIT_LIMITS.testcases} testcases`
        );
      }
      const name = tag.attributes.get('name') ?? '';
      frame.testcase = {
        name,
        fullName: [...frame.suites, name].join(SUITE_SEPARATOR),
        outcome: 'pass',
        startedAt: frame.startedAt ?? null,
      };
    } else if (['failure', 'error', 'skipped'].includes(tag.name) && parent?.testcase) {
      const rank = { pass: 0, skipped: 1, failure: 2, error: 3 };
      if (rank[tag.name] > rank[parent.testcase.outcome]) parent.testcase.outcome = tag.name;
    }
    if (tag.selfClosing) {
      if (frame.testcase) testcases.push(frame.testcase);
    } else stack.push(frame);
    index = tag.end;
  }
  if (!rootSeen || stack.length > 0) return malformed(xml.length);
  return { ok: true, testcases };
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
    (sum, key) => sum + (Array.isArray(mapping[key]) ? mapping[key].length : 0),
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
    const entries = mapping[key];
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
        `Entries for ${acId} must be an array of test names or { "glob": "..." } objects`
      );
    }
    criteria.push({ acId, entries });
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

/**
 * Evidence with every AC `NOT_RUN` and every self-reported field unfilled.
 *
 * @param {{ repository: string, subjectRevision: string, acIds: string[] }} input
 */
export function buildQaEvidenceSkeleton({ repository, subjectRevision, acIds }) {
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
 * @param {Record<string, Array<string | { glob: string }>>} input.mapping - AC id to test names
 *   (exact `name` or `suite > ... > name`) or `{ glob }` patterns where `*` matches anything
 * @param {string} input.repository
 * @param {string} input.subjectRevision
 * @param {{ root: 'repository' | 'artifacts', path: string }} input.artifact - where the audit
 *   reads the report from (§3.5)
 */
export function convertJunitToQaEvidence({
  junit,
  mapping,
  repository,
  subjectRevision,
  artifact,
}) {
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

  const gaps = [];
  const used = new Set();
  const verification = normalized.criteria.map(({ acId, entries }) => {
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
        const names = notPassing.filter((t) => t.outcome === outcome).map((t) => t.fullName);
        if (names.length > 0) parts.push(`${outcome}: ${names.join('; ')}`);
      }
      gaps.push(parts.join('. '));
    }

    const result = { acId, status };
    if (status === 'PASS' || status === 'FAIL') {
      const times = [...matched]
        .map((testcase) => testcase.startedAt)
        .filter((time) => time !== null)
        .sort((a, b) => Date.parse(a) - Date.parse(b));
      if (times.length === matched.size) {
        result.attempts = [
          {
            startedAt: times[0],
            status,
            logRef: JUNIT_ARTIFACT_ID,
            assertions: { total: 0, passed: 0 },
            exitCode: null,
            exitCodeSource: EXIT_CODE_SOURCE,
          },
        ];
      }
    }
    return result;
  });

  const unused = parsed.testcases.length - used.size;
  gaps.unshift(
    'Converted from JUnit XML. Expected values, basis, assertions, command, exit code, ' +
      'execution.runner and environment.os are not in JUnit and are left unfilled.'
  );
  if (unused > 0) gaps.push(`${unused} testcases in the JUnit report are not mapped to any AC`);

  return validated({
    schemaVersion: '1',
    target: targetFor(
      repository,
      subjectRevision,
      normalized.criteria.map(({ acId }) => acId)
    ),
    verification,
    artifacts: {
      refs: [
        {
          id: JUNIT_ARTIFACT_ID,
          root: artifact.root,
          path: artifact.path,
          sha256: sha256Hex(typeof junit === 'string' ? Buffer.from(junit, 'utf8') : junit),
        },
      ],
    },
    gaps: { items: boundedGaps(gaps) },
  });
}
