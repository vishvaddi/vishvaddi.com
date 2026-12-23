import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { serveBuiltSite } from './serve-built-site.mjs'

const server = await serveBuiltSite(4403)
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.route('**/api/pro/status', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ pro: true, source: 'owner', configured: true }) }))
  await page.route('**/api/metric', route => route.fulfill({ status: 204 }))
  const errors = []
  page.on('pageerror', e => errors.push(String(e)))
  await page.addInitScript(() => {
    document.cookie = 'vv_owner=1; path=/'
    const input = { id: 'keyboard', name: 'Test USB keyboard', state: 'connected', onmidimessage: null }
    const access = { inputs: new Map([[input.id, input]]), onstatechange: null }
    Object.defineProperty(navigator, 'requestMIDIAccess', { value: async options => {
      if (options.sysex !== false) throw Error('SysEx must remain disabled')
      return access
    } })
    window.midiTest = {
      send: data => input.onmidimessage?.({ data: new Uint8Array(data) }),
      connect: state => { input.state = state; access.onstatechange?.(); },
    }
    window.voiceAudit = { starts: 0, stops: 0, bends: [] }
    const original = AudioContext.prototype.createOscillator
    AudioContext.prototype.createOscillator = function () {
      const node = original.call(this), start = node.start.bind(node), stop = node.stop.bind(node)
      node.start = (...args) => { window.voiceAudit.starts++; return start(...args) }
      node.stop = (...args) => { window.voiceAudit.stops++; return stop(...args) }
      const bend = node.detune.setTargetAtTime.bind(node.detune)
      node.detune.setTargetAtTime = (...args) => { window.voiceAudit.bends.push(args[0]); return bend(...args) }
      return node
    }
  })
  await page.goto(`${server.base}/studio/`)
  await page.locator('.wa-modekey[data-intent="make"]').click()
  await page.locator('.wa-modekey[data-mode="synth"]').click()
  await page.locator('.wa-keyboard-toggle').click()
  const midi = page.locator('.wa-midi-controls').filter({ visible: true })
  await midi.locator('button').first().click()
  await page.waitForFunction(() => document.body.textContent.includes('MIDI ready'))
  assert.equal(await midi.locator('select option').count(), 2)
  await page.evaluate(() => { midiTest.send([0x90, 60, 47]); midiTest.send([0xb0, 64, 127]); midiTest.send([0x80, 60, 0]) })
  let voices = await page.evaluate(() => voiceAudit)
  assert.ok(voices.starts > 0); assert.equal(voices.stops, 0)
  await page.evaluate(() => midiTest.send([0xb0, 64, 0]))
  voices = await page.evaluate(() => voiceAudit); assert.ok(voices.stops > 0)
  console.log('PASS MIDI keyboard sounds notes; sustain holds and releases audio voices')
  await page.evaluate(() => { midiTest.send([0x90, 65, 80]); midiTest.send([0xe0, 127, 127]) })
  assert.ok((await page.evaluate(() => voiceAudit.bends)).some(value => value >= 190))
  await page.evaluate(() => midiTest.send([0x80, 65, 0]))
  console.log('PASS pitch wheel changes oscillator tuning')
  await page.evaluate(() => { midiTest.send([0x90, 62, 50]); midiTest.connect('disconnected') })
  await page.waitForFunction(() => document.body.textContent.includes('Connect a USB MIDI keyboard'))
  await page.evaluate(() => midiTest.connect('connected'))
  await page.waitForFunction(() => document.body.textContent.includes('MIDI ready'))
  console.log('PASS keyboard disconnect and reconnect update the device selector')
  await page.getByRole('button', { name: 'Record', exact: true }).click()
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await page.waitForTimeout(350)
  await page.evaluate(() => midiTest.send([0x90, 67, 47]))
  await page.waitForTimeout(300)
  await page.evaluate(() => midiTest.send([0x80, 67, 0]))
  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  await page.waitForTimeout(600)
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('vv_studio_v2')))
  assert.ok(Object.values(saved.synthLaneNotes).flat(2).some(note => note.note === 'G4' && note.vel === 47))
  console.log('PASS MIDI recording preserves keyboard velocity and writes editable notes')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await page.waitForTimeout(200)
  await page.evaluate(() => midiTest.send([0x90, 69, 63]))
  await page.waitForTimeout(200)
  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  await page.waitForTimeout(500)
  assert.ok(await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('vv_studio_v2')).synthLaneNotes).flat(2).some(n => n.note === 'A4' && n.vel === 63)))
  console.log('PASS stopping while a keyboard note is held retains the recording')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await page.waitForTimeout(200)
  for (const mode of ['drums', 'pads', 'mix', 'song', 'synth']) {
    await page.locator(`.wa-modekey[data-mode="${mode}"]`).evaluate(el => el.click())
    await page.waitForTimeout(150)
    assert.equal(await page.locator('button.active[aria-label="Play"]').count(), 1, `Transport must keep running in ${mode}`)
  }
  await page.locator('.wa-bpm').first().evaluate(el => { el.value = '118'; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })) })
  await page.waitForTimeout(200)
  assert.equal(await page.locator('button.active[aria-label="Play"]').count(), 1, 'Transport must keep running after a tempo change')
  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  assert.equal(await page.locator('button.active[aria-label="Play"]').count(), 0, 'Stop must still stop the transport')
  console.log('PASS playback continues across workspaces and tempo changes; Stop stops it')
  await page.getByRole('button', { name: 'Save / export', exact: true }).click()
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'New song', exact: true }).click()
  // Set the metronome through its control after closing the modal, then export a blank song.
  await page.keyboard.press('Escape')
  const metro = page.getByRole('button', { name: 'Metro', exact: true })
  if (!(await metro.getAttribute('class')).includes('active')) await metro.click()
  await page.getByRole('button', { name: 'Save / export', exact: true }).click()
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export WAV', exact: true }).click()
  const wav = readFileSync(await (await downloading).path())
  let peak = 0
  for (let i = 44; i + 1 < wav.length; i += 2) peak = Math.max(peak, Math.abs(wav.readInt16LE(i)))
  assert.equal(peak, 0)
  console.log('PASS metronome is excluded from the rendered music')
  const mp3Download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export MP3', exact: true }).click()
  const mp3 = readFileSync(await (await mp3Download).path())
  assert.ok(mp3.length > 1000)
  const decodedDuration = await page.evaluate(async bytes => {
    const ac = new AudioContext()
    try { return (await ac.decodeAudioData(new Uint8Array(bytes).buffer)).duration }
    finally { await ac.close() }
  }, [...mp3])
  assert.ok(decodedDuration > 1)
  console.log('PASS Pro MP3 export decodes as playable audio')
  await page.keyboard.press('Escape')
  await page.locator('.wa-modekey[data-mode="song"]').click()
  await page.locator('.wa-song-viewbar button.wa-subtab', { hasText: 'Arrangement' }).click()
  const fixture = Buffer.alloc(44 + 16000)
  fixture.write('RIFF'); fixture.writeUInt32LE(fixture.length - 8, 4); fixture.write('WAVEfmt ', 8)
  fixture.writeUInt32LE(16, 16); fixture.writeUInt16LE(1, 20); fixture.writeUInt16LE(1, 22)
  fixture.writeUInt32LE(8000, 24); fixture.writeUInt32LE(16000, 28); fixture.writeUInt16LE(2, 32); fixture.writeUInt16LE(16, 34)
  fixture.write('data', 36); fixture.writeUInt32LE(16000, 40)
  for (let i = 0; i < 8000; i++) fixture.writeInt16LE(Math.round(Math.sin(i * Math.PI * 2 * 220 / 8000) * 8000), 44 + i * 2)
  await page.locator('.wa-composer-head input[type="file"]').setInputFiles({ name: 'stem-test.wav', mimeType: 'audio/wav', buffer: fixture })
  await page.waitForFunction(() => document.querySelectorAll('.wa-audio-block').length === 1)
  await page.getByRole('button', { name: 'Save / export', exact: true }).click()
  await page.locator('.wa-export-dialog .wa-export select').first().selectOption('song')
  const stems = []
  const collectStem = download => stems.push(download)
  page.on('download', collectStem)
  await page.getByRole('button', { name: 'Export stems', exact: true }).click()
  await page.waitForFunction(() => document.body.textContent.includes('Stems saved'), { timeout: 30000 })
  // The status text appears as the last download starts, so its event can land afterwards.
  for (let i = 0; i < 100 && !stems.some(download => download.suggestedFilename().includes('audio-')); i++) await page.waitForTimeout(100)
  page.off('download', collectStem)
  const audioStem = stems.find(download => download.suggestedFilename().includes('audio-'))
  assert.ok(audioStem, 'Imported audio track must have a stem')
  const audioBytes = readFileSync(await audioStem.path())
  assert.ok(audioBytes.subarray(44).some(byte => byte !== 0))
  const sizes = await Promise.all(stems.map(async download => readFileSync(await download.path()).length))
  assert.ok(sizes.every(size => size === sizes[0]), 'Stems must align in length')
  console.log('PASS audio-track stem is audible and all stems have matching lengths')
  await page.keyboard.press('Escape')
  await page.evaluate(() => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function(key, value) { if (key === 'vv_studio_v2') throw new DOMException('Full', 'QuotaExceededError'); return original.call(this, key, value) }
  })
  await page.locator('.wa-modekey[data-mode="drums"]').click()
  await page.locator('.wa-grid .wa-cell').first().click()
  await page.waitForFunction(() => document.querySelector('.wa-save-state')?.textContent.includes('SAVE FAILED'))
  console.log('PASS full browser storage produces a visible recovery instruction')
  assert.deepEqual(errors, [])
} finally { await browser.close(); await server.close() }
