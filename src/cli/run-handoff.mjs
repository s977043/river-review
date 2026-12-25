import { randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { isAbsolute } from 'node:path';
import { getHeadSha, isWorkingTreeDirty } from '../lib/git.mjs';
import { changedFiles } from '../lib/file-handoff-git.mjs';
import { projectHandoff } from '../lib/file-handoff.mjs';
import { formatHandoff } from './file-handoff.mjs';
import { deriveRunGate } from '../lib/run-gate.mjs';

// Never bind an uncommitted working tree to a commit. Do not infer execution
// evidence from the review, even if a unit completed without findings.
export async function writeRunHandoff(target, context, result) {
  const { repoRoot, mergeBase: base, commitSha: head, dirty, reviewFileScope: fileScope } = context;
  if (
    !isAbsolute(target) ||
    !/[.](json|md)$/.test(target) ||
    dirty !== false ||
    (await getHeadSha(repoRoot)) !== head ||
    (await isWorkingTreeDirty(repoRoot)) !== false
  )
    throw Error('Unavailable handoff');
  const changes = changedFiles(base, head, repoRoot);
  const manifest = { base, head, runId: randomUUID(), changes, complete: true };
  const input = {
    base,
    head,
    runId: manifest.runId,
    findings: result?.findings ?? [],
    reviewCoverage: { ...result?.reviewCoverage, fileScope },
  };
  const report = projectHandoff(manifest, input);
  report.reviewState = result
    ? 'result_available'
    : !report.scopeComplete || fileScope?.selected?.length
      ? 'unknown'
      : changes.length
        ? 'excluded'
        : 'empty';
  report.llmNotExecuted = !result || result.llmNotExecuted === true;
  let output;
  if (target.endsWith('.md')) {
    const existing = result ? { ...result, ...deriveRunGate(result) } : {};
    output = 'Review state: ' + report.reviewState + '\n\n' + formatHandoff(report, existing);
  } else output = JSON.stringify(report);
  writeFileSync(target, output + '\n', { flag: 'wx', mode: 0o600 });
}
