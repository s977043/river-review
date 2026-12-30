/**
 * Tests for findMissingGuardsAndNonGoals in scripts/validate-skills.mjs.
 *
 * `\b` after a Japanese heading never matched, so a skill with `## 非目的`
 * was still warned for missing Non-goals.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { findMissingGuardsAndNonGoals } from '../scripts/validate-skills.mjs';

const GUARDS = '## False-positive guards\n\n- x\n';
const skillWith = (body) => ({ metadata: { tags: [] }, body });

describe('findMissingGuardsAndNonGoals', () => {
  for (const heading of [
    '## 非目的',
    '## 非目的（Non-goals）',
    '## 非目的 (Non-goals)',
    '## Non-goals',
  ]) {
    test(`detects Non-goals heading: ${heading}`, () => {
      assert.deepEqual(
        findMissingGuardsAndNonGoals(skillWith(`${heading}\n\n- x\n\n${GUARDS}`)),
        []
      );
    });
  }

  test('reports Non-goals when no such heading exists', () => {
    assert.deepEqual(findMissingGuardsAndNonGoals(skillWith(`## 概要\n\n${GUARDS}`)), [
      'Non-goals',
    ]);
  });

  test('does not treat a longer Japanese word as the 非目的 heading', () => {
    assert.deepEqual(findMissingGuardsAndNonGoals(skillWith(`## 非目的論\n\n${GUARDS}`)), [
      'Non-goals',
    ]);
  });

  test('detects the Japanese false-positive guard heading', () => {
    assert.deepEqual(
      findMissingGuardsAndNonGoals(skillWith('## 非目的\n\n- x\n\n## 誤検知ガード\n\n- y\n')),
      []
    );
  });
});
