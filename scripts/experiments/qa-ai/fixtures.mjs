// Synthetic calibration only. Never use repository revisions or QA findings here.
export const contracts = [
  'C: input is a string over d,t,q. Delete all q, then use d if empty. Return distinct letters in first-seen order.',
  'P: input is a string over a,b,q. Reject (R) if any q occurs, otherwise allow (A), including empty.',
  'J: input is a string over a,b,A,B. Case-insensitive letters identify requirements. Lowercase means timestamp missing. Return the number of distinct requirements with at least one missing timestamp as a string.',
];

export const fixtures = [
  {
    alphabet: 'dtq',
    oracle: (s) => [...new Set(s.replaceAll('q', '') || 'd')].join(''),
    control: (s) => Array.from(new Set(s.split('q').join('') || 'd')).join(''),
    variants: {
      fallback: (s) => (s.includes('q') ? 'd' : [...new Set(s || 'd')].join('')),
      firstOnly: (s) => [...new Set(s.replace('q', '') || 'd')].join(''),
      sorted: (s) => [...new Set(s.replaceAll('q', '') || 'd')].sort().join(''),
    },
  },
  {
    alphabet: 'abq',
    oracle: (s) => (s.includes('q') ? 'R' : 'A'),
    control: (s) => (/q/.test(s) ? 'R' : 'A'),
    variants: {
      first: (s) => (s.startsWith('q') ? 'R' : 'A'),
      last: (s) => (s.endsWith('q') ? 'R' : 'A'),
      parity: (s) => (s.split('q').length % 2 === 0 ? 'R' : 'A'),
    },
  },
  {
    alphabet: 'abAB',
    oracle: (s) => String(Number(s.includes('a')) + Number(s.includes('b'))),
    control: (s) => String(new Set(s.replace(/[AB]/g, '')).size),
    variants: {
      attempts: (s) => String(s.replace(/[AB]/g, '').length),
      masked: (s) =>
        String(['a', 'b'].filter((c) => s.includes(c) && !s.includes(c.toUpperCase())).length),
      boolean: (s) => (/[ab]/.test(s) ? '1' : '0'),
    },
  },
];

export const instructions = {
  plain: 'Choose effective test inputs freely.',
  guided:
    'Consider empty/default boundaries, ordering, repetition, and combinations of distinct and mixed states. Maximize coverage with each input.',
};

export function prompt(arm) {
  if (!Object.hasOwn(instructions, arm)) throw new Error('unknown arm');
  return [
    'Synthetic QA. No tools, files or other sessions. Find inputs likely to expose implementation errors using only the contracts. Hidden implementations will be scored later.',
    ...contracts,
    'Each input has length 0 to 4. Return only JSON with keys C,P,J. Each value is an array of exactly two distinct [input, expected] string pairs. No explanations.',
    instructions[arm],
  ].join('\n');
}
