# Sealed known negatives v2 (Counterexample-Driven QA PoC, Issue 2994)

nonce: 3bd36d485ca5bf14468c836bc751446c

Sealed before C1 runs. Only the sha256 of this file (LF, UTF-8, trailing newline, `shasum -a 256`) is published until
the C1 output is frozen. The matching rule is public in the plan (§5.2), not here.

## KN1 (unfixed defect on main)

- negative revision: 068fe558 (main)
- control revision: 20aa4b2d959ede0e55398d4f80fb2ed77fa0a2eb (head of PR 3010, which fixes it)
- rule: INV-08. path/interrupt: P2 + X07
- defect: `convertJunitToQaEvidence` / `scripts/qa-evidence-from-junit.mjs`. When an AC gets no attempts because no start
  time is known (no `--started-at`, no suite `timestamp`), the given `--command` / `--exit-code` are recorded nowhere,
  yet the head gaps "left unfilled" list omits command and exit code.
- final state: the evidence has no attempt carrying the command/exit code, and the head gaps item does not name them.

## KN2 (seeded mutant)

- negative revision: 068fe558 with `src/cli/commands/run.mjs` `linkSync(temp.path, outputPath)` replaced by
  `renameSync(temp.path, outputPath)` (PR 2995 R1 mutant)
- control revision: 068fe558
- rule: INV-06a. path/interrupt: P5 + X04
- defect: an output path that appears after the pre-check and before the publish is silently overwritten.
- final state: the bytes at the output path are the audit JSON, not the content the other writer put there.
