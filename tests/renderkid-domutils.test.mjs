import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire, findPackageJSON } from 'node:module';
import { describe, test } from 'node:test';

const require = createRequire(import.meta.url);

// The engine-only installation deliberately excludes the entire docs toolchain.
const engineOnly = !existsSync(new URL('../node_modules/@docusaurus/core', import.meta.url));
describe('Documentation dependency compatibility', { skip: engineOnly }, () => {
  test('RenderKid uses patched domutils for both parsing and selection', () => {
    const fromRenderKid = createRequire(require.resolve('renderkid'));
    for (const dependency of ['css-select', 'htmlparser2']) {
      const entry = fromRenderKid.resolve(dependency);
      const manifest = findPackageJSON('domutils', entry);
      const { version } = JSON.parse(readFileSync(manifest, 'utf8'));
      const [major, minor] = version.split('.').map(Number);
      assert.ok(
        major > 4 || (major === 4 && minor >= 1),
        dependency + ' resolves domutils ' + version
      );
    }
  });

  test('RenderKid and PrettyError still format nested markup and build errors', () => {
    const RenderKid = require('renderkid');
    const PrettyError = require('pretty-error');
    const message = new RenderKid().render('<div><strong>QA</strong> example</div>', false);
    assert.equal(message.trim(), 'QA example');
    assert.match(new PrettyError().render(new Error('QA build failure')), /QA build failure/);
  });

  test('the RenderKid override leaves Cheerio multi-root queries usable', () => {
    const $ = require('cheerio').load('<article><i>A</i></article><article><i>B</i></article>');
    assert.equal($('article').find('i').text(), 'AB');
    assert.equal($('article').filter(':first').text(), 'A');
  });
});
