import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire, findPackageJSON } from 'node:module';
import { describe, test } from 'node:test';

const require = createRequire(import.meta.url);
const engineOnly = !existsSync(new URL('../node_modules/@docusaurus/core', import.meta.url));

// Exercise selector matching and CSS inlining through both documentation build paths.
const svg =
  '<svg xmlns="http://www.w3.org/2000/svg"><style>g > .a{fill:red}</style><g><path class="a" d="M0 0h10v10z"/></g></svg>';
const optimized =
  '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0h10v10z" style="fill:red"/></svg>';

describe('SVGO documentation dependencies', { skip: engineOnly }, () => {
  for (const consumer of ['@svgr/plugin-svgo', 'postcss-svgo']) {
    test(consumer + ' resolves patched domutils through SVGO and css-select', () => {
      const fromConsumer = createRequire(require.resolve(consumer));
      const fromSvgo = createRequire(fromConsumer.resolve('svgo'));
      const manifest = findPackageJSON('domutils', fromSvgo.resolve('css-select'));
      const { version } = JSON.parse(readFileSync(manifest, 'utf8'));
      const [major, minor] = version.split('.').map(Number);
      assert.ok(
        major > 4 || (major === 4 && minor >= 1),
        consumer + ' resolved domutils ' + version
      );
    });
  }

  test('SVGR retains the original optimized SVG output', () => {
    const { transform } = require('@svgr/core');
    assert.equal(
      transform.sync(svg, { plugins: ['@svgr/plugin-svgo'], runtimeConfig: false }),
      optimized
    );
  });

  test('PostCSS retains the original optimized SVG in a data URL', async () => {
    const postcss = require('postcss');
    const css = 'a{background:url("data:image/svg+xml,' + encodeURIComponent(svg) + '")}';
    const result = await postcss([require('postcss-svgo')()]).process(css, { from: undefined });
    assert.equal(
      decodeURIComponent(result.css),
      'a{background:url("data:image/svg+xml;charset=utf-8,' + optimized.replaceAll('"', "'") + '")}'
    );
  });
});
