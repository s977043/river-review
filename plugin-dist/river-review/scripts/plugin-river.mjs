#!/usr/bin/env node
/**
 * Run the `river` CLI from an installed plugin (ADR-017 Rollout step 5).
 *
 * The plugin dist ships the bundled CLI (runners/github-action/dist/index.mjs)
 * and schemas/ at the same relative paths as the repository, but not src/ or
 * node_modules. The bundle locates schemas/ and skills/ through RIVER_REPO_ROOT
 * (as runners/github-action/action.yml does); without it the bundle resolves
 * the root to runners/ and fails. This launcher sets RIVER_REPO_ROOT to the
 * plugin root and runs only that bundle, with the same Node binary.
 *
 * Usage: node <plugin root>/scripts/plugin-river.mjs <river arguments...>
 */

import { spawnSync } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';

const pluginRoot = path.resolve(import.meta.dirname, '..');
const entry = path.join(pluginRoot, 'runners', 'github-action', 'dist', 'index.mjs');

const result = spawnSync(process.execPath, [entry, ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: { ...process.env, RIVER_REPO_ROOT: process.env.RIVER_REPO_ROOT || pluginRoot },
});

if (result.error) {
  console.error(`plugin-river: failed to start ${entry}: ${result.error.message}`);
  process.exitCode = 1;
} else if (result.signal) {
  console.error(`plugin-river: river exited on signal ${result.signal}`);
  process.exitCode = 1;
} else {
  process.exitCode = result.status ?? 1;
}
