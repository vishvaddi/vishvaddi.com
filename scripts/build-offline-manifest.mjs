// Runs after `astro build`. Works out which public tool pages may be saved for
// offline use, follows their assets, and writes the list into dist/sw.js.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { posix, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isOwnerOnlyPath } from '../worker/auth.ts'
import { isPublished } from '../src/data/pages.ts'

const PLACEHOLDER = '/*OFFLINE_MANIFEST*/ { version: "dev", pages: {}, assets: {} }'
const REDIRECT_STUBS = ['fitness', 'periodic', 'triangle']
const UNLISTED = ['lattice']
const ASSET = /\.(?:m?js|css|woff2|svg|png|webp|jpe?g|ico|webmanifest|json|wasm)$/

export function offlineRoutes(dist) {
  const children = (dir) => readdirSync(resolve(dist, dir), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(resolve(dist, dir, entry.name, 'index.html')))
    .map((entry) => `/${dir}/${entry.name}/`)
  const skip = new Set([...REDIRECT_STUBS, ...UNLISTED].map((name) => `/site/${name}/`))
  return ['/site/', '/prepping/', ...children('site'), ...children('prepping')]
    .filter((route) => !skip.has(route) && !isOwnerOnlyPath(route) && isPublished(route))
    .sort()
}

function references(path, source) {
  const found = []
  const add = (raw) => {
    if (/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(raw)) return
    const clean = raw.split(/[?#]/)[0]
    if (ASSET.test(clean)) found.push(posix.resolve(posix.dirname(path.endsWith('/') ? `${path}index.html` : path), clean))
  }
  if (path.endsWith('/')) {
    for (const match of source.matchAll(/\b(?:src|href|poster)="([^"]+)"/g)) add(match[1])
  } else if (path.endsWith('.css')) {
    for (const match of source.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) add(match[1])
  } else {
    for (const match of source.matchAll(/["'`]([^"'`\s]+\.(?:m?js|css|json|wasm|webp|png|svg|woff2))["'`]/g)) {
      add(match[1].startsWith('_astro/') ? `/${match[1]}` : match[1])
    }
  }
  return found
}

export function buildManifest(dist) {
  const file = (path) => resolve(dist, `.${path.endsWith('/') ? `${path}index.html` : path}`)
  const hash = (path) => createHash('sha256').update(readFileSync(file(path))).digest('hex').slice(0, 12)
  const pages = {}
  const assets = {}
  const queue = offlineRoutes(dist)
  for (const route of queue) pages[route] = hash(route)
  const seen = new Set([...queue, '/sw.js'])
  while (queue.length) {
    const path = queue.pop()
    if (!/\/$|\.(?:m?js|css)$/.test(path)) continue
    for (const next of references(path, readFileSync(file(path), 'utf8'))) {
      if (seen.has(next) || !existsSync(file(next))) continue
      seen.add(next)
      assets[next] = hash(next)
      queue.push(next)
    }
  }
  const sorted = (map) => Object.fromEntries(Object.entries(map).sort(([a], [b]) => (a < b ? -1 : 1)))
  const body = { pages: sorted(pages), assets: sorted(assets) }
  return { version: createHash('sha256').update(JSON.stringify(body)).digest('hex').slice(0, 12), ...body }
}

export function injectManifest(source, manifest) {
  if (source.split(PLACEHOLDER).length !== 2) throw new Error('public/sw.js: offline manifest placeholder not found')
  return source.replace(PLACEHOLDER, () => JSON.stringify(manifest))
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dist = fileURLToPath(new URL('../dist/', import.meta.url))
  const manifest = buildManifest(dist)
  writeFileSync(resolve(dist, 'sw.js'), injectManifest(readFileSync(fileURLToPath(new URL('../public/sw.js', import.meta.url)), 'utf8'), manifest))
  writeFileSync(resolve(dist, 'offline-version.json'), JSON.stringify({ version: manifest.version }))
  const paths = [...Object.keys(manifest.pages), ...Object.keys(manifest.assets)]
  const bytes = paths.reduce((sum, path) => sum + readFileSync(resolve(dist, `.${path.endsWith('/') ? `${path}index.html` : path}`)).length, 0)
  console.log(`offline: ${Object.keys(manifest.pages).length} pages, ${Object.keys(manifest.assets).length} assets, ${(bytes / 1e6).toFixed(1)} MB uncompressed, version ${manifest.version}`)
}
