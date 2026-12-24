import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { automationAt } from '../src/scripts/site/studio/automation.ts'
import { serveBuiltSite } from './serve-built-site.mjs'

const fade = [{ scene: 0, startBar: 2, bars: 2, automation: [{ lane: 'master', param: 'volume', from: 1, to: 0 }] }]
const sixteen = () => 16
assert.equal(automationAt(fade, 'master', 'volume', 2, 0, sixteen), 1)
assert.equal(automationAt(fade, 'master', 'volume', 3, 0, sixteen), 0.5)
assert.equal(automationAt(fade, 'master', 'volume', 3, 8, sixteen), 0.25)
assert.equal(automationAt(fade, 'master', 'volume', 9, 0, sixteen), 0)
assert.equal(automationAt(fade, 'master', 'reverb', 2, 0, sixteen), null)
console.log('PASS automation ramps resolve per transport step')

const server = await serveBuiltSite(4433)
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] })
const errors = []

async function open({ project, ...options } = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options })
  const page = await context.newPage()
  await page.route('**/api/pro/status', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ pro: true, source: 'owner', configured: true }) }))
  await page.route('**/api/metric', route => route.fulfill({ status: 204 }))
  page.on('pageerror', e => errors.push(String(e)))
  if (project) await page.addInitScript(value => { if (!localStorage.getItem('vv_studio_v2')) localStorage.setItem('vv_studio_v2', value) }, JSON.stringify(project))
  await page.goto(`${server.base}/studio/`)
  await page.waitForSelector('.wa-win')
  return { context, page }
}
const mode = (page, id) => page.locator(`.wa-modekey[data-mode="${id}"]`).evaluate(el => el.click())
const focused = page => page.evaluate(() => `${document.activeElement?.tagName} ${document.activeElement?.className}`)
const playing = page => page.locator('.wa-transport button[aria-label="Play"].active').count()

try {
  {
    const { context, page } = await open()
    await mode(page, 'song')
    const view = () => page.evaluate(() => localStorage.getItem('vv_studio_song_view'))
    const launcher = page.locator('.wa-song-viewbar button.wa-subtab', { hasText: 'Clip launcher' })
    await launcher.focus()
    await page.keyboard.press('Enter')
    assert.equal(await view(), 'session')
    await page.keyboard.press('Tab')
    assert.equal(await view(), 'session', 'keyboard Tab must not flip views')
    assert.ok(!(await focused(page)).includes('wa-subtab active'), 'Tab must move focus on')
    await page.locator('.wa-session').focus()
    await page.keyboard.press('Tab')
    assert.ok((await focused(page)).includes('wa-'), 'Tab from a keyboard-focused grid must enter it')
    assert.equal(await view(), 'session')
    await page.locator('.wa-session-row[data-track="bass"] .wa-clip').first().click()
    await page.keyboard.press('Tab')
    assert.equal(await view(), 'arrange', 'Tab after clicking in the grid still flips')
    await page.keyboard.press('Tab')
    assert.equal(await view(), 'session')
    await page.keyboard.press('Shift+Tab')
    assert.equal(await view(), 'session', 'Shift+Tab always moves focus')
    console.log('PASS Tab moves focus for keyboard users and still flips views for pointer users')

    await mode(page, 'drums')
    const cell = page.locator('.wa-grid .wa-cell').nth(1)
    const isOn = () => cell.evaluate(el => el.classList.contains('on'))
    const before = await isOn()
    await cell.focus(); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab')
    await page.keyboard.press('Space')
    assert.equal(await isOn(), !before, 'Space must press the keyboard-focused step')
    assert.equal(await playing(page), 0)
    await cell.click()
    await page.keyboard.press('Space')
    assert.equal(await playing(page), 1, 'Space after a mouse click must still run the transport')
    await page.keyboard.press('Space')
    assert.equal(await playing(page), 0)
    console.log('PASS Space belongs to a keyboard-focused control, otherwise to the transport')

    await page.evaluate(() => {
      for (const [tag, id] of [['textarea', 'probe-text'], ['div', 'probe-edit']]) {
        const node = document.createElement(tag); node.id = id; if (tag === 'div') node.contentEditable = 'true'
        document.querySelector('.wa-win').prepend(node)
      }
    })
    await mode(page, 'pads')
    for (const selector of ['#probe-text', '#probe-edit', '.wa-project-name']) {
      await page.locator(selector).focus()
      await page.keyboard.down('q')
      assert.equal(await page.locator('.wa-mpc-pad.down').count(), 0, `pad fired while typing in ${selector}`)
      await page.keyboard.up('q')
    }
    await page.evaluate(() => document.activeElement.blur())
    await page.keyboard.down('q')
    assert.equal(await page.locator('.wa-mpc-pad.down').count(), 1)
    await page.keyboard.up('q')
    console.log('PASS pad keys are silent while typing')

    await page.locator('.wa-menu-label', { hasText: 'Help' }).click()
    await page.locator('.wa-menu-action', { hasText: 'Help & shortcuts' }).click()
    const next = page.locator('.wa-tutorial-actions button').filter({ hasText: /^(Next|Finish)$/ })
    const missing = []
    for (let i = 0; i < 20; i++) {
      const step = await page.evaluate(() => ({
        title: document.querySelector('.wa-tutorial-tour-view .wa-tutorial-title').textContent,
        shown: [...document.querySelectorAll('.wa-tutorial-target')].some(el => el.checkVisibility() && el.getBoundingClientRect().width > 0),
      }))
      if (!step.shown) missing.push(step.title)
      const label = await next.textContent()
      await next.evaluate(el => el.click())
      if (label === 'Finish') break
    }
    assert.deepEqual(missing, [])
    assert.equal(await page.locator('.wa-win.wa-tools-open').count(), 0, 'tour must close what it opened')
    console.log('PASS every desktop tour step highlights something visible')
    await context.close()
  }

  {
    const { context, page } = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
    await mode(page, 'drums')
    const cell = page.locator('.wa-grid .wa-cell').nth(1)
    const isOn = () => cell.evaluate(el => el.classList.contains('on'))
    if (!(await isOn())) await cell.tap()
    assert.equal(await isOn(), true, 'a tap toggles the step')
    const box = await cell.boundingBox(), point = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    const cdp = await context.newCDPSession(page)
    const touch = (type, at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [at] : [] })
    await touch('touchStart', point); await page.waitForTimeout(800); await touch('touchEnd')
    await page.waitForTimeout(200)
    assert.equal(await isOn(), true, 'long-press must not delete the hit')
    assert.equal(await page.locator('.wa-vel-popup').isVisible(), true, 'long-press opens velocity')
    await page.locator('.wa-view-title', { hasText: 'DRUM RACK' }).tap()
    await touch('touchStart', point)
    for (let dy = 20; dy <= 120; dy += 20) await touch('touchMove', { x: point.x, y: point.y - dy })
    await touch('touchEnd'); await page.waitForTimeout(700)
    assert.equal(await isOn(), true, 'a swipe must not toggle')
    await touch('touchStart', point); await touch('touchCancel'); await page.waitForTimeout(700)
    assert.equal(await isOn(), true, 'a cancelled touch must not toggle')
    assert.equal(await page.locator('.wa-vel-popup').isVisible(), false)
    console.log('PASS touch: tap toggles; long-press, swipe and cancel keep the hit')

    const small = await page.evaluate(() => [...document.querySelectorAll('.wa-pat-btn, .wa-page-drums .wa-pat-row :is(select, .wa-btn-sm), .wa-transport-core button')]
      .filter(el => el.checkVisibility()).map(el => [el.textContent.trim().slice(0, 12), el.getBoundingClientRect()])
      .filter(([, r]) => r.width < 39.5 || r.height < 39.5).map(([name, r]) => `${name} ${r.width}x${r.height}`))
    assert.deepEqual(small, [])
    assert.ok(await page.evaluate(() => document.querySelector('.wa-transport').scrollWidth <= document.querySelector('.wa-transport').clientWidth + 1))
    console.log('PASS measured phone tap targets are at least 40px')

    await page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent === '? Tutorial').click())
    const next = page.locator('.wa-tutorial-actions button').filter({ hasText: /^(Next|Finish)$/ })
    const missing = []
    for (let i = 0; i < 20; i++) {
      const step = await page.evaluate(() => ({
        title: document.querySelector('.wa-tutorial-tour-view .wa-tutorial-title').textContent,
        shown: [...document.querySelectorAll('.wa-tutorial-target')].some(el => el.checkVisibility() && el.getBoundingClientRect().width > 0),
      }))
      if (!step.shown) missing.push(step.title)
      const label = await next.textContent()
      await next.evaluate(el => el.click())
      if (label === 'Finish') break
    }
    assert.deepEqual(missing, [])
    console.log('PASS every phone tour step highlights something visible')
    await context.close()
  }

  {
    const ramp = (from, to) => [{ lane: 'master', param: 'volume', from, to }]
    const kick = Array.from({ length: 8 }, (_, lane) => Array.from({ length: 16 }, (_, step) => (lane === 0 && step % 4 === 0 ? 1 : 0)))
    const project = {
      pats: [kick], bpm: 120, songMode: true,
      arrangement: { drums: [{ id: 'a', scene: 0, startBar: 0, bars: 1, automation: ramp(0.123, 0.123) }, { id: 'b', scene: 0, startBar: 1, bars: 1, automation: ramp(0, 0) }], pads: [], bass: [], lead: [], harmony: [] },
    }
    const { context, page } = await open({ project })
    await page.evaluate(() => {
      const original = AudioParam.prototype.setValueAtTime
      AudioParam.prototype.setValueAtTime = function (value, time) { if (value === 0.123) window.masterParam = this; return original.call(this, value, time) }
    })
    await page.locator('.wa-transport button[aria-label="Play"]').click()
    await page.waitForFunction(() => window.masterParam)
    await page.locator('.wa-transport button[aria-label="Stop"]').click()
    await page.waitForTimeout(300)
    const level = await page.evaluate(() => window.masterParam.value)
    assert.ok(Math.abs(level - 0.8) < 0.001, `master left at ${level} after Stop`)
    console.log('PASS master level returns to the fader after automated playback')

    await page.locator('.wa-transport button[aria-label="Save / export"]').click()
    await page.locator('.wa-export-dialog .wa-export select').first().selectOption('song')
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export WAV', exact: true }).click()
    const wav = readFileSync(await (await download).path())
    const peak = (from, to) => { let max = 0; for (let i = 44 + Math.floor(from * 44100) * 4; i < 44 + Math.floor(to * 44100) * 4; i += 2) max = Math.max(max, Math.abs(wav.readInt16LE(i))); return max }
    assert.ok(peak(0, 1.9) > 0)
    assert.ok(peak(2.4, 3.9) < peak(0, 1.9) / 20, 'a drum-only bar must follow its master automation in the export')
    console.log('PASS export applies master automation without synth notes')
    await context.close()
  }

  {
    const { context, page } = await open()
    await page.evaluate(() => {
      window.scopeStrokes = 0
      const original = CanvasRenderingContext2D.prototype.stroke
      CanvasRenderingContext2D.prototype.stroke = function (...a) { if (this.canvas.className === 'wa-scope') window.scopeStrokes++; return original.apply(this, a) }
    })
    await page.locator('.wa-transport button[aria-label="Play"]').click()
    await mode(page, 'drums')
    await page.waitForTimeout(300)
    await page.evaluate(() => { window.scopeStrokes = 0 })
    await page.waitForTimeout(500)
    assert.equal(await page.evaluate(() => window.scopeStrokes), 0, 'hidden scope must not draw')
    console.log('PASS the hidden scope stops drawing')
    await context.close()
  }
  assert.deepEqual(errors, [])
} finally { await browser.close(); await server.close() }
