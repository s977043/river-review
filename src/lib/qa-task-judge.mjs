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
    if (text !== null) tasks.push({ checked: task[1] !== ' ', ref: taskRef(text) });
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
