// #3182: synthetic, offline, no production QA verdict or external I/O beyond stdin/stdout.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual as same } from 'node:util';

const fixture = 'b6a5ad7a2645ea7465aa30f905ac7c770dd87a4779f3d010869261fe93f54055';

function inspect(spec, snapshot) {
  const id = spec.key.split('@')[0];
  const tests = snapshot.tests.filter((t) => t.key.split('@')[0] === id);
  const reasons = [];
  const result = { key: spec.key, source: spec.approval, reasons };
  const [test] = tests;
  if (!test) reasons.push('missing');
  else if (tests.length !== 1 || !spec.approval) reasons.push('review');
  else if (test.key !== spec.key) reasons.push('expired');
  else if (test.sha !== snapshot.head) reasons.push('revision');
  else if (
    snapshot.independent !== true ||
    !spec.links.some((link) => same(link, test.link)) ||
    !same(test.given, spec.given) ||
    !same(test.when, spec.when) ||
    !Array.isArray(test.observed) ||
    !Array.isArray(test.expected)
  ) {
    reasons.push('review');
  } else {
    result.axes = {
      implementation: same(spec.then, test.observed),
      expectation: same(spec.then, test.expected),
      execution: same(test.observed, test.expected),
    };
    if (!result.axes.implementation) reasons.push('implementation');
    if (!result.axes.expectation) reasons.push('expectation');
  }
  return result;
}

const input = readFileSync(0);
if (createHash('sha256').update(input).digest('hex') !== fixture) {
  throw new Error('Only the pinned PlanGate #1771 synthetic fixture is accepted');
}
const { specs, cases } = JSON.parse(input);
const rows = cases.map((snapshot) => {
  const { id, repo, base, head, tree, path, active, tests } = snapshot;
  const details = active.map((key) =>
    inspect(
      specs.find((s) => s.key === key),
      snapshot
    )
  );
  // A narrow reference only: missing test and wrong revision, not auditQaEvidence.
  const reference = [];
  if (tests.length < active.length) reference.push('missing');
  if (tests.some((t) => t.sha !== head)) reference.push('revision');
  const shadow = [...new Set(details.flatMap((item) => item.reasons))];
  return { id, repo, base, head, tree, path, reference, shadow, details };
});
process.stdout.write(JSON.stringify({ fixture, rows }, null, 2) + '\n');
