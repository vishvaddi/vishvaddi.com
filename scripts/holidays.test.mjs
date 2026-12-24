import test from 'node:test'
import assert from 'node:assert/strict'
import { AU_STATES, HOLIDAY_YEARS, stateHolidays } from '../src/scripts/site/holidays.ts'
import { defaultCalendar, formatDaysOff, newProgramme, parseDaysOff, setDaysOff } from '../src/scripts/site/programme-model.ts'
import { schedule } from '../src/scripts/site/cpm.ts'

const day = (iso) => new Date(`${iso}T00:00:00Z`)
const shift = (iso, n) => new Date(+day(iso) + n * 864e5).toISOString().slice(0, 10)
function easterSunday(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const n = h + l - 7 * m + 114
  return `${y}-${String(Math.floor(n / 31)).padStart(2, '0')}-${String((n % 31) + 1).padStart(2, '0')}`
}

test('every state has real, ordered dates with Easter where it should be', () => {
  for (const state of AU_STATES) {
    const rows = stateHolidays(state)
    const dates = rows.map(([date]) => date)
    assert.deepEqual(dates, [...new Set(dates)].sort(), `${state} order`)
    for (const [date, name] of rows) {
      assert.equal(day(date).toISOString().slice(0, 10), date)
      if (/Labour|King's|May Day|Picnic|Adelaide|Canberra Day|Eight Hours|Reconciliation|additional|moved|Western Australia/.test(name)) assert.ok([1, 2].includes(day(date).getUTCDay()), `${state} ${date} ${name}`)
    }
    for (const year of HOLIDAY_YEARS) {
      const easter = easterSunday(year)
      assert.ok(dates.includes(shift(easter, -2)), `${state} ${year} Good Friday`)
      assert.ok(dates.includes(shift(easter, 1)), `${state} ${year} Easter Monday`)
      assert.ok(dates.includes(`${year}-01-26`))
      for (const [md, off] of [['01-01', 1], ['12-25', 2], ['12-26', 2]]) {
        const date = `${year}-${md}`
        const weekend = [0, 6].includes(day(date).getUTCDay())
        if (!weekend) assert.ok(dates.includes(date), `${state} ${date}`)
        else assert.ok([1, 2, 3].some((n) => dates.includes(shift(date, n))), `${state} ${date} weekday substitute`)
      }
    }
  }
})

test('public holidays move a programme only once they are switched on', () => {
  const tasks = [{ id: 'a', duration: 5, deps: [] }]
  const cal = defaultCalendar()
  cal.workDays[6] = false
  assert.equal(schedule(tasks, '2026-12-21', cal).get('a').efDate, '2026-12-25')
  setDaysOff(cal, 'NSW', [])
  assert.equal(schedule(tasks, '2026-12-21', cal).get('a').efDate, '2026-12-29')
  setDaysOff(cal, 'NSW', parseDaysOff('24/12/2026 - 8/01/2027').days)
  assert.equal(schedule(tasks, '2026-12-21', cal).get('a').efDate, '2027-01-12')
  setDaysOff(cal, '', [])
  assert.deepEqual(cal.holidays, [])
  assert.deepEqual(newProgramme('x', '2026-12-21').calendar.holidays, [])
})

test('days off read and write Australian dates and ranges', () => {
  assert.deepEqual(parseDaysOff('24/12/2026 - 26/12/2026, 5/1/2027'), { days: ['2026-12-24', '2026-12-25', '2026-12-26', '2027-01-05'], bad: [] })
  assert.deepEqual(parseDaysOff('31/02/2026\nsoon\n5/1/2027 - 1/1/2027').bad, ['31/02/2026', 'soon', '5/1/2027 - 1/1/2027'])
  assert.equal(formatDaysOff(['2027-01-05', '2026-12-25', '2026-12-24', '2026-12-26']), '24/12/2026 - 26/12/2026\n05/01/2027')
  assert.deepEqual(parseDaysOff(formatDaysOff(['2026-12-31', '2027-01-01'])).days, ['2026-12-31', '2027-01-01'])
})
