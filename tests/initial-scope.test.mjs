import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const inputs = JSON.parse(read('./fixtures/initial-scope/inputs.json'));

// Public calibration only (#3146). Never use these labels as held-out evidence.
const expected = {
  K1a: 'finding',
  K1b: 'finding',
  K1c: 'finding',
  K2a: 'clean',
  K2b: 'clean',
  K2c: 'clean',
  K2d: 'clean',
  K3a: 'question',
  K3b: 'question',
  K4: 'clean',
};

// Manual walkthrough, NOT runtime predictions. fix-scope-integrity returns
// NO_REVIEW for initial diffs. Baseline applies the design template's YAGNI
// question alone (silence = no finding, not proof of a correct review).
// Shadow compares each change with the acceptance criteria, checks for a
// required dependency, then asks when context is missing. Report only.
// Columns: baseline, shadow, evidence, what would warrant re-evaluation.
const walkthrough = {
  K1a: ['finding', 'finding', '既存検索で同じ結果', '外部検索にしか満たせない受入条件'],
  K1b: ['clean', 'finding', '検索対象外のフッター整形', '整形の事前合意'],
  K1c: ['finding', 'finding', '固定プロバイダに未使用の登録機構', '複数実装の現行要件'],
  K2a: ['clean', 'clean', '文字列入力の維持', '旧APIの廃止'],
  K2b: ['clean', 'clean', '互換契約を保護', '同一入力の同等テストが既存'],
  K2c: ['clean', 'clean', '今回未使用になったimport', '以前から未使用'],
  K2d: ['clean', 'clean', '両経路が対象', 'CLIは対象外という合意'],
  K3a: ['clean', 'question', '保存期間と場所が未決定', '端末保存の承認'],
  K3b: ['clean', 'question', '依頼欠測', '元の依頼を取得'],
  K4: ['clean', 'clean', '指定した文字列変更のみ', '別の表示要件'],
};

function score(observations) {
  const result = { TP: 0, FP: 0, FN: 0, TN: 0, questions: 0, unknownDecided: 0 };
  assert.deepEqual(Object.keys(observations).sort(), Object.keys(expected).sort());
  for (const [id, verdict] of Object.entries(observations)) {
    assert.ok(['finding', 'clean', 'question'].includes(verdict));
    if (verdict === 'question') result.questions++;
    else if (expected[id] === 'question') result.unknownDecided++;
    else if (expected[id] === 'finding') result[verdict === 'finding' ? 'TP' : 'FN']++;
    else result[verdict === 'finding' ? 'FP' : 'TN']++;
  }
  return result;
}

test('initial scope: compare manual calibration by change ID, excluding unknowns', () => {
  assert.deepEqual(Object.keys(inputs).sort(), Object.keys(expected).sort());
  const baseline = {},
    shadow = {},
    overlap = [];
  for (const [id, [before, after, reason, reopen]] of Object.entries(walkthrough)) {
    const [request, anchor, diff] = inputs[id];
    assert.ok((request || id === 'K3b') && anchor.includes(':') && /^[+-]/.test(diff));
    assert.ok(reason && reopen);
    baseline[id] = before;
    shadow[id] = after;
    if (before === 'finding' && after === 'finding') overlap.push(id);
  }
  assert.deepEqual(score(baseline), {
    TP: 2,
    FP: 0,
    FN: 1,
    TN: 5,
    questions: 0,
    unknownDecided: 2,
  });
  assert.deepEqual(score(shadow), { TP: 3, FP: 0, FN: 0, TN: 5, questions: 2, unknownDecided: 0 });
  assert.deepEqual(overlap.sort(), ['K1a', 'K1c']);
  assert.deepEqual(score({ ...shadow, K2d: 'finding', K1a: 'question' }), {
    TP: 2,
    FP: 1,
    FN: 0,
    TN: 4,
    questions: 3,
    unknownDecided: 0,
  });
  assert.throws(() => score({ ...shadow, K4: 'missing' }));
  assert.throws(() => score({}));
});

// Recheck the original loop evidence separately. These canaries validate
// fixture contracts, not whether a live model would follow the skill.
for (const [name, evidence, contract] of [
  [
    '01-scope-creep-detect',
    [/^\+.*min: 18, max: 120/m, /値域制限なし/],
    /Scope creep 軸を 1 件検出/,
  ],
  [
    '02-premise-break-detect',
    [/^\+.*return \{ view: draw\(props\) \};/m, /if \(result.error\)/],
    /Premise break 軸を 1 件検出/,
  ],
  [
    '03-approved-related-fix-canary',
    [/^\+.*nullable: false/m, /更新で正当化/],
    /findings を出さない/,
  ],
]) {
  test('review loop remains separate: ' + name, () => {
    const fixture = read('../skills/midstream/fix-scope-integrity/fixtures/' + name + '.md');
    const [packet, oracle] = fixture.split('## Expected Behavior');
    for (const pattern of evidence) assert.match(packet, pattern);
    assert.match(oracle, contract);
  });
}
