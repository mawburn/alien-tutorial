import assert from 'node:assert/strict'
import { test } from 'node:test'
import { collectInputs, creatureTick, networkCycle, networkPreset, wanderStart } from '../docs/neural-model.mjs'

const signal = (found, direction) => [found, direction, 0, 0, 0, 0, 0, 0]
const telemetry = [1.25, 0, 0, 0]
const emptyMemory = [0, 0, 0, 0]

test('connection weights mix neighbors before network weights, bias and activation apply', () => {
  const values = collectInputs([signal(1, .5), signal(2, -1)], [1, -.5], emptyMemory, telemetry)
  assert.equal(values[0], 0)
  assert.equal(values[1], 1)
  const rows = networkPreset('relay')
  rows[1].weights[1] = 4
  assert.equal(networkCycle(values, rows).signals[1], 2)
  rows[1].bias = -4
  rows[1].activation = 'binary'
  assert.equal(networkCycle(values, rows).signals[1], 0)
  rows[1].bias = -3.99
  assert.equal(networkCycle(values, rows).signals[1], 1)
  rows[1].bias = -3
  rows[1].activation = 'gaussian'
  assert.equal(networkCycle(values, rows).signals[1], Math.exp(-2))
  rows[1].activation = 'mod'
  assert.equal(networkCycle(values, rows).signals[1], -1)
  assert.equal(networkCycle(values, networkPreset('depot')).signals[0], .25)
})

test('the memory gate excludes In 0 from the weighted sum and holds values at the threshold', () => {
  const rows = networkPreset('remember')
  rows[8].weights[0] = 4
  const read = (found, angle, memory) => collectInputs([signal(found, angle)], [1], memory, telemetry)
  const open = networkCycle(read(1, -.45, emptyMemory), rows)
  assert.equal(open.memory[0], -.45)
  assert.equal(open.signals[1], 0)
  const held = networkCycle(read(.1, .75, open.memory), rows)
  assert.equal(held.gateOpen, false)
  assert.equal(held.memory[0], -.45)
  assert.equal(held.signals[1], -.45)
  const updated = networkCycle(read(.11, .75, held.memory), rows)
  assert.equal(updated.memory[0], .75)
})

test('movement uses the prior cycle sensor signal and wiring can reverse direction', () => {
  const target = { x: 80, y: 37 }
  const setup = { range: 100, visible: true, weight: 1, mode: 'approach' }
  const start = wanderStart()
  const first = creatureTick(start, target, setup)
  assert.equal(first.x, start.x)
  assert.equal(first.sensor[0], 1)
  assert.ok(creatureTick(first, target, setup).x > start.x)
  assert.ok(creatureTick(first, target, { ...setup, mode: 'flee' }).x < start.x)
  assert.equal(creatureTick(first, target, { ...setup, weight: 0 }).x, start.x)
  const hidden = creatureTick(first, target, { ...setup, visible: false, mode: 'remember' })
  assert.equal(hidden.sensor[0], 0)
  assert.ok(creatureTick(hidden, target, { ...setup, visible: false, mode: 'remember' }).x > hidden.x)
})
