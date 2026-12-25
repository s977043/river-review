// `river run . --dry-run --reviewers auto --output json` from the CLI: the file
// classification reaches the auto role selection and the Tech Lead report
// (#3080, #3173), and the documented frontend extensions match what is selected.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { classifyChangedFiles } from '../src/lib/file-classifier.mjs';
import { selectRolesAuto } from '../src/lib/reviewer-orchestrator.mjs';
import { synthesizeTeamLeadReport } from '../src/lib/team-lead-synthesizer.mjs';
import { runCliInProcess } from './helpers/cli.mjs';
import { createTempGitRepo, runGit } from './helpers/temp-repo.mjs';

async function runAuto(t, files) {
  const { dir, cleanup } = await createTempGitRepo({
    prefix: 'river-review-auto-selection-',
    initialFiles: { 'README.md': '# fixture\n' },
    changedFiles: files,
  });
  t.after(cleanup);
  await runGit(['add', '.'], dir);
  const { code, stdout } = await runCliInProcess(
    ['run', '.', '--dry-run', '--reviewers', 'auto', '--output', 'json'],
    { cwd: dir }
  );
  return { code, output: JSON.parse(stdout) };
}

// The JSON output carries no role list of its own; blindSpots names the roles that
// did not run, so a selected role is one missing from it.
const notRun = (output) => output.teamLeadReport.blindSpots.map((b) => b.role);

describe('--reviewers auto through the CLI', () => {
  it('selects frontend-reviewer for a component under pages/ and lists only DB migrations', async (t) => {
    const { output } = await runAuto(t, {
      'pages/index.tsx': 'export default function Page() { return null; }\n',
      'db/migrate/20261225_add_index.rb': 'class AddIndex; end\n',
      'db/seeds.rb': 'puts 1\n',
      'src/commands/migrate.mjs': 'export const run = () => 1;\n',
    });
    assert.deepEqual(notRun(output), ['test-gap', 'dependency-reviewer', 'ci-cd-reviewer']);
    assert.deepEqual(output.teamLeadReport.uncoveredAreas, [
      {
        area: 'database',
        files: ['db/migrate/20261225_add_index.rb'],
        reason: 'DB マイグレーションを専門に見るロールがありません',
      },
    ]);
  });

  it('selects frontend-reviewer for a template under a migrate directory', async (t) => {
    const { output } = await runAuto(t, {
      'resources/views/migrate/index.blade.php': '<div></div>\n',
    });
    assert.ok(!notRun(output).includes('frontend-reviewer'), notRun(output));
    assert.ok(notRun(output).includes('ci-cd-reviewer'), notRun(output));
    assert.equal(output.teamLeadReport.uncoveredAreas, undefined);
  });
});

describe('detectUncoveredAreas picks DB migration directories only', () => {
  const areaFiles = (paths) =>
    synthesizeTeamLeadReport({ fileTypes: classifyChangedFiles(paths) }).uncoveredAreas?.[0]
      ?.files ?? [];

  it('lists files under migrations/ and db/ or database/ migrate/', () => {
    const shown = [
      'db/migrate/x.rb',
      'database/migrations/x.php',
      'app/migrations/0001_x.py',
      'src/main/resources/db/migration/V1__init.sql',
      'database/migration/V2__add.sql',
      'db/animals_migrate/20261225_x.rb',
    ];
    assert.deepEqual(areaFiles(shown), shown);
  });

  it('leaves out other paths the migration bucket holds', () => {
    const hidden = [
      'src/lib/migrate-config.mjs',
      'src/commands/migrate.mjs',
      'scripts/migrate-memory.mjs',
      'db/README.md',
      'db/client.ts',
      'db/seeds.rb',
      'resources/views/migrate/index.blade.php',
      'docs/migrations/v2.md',
      'pages/migrations/index.mdx',
      'db/migrate/README.md',
      'app/migration/x.py',
    ];
    // Every one of them is in the migration bucket, so the filter is what drops them.
    assert.deepEqual(classifyChangedFiles(hidden).migration, hidden);
    assert.deepEqual(areaFiles(hidden), []);
  });
});

describe('the documented frontend extensions match the selection', () => {
  const selects = (file) =>
    selectRolesAuto(classifyChangedFiles([file])).includes('frontend-reviewer');

  const extsIn = (text) =>
    [...text.matchAll(/(?<!\w)\.([a-z]+(?:\.[a-z]+)?)\b/g)]
      .map((m) => m[1])
      .filter((e) => !['md', 'mdx'].includes(e));

  // The row lists every extension first, then the subset that counts under docs/ and pages/.
  const documented = (path, rowMarker) => {
    const row = readFileSync(new URL(path, import.meta.url), 'utf8')
      .split('\n')
      .find((line) => line.includes(rowMarker));
    assert.ok(row, `${path}: no row with ${rowMarker}`);
    const split = row.indexOf('docs/');
    assert.ok(split > 0, `${path}: the row says nothing about docs/`);
    return { all: new Set(extsIn(row.slice(0, split))), docs: new Set(extsIn(row.slice(split))) };
  };

  // Extensions a frontend change could plausibly use, documented or not. One that selects
  // without being documented, or the reverse, fails below.
  const CANDIDATES = [
    ...['astro', 'ejs', 'pug', 'njk', 'liquid', 'mustache', 'styl', 'htm', 'haml', 'slim'],
    ...['js', 'ts', 'mjs', 'php', 'py', 'rb', 'json', 'txt'],
  ];

  const sources = [
    ['../skills/agent-skills/review-team/SKILL.md', '`frontend-reviewer`'],
    ['../pages/reference/runner-cli-reference.md', '`frontend-reviewer`'],
    ['../pages/reference/runner-cli-reference.en.md', '`frontend-reviewer`'],
  ];

  for (const [path, marker] of sources) {
    it(`${path} lists exactly the extensions that select frontend-reviewer`, () => {
      const { all: exts, docs } = documented(path, marker);
      for (const ext of exts) {
        assert.ok(selects(`resources/views/x.${ext}`), ext);
        assert.ok(selects(`resources/views/x.${ext.toUpperCase()}`), `${ext} upper case`);
        assert.equal(selects(`docs/x.${ext}`), docs.has(ext), `docs/x.${ext}`);
      }
      for (const ext of CANDIDATES) {
        assert.equal(exts.has(ext), false, `${ext} is documented but does not select`);
        assert.equal(selects(`resources/views/x.${ext}`), false, `${ext} selects undocumented`);
      }
      assert.deepEqual([...docs].sort(), ['jsx', 'svelte', 'tsx', 'vue']);
      assert.deepEqual([...exts].sort(), [
        'blade.php',
        'css',
        'erb',
        'hbs',
        'html',
        'jsx',
        'less',
        'mjml',
        'sass',
        'scss',
        'svelte',
        'tsx',
        'twig',
        'vue',
      ]);
    });
  }

  it('in docs only component files count, and test files never do', () => {
    for (const ext of ['tsx', 'jsx', 'vue', 'svelte']) assert.ok(selects(`pages/x.${ext}`), ext);
    for (const ext of ['html', 'css', 'mjml']) assert.equal(selects(`docs/x.${ext}`), false, ext);
    assert.equal(selects('tests/x.test.tsx'), false);
  });

  it('reads a migration path under docs/ or pages/ like docs', () => {
    const paths = ['docs/migration/guide.html', 'pages/migration/style.css'];
    assert.deepEqual(classifyChangedFiles(paths).migration, paths);
    for (const path of paths) assert.equal(selects(path), false, path);
    assert.ok(selects('docs/migration/Guide.tsx'));
  });
});
