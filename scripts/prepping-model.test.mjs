import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import {
  addShared, decodeShare, encodeShare, formatHoursMinutes, formatPace, nearbyMessage, overpassQuery,
  parseOverpass, readLibrary, sanitisePack, sowsIn, sydneyMonth,
} from '../src/scripts/site/prepping-model.ts'
import { moonIllumination, phaseName, sunPosition, sunTimes } from '../src/scripts/site/sunmoon.ts'
import { ZONES } from '../src/data/planting.ts'

const pack = {
  id: 'abc', name: 'Ute kit ⛺', unit: 'kg',
  categories: [{ id: 'c1', name: 'Water', items: [{ id: 'i1', name: 'Bottle', qty: 2, weight: 1000, worn: false, consumable: true }] }],
}

test('share links keep the original format and survive a round trip', () => {
  const legacy = encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(pack)))))
  assert.equal(encodeShare(pack), legacy)
  const back = decodeShare(legacy)
  assert.equal(back.name, 'Ute kit ⛺')
  assert.equal(back.categories[0].items[0].weight, 1000)
  assert.notEqual(back.id, 'abc')
})

test('malformed share links and packs are rejected or repaired, never thrown', () => {
  const b64 = (v) => btoa(JSON.stringify(v))
  for (const bad of ['%E0%A4%A', 'not-base64!!', b64(null), b64({ name: 'x' }), b64([1]), b64({ categories: 'no' })]) {
    assert.equal(decodeShare(bad), null, bad)
  }
  const odd = sanitisePack({ categories: [null, { items: [null, { qty: -3, weight: 'heavy', id: '"]' }] }] }, false)
  assert.equal(odd.categories.length, 1)
  assert.equal(odd.categories[0].items[0].qty, 0)
  assert.equal(odd.categories[0].items[0].weight, 0)
  assert.match(odd.categories[0].items[0].id, /^\w+$/)
})

test('saved libraries keep ids and unknown fields, and damage is flagged', () => {
  const { packs, damaged } = readLibrary(JSON.stringify([{ ...pack, extra: 1 }]))
  assert.equal(damaged, false)
  assert.equal(packs[0].id, 'abc')
  assert.equal(packs[0].extra, 1)
  assert.equal(readLibrary('{oops').damaged, true)
  assert.equal(readLibrary(JSON.stringify([pack, 7])).packs.length, 1)
  assert.equal(readLibrary(JSON.stringify([pack, 7])).damaged, true)
  assert.deepEqual(readLibrary(null), { packs: [], damaged: false })
})

test('a shared pack is added beside saved packs and not duplicated on reopening', () => {
  const link = encodeShare(pack)
  const first = addShared([pack], decodeShare(link))
  assert.equal(first.packs.length, 2)
  assert.deepEqual(first.packs[1], pack)
  const again = addShared(first.packs, decodeShare(link))
  assert.equal(again.packs.length, 2)
  assert.equal(again.active.id, first.active.id)
})

test('pace and h:mm never show 60 in the last field', () => {
  assert.equal(formatPace(5.9999), '6:00')
  assert.equal(formatPace(27 / 5), '5:24')
  assert.equal(formatHoursMinutes(59.6), '1:00')
  assert.equal(formatHoursMinutes(54), '0:54')
})

test('nearby search asks for nodes and areas and reads their centres', () => {
  const query = overpassQuery('amenity', 'hospital', -33.8, 151.2)
  assert.match(query, /nwr\["amenity"="hospital"\]\(around:2000,-33\.8,151\.2\);out center;/)
  assert.ok(query.length < 1000)
  const places = parseOverpass({ elements: [
    { type: 'node', lat: -33.1, lon: 151.1, tags: { name: 'Clinic' } },
    { type: 'way', center: { lat: -33.2, lon: 151.2 } },
    { type: 'relation' },
  ] }, 'Hospital')
  assert.deepEqual(places.map((p) => [p.lat, p.name]), [[-33.1, 'Clinic'], [-33.2, 'Hospital']])
})

test('nearby search separates an empty result from a failed one', () => {
  assert.deepEqual(parseOverpass({ elements: [] }, 'Hospital'), [])
  assert.equal(nearbyMessage('Hospital', 0), 'No hospital found within 2 km.')
  assert.throws(() => parseOverpass([], 'Hospital'))
  assert.throws(() => parseOverpass({ elements: [], remark: 'runtime error: Query timed out' }, 'Hospital'))
})

test('planting month filter and Sydney month', () => {
  assert.equal(sydneyMonth(new Date('2026-12-31T14:00:00Z')), 1)
  assert.equal(sowsIn('9,10,11', 10), true)
  assert.equal(sowsIn('9,10,11', 1), false)
  assert.equal(sowsIn('9', 0), true)
  for (const zone of ZONES) for (const plant of zone.plants) {
    assert.ok(plant.sow.every((m) => m >= 1 && m <= 12), `${zone.id} ${plant.name}`)
  }
})

test('Sydney sun at the December solstice, and moon phase', () => {
  const t = sunTimes(new Date('2026-12-22T02:00:00Z'), -33.8688, 151.2093)
  const minutes = (d) => d.getUTCHours() * 60 + d.getUTCMinutes()
  assert.ok(Math.abs(minutes(t.sunrise) - (18 * 60 + 41)) <= 4, t.sunrise.toISOString())
  assert.ok(Math.abs(minutes(t.sunset) - (9 * 60 + 5)) <= 4, t.sunset.toISOString())
  const noon = sunPosition(t.solarNoon, -33.8688, 151.2093)
  assert.ok(Math.cos(noon.azimuth) > 0.9, 'midday sun is to the north')
  assert.equal(phaseName(moonIllumination(new Date('2026-12-24T01:28:00Z')).phase).name, 'Full moon')
})

test('star chart is drawn as seen looking up: north top, east left', () => {
  const labels = {}
  const ctx = new Proxy({}, { get: (_, key) => {
    if (key === 'fillText') return (text, x, y) => { labels[text] = { x, y } }
    if (key === 'createRadialGradient') return () => ({ addColorStop() {} })
    return () => {}
  }, set: () => true })
  const canvas = { clientWidth: 700, clientHeight: 420, getContext: () => ctx }
  const at = Date.parse('2026-04-15T11:30:00Z')
  class FixedDate extends Date { constructor(...args) { super(...(args.length ? args : [at])) } }
  runInNewContext(readFileSync(new URL('../public/scripts/prepping-stars.js', import.meta.url), 'utf8'), {
    document: { getElementById: (id) => (id === 'sky-canvas' ? canvas : null) },
    window: { addEventListener() {} }, navigator: {}, setInterval() {}, Date: FixedDate,
  })
  assert.ok(labels.N.y < labels.S.y)
  assert.ok(labels.E.x < labels.W.x)
  // A mid-April evening in Sydney: Sirius is setting in the west, Antares rising in the east.
  assert.ok(labels.Sirius.x > 350, 'Sirius right (west)')
  assert.ok(labels.Antares.x < 350, 'Antares left (east)')
  assert.ok(Math.abs(labels.Antares.x - 350) <= 420 * 0.44 + 6, 'stars stay inside the horizon circle')
})
