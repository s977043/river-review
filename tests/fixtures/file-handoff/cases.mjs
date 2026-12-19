// The manifest and reviewed artifact are independent inputs.
export const identity = { runId: 'run1', base: 'a'.repeat(40), head: 'b'.repeat(40) };
export function fixture() {
  const changes = ['batch', 'template', 'config', 'large'].map((path) => ({ path, status: 'M' }));
  const input = {
    ...identity,
    reviewCoverage: {
      fileScope: {
        selected: ['batch', 'template'],
        excluded: [
          { path: 'config', reasonCode: 'configured_exclusion' },
          { path: 'large', reasonCode: 'diff_optimization' },
        ],
      },
      units: [
        { id: 'one', subjects: ['batch', 'template'], status: 'completed' },
        { id: 'two', subjects: ['batch'], status: 'failed' },
      ],
    },
    findings: [],
    bindings: [{ path: 'template', ref: 'qa1' }],
    evidence: [
      { ...identity, path: 'template', ref: 'qa1', method: 'integration', execution: 'observed' },
    ],
    questions: [
      {
        path: 'template',
        owner: 'DB team',
        reason: 'Legacy syntax',
        impact: 'Output changes',
        step: 'Count uses',
        options: 'Migrate if present',
      },
    ],
  };
  return { manifest: { ...identity, changes, complete: true }, input };
}
export const cases = [
  ['baseline', () => {}, 'observed'],
  [
    'missing',
    (x) => {
      x.evidence = [];
    },
    'unknown',
  ],
  [
    'wrong revision',
    (x) => {
      x.evidence[0].head = 'c'.repeat(40);
    },
    'unknown',
  ],
  [
    'wrong run',
    (x) => {
      x.evidence[0].runId = 'r2';
    },
    'unknown',
  ],
  [
    'wrong target',
    (x) => {
      x.evidence[0].path = 'batch';
    },
    'unknown',
  ],
  ['ambiguous', (x) => x.evidence.push({ ...x.evidence[0] }), 'unknown'],
  [
    'blocked',
    (x) => {
      x.evidence[0].execution = 'blocked';
    },
    'blocked',
  ],
  [
    'not run',
    (x) => {
      x.evidence[0].execution = 'unexecuted';
    },
    'unexecuted',
  ],
];
