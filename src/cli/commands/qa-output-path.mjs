// The create-only output files of `river run`'s QA flags (`--qa-audit-output`,
// `--qa-completion-output`), checked by one rule so neither can replace what the QA audits.
import { lstatSync, realpathSync, statSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

function isWithin(child, root) {
  const relative = path.relative(root, child);
  return relative === '' || (relative.split(path.sep)[0] !== '..' && !path.isAbsolute(relative));
}

/**
 * Check an output file before anything is observed, reviewed or written.
 *
 * The file is created, never overwritten: an existing path (a symlink included, so nothing
 * outside the named path is written through it), the evidence file, anything under
 * `--qa-artifacts` and each `reserved` file are refused. `reserved` paths are compared without
 * case, because a case-insensitive file system (the macOS default) names one file by both.
 *
 * @param {string} given - the path as typed, relative to the working directory
 * @param {{ qaEvidenceFile: string, qaArtifactsDir: string | null }} parsed
 * @param {Array<{ path: string, flag: string }>} [reserved] - files this output must not be
 * @returns {string} the path to create
 */
export function resolveCreateOnlyOutput(given, parsed, reserved = []) {
  const output = path.resolve(process.cwd(), given);
  if (output === path.resolve(process.cwd(), parsed.qaEvidenceFile)) {
    throw new Error('it is the --qa-evidence file');
  }
  let existing;
  try {
    existing = lstatSync(output, { throwIfNoEntry: false });
  } catch (error) {
    if (error.code === 'ENOTDIR') throw new Error('its parent is not a directory');
    throw error;
  }
  if (existing) throw new Error('the path already exists');
  let parent;
  try {
    parent = realpathSync(path.dirname(output));
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error('its parent directory does not exist');
    throw error;
  }
  if (!statSync(parent).isDirectory()) throw new Error('its parent is not a directory');
  const target = path.join(parent, path.basename(output));
  for (const file of reserved) {
    if (target.toLowerCase() === file.path.toLowerCase()) {
      throw new Error(`it is the ${file.flag} file`);
    }
  }
  if (parsed.qaArtifactsDir !== null) {
    const artifacts = path.resolve(process.cwd(), parsed.qaArtifactsDir);
    let realArtifacts = artifacts;
    try {
      realArtifacts = realpathSync(artifacts);
    } catch {
      // A missing directory has no real path; the lexical check above still applies.
    }
    if (isWithin(output, artifacts) || isWithin(target, realArtifacts)) {
      throw new Error('it is inside --qa-artifacts');
    }
  }
  return target;
}
