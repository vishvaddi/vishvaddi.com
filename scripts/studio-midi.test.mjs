import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MidiRouter } from '../src/scripts/site/studio/midi.ts'

function setup() {
  const events = [], router = new MidiRouter()
  router.select({ on: (...v) => events.push(['on', ...v]), off: (...v) => events.push(['off', ...v]), bend: (...v) => events.push(['bend', ...v]) })
  return { router, events, send: (data, device = 'keys') => router.receive(data, device) }
}
test('velocity and channel identity survive; velocity zero releases', () => {
  const { send, events } = setup()
  send([0x92, 60, 47]); send([0x92, 60, 0])
  assert.deepEqual(events[0], ['on', 60, 47, 'keys:2:60'])
  assert.deepEqual(events.at(-1), ['off', 60, 'keys:2:60'])
})
test('sustain releases only lifted notes on its own channel', () => {
  const { send, events } = setup()
  send([0x90, 60, 90]); send([0xb0, 64, 127]); send([0x80, 60, 0]); send([0x90, 64, 90])
  assert.equal(events.filter(e => e[0] === 'off').length, 0)
  send([0xb1, 64, 0]); assert.equal(events.filter(e => e[0] === 'off').length, 0)
  send([0xb0, 64, 0]); assert.deepEqual(events.at(-1), ['off', 60, 'keys:0:60'])
})
test('two keyboards playing the same note remain independent', () => {
  const { send, events, router } = setup()
  send([0x90, 60, 80], 'a'); send([0x90, 60, 100], 'b'); send([0x80, 60, 0], 'a')
  router.panic()
  assert.deepEqual(events.filter(e => e[0] === 'off').map(e => e[2]), ['a:0:60', 'b:0:60'])
})
test('pitch bend spans both endpoints and resets on panic', () => {
  const { send, events, router } = setup()
  send([0xe0, 0, 0]); send([0xe0, 127, 127]); router.panic()
  assert.deepEqual(events.map(e => e[1]), [-1, 1, 0])
})
test('changing route releases the old target and malformed events are ignored', () => {
  const { send, events, router } = setup()
  send([0x90, 60]); send([0xf8, 0, 0]); send([0x90, 200, 20]); assert.equal(events.length, 0)
  send([0x90, 60, 80]); router.select({ on() {}, off() {} })
  assert.equal(events.at(-1)[0], 'off')
})
test('all notes off and reset controllers clear sustained notes', () => {
  for (const cc of [120, 121, 123]) {
    const { send, events } = setup()
    send([0x90, 60, 80]); send([0xb0, 64, 127]); send([0x80, 60, 0]); send([0xb0, cc, 0])
    assert.ok(events.some(e => e[0] === 'off'))
  }
})
