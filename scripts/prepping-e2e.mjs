import { chromium } from 'playwright-core'
import { serveBuiltSite } from './serve-built-site.mjs'

const builtSite = process.argv[2] && process.argv[2] !== 'dist' ? null : await serveBuiltSite(4435)
const BASE = builtSite?.base ?? process.argv[2]
let failures = 0
const check = (name, value, detail = '') => {
  console.log(`  ${value ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`)
  if (!value) failures++
}

const forecast = {
  current: { temperature_2m: 21, apparent_temperature: 20, relative_humidity_2m: 60, weather_code: 1, cloud_cover: 10, wind_speed_10m: 12, wind_gusts_10m: 25 },
  daily: { time: ['2026-12-24'], weather_code: [1], temperature_2m_max: [27], temperature_2m_min: [18], precipitation_probability_max: [10], uv_index_max: [11], wind_gusts_10m_max: [30] },
}

let browser
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block',
    geolocation: { latitude: -27.47, longitude: 153.02 },
  })
  await context.addInitScript(() => {
    window.__located = 0
    const real = navigator.geolocation.getCurrentPosition.bind(navigator.geolocation)
    navigator.geolocation.getCurrentPosition = (...args) => { window.__located++; real(...args) }
  })
  let forecastFails = false
  let poi = 'area'
  await context.route((url) => !url.href.startsWith(BASE), (route) => {
    if (!route.request().url().startsWith('https://api.open-meteo.com/')) return route.fulfill({ status: 200, contentType: 'text/html', body: '' })
    return forecastFails ? route.fulfill({ status: 500, body: 'no' }) : route.fulfill({ json: forecast, headers: { 'Access-Control-Allow-Origin': '*' } })
  })
  await context.route('**/api/poi/**', (route) => {
    if (!route.request().url().endsWith('/overpass')) return route.fulfill({ status: 204 })
    if (poi === 'fail') return route.fulfill({ status: 502, json: [] })
    return route.fulfill({ json: { elements: poi === 'area' ? [{ type: 'way', center: { lat: -33.87, lon: 151.21 }, tags: { name: 'General' } }] : [] } })
  })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  const waitText = (selector, text) => page.waitForFunction(([s, t]) => document.querySelector(s)?.textContent.includes(t), [selector, text])

  await page.goto(`${BASE}/prepping/tools/`, { waitUntil: 'load' })
  await waitText('#weather-status', 'fetched at')
  check('weather: shows when the forecast was fetched', true)
  check('location: not requested on page load', await page.evaluate(() => window.__located) === 0)
  check('nav: current section marked', await page.locator('.prep-modes a[aria-current="page"]').textContent() === 'Field tools')

  forecastFails = true
  await context.grantPermissions(['geolocation'])
  await page.locator('#weather-location').click()
  await waitText('#weather-status', 'failed to load for Your location')
  check('weather: failure clears the previous location', await page.locator('#weather-current > *, #weather-days > *').count() === 0)
  forecastFails = false
  await page.locator('#weather-location').click()
  await waitText('#weather-status', 'fetched at')
  await context.setOffline(true)
  await waitText('#weather-status', "You're offline")
  check('weather: offline keeps the age of what is shown', (await page.locator('#weather-status').textContent()).includes('fetched at'))
  check('weather map: offline message replaces the frame', await page.locator('#prep-weather [data-offline-note]').isVisible() && !(await page.locator('#weather-windy').isVisible()))
  await page.locator('#prep-app button', { hasText: 'Load map' }).click()
  await waitText('#prep-app', 'nearby search need a connection')
  check('nearby: offline is stated', true)
  await context.setOffline(false)

  await page.locator('#sky-location').click()
  await waitText('#sky-status', 'Showing your sky')
  check('sky: location used only after pressing the button', true)

  await page.locator('#prep-app button', { hasText: 'Load map' }).click()
  const hospital = page.locator('#prep-app button', { hasText: 'Hospital' })
  await hospital.click()
  await waitText('#prep-app', '1 hospital within 2 km.')
  check('nearby: hospital mapped as an area is shown', await page.locator('#prep-map path.leaflet-interactive').count() >= 1)
  await hospital.click()
  poi = 'empty'
  await hospital.click()
  await waitText('#prep-app', 'No hospital found within 2 km.')
  check('nearby: empty result says none found', true)
  await hospital.click()
  poi = 'fail'
  await hospital.click()
  await waitText('#prep-app', 'Hospital lookup failed. Try again.')
  check('nearby: failure is not reported as none found', await hospital.getAttribute('aria-pressed') === 'false')

  await page.goto(`${BASE}/prepping/pack/`, { waitUntil: 'load' })
  await page.locator('.pack-i-name').first().fill('My boots')
  const audit = await page.evaluate(() => {
    const controls = Array.from(document.querySelectorAll('#pack-app input:not([type="file"]), #pack-app select, #pack-app button'))
    return {
      unlabelled: controls.filter((c) => c.tagName !== 'BUTTON' && !c.getAttribute('aria-label')).length,
      small: controls.filter((c) => c.getBoundingClientRect().height < 40).length,
      overflow: document.documentElement.scrollWidth - innerWidth,
    }
  })
  check('pack: every field is labelled', audit.unlabelled === 0, String(audit.unlabelled))
  check('pack: controls are at least 40px high on a phone', audit.small === 0, String(audit.small))
  check('pack: no sideways scroll', audit.overflow <= 0, String(audit.overflow))

  const shared = Buffer.from(JSON.stringify({ id: 'x', name: 'Mate', unit: 'g', categories: [] })).toString('base64')
  await page.goto('about:blank')
  await page.goto(`${BASE}/prepping/pack/#pack=${encodeURIComponent(shared)}`, { waitUntil: 'load' })
  await page.reload({ waitUntil: 'load' })
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('vv-packs')))
  check('pack: shared pack kept without editing', saved.some((p) => p.name === 'Mate (shared)'))
  check('pack: own pack untouched by a shared link', saved.some((p) => p.categories.some((c) => c.items.some((i) => i.name === 'My boots'))))
  await page.goto('about:blank')
  await page.goto(`${BASE}/prepping/pack/#pack=${btoa('{"name":"broken"}')}`, { waitUntil: 'load' })
  check('pack: a bad link is reported and the tool still works', (await page.locator('.pack-notice').textContent()).includes('damaged') && await page.locator('.pack-toolbar').count() === 1)

  await page.goto(`${BASE}/prepping/health/#pace`, { waitUntil: 'load' })
  check('health: anchor opens the hidden section', await page.locator('#pace').isVisible())
  await page.locator('#pace-km').fill('1')
  await page.locator('#pace-min').fill('5.9999')
  await waitText('#pace', '6:00 /km')
  check('health: pace rounds up to the next minute', true)
  await page.reload({ waitUntil: 'load' })
  check('health: inputs survive a reload', await page.locator('#pace-min').inputValue() === '5.9999')
  await page.evaluate(() => dispatchEvent(new Event('beforeprint')))
  check('health: printing shows every section', await page.locator('.fit-panel[hidden]').count() === 0)
  await page.evaluate(() => dispatchEvent(new Event('afterprint')))
  check('health: sections restored after printing', await page.locator('.fit-panel[hidden]').count() === 3)

  await page.goto(`${BASE}/prepping/`, { waitUntil: 'load' })
  const closed = await page.locator('details.np-group:not([open])').count()
  await page.evaluate(() => { location.hash = 'water' })
  await page.locator('#water').waitFor({ state: 'visible' })
  check('guide: a hash change opens the closed section', true)
  await page.evaluate(() => dispatchEvent(new Event('beforeprint')))
  check('guide: printing opens all sections', await page.locator('details.np-group:not([open])').count() === 0)
  await page.evaluate(() => dispatchEvent(new Event('afterprint')))
  check('guide: sections restored after printing', await page.locator('details.np-group:not([open])').count() === closed - 1)

  await page.goto(`${BASE}/prepping/planting/?zone=au-temperate&month=0`, { waitUntil: 'load' })
  const all = await page.locator('.plant-card:visible').count()
  await page.locator('.month-tab[data-month="7"]').click()
  const july = await page.locator('.plant-card:visible').count()
  check('planting: a month narrows the list', all > 0 && july < all, `${july} of ${all}`)

  check('no page errors', errors.length === 0, errors.join('; '))
} finally {
  await browser?.close()
  await builtSite?.close()
}
process.exit(failures ? 1 : 0)
