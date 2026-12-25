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

function taskRef(text) {
  const id = TASK_ID.exec(text);
  if (id) return id[0];
  return Array.from(text).slice(0, REF_MAX_LENGTH).join('').trimEnd();
}

function taskLines(content) {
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
    const text = task ? nonEmptyNfcString(task[2]) : null;
    if (text !== null) tasks.push({ checked: task[1] !== ' ', ref: taskRef(text), text });
  }
  return tasks;
}

/**
 * @param {string} content - the task record
 * @returns {{ judge: object, reason: null } | { judge: null, reason: string }} `reason` says why
 *   no judge parts could be derived
 */
export function deriveTaskJudge(content) {
  const tasks = taskLines(content);
  if (tasks.length === 0) {
    return { judge: null, reason: 'the tasks file has no GFM task line (- [ ] or - [x])' };
  }
  const claimed = tasks.filter((task) => task.checked).map((task) => task.ref);
  const duplicate = claimed.find((ref, index) => claimed.indexOf(ref) !== index);
  if (duplicate !== undefined) {
    return { judge: null, reason: `two checked task lines share the reference "${duplicate}"` };
  }
  return {
    judge: {
      tasks: { total: tasks.length, complete: claimed.length, unsupportedClaims: claimed.length },
      unsupportedClaims: claimed.map((ref) => ({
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

const ID_TOKEN = /(?<![A-Za-z0-9-])([A-Z][A-Z0-9]*)-(\d+)(?![A-Za-z0-9])/g;

/**
 * IDs written in the task lines that the evidence has no criterion for. Only IDs with a prefix the
 * evidence itself uses (`AC` for `AC-1`) are compared, so `TASK-2` is never reported. Guidance
 * only: the result says nothing about the AC population and changes no judgement.
 *
 * @param {string} content - the task record
 * @param {string[]} evidenceAcIds - the acIds the evidence reports
 * @returns {string[]} in the order they first appear
 */
export function taskAcIdsMissingFromEvidence(content, evidenceAcIds) {
  const known = new Set(evidenceAcIds);
  const prefixes = new Set(evidenceAcIds.map((id) => /^(.*)-\d+$/.exec(id)?.[1]));
  const missing = [];
  for (const { text } of taskLines(content)) {
    for (const [id, prefix] of text.matchAll(ID_TOKEN)) {
      if (prefixes.has(prefix) && !known.has(id) && !missing.includes(id)) missing.push(id);
    }
  }
  return missing;
}
