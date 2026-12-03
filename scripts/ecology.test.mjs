import assert from 'node:assert/strict'
import { test } from 'node:test'
import { feed, fundCell, initialBudget, initialFood, pondRound, startPond } from '../docs/ecology-model.mjs'

const rules = { trigger: true, tagged: true, allowed: true, connected: true }
const sum = values => Object.values(values).reduce((total, next) => total + next, 0)

test('feeding preserves the energy ledger and a disconnected attacker cannot digest its bites', () => {
  let state = initialFood()
  const total = sum(state)
  for (const block of ['trigger', 'tagged', 'allowed']) {
    assert.equal(feed(state, 'bite', { ...rules, [block]: false })[0], state)
  }
  state = feed(state, 'absorb', rules)[0]
  state = feed(state, 'bite', rules)[0]
  assert.equal(state.usable, 100)
  assert.equal(feed(state, 'bite', rules)[0], state)
  state = feed(state, 'digest', { ...rules, connected: false })[0]
  assert.deepEqual(state, { particles: 100, prey: 130, rawParticle: 0, rawBite: 30, usable: 140 })
  state = feed(state, 'digest', rules)[0]
  assert.equal(state.usable, 170)
  assert.equal(sum(state), total)
})

test('growth pays reserve first, protects normal energy, and stalls without complete funding', () => {
  const start = initialBudget()
  const first = fundCell(start, false)
  assert.deepEqual(first.spent, { reserve: 100, surplus: 0, pool: 0 })
  assert.equal(fundCell(first.budget, false).budget, first.budget)
  const second = fundCell(first.budget, true)
  assert.deepEqual(second.spent, { reserve: 20, surplus: 60, pool: 20 })
  assert.deepEqual(second.budget, { reserve: 0, usable: 100, pool: 480, built: 2 })
  assert.equal(second.budget.reserve + second.budget.usable + second.budget.pool + second.budget.built * 100,
    start.reserve + start.usable + start.pool)
})

const rounds = (initial, count, habitat, mutation) => {
  let state = initial
  for (let i = 0; i < count; i++) {
    const next = pondRound(state, habitat, mutation)
    const row = next.history.at(-1)
    assert.equal(row.compact + row.swimmer, state.population.length + row.births - row.deaths)
    assert.ok(row.foodLeft >= 0)
    state = next
  }
  return state
}

test('a seeded run reproduces outcomes and a habitat switch changes which body spreads', () => {
  const start = startPond()
  assert.ok(rounds(start, 20, 'patch', 0).history.every(row => row.swimmer === 0 && row.mutations === 0))
  const patch = rounds(start, 10, 'patch', .08)
  assert.deepEqual(patch, rounds(startPond(), 10, 'patch', .08))
  assert.ok(patch.history.some(row => row.mutations > 0))
  const switched = rounds(patch, 10, 'scattered', .08).history.at(-1)
  const unchanged = rounds(patch, 10, 'patch', .08).history.at(-1)
  assert.ok(switched.swimmer > switched.compact)
  assert.ok(unchanged.compact > unchanged.swimmer)
  assert.ok(start.population.every(creature => creature.age === 0 && !creature.reproduced))
})
