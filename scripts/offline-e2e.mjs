import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, resolve } from 'node:path'
import { chromium } from 'playwright-core'

const PORT = 4431
const BASE = `http://127.0.0.1:${PORT}`
const OWNER_LINK = '<a id="owner-only-link" href="/money/">Money</a>'
const root = resolve('dist')
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' }
let stall = false
let oldWorker = false

// Like the live Worker: a request carrying the owner cookie gets private links in the page.
const server = createServer(async (request, response) => {
  if (stall) return
  try {
    const { pathname } = new URL(request.url, BASE)
    if (pathname === '/sw.js' && oldWorker) {
      response.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-cache' })
      response.end("self.addEventListener('install',e=>e.waitUntil(caches.open('offline-v2').then(c=>c.add('/offline/')).then(()=>self.skipWaiting())));self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))")
      return
    }
    let target = resolve(root, `.${decodeURIComponent(pathname)}`)
    if (!target.startsWith(root)) throw new Error('path')
    if ((await stat(target)).isDirectory()) target = resolve(target, 'index.html')
    let body = await readFile(target)
    if (target.endsWith('.html') && /vv_session=owner/.test(request.headers.cookie ?? '')) body = body.toString().replace('</body>', `${OWNER_LINK}</body>`)
    response.writeHead(200, { 'Content-Type': mime[extname(target)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' })
    response.end(body)
  } catch { response.writeHead(404); response.end('Not found') }
})
await new Promise((done) => server.listen(PORT, '127.0.0.1', done))

const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
  await context.addCookies([{ name: 'vv_session', value: 'owner', url: BASE }])
  await context.route('**/api/metric*', (route) => route.abort())
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(`${page.url()} ${error}`))

  oldWorker = true
  await page.goto(`${BASE}/`)
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => 1))
  oldWorker = false
  const { version } = await (await fetch(`${BASE}/offline-version.json`)).json()
  await page.goto(`${BASE}/`)
  await page.evaluate(async () => { await (await navigator.serviceWorker.ready).update() })
  await page.waitForFunction(async () => (await caches.keys()).includes('offline-v3') && !(await caches.keys()).includes('offline-v2'))
  assert.deepEqual(await page.evaluate(() => caches.has('vv-tools-v1')), false)
  console.log('PASS upgrades from the previous worker; a homepage visit downloads no tools')

  await page.goto(`${BASE}/site/calc/`)
  assert.equal(await page.locator('#owner-only-link').count(), 1, 'fixture: the owner sees private links online')
  await page.locator('#offline-note', { hasText: 'saved for offline' }).waitFor({ timeout: 30000 })
  const saved = await page.evaluate(async () => {
    const cache = await caches.open('vv-tools-v1')
    const out = []
    for (const request of await cache.keys()) {
      const url = new URL(request.url)
      out.push({ path: url.pathname, leak: url.pathname.endsWith('/') && (await (await cache.match(request)).text()).includes('owner-only-link') })
    }
    return out
  })
  assert.deepEqual(saved.filter((entry) => entry.leak), [], 'no saved page may contain owner markup')
  const routes = saved.map((entry) => entry.path).filter((path) => path.endsWith('/'))
  assert.ok(routes.length > 20)
  assert.ok(routes.every((path) => /^\/(site|prepping)\//.test(path)), 'only Site Tools and Prepping pages are saved')
  console.log(`PASS ${routes.length} pages saved (version ${version}) with no private pages or owner links`)

  await context.setOffline(true)
  errors.length = 0
  for (const route of routes) {
    await page.goto(BASE + route, { waitUntil: 'load' })
    const state = await page.evaluate(() => ({ title: document.title, styled: getComputedStyle(document.body).margin === '0px' || document.styleSheets.length > 0, broken: [...document.images].filter((img) => img.src.startsWith(location.origin) && img.complete && !img.naturalWidth).length }))
    assert.doesNotMatch(state.title, /^Offline/, route)
    assert.ok(state.styled, `${route} is styled`)
    assert.equal(state.broken, 0, `${route} images`)
  }
  assert.deepEqual(errors, [], 'no script errors offline')
  await page.goto(`${BASE}/site/charge-rate?x=1`)
  await page.locator('#charge-wage').fill('100000')
  await page.locator('.stat .l', { hasText: 'equivalent margin' }).first().waitFor()
  await page.goto(`${BASE}/money/`)
  assert.match(await page.title(), /^Offline/, 'private pages show the offline page')
  await page.goto(`${BASE}/studio/`)
  assert.match(await page.title(), /^Offline/)
  console.log('PASS every saved page opens and calculates offline; everything else shows the offline page')

  await context.setOffline(false)
  await page.goto(`${BASE}/site/calc/`)
  stall = true
  const started = Date.now()
  await page.goto(`${BASE}/site/rate/`, { timeout: 25000 })
  assert.match(await page.title(), /Rate Builder/)
  console.log(`PASS a stalled connection falls back to the saved copy in ${((Date.now() - started) / 1000).toFixed(1)} s`)
} finally {
  await browser.close()
  server.closeAllConnections()
  server.close()
}
