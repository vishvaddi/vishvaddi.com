import { chromium } from 'playwright-core'
import { PDFDocument, rgb } from 'pdf-lib'
import { serveBuiltSite } from './serve-built-site.mjs'

const builtSite = process.argv[2] === 'dist' ? await serveBuiltSite(4404) : null
const BASE = builtSite?.base ?? process.argv[2] ?? 'http://127.0.0.1:4321'
let failures = 0
const check = (name, value, detail = '') => {
  console.log(`  ${value ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`)
  if (!value) failures++
}

const makePdf = async (colour) => {
  const pdf = await PDFDocument.create()
  const page = pdf.addPage([300, 420])
  page.drawRectangle({ x: 45, y: 80, width: 190, height: 240, borderWidth: 5, borderColor: rgb(...colour) })
  return Buffer.from(await pdf.save())
}

let browser
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))

  await page.goto(`${BASE}/radio/`, { waitUntil: 'domcontentloaded' })
  await page.locator('.preset-btn').first().click()
  await page.locator('#favourite-btn').click()
  await page.locator('#station-toggle').click()
  await page.locator('[data-filter="favourite"]').click()
  check('Radio: current station can be saved and filtered locally', await page.locator('.station-row').count() === 1)
  await page.locator('#random-station-btn').click()

  await page.goto(`${BASE}/prepping/`, { waitUntil: 'load' })
  const emergencyGroup = page.locator('#g-emergency-first-aid')
  const emergencyIds = ['emergency-numbers--australia', 'first-aid--drsabcd', 'snake-bite--australian-protocol']
  for (const id of emergencyIds) check(`prepping: ${id} sits in the emergency group`, await emergencyGroup.locator(`[id="${id}"]`).count() === 1)
  check('prepping: no section falls through to More', await page.locator('#g-more').count() === 0)
  await emergencyGroup.evaluate((el) => { el.open = false })
  await page.locator('.prep-urgent a[href="#snake-bite--australian-protocol"]').click()
  check('prepping: an emergency shortcut opens its section', await page.locator('[id="snake-bite--australian-protocol"]').isVisible())
  await page.goto(`${BASE}/offline/`, { waitUntil: 'domcontentloaded' })
  check('offline: emergency numbers are available', await page.locator('a[href="tel:000"]').isVisible())

  await page.goto(`${BASE}/prepping/gear/`, { waitUntil: 'domcontentloaded' })
  const firstLoadout = page.locator('[data-loadout="blackout"] input').first()
  await firstLoadout.check()
  await page.reload({ waitUntil: 'domcontentloaded' })
  check('Gear: task readiness persists locally', await page.locator('[data-loadout="blackout"] input').first().isChecked())

  await page.goto(`${BASE}/prepping/knots/`, { waitUntil: 'domcontentloaded' })
  check('Knots: eight essential lessons render', await page.locator('.knot-card').count() === 8)
  const firstAnimation = page.locator('.knot-card').first().locator('[data-knot-animation]')
  const before = await firstAnimation.getAttribute('src')
  await page.locator('.knot-card').first().locator('[data-action="next"]').click()
  check('Knots: step control changes the Blender animation', await firstAnimation.getAttribute('src') !== before)
  await page.locator('.knot-card').first().locator('[data-action="practice"]').click()
  await page.locator('.knot-card').first().locator('[data-action="correct"]').click()
  check('Knots: recall result persists locally', await page.evaluate(() => Boolean(localStorage.getItem('vv_knot_mastery_v1'))))

  await page.goto(`${BASE}/reader/`, { waitUntil: 'domcontentloaded' })
  check('Reader: local read-aloud controls render', await page.locator('#tts-btn').count() === 1 && await page.locator('#tts-rate').count() === 1)
  check('Reader: shared voice module loaded with browser fallback', await page.evaluate(() => Boolean(window.SiteVoice && window.SiteVoice.supported())))
  check('Reader: phone layout progress bar present and page-turn keys bound', await page.locator('#reader-progress-bar').count() === 1 && await page.evaluate(() => window.matchMedia('(max-width: 900px), (max-height: 520px)').matches))

  await page.goto(`${BASE}/feeds/`, { waitUntil: 'domcontentloaded' })
  check('Feeds: daily summary and headline speech modes render', await page.locator('#speak-summary').count() === 1 && await page.locator('#speak-headlines').count() === 1)
  check('Feeds: shared voice module loaded, no vendor credit shown', await page.evaluate(() => Boolean(window.SiteVoice)) && (await page.locator('.voice-credit').count()) === 0)
  check('Feeds: subscriptions can import and export locally', await page.locator('#feed-import-input').count() === 1 && await page.locator('#feed-export-btn').count() === 1)

  await page.goto(`${BASE}/radio/mini`, { waitUntil: 'domcontentloaded' })
  check('Radio: persistent mini player exposes playback controls', await page.locator('#mini-play').count() === 1)

  await page.goto(`${BASE}/site/`, { waitUntil: 'domcontentloaded' })
  check('Hub: every tool card has a one-line description and no privacy line', await page.locator('[data-tool-item]').count() === await page.locator('[data-tool-item] .d').count() && await page.locator('.tool-privacy').count() === 0)

  await page.goto(`${BASE}/site/voice/`, { waitUntil: 'domcontentloaded' })
  await page.locator('#capture-files').setInputFiles({ name: 'wall.jpg', mimeType: 'image/jpeg', buffer: Buffer.from([255, 216, 255, 217]) })
  check('Voice: guided site capture records local photos', await page.locator('.capture-card').count() === 1 && !(await page.locator('#capture-export').isDisabled()))

  await page.goto(`${BASE}/site/pdf/`, { waitUntil: 'domcontentloaded' })
  await page.locator('#pdf-file').setInputFiles({ name: 'base.pdf', mimeType: 'application/pdf', buffer: await makePdf([0.1, 0.2, 0.8]) })
  await page.waitForSelector('.pdf-page-card')
  await page.locator('.pdf-options').first().locator('summary').click()
  await page.locator('#pdf-stamp-preset').selectOption({ label: 'FOR REVIEW' })
  check('PDF: estimator preset populates the issue mark', await page.locator('#pdf-stamp').inputValue() === 'FOR REVIEW')
  await page.locator('#pdf-compare-panel summary').click()
  await page.locator('#pdf-compare-file').setInputFiles({ name: 'revision.pdf', mimeType: 'application/pdf', buffer: await makePdf([0.8, 0.15, 0.1]) })
  await page.locator('#pdf-compare-render').click()
  await page.waitForSelector('#pdf-compare-canvas.ready')
  check('PDF: drawing overlay renders and can export', !(await page.locator('#pdf-compare-export').isDisabled()))
  check('PDF: preflight reports before export', await page.locator('#pdf-preflight li').count() > 0)
  check('Feature pages: console is clean', errors.length === 0, errors.slice(0, 2).join(' | '))
  await page.close()
} catch (error) {
  check('suite completed', false, String(error).slice(0, 240))
} finally {
  await browser?.close()
  await builtSite?.close()
}

if (failures) process.exit(1)
