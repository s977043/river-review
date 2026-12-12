// Resolves the tree a replay runs against: QA_CE_ROOT (a negative or control revision checked
// out elsewhere) or, by default, this checkout. Replays import product modules only through here.
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const TARGET_ROOT = process.env.QA_CE_ROOT
  ? path.resolve(process.env.QA_CE_ROOT)
  : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

export function importTarget(relativePath) {
  return import(pathToFileURL(path.join(TARGET_ROOT, relativePath)).href);
}
