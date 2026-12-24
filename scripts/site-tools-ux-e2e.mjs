import { chromium } from 'playwright-core'
import { PDFDocument } from 'pdf-lib'
import { serveBuiltSite } from './serve-built-site.mjs'

const builtSite = !process.argv[2] || process.argv[2] === 'dist' ? await serveBuiltSite(4437) : null
const BASE = builtSite?.base ?? process.argv[2]
let failures = 0
const check = (name, value, detail = '') => {
  console.log(`  ${value ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`)
  if (!value) failures++
}

const browser = await chromium.launch({ channel: 'chrome', headless: true })
const errors = []

async function withPage(name, path, run) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ['clipboard-read', 'clipboard-write'] })
  const page = await context.newPage()
  page.setDefaultTimeout(20000)
  page.on('pageerror', (error) => errors.push(`${name}: ${error}`))
  try {
    await page.goto(BASE + path, { waitUntil: 'load' })
    await run(page)
  } catch (error) {
    check(`${name}: ran to the end`, false, String(error).split('\n').slice(0, 3).join(' '))
  }
  await context.close()
}

const settle = (page) => page.waitForTimeout(900)
const reload = async (page) => { await settle(page); await page.reload({ waitUntil: 'load' }) }
const undo = (page) => page.locator('.vv-undochip button').click()
const clip = (page) => page.evaluate(() => navigator.clipboard.readText())
const copy = async (page, selector) => {
  await page.evaluate(() => navigator.clipboard.writeText(''))
  await page.locator(selector).click()
  await page.waitForTimeout(150)
  return clip(page)
}
const blockStorage = (page) => page.evaluate(() => {
  Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError') }
})
const saveFailed = async (page) => {
  await settle(page)
  return page.locator('#vv-save-failed[role="status"]').isVisible()
}
const count = (page, selector) => page.locator(selector).count()
const values = (page, selector) => page.locator(selector).evaluateAll((els) => els.map((el) => el.value))

await withPage('Calculator', '/site/calc/', async (page) => {
  const input = page.locator('#calc-input')
  await input.fill('r = 3')
  await input.press('Enter')
  await input.fill('r * 4')
  await input.press('Enter')
  await reload(page)
  check('Calculator: history and variables survive a reload', await count(page, '.calc-row') === 2 && await count(page, '.calc-var') === 2)
  const text = await copy(page, '#calc-copy')
  check('Calculator: Copy result lists expressions and results', text.includes('r * 4  = 12'), JSON.stringify(text))
  await page.locator('#calc-clear').click()
  check('Calculator: Clear empties history', await count(page, '.calc-row') === 0)
  await undo(page)
  check('Calculator: Undo restores history in order', (await page.locator('.calc-row .calc-expr').allTextContents()).join('|') === 'r * 4|r = 3')
  await blockStorage(page)
  await input.fill('1+1')
  await input.press('Enter')
  check('Calculator: a failed save says so', await saveFailed(page))
})

await withPage('Notepad', '/site/notepad/', async (page) => {
  const pad = page.locator('#pad-input')
  await pad.fill('width = 6\nwidth * 2')
  await reload(page)
  check('Notepad: text survives a reload', await pad.inputValue() === 'width = 6\nwidth * 2')
  const text = await copy(page, '#pad-copy-results')
  check('Notepad: Copy result has answers inline', text.includes('width * 2 = 12'), JSON.stringify(text))
  await page.locator('#pad-clear').click()
  check('Notepad: Clear empties the pad', await pad.inputValue() === '')
  await undo(page)
  check('Notepad: Undo restores the text', await pad.inputValue() === 'width = 6\nwidth * 2')
  await page.locator('#pad-save-name').fill('Job A')
  await page.locator('#pad-save-as').click()
  await page.locator('#pad-delete').click()
  check('Notepad: saved pad deletes', await count(page, '#pad-saved option') === 1)
  await undo(page)
  check('Notepad: Undo restores the saved pad', (await page.locator('#pad-saved option').allTextContents()).includes('Job A'))
  await blockStorage(page)
  await pad.fill('1 + 1')
  check('Notepad: a failed save says so', await saveFailed(page))
})

await withPage('Converter', '/site/convert/', async (page) => {
  await page.locator('#val').fill('2500')
  const text = await copy(page, '#copy-result')
  check('Converter: Copy result has category, values and units', text === 'Length: 2,500 mm = 250 cm', JSON.stringify(text))
  const link = await copy(page, '#copy-link')
  await page.locator('#reset').click()
  check('Converter: Reset returns to the start value', await page.locator('#val').inputValue() === '1')
  await undo(page)
  check('Converter: Undo restores the value', await page.locator('#val').inputValue() === '2500')
  await page.goto(link, { waitUntil: 'load' })
  check('Converter: copied link reopens the conversion', await page.locator('#val').inputValue() === '2500')
})

await withPage('Materials', '/site/materials/', async (page) => {
  await page.locator('#paint-area').fill('50')
  await reload(page)
  check('Materials: inputs survive a reload', await page.locator('#paint-area').inputValue() === '50')
  const text = await copy(page, '#copy-result')
  check('Materials: Copy result has labels, values and units', text.includes('Surface area (m²): 50') && /paint needed: [\d.]+ L/.test(text), JSON.stringify(text))
  await page.locator('#reset').click()
  check('Materials: Reset restores defaults', await page.locator('#paint-area').inputValue() === '12')
  await undo(page)
  check('Materials: Undo restores the value', await page.locator('#paint-area').inputValue() === '50')
  await settle(page)
  await page.goto(`${BASE}/site/materials/?calc=paint&area=99`, { waitUntil: 'load' })
  check('Materials: a link over saved work asks first', await page.locator('.pad-confirm').isVisible() && await page.locator('#paint-area').inputValue() === '50')
  await page.locator('.pad-confirm button', { hasText: 'Yes' }).click()
  check('Materials: confirming applies the link', await page.locator('#paint-area').inputValue() === '99')
  await page.locator('#paint-area').fill('-4')
  check('Materials: invalid input gets inline error text', await page.locator('.field-error').first().textContent() === 'Must be 0 or more.')
  await blockStorage(page)
  await page.locator('#paint-area').fill('7')
  check('Materials: a failed save says so', await saveFailed(page))
})

await withPage('Geometry', '/site/geometry/', async (page) => {
  await page.locator('#square-a').fill('1200')
  await page.locator('.geo-tab', { hasText: 'Triangles' }).click()
  await page.locator('#tri-a').fill('3')
  await page.locator('#tri-b').fill('4')
  await page.locator('#tri-C').fill('90')
  await page.locator('#tri-solve').click()
  await reload(page)
  check('Geometry: inputs survive a reload', await page.locator('#square-a').inputValue() === '1200' && await page.locator('#tri-a').inputValue() === '3')
  check('Geometry: solved values are not saved as typed ones', await page.locator('#tri-c').inputValue() === '')
  await page.locator('#tri-solve').click()
  const text = await copy(page, '#copy-result')
  check('Geometry: Copy result covers the open section', text.includes('side c: 5') && !text.includes('diagonal for square'), JSON.stringify(text))
  await page.locator('#reset').click()
  await undo(page)
  check('Geometry: Reset is undoable', await page.locator('#tri-a').inputValue() === '3' && await page.locator('#square-a').inputValue() === '1200')
  await blockStorage(page)
  await page.locator('#tri-a').fill('6')
  check('Geometry: a failed save says so', await saveFailed(page))
})

await withPage('Charge-Out', '/site/charge-rate/', async (page) => {
  await page.locator('#charge-wage').fill('100000')
  await reload(page)
  check('Charge-Out: inputs survive a reload', await page.locator('#charge-wage').inputValue() === '100000')
  const text = await copy(page, '#copy-result')
  check('Charge-Out: Copy result has labels and units', text.includes(': 100000') && /\/hr/.test(text), JSON.stringify(text.slice(0, 160)))
  const link = await copy(page, '#cr-copy-link')
  await page.locator('#reset').click()
  await undo(page)
  check('Charge-Out: Reset is undoable', await page.locator('#charge-wage').inputValue() === '100000')
  await page.locator('#charge-wage').fill('80000')
  await settle(page)
  await page.goto('about:blank')
  await page.goto(link, { waitUntil: 'load' })
  check('Charge-Out: a link over saved work asks first', await page.locator('#cr-confirm').isVisible() && await page.locator('#charge-wage').inputValue() === '80000')
  await blockStorage(page)
  await page.locator('#charge-wage').fill('70000')
  check('Charge-Out: a failed save says so', await saveFailed(page))
})

await withPage('Rate Builder', '/site/rate/', async (page) => {
  await page.locator('#r-desc').fill('Bracket')
  await page.locator('#r-addline').click()
  await page.locator('[aria-label="Line 3 description"]').fill('Crane')
  await page.locator('[aria-label="Line 3 unit cost"]').fill('100')
  await reload(page)
  check('Rate: build-up survives a reload', await page.locator('[aria-label="Line 3 description"]').inputValue() === 'Crane' && await page.locator('#r-desc').inputValue() === 'Bracket')
  await page.locator('[aria-label="Remove line 2"]').click()
  await undo(page)
  check('Rate: Undo puts a removed line back in place', (await values(page, '.r-cost')).join() === '40,65,100')
  const text = await copy(page, '#r-copy')
  check('Rate: Copy result has lines and unit rate', text.includes('Line 3 (Material) Crane: 1 × $100 = $100') && /Unit rate: \$/.test(text), JSON.stringify(text))
  await page.locator('#r-save').click()
  await page.locator('#r-reset').click()
  check('Rate: Reset returns to the starting lines', (await values(page, '.r-cost')).join() === '40,65')
  await reload(page)
  await page.locator('.saved-open').click()
  check('Rate: a saved rate reopens with its lines', (await values(page, '.r-cost')).join() === '40,65,100')
  await page.locator('[aria-label="Delete saved rate Bracket"]').click()
  await undo(page)
  check('Rate: Undo restores a deleted saved rate', await count(page, '.saved-row') === 1)
  await page.locator('#r-clear').click()
  check('Rate: Clear saved empties the list', await count(page, '.saved-row') === 0)
  await undo(page)
  check('Rate: Undo restores cleared rates', await count(page, '.saved-row') === 1)
  await page.evaluate(() => localStorage.setItem('vv_rates', JSON.stringify([{ d: 'Old entry', rate: 12 }])))
  await page.reload({ waitUntil: 'load' })
  check('Rate: an entry saved without lines still displays', (await page.locator('.saved-row').textContent()).includes('Old entry') && await count(page, '.saved-open') === 0)
  await blockStorage(page)
  await page.locator('#r-margin').fill('20')
  check('Rate: a failed save says so', await saveFailed(page))
})

await withPage('Cut List', '/site/cut-list/', async (page) => {
  await page.locator('[aria-label="Piece 1 label"]').fill('Jamb')
  await reload(page)
  check('Cut List: pieces survive a reload', await page.locator('[aria-label="Piece 1 label"]').inputValue() === 'Jamb')
  await page.locator('[aria-label="Remove piece 1"]').click()
  await undo(page)
  check('Cut List: Undo puts the row back in place', (await values(page, '.r-name')).join() === 'Jamb,Rail')
  const text = await copy(page, '#copy-result')
  check('Cut List: Copy result has the plan without the link', text.includes('Jamb') && text.includes('mm') && !text.includes('?d='), JSON.stringify(text.slice(0, 160)))
  await page.locator('#reset').click()
  await undo(page)
  check('Cut List: Reset is undoable', (await values(page, '.r-name')).join() === 'Jamb,Rail')
  await page.locator('#stocks').fill('5400, abc')
  check('Cut List: bad stock list gets inline error text', await page.locator('.field-error').first().textContent() === 'Use numbers separated by commas.')
  await blockStorage(page)
  await page.locator('#kerf').fill('4')
  check('Cut List: a failed save says so', await saveFailed(page))
})

await withPage('Sheet', '/site/sheet/', async (page) => {
  await page.locator('[aria-label="Part 1 label"]').fill('Gable')
  await reload(page)
  check('Sheet: parts survive a reload', await page.locator('[aria-label="Part 1 label"]').inputValue() === 'Gable')
  await page.locator('[aria-label="Remove part 2"]').click()
  await undo(page)
  check('Sheet: Undo puts the row back in place', (await values(page, '.r-name')).join() === 'Gable,Shelf,Side')
  await page.locator('[aria-label="Remove stock 1"]').click()
  await undo(page)
  check('Sheet: Undo restores removed stock', await count(page, '.sheet-stock-row') === 1)
  const text = await copy(page, '#copy-result')
  check('Sheet: Copy result has parts and sizes', /× Gable 597 × 720 mm/.test(text), JSON.stringify(text.slice(0, 200)))
  await page.locator('#reset').click()
  await undo(page)
  check('Sheet: Reset is undoable', (await values(page, '.r-name'))[0] === 'Gable')
  await blockStorage(page)
  await page.locator('#kerf').fill('4')
  check('Sheet: a failed save says so', await saveFailed(page))
})

await withPage('Records', '/site/records/', async (page) => {
  const add = async (number) => {
    await page.getByLabel('VO number').fill(number)
    await page.getByRole('button', { name: 'Add', exact: true }).click()
  }
  await add('VO-1'); await add('VO-2'); await add('VO-3')
  await reload(page)
  const titles = () => page.locator('.rec-title').allTextContents().then((list) => list.join())
  check('Records: entries survive a reload', await titles() === 'VO-3,VO-2,VO-1')
  await page.locator('.rec-card').nth(1).getByRole('button', { name: 'Delete' }).click()
  await undo(page)
  check('Records: Undo restores the record in place', await titles() === 'VO-3,VO-2,VO-1')
  const text = await copy(page, 'button:has-text("Copy result")')
  check('Records: Copy result has field labels', text.includes('Variations') && text.includes('VO number: VO-2'), JSON.stringify(text.slice(0, 120)))
  await page.getByRole('button', { name: 'Clear all' }).click()
  await undo(page)
  check('Records: Undo restores Clear all', await titles() === 'VO-3,VO-2,VO-1')
  await blockStorage(page)
  await add('VO-4')
  check('Records: a failed save says so and keeps the entry', await saveFailed(page) && (await titles()).startsWith('VO-4'))
})

await withPage('Voice', '/site/voice/', async (page) => {
  const transcript = page.locator('#transcript')
  await transcript.fill('Ceiling grid in bay 3')
  await reload(page)
  check('Voice: transcript survives a reload', await transcript.inputValue() === 'Ceiling grid in bay 3')
  check('Voice: Copy result has the transcript', await copy(page, '#copy') === 'Ceiling grid in bay 3')
  await page.locator('#clear').click()
  check('Voice: Clear removes the saved text', await page.evaluate(() => !localStorage.getItem('vv_voice').includes('Ceiling')))
  await undo(page)
  check('Voice: Undo restores the transcript', await transcript.inputValue() === 'Ceiling grid in bay 3')
  await blockStorage(page)
  await transcript.fill('more')
  check('Voice: a failed save says so', await saveFailed(page))
})

const inked = (page) => page.locator('#pad').evaluate((c) => {
  const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
  let n = 0
  for (let i = 0; i < data.length; i += 4) if (data[i] < 200) n++
  return n
})
const stroke = async (page, dy = 0) => {
  await page.locator('#pad').scrollIntoViewIfNeeded()
  const box = await page.locator('#pad').boundingBox()
  await page.mouse.move(box.x + 30, box.y + 30 + dy)
  await page.mouse.down()
  await page.mouse.move(box.x + 180, box.y + 120 + dy, { steps: 8 })
  await page.mouse.up()
}

await withPage('Sketch', '/site/sketch/', async (page) => {
  await stroke(page)
  const drawn = await inked(page)
  await reload(page)
  await settle(page)
  const restored = await inked(page)
  check('Sketch: drawing survives a reload', drawn > 0 && Math.abs(restored - drawn) < drawn * 0.05, `${drawn}/${restored}`)
  await page.locator('#clear').click()
  check('Sketch: Clear empties the pad', await inked(page) === 0)
  await undo(page)
  check('Sketch: Undo restores the drawing', await inked(page) === restored)
  await blockStorage(page)
  await stroke(page, 90)
  check('Sketch: a failed save says so', await saveFailed(page))
})

const pdf = await PDFDocument.create()
for (const width of [300, 320, 340]) pdf.addPage([width, 420])
const pdfBytes = Buffer.from(await pdf.save())

await withPage('PDF', '/site/pdf/', async (page) => {
  await page.locator('#pdf-file').setInputFiles({ name: 'set.pdf', mimeType: 'application/pdf', buffer: pdfBytes })
  await page.locator('.pdf-page-card').nth(2).waitFor()
  const labels = () => page.locator('.pdf-label').allTextContents().then((list) => list.join('|'))
  const before = await labels()
  await page.locator('.pdf-page-card').nth(1).locator('[aria-label="Delete page"]').click()
  check('PDF: page deletes', await count(page, '.pdf-page-card') === 2)
  await undo(page)
  check('PDF: Undo restores the page in place', await labels() === before)
  await page.locator('#pdf-delete').click()
  await undo(page)
  check('PDF: Undo restores a bulk delete', await labels() === before)
})

await withPage('Programme', '/site/programme/', async (page) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.locator('.prog-tpl').first().click()
  await page.locator('.prog-table tbody tr').first().waitFor()
  const rows = await count(page, '.prog-table tbody tr')
  await reload(page)
  await page.locator('.prog-open').first().click()
  check('Programme: tasks survive a reload', await count(page, '.prog-table tbody tr') === rows)
  await page.locator('.prog-table tbody tr input').first().click()
  await page.keyboard.press('Control+Backspace')
  check('Programme: task deletes', await count(page, '.prog-table tbody tr') < rows)
  await undo(page)
  check('Programme: the shared Undo chip restores a task', await count(page, '.prog-table tbody tr') === rows)
  await blockStorage(page)
  await page.locator('[aria-label="Programme title"]').fill('Renamed')
  await page.locator('[aria-label="Programme title"]').press('Tab')
  check('Programme: a failed save says so', await saveFailed(page))
})

await withPage('Investment', '/site/investment/', async (page) => {
  await page.locator('[name="contribution"]').fill('450')
  await page.getByRole('button', { name: 'Compare schedules' }).click()
  const text = await copy(page, '#investment-copy')
  check('Investment: Copy result has inputs and the comparison', text.includes('Savings per payday ($): 450') && text.split('\n').length > 8, JSON.stringify(text))
  await page.getByRole('button', { name: 'Reset' }).click()
  await undo(page)
  check('Investment: Reset is undoable', await page.locator('[name="contribution"]').inputValue() === '450')
})

await withPage('Clipboard', '/site/rate/', async (page) => {
  await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('blocked')) })
  await page.locator('#r-copy').click()
  check('Clipboard: a blocked copy says so', (await page.locator('#vv-toast').textContent()).startsWith("Couldn't copy"))
})

await withPage('Sweep', '/site/', async (page) => {
  const hrefs = await page.locator('.tool-card').evaluateAll((els) => els.map((el) => el.getAttribute('href')))
  check('Hub: Notepad and linear Cut List are listed', hrefs.includes('/site/notepad') && hrefs.includes('/site/cut-list'))
  const routes = [...new Set([...hrefs, '/site/', '/site/materials/plasterboard/', '/site/materials/paint/', '/site/materials/tiles/', '/site/materials/concrete/'])]
    .filter((href) => href !== '/site/lattice')
  for (const route of routes) {
    await page.goto(BASE + route.replace(/\/?$/, '/'), { waitUntil: 'load' })
    const bare = await page.evaluate(() => [...document.querySelectorAll('main input, main select, main textarea')]
      .filter((el) => el.type !== 'hidden' && el.getClientRects().length)
      .filter((el) => !el.labels?.length && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby'))
      .map((el) => el.id || el.className || el.name || el.tagName))
    check(`Sweep: ${route} has no unlabelled visible inputs`, bare.length === 0, bare.join(', '))
    const small = await page.evaluate(() => [...document.querySelectorAll('.tool .btn, .tool button:not(.swatch)')]
      .filter((el) => el.getClientRects().length && el.getBoundingClientRect().height < 39.5)
      .map((el) => el.textContent.trim() || el.getAttribute('aria-label')))
    check(`Sweep: ${route} buttons are at least 40px tall`, small.length === 0, small.slice(0, 5).join(', '))
    const narrow = await page.evaluate(() => [...document.querySelectorAll('.tool input[type="number"]')]
      .filter((el) => el.getClientRects().length && el.getBoundingClientRect().width < 60)
      .map((el) => `${el.id || el.className} ${Math.round(el.getBoundingClientRect().width)}px`))
    check(`Sweep: ${route} number boxes are wide enough to read`, narrow.length === 0, narrow.slice(0, 5).join(', '))
  }
})

check('No page errors', errors.length === 0, errors.slice(0, 5).join(' | '))
await browser.close()
await builtSite?.close()
console.log(failures ? `\n${failures} failed` : '\nAll site tool UX checks passed')
process.exit(failures ? 1 : 0)
