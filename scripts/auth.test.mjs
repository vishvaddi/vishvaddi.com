import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'
import { chromium } from 'playwright-core'
import worker from '../worker/index.ts'
import { PinAttempts, pinGate } from '../worker/auth.ts'

function setup() {
  const records = new Map()
  let queue = Promise.resolve()
  const txn = { get: async (key) => structuredClone(records.get(key)), put: async (key, value) => records.set(key, structuredClone(value)) }
  const state = { storage: { transaction(callback) {
    const result = queue.then(() => callback(txn))
    queue = result.catch(() => {})
    return result
  } } }
  const limiter = new PinAttempts(state)
  let assets = 0
  const env = {
    // Test-only credentials; production has no defaults.
    SITE_LOCKED: '1', SITE_PIN: '012345', SESSION_SECRET: 'test-only-session-key-never-use-in-production',
    PIN_ATTEMPTS: { idFromName: (name) => name, get: () => limiter },
    ASSETS: { fetch: async () => { assets++; return new Response('private asset', { headers: { 'Cache-Control': 'public, max-age=31536000' } }) } },
  }
  return { env, records, state, assets: () => assets }
}

const request = (path = '/', options = {}) => new Request(`https://example.com${path}`, options)
const login = (pin = '012345', headers = {}) => request('/login', {
  method: 'POST', headers: { Origin: 'https://example.com', 'Content-Type': 'application/x-www-form-urlencoded', 'CF-Connecting-IP': '192.0.2.1', ...headers }, body: `pin=${pin}`,
})
const tokenFrom = (response) => response.headers.get('Set-Cookie').split(';')[0]

test('private content stays closed without a session, including APIs and alternate hostnames', async () => {
  const { env, assets } = setup()
  for (const path of ['/', '/api/deep-swarm/account', '/games/deep-swarm/', '/%6cogin', '//login', '/login/']) {
    assert.equal((await worker.fetch(request(path), env)).status, 401, path)
  }
  assert.equal((await worker.fetch(new Request('https://alternate.workers.dev/kitchen'), env)).status, 401)
  assert.equal((await worker.fetch(request('/', { headers: { 'Sec-Fetch-Dest': 'document' } }), env)).headers.get('Location'), '/login')
  assert.equal(assets(), 0)
})

test('PUBLIC_PATHS fall through to the site without a session', async () => {
  const { env, assets } = setup()
  for (const path of ['/site/', '/terms/', '/privacy/', '/pro/', '/sitemap-index.xml', '/_astro/app.js', '/fonts/font.woff2']) {
    const response = await worker.fetch(request(path), env)
    assert.equal(response.status, 200, path)
    assert.equal(await response.text(), 'private asset', path)
    assert.equal(response.headers.get('X-Robots-Tag'), null, `${path} stays indexable`)
    assert.equal(response.headers.get('Cache-Control'), 'public, max-age=31536000', `${path} keeps asset caching`)
  }
  assert.equal(assets(), 7)
})

test('configuration and limiter failures fail closed', async () => {
  const { env, assets } = setup()
  for (const missing of ['SITE_PIN', 'SESSION_SECRET', 'PIN_ATTEMPTS']) {
    assert.equal((await worker.fetch(request('/'), { ...env, [missing]: undefined })).status, 503)
  }
  env.PIN_ATTEMPTS.get = () => ({ fetch: async () => { throw Error('offline') } })
  assert.equal((await worker.fetch(login(), env)).status, 503)
  env.PIN_ATTEMPTS.get = () => ({ fetch: async () => new Response(null, { status: 500 }) })
  assert.equal((await worker.fetch(login(), env)).status, 503)
  assert.equal(assets(), 0)
})

test('PIN login supports leading zeroes and issues a signed secure seven-day cookie', async () => {
  const { env, assets } = setup()
  const response = await worker.fetch(login(), env)
  assert.equal(response.status, 303)
  assert.match(response.headers.get('Set-Cookie'), /__Host-site-session=.*; Path=\/; Max-Age=604800; HttpOnly; Secure; SameSite=Strict/)
  const unlocked = await worker.fetch(request('/site/', { headers: { Cookie: tokenFrom(response) } }), env)
  assert.equal(await unlocked.text(), 'private asset')
  assert.equal(unlocked.headers.get('Cache-Control'), 'private, no-store')
  assert.equal(unlocked.headers.get('CDN-Cache-Control'), 'no-store')
  assert.equal(assets(), 1)
})

test('invalid PINs, cross-origin forms and oversized streamed bodies cannot log in', async () => {
  const { env } = setup()
  for (const pin of ['999999', '12345', '1234567', 'abcdef', '012345&pin=012345']) {
    assert.equal((await worker.fetch(login(pin), env)).status, 401)
  }
  assert.equal((await worker.fetch(login('012345', { Origin: 'https://evil.example' }), env)).status, 403)
  assert.equal((await worker.fetch(login('012345', { Origin: 'null' }), env)).status, 403)
  const noOrigin = login()
  noOrigin.headers.delete('Origin')
  assert.equal((await worker.fetch(noOrigin, env)).status, 403)
  assert.equal((await worker.fetch(login('012345', { 'Content-Type': 'application/json' }), env)).status, 415)
  const fresh = setup()
  assert.equal((await worker.fetch(login('1'.repeat(129)), fresh.env)).status, 413)
  assert.equal((await worker.fetch(new Request('http://example.com/login'), env)).status, 400)
})

test('forged, expired, rotated and malformed sessions are rejected', async () => {
  const { env } = setup()
  const signedIn = tokenFrom(await worker.fetch(login(), env))
  assert.equal((await pinGate(request('/', { headers: { Cookie: signedIn + 'x' } }), env)).status, 401)
  const pieces = signedIn.split('.')
  pieces[1] = 'A'.repeat(22)
  assert.equal((await pinGate(request('/', { headers: { Cookie: pieces.join('.') } }), env)).status, 401)
  const realNow = Date.now
  try {
    Date.now = () => realNow() + 604801000
    assert.equal((await pinGate(request('/', { headers: { Cookie: signedIn } }), env)).status, 401)
  } finally { Date.now = realNow }
  assert.equal((await pinGate(request('/', { headers: { Cookie: signedIn } }), { ...env, SITE_PIN: '654321' })).status, 401)
  assert.equal((await pinGate(request('/', { headers: { Cookie: signedIn } }), { ...env, SESSION_SECRET: 'another-test-only-session-key-never-use' })).status, 401)
})

test('per-IP limit survives reconstruction, concurrent guesses and rolling-window expiry', async () => {
  const { env, state, records } = setup()
  const results = await Promise.all(Array.from({ length: 12 }, () => worker.fetch(login('999999'), env)))
  assert.equal(results.filter((res) => res.status === 401).length, 5)
  assert.equal(results.filter((res) => res.status === 429).length, 7)
  assert.ok(Number(results.find((res) => res.status === 429).headers.get('Retry-After')) > 0)
  const restored = new PinAttempts(state)
  env.PIN_ATTEMPTS.get = () => restored
  assert.equal((await worker.fetch(login(), env)).status, 429)
  for (const entry of records.get('attempts')) entry.at -= 900001
  assert.equal((await worker.fetch(login(), env)).status, 303)
})

test('global cap blocks distributed guesses and later releases the slot', async () => {
  const { env, records } = setup()
  for (let index = 0; index < 20; index++) {
    assert.equal((await worker.fetch(login('999999', { 'CF-Connecting-IP': `192.0.2.${index}` }), env)).status, 401)
  }
  assert.equal((await worker.fetch(login('012345', { 'CF-Connecting-IP': '192.0.2.99' }), env)).status, 429)
  for (const entry of records.get('attempts')) entry.at -= 3600001
  assert.equal((await worker.fetch(login(), env)).status, 303)
})

test('logout needs a same-origin POST and clears the cookie without deleting saved data', async () => {
  const { env } = setup()
  assert.equal((await worker.fetch(request('/logout'), env)).headers.get('Set-Cookie'), null)
  assert.equal((await worker.fetch(request('/logout', { method: 'POST' }), env)).status, 403)
  const response = await worker.fetch(request('/logout', { method: 'POST', headers: { Origin: 'https://example.com' } }), env)
  assert.equal(response.status, 303)
  assert.match(response.headers.get('Set-Cookie'), /Max-Age=0/)
  assert.equal(response.headers.get('Clear-Site-Data'), '"cache"')
})

test('login is self-contained, uncached and never includes credentials', async () => {
  const { env } = setup()
  const response = await worker.fetch(request('/login'), env)
  const html = await response.text()
  assert.equal(response.status, 200)
  assert.match(html, /inputmode="numeric"/)
  assert.doesNotMatch(html, new RegExp(`${env.SITE_PIN}|${env.SESSION_SECRET}`))
  assert.match(response.headers.get('Content-Security-Policy'), /frame-ancestors 'none'/)
  assert.equal(response.headers.get('Cache-Control'), 'private, no-store')
})

test('browser form submissions preserve the origin for login and logout', async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    for (const isMobile of [false, true]) {
      const { env } = setup()
      const context = await browser.newContext({ isMobile, hasTouch: isMobile })
      const workerStatuses = []
      await context.route('https://example.com/**', async (route) => {
        const incoming = route.request()
        const response = await worker.fetch(new Request(incoming.url(), {
          method: incoming.method(), headers: await incoming.allHeaders(), body: incoming.postDataBuffer(),
        }), env)
        workerStatuses.push({ method: incoming.method(), status: response.status, origin: incoming.headers().origin })
        // Object.fromEntries(response.headers) would silently drop all but the
        // last Set-Cookie (login/logout now set two); Playwright's own HAR
        // replay joins repeats of that header with "\n" and splits them back
        // out when it hands them to the browser, so do the same here.
        const headers = {}
        for (const [name, value] of response.headers) {
          if (name.toLowerCase() !== 'set-cookie') { headers[name] = value; continue }
          headers['set-cookie'] = headers['set-cookie'] ? `${headers['set-cookie']}\n${value}` : value
        }
        // Chromium follows a fulfilled 3xx on the real network, bypassing this
        // route, so redirects are replayed as a scripted navigation: the
        // Set-Cookie still applies and the next request is intercepted again.
        if (response.status >= 300 && response.status < 400 && headers.location) {
          const { location, ...rest } = headers
          await route.fulfill({ status: 200, headers: { ...rest, 'content-type': 'text/html' }, body: `<script>location.replace(${JSON.stringify(location)})</script>` })
          return
        }
        await route.fulfill({ status: response.status, headers, body: Buffer.from(await response.arrayBuffer()) })
      })
      const page = await context.newPage()
      await page.goto('https://example.com/login')
      await page.getByLabel('Six-digit PIN').fill(env.SITE_PIN)
      await Promise.all([
        page.waitForResponse((res) => res.request().method() === 'POST'),
        page.getByRole('button', { name: 'Unlock', exact: true }).click(),
      ])
      const login = workerStatuses.find((entry) => entry.method === 'POST')
      assert.equal(login.status, 303, `Browser login rejected; Origin=${login.origin}`)
      await page.waitForURL('https://example.com/')
      assert.equal(await page.locator('body').innerText(), 'private asset')
      await page.goto('https://example.com/logout')
      await Promise.all([
        page.waitForResponse((res) => res.request().method() === 'POST'),
        page.getByRole('button', { name: 'Lock site', exact: true }).click(),
      ])
      assert.equal(workerStatuses.filter((entry) => entry.method === 'POST').at(-1).status, 303)
      await page.waitForURL('https://example.com/login')
      assert.equal((await context.cookies()).some((entry) => entry.name === '__Host-site-session'), false)
      await context.close()
    }
  } finally { await browser.close() }
})

test('service worker is public, installs only the offline page, retires old caches and falls back offline for navigations', async () => {
  const { env } = setup()
  assert.equal((await worker.fetch(request('/sw.js'), { ...env, SITE_PIN: undefined })).status, 200)
  const events = {}
  const deleted = []
  const added = []
  const actions = []
  const code = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8')
  const offline = new Response('offline page')
  vm.runInNewContext(code, {
    self: {
      addEventListener: (name, callback) => { events[name] = callback },
      location: { origin: 'https://vishvaddi.com' },
      skipWaiting: () => actions.push('skip'),
      registration: { unregister: async () => actions.push('unregister') },
      clients: { claim: async () => actions.push('claim') },
    },
    URL, setTimeout, clearTimeout,
    // A service worker resolves relative URLs against its scope; Node's Request can't.
    Request: class { constructor(url, init) { this.url = url; this.init = init } },
    fetch: async () => { throw new TypeError('offline') },
    caches: {
      open: async (name) => ({ add: async (req) => added.push([name, req.url ?? String(req)]) }),
      keys: async () => ['workbox-precache-v2', 'books', 'gutendex', 'user-work', 'offline-v2', 'offline-v3', 'vv-tools-v0', 'vv-tools-v1'],
      delete: async (name) => deleted.push(name),
      match: async (url, options) => (url === '/offline/' && options.cacheName === 'offline-v3' ? offline : undefined),
    },
  })
  let pending = Promise.resolve()
  events.install({ waitUntil: (promise) => { pending = promise } })
  await pending
  assert.equal(added.length, 1)
  assert.equal(added[0][0], 'offline-v3')
  assert.match(added[0][1], /\/offline\/$/)
  events.activate({ waitUntil: (promise) => { pending = promise } })
  await pending
  assert.deepEqual(deleted, ['workbox-precache-v2', 'books', 'gutendex', 'offline-v2', 'vv-tools-v0'], 'user caches kept, old offline caches retired')
  assert.deepEqual(actions, ['skip', 'claim'], 'no longer unregisters itself')

  let navResponse
  events.fetch({ request: { mode: 'navigate', url: 'https://vishvaddi.com/money/' }, respondWith: (promise) => { navResponse = promise } })
  assert.equal(await navResponse, offline)
  let assetResponse = 'untouched'
  events.fetch({ request: { mode: 'no-cors', url: 'https://vishvaddi.com/api/fx' }, respondWith: (promise) => { assetResponse = promise } })
  assert.equal(assetResponse, 'untouched', 'non-navigation requests go straight to the network')

  const config = await readFile(new URL('../wrangler.jsonc', import.meta.url), 'utf8')
  assert.match(config, /"run_worker_first": true/)
  const chrome = await readFile(new URL('../public/scripts/chrome.js', import.meta.url), 'utf8')
  assert.match(chrome, /serviceWorker\.register\("\/sw\.js"/)
})

test('hidden Life tools and their APIs 404 for visitors (all path variants) but open for the owner', async () => {
  const { env } = setup()
  delete env.SITE_LOCKED
  for (const path of ['/money', '/money/', '/kitchen/', '/kitchen/plan/', '/training/', '/api/market?symbols=VAS.AX', '/api/recipe?url=https://example.com', '/%6Doney/', '//money', '/Money', '/money.html']) {
    const response = await worker.fetch(request(path), env)
    assert.equal(response.status, 404, path)
    assert.match(response.headers.get('X-Robots-Tag') || '', /noindex/, `${path} is noindex`)
  }
  assert.equal((await worker.fetch(request('/moneyball/'), env)).status, 200, 'only the exact sections are hidden')
  const owner = tokenFrom(await worker.fetch(login(), env))
  for (const path of ['/money/', '/kitchen/plan/', '/training/']) {
    assert.equal((await worker.fetch(request(path, { headers: { Cookie: owner } }), env)).status, 200, `owner ${path}`)
  }
})

test('unlocked site (no SITE_LOCKED) serves every page publicly while the PIN still logs the owner in', async () => {
  const { env, assets } = setup()
  delete env.SITE_LOCKED
  for (const path of ['/', '/notes/', '/site/', '/pro/']) {
    const response = await worker.fetch(request(path), env)
    assert.equal(response.status, 200, path)
    assert.equal(response.headers.get('X-Robots-Tag'), null, path)
  }
  assert.equal(assets(), 4)
  assert.equal((await worker.fetch(request('/api/store/x'), env)).status, 401, 'owner sync still needs a session')
  const response = await worker.fetch(login(), env)
  assert.equal(response.status, 303)
  const owner = await worker.fetch(request('/', { headers: { Cookie: tokenFrom(response) } }), env)
  assert.equal(owner.headers.get('Cache-Control'), 'private, no-store', 'owner responses stay uncached')
  assert.equal((await worker.fetch(request('/'), { ...env, SITE_PIN: undefined })).status, 200, 'unlocked site works without a PIN configured')
  assert.equal((await worker.fetch(request('/login'), { ...env, SITE_PIN: undefined })).status, 503)
})
