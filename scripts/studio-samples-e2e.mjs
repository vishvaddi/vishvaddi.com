import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { serveBuiltSite } from './serve-built-site.mjs'

const tone = (hz) => {
  const wav = Buffer.alloc(44 + 16000)
  wav.write('RIFF'); wav.writeUInt32LE(wav.length - 8, 4); wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(8000, 24); wav.writeUInt32LE(16000, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34)
  wav.write('data', 36); wav.writeUInt32LE(16000, 40)
  for (let i = 0; i < 8000; i++) wav.writeInt16LE(Math.round(Math.sin(i * Math.PI * 2 * hz / 8000) * 8000), 44 + i * 2)
  return wav
}

const server = await serveBuiltSite(4434)
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(15000)
  await page.route('**/api/pro/status', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ pro: true, source: 'owner', configured: true }) }))
  await page.route('**/api/metric', (route) => route.fulfill({ status: 204 }))
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  page.on('dialog', (dialog) => dialog.accept(dialog.type() === 'prompt' ? 'Sampled song' : undefined))
  const open = async () => { await page.goto(`${server.base}/studio/`); await page.locator('.wa-save-state').waitFor() }
  const mode = (name) => page.locator(`.wa-modekey[data-mode="${name}"]`).evaluate((el) => el.click())
  const saved = () => page.waitForFunction(() => document.querySelector('.wa-save-state')?.textContent === 'SAVED')
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('vv_studio_v2')))
  const projectFile = async () => {
    await page.getByRole('button', { name: 'Save / export', exact: true }).click()
    const waiting = page.waitForEvent('download')
    await page.locator('.wa-export-dialog button', { hasText: /project/i }).filter({ hasText: /save|export/i }).first().click()
    const project = JSON.parse(readFileSync(await (await waiting).path(), 'utf8'))
    await page.keyboard.press('Escape')
    return project
  }
  const sounds = (project) => ({ pads: project.samplePool.length, clips: project.audioTracks.flatMap((track) => track.clips).filter((clip) => clip.data.startsWith('data:')).length })

  await open()
  await mode('pads')
  await page.locator('.wa-selected-sample > .wa-load-selected + input[type="file"]').setInputFiles({ name: 'tone.wav', mimeType: 'audio/wav', buffer: tone(220) })
  await page.waitForFunction(() => [...document.querySelectorAll('.wa-mpc-pad-name')].some((node) => /tone\.wav/.test(node.textContent ?? '')))
  await mode('song')
  await page.locator('.wa-song-viewbar button.wa-subtab', { hasText: 'Arrangement' }).click()
  await page.locator('.wa-composer-head input[type="file"]').setInputFiles({ name: 'clip.wav', mimeType: 'audio/wav', buffer: tone(330) })
  await page.waitForFunction(() => document.querySelectorAll('.wa-audio-block').length === 1)
  await page.waitForTimeout(500)
  await saved()
  const before = await stored()
  assert.ok(before.sampleKeys.filter(Boolean).length === 1 && !JSON.stringify(before).includes('data:audio'), 'browser save refers to sounds by key')
  await open()
  assert.deepEqual(sounds(await projectFile()), { pads: 1, clips: 1 })
  console.log('PASS an imported pad sample and audio clip survive a refresh, and project files carry them')

  await page.locator('.wa-swing input').evaluate((el) => { el.value = '0.3'; el.dispatchEvent(new Event('input', { bubbles: true })) })
  await page.waitForTimeout(500); await saved()
  await open()
  assert.equal(await page.locator('.wa-swing input').inputValue(), '0.3')
  console.log('PASS swing is saved with the project')

  const project = await projectFile()
  await page.getByRole('button', { name: 'Save / export', exact: true }).click()
  await page.getByRole('button', { name: 'New song', exact: true }).click()
  await page.keyboard.press('Escape')
  await page.waitForTimeout(500)
  assert.deepEqual((await stored()).sampleKeys.filter(Boolean), [])
  await page.getByRole('button', { name: /^undo/i }).first().evaluate((el) => el.click())
  await page.waitForTimeout(600)
  assert.deepEqual(sounds(await projectFile()), { pads: 1, clips: 1 })
  console.log('PASS undo after New song brings the sounds back')

  await page.evaluate((legacy) => new Promise((resolve) => {
    localStorage.setItem('vv_studio_v2', JSON.stringify(legacy))
    window.addEventListener('pagehide', () => localStorage.setItem('vv_studio_v2', JSON.stringify(legacy)))
    resolve()
  }), project)
  await open()
  assert.deepEqual(sounds(await projectFile()), { pads: 1, clips: 1 })
  console.log('PASS older saves with embedded audio still open')

  await page.locator('.wa-swing input').evaluate((el) => { el.value = '0.2'; el.dispatchEvent(new Event('input', { bubbles: true })) })
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('vv_studio_v2')).sampleKeys?.some(Boolean))
  await saved()
  console.log('PASS the first edit moves embedded audio into browser storage')
  await page.evaluate(() => { const data = JSON.parse(localStorage.getItem('vv_studio_v2')); data.sampleKeys[data.sampleKeys.findIndex(Boolean)] = 's-gone'; const text = JSON.stringify(data); window.addEventListener('pagehide', () => localStorage.setItem('vv_studio_v2', text)) })
  await open()
  await page.waitForFunction(() => /MISSING/.test(document.querySelector('.wa-save-state')?.textContent ?? ''))
  assert.deepEqual(errors, [])
  console.log('PASS a sound the browser has lost is reported, not hidden')
} finally {
  await browser.close()
  await server.close()
}
