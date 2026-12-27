// The completion-judge parts for task scope, derived from a task record (ADR-017 D6,
// docs/development/qa-evidence-contract.md §8.3.2). Pure: the caller reads the file.
//
// A task record is Markdown whose GFM task lines (`- [ ] …` / `- [x] …`) are the tasks. A checked
// box is a claim, not a proof, so every checked task becomes an unsupported claim whose only
// source is the checkbox: the assessment can then never be COMPLETE on the record alone (schema
// `unsupportedClaims`).
import { nonEmptyNfcString } from './promotion-candidates.mjs';

const TASK_LINE = /^\s*(?:[-*+]|\d{1,9}[.)])\s+\[([ xX])\]\s+(\S.*)$/;
const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const TASK_ID = /^[A-Z][A-Z0-9]*-\d+/;
// `$defs/artifactRef` maxLength, counted in code points as the schema validator counts it.
const REF_MAX_LENGTH = 200;

const cut = (text, length) => Array.from(text).slice(0, length).join('').trimEnd();

function taskRef(text) {
  const id = TASK_ID.exec(text);
  return id ? id[0] : cut(text, REF_MAX_LENGTH);
}

// The reference as output, from the redacted text. A leading id the redaction removed was part of a
// secret (`KEY-12` of a longer token), so it is not used.
function redactedRef(ref, redactedText, redact) {
  return TASK_ID.test(ref) && redactedText.startsWith(ref)
    ? redact(ref).text
    : cut(redactedText, REF_MAX_LENGTH);
}

// Room for the number `uniqueRefs` adds: ` (`, up to nine digits and `)`.
const NUMBER_MAX_LENGTH = 12;

// Claims must be unique (schema `uniqueItems`), and redaction can make different references equal,
// so a repeated one gets a number.
function uniqueRefs(refs) {
  const used = new Set();
  // The last number given per stem, so that many repeats do not each count from 2.
  const counts = new Map();
  return refs.map((ref) => {
    let unique = ref;
    if (used.has(ref)) {
      const stem = cut(ref, REF_MAX_LENGTH - NUMBER_MAX_LENGTH);
      let n = counts.get(stem) ?? 1;
      do unique = `${stem} (${++n})`;
      while (used.has(unique));
      counts.set(stem, n);
    }
    used.add(unique);
    return unique;
  });
}

// `key` is the reference before redaction, for comparison only. `ref` and `text` are redacted; a line
// is redacted as a whole, as a part of it can lose what marks it as a secret (`PASSWORD=`).
function taskLines(content, redact) {
  const tasks = [];
  let fence = null;
  for (const line of content.split(/\r?\n/)) {
    const marker = FENCE.exec(line);
    if (marker) {
      if (fence === null) fence = marker[1];
      else if (marker[1][0] === fence[0] && marker[1].length >= fence.length) fence = null;
      continue;
    }
    if (fence !== null) continue;
    const task = TASK_LINE.exec(line);
    const raw = task ? nonEmptyNfcString(task[2]) : null;
    if (raw === null) continue;
    const key = taskRef(raw);
    const { text } = redact(raw);
    tasks.push({ checked: task[1] !== ' ', key, ref: redactedRef(key, text, redact), text });
  }
  return tasks;
}

/**
 * @param {string} content - the task record
 * @param {(text: string) => { text: string }} redact - applied to every task text that is returned
 * @returns {{ judge: object, reason: null } | { judge: null, reason: string }} `reason` says why
 *   no judge parts could be derived
 */
export function deriveTaskJudge(content, redact) {
  const tasks = taskLines(content, redact);
  if (tasks.length === 0) {
    return { judge: null, reason: 'the tasks file has no GFM task line (- [ ] or - [x])' };
  }
  const claimed = tasks.filter((task) => task.checked);
  const seen = new Set();
  const duplicate = claimed.find(({ key }) => seen.has(key) || !seen.add(key));
  if (duplicate !== undefined) {
    return {
      judge: null,
      reason: `two checked task lines share the reference "${duplicate.ref}"`,
    };
  }
  return {
    judge: {
      tasks: { total: tasks.length, complete: claimed.length, unsupportedClaims: claimed.length },
      unsupportedClaims: uniqueRefs(claimed.map((task) => task.ref)).map((ref) => ({
        ref,
        claimSource: ['todo-checkbox'],
        missingEvidence: ['tests'],
      })),
      reasonCodes: claimed.length > 0 ? ['UNSUPPORTED_COMPLETION_CLAIM'] : [],
      evidence: [{ kind: 'tasks', state: 'present' }],
    },
    reason: null,
  };
}

// Task text is split at each character an evidence id cannot have (`[A-Za-z0-9._-]`,
// schemas/qa-evidence.schema.json `$defs/id`), one at a time: matching a run of several million
// id characters with `+` threw a RangeError on Node 22.24. Two or more dots separate ids
// (`AC-1..AC-7`), and leading or trailing `.`, `_` and `-` are punctuation, not part of the id
// ("see AC-7.", `__AC-9__`).
const NOT_ID_CHARACTER = /[^A-Za-z0-9._-]/;
// An id has at most 128 characters and a file name 255, so a longer token names neither.
const TOKEN_MAX_LENGTH = 255;
// prefix (ending in a letter, optionally followed by one separator) + number + optional parts
// that each start with a separator: `AC-7`, `AC-7.1`, `AC-7_a`, `LOGIN-AC-7`, `ac-7`, `AC7`,
// `S3-AC-1`. The prefix runs up to the number, so `AC-1-AC-7` has the prefix `AC-1-AC-`, and
// `S3-1` has `S3-`.
const ID_SHAPE = /^(.*[A-Za-z](?:[._-]|\d+-)?)(\d+)((?:[._-]+[A-Za-z0-9]+)*)$/;

function parseId(token) {
  const match = ID_SHAPE.exec(token);
  return match ? { prefix: match[1], base: match[1] + match[2], rest: match[3] } : null;
}

function idPrefix(id) {
  return parseId(id)?.prefix ?? null;
}

const isSeparator = (c) => c === '.' || c === '_' || c === '-';

// Trims leading and trailing separators with index loops: a regex such as /[._-]+$/ takes
// quadratic time on a long run of separators.
function trimSeparators(piece) {
  let start = 0;
  let end = piece.length;
  while (start < end && isSeparator(piece[start])) start++;
  while (end > start && isSeparator(piece[end - 1])) end--;
  return piece.slice(start, end);
}

const EXTENSION = /^[A-Za-z][A-Za-z0-9]*$/;

// The longest evidence prefix that `stem` starts with, followed by a number.
function knownPrefix(stem, prefixes) {
  let found = null;
  for (const prefix of prefixes) {
    if (prefix.length <= (found?.length ?? 0) || !stem.startsWith(prefix)) continue;
    if (/[0-9]/.test(stem[prefix.length] ?? '')) found = prefix;
  }
  return found;
}

// The id a token names, or null when its prefix is not one the evidence uses. A file name
// (`AC-7.md`, `ac-1-login.test.mjs`, `AC-1_step2.png`) loses its extensions, and then the words
// after the number, so it is compared as `AC-7`, `ac-1` and `AC-1`. A number after `.` stays
// (`AC-7.2.md` is `AC-7.2`); one after `_` or `-` goes, as it is usually a sequence number, a date
// or a size (`AC-7_01.png`). A token the evidence has as a whole, with or without its extensions,
// is kept. Without an extension the words stay: `AC-1-login`, `AC-7-v2` and `AC-1-7` cannot be
// told from a sub-id by their syntax alone.
function idOf(token, known, prefixes) {
  if (known.has(token)) return token;
  let stem = token;
  for (;;) {
    const dot = stem.lastIndexOf('.');
    if (dot < 0 || !EXTENSION.test(stem.slice(dot + 1))) break;
    const shorter = trimSeparators(stem.slice(0, dot));
    if (knownPrefix(shorter, prefixes) === null) break;
    stem = shorter;
    if (known.has(stem)) return stem;
  }
  if (stem === token) return prefixes.has(idPrefix(token)) ? token : null;
  // The number and the `.`-separated numbers right after it.
  const prefix = knownPrefix(stem, prefixes);
  const [number, ...parts] = stem.slice(prefix.length).split(/([._-]+)/);
  if (!/^\d+$/.test(number)) return null;
  let id = prefix + number;
  for (let i = 0; parts[i] === '.' && /^\d+$/.test(parts[i + 1]); i += 2) {
    id += parts[i] + parts[i + 1];
  }
  return id;
}

/**
 * IDs written in the task lines that the evidence has no criterion for. Only IDs with a prefix the
 * evidence itself uses are compared: the prefix is everything before the id number, case
 * included (`AC-` for `AC-1` and `AC-7.1`, `LOGIN-AC-` for `LOGIN-AC-1`, `S3-AC-` for `S3-AC-1`,
 * `ac-` for `ac-1`, `AC` for `AC1`), so `TASK-2` and `S3` are never reported. Guidance only: the
 * result says nothing about the AC population and changes no judgement.
 *
 * Forms this does not handle: an id inside a part that was redacted (a long path can look like a
 * secret), an id whose prefix has no letter (`1.2`), an id with letters right
 * after the number (`AC-50x`), a range written with one separator (`AC-1-AC-7` is one token with
 * the prefix `AC-1-AC-`, so nothing is listed), a word joined before the id (`test_AC-7`), a
 * sub-id after `.` and a letter (`AC-7.a` is read as `AC-7` with an extension unless the evidence
 * has `AC-7.a`), a sub-id after `-` when nothing separates the prefix (`AC7-2` has the prefix
 * `AC7-`, as `S3-2` has `S3-`), and words after the number without an extension: `AC-1-login` and `AC-1-7` are
 * listed as ids of their own when the evidence has only `AC-1`, and `AC-7-v2` gets the prefix
 * `AC-7-v`, so nothing is listed. A file name loses its extensions and what follows the number
 * (`AC-1_screenshot.png` and `AC-1-2.png` are `AC-1`), except numbers after `.`.
 *
 * @param {string} content - the task record
 * @param {string[]} evidenceAcIds - the acIds the evidence reports
 * @param {(text: string) => { text: string }} redact - applied to the task text and to each id
 * @returns {string[]} in the order they first appear
 */
export function taskAcIdsMissingFromEvidence(content, evidenceAcIds, redact) {
  const known = new Set(evidenceAcIds);
  const prefixes = new Set(evidenceAcIds.map(idPrefix).filter((prefix) => prefix !== null));
  const missing = [];
  for (const { text } of taskLines(content, redact)) {
    for (const run of text.split(NOT_ID_CHARACTER)) {
      for (const piece of run.split('..')) {
        const token = trimSeparators(piece);
        if (token.length > TOKEN_MAX_LENGTH) continue;
        const id = idOf(token, known, prefixes);
        if (id !== null && !known.has(id) && !missing.includes(id)) missing.push(id);
      }
    }
  }
  return missing.map((id) => redact(id).text);
}
