import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { buildManifest, injectManifest } from './build-offline-manifest.mjs'

function fixture(files) {
  const root = mkdtempSync(join(tmpdir(), 'vv-offline-'))
  for (const [name, body] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true })
    writeFileSync(join(root, name), body)
  }
  return root
}

test('only public tool pages and the assets they use are listed', () => {
  const root = fixture({
    'site/index.html': '<link href="/_astro/a.css"><script src="/_astro/a.js"></script>',
    'site/calc/index.html': '<video src="/media/big.mp4"></video><a href="/money/">x</a><img src="https://example.com/x.png">',
    'site/triangle/index.html': 'redirect stub',
    'site/lattice/index.html': 'unlisted',
    'prepping/index.html': '',
    'prepping/pack/index.html': '',
    'money/index.html': '<script src="/_astro/money.js"></script>',
    'kitchen/index.html': '',
    '_astro/a.css': 'body{background:url("../bg.png")}',
    '_astro/a.js': 'import("./b.js");const m=["_astro/c.css"]',
    '_astro/b.js': '', '_astro/c.css': '', '_astro/money.js': '', 'bg.png': 'x', 'media/big.mp4': 'x',
  })
  try {
    const manifest = buildManifest(root)
    assert.deepEqual(Object.keys(manifest.pages), ['/prepping/', '/prepping/pack/', '/site/', '/site/calc/'])
    assert.deepEqual(Object.keys(manifest.assets), ['/_astro/a.css', '/_astro/a.js', '/_astro/b.js', '/_astro/c.css', '/bg.png'])
    writeFileSync(join(root, 'site/calc/index.html'), 'changed')
    assert.notEqual(buildManifest(root).version, manifest.version)
  } finally {
    rmSync(root, { recursive: true })
  }
})

test('the shipped worker has exactly one place for the list', () => {
  const out = injectManifest(readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8'), { version: 'x', pages: {}, assets: {} })
  assert.match(out, /const MANIFEST = \{"version":"x"/)
  assert.throws(() => injectManifest('nothing here', {}))
})
