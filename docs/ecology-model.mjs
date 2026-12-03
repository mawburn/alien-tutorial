export const initialFood = () => ({ particles: 140, prey: 160, rawParticle: 0, rawBite: 0, usable: 100 })

export function feed(state, action, rules) {
  const next = { ...state }
  if (action === 'absorb') {
    const amount = Math.min(40, state.particles)
    next.particles -= amount
    next.rawParticle += amount
    return [next, amount ? 'Cell contact moved ' + amount + ' from particles into raw energy.' : 'The particle patch is depleted.']
  }
  if (action === 'bite') {
    if (!rules.trigger) return [state, 'No attack. The attacker needs a channel #0 trigger.']
    if (!rules.tagged) return [state, 'No eligible creature. A sensor must tag it in the current cycle.']
    if (!rules.allowed) return [state, 'No usable prey. The food chain color matrix blocks this pairing.']
    if (state.rawBite >= 2) return [state, 'The attacker is still holding raw energy from the last bite.']
    if (!state.prey) return [state, 'The target has no energy left.']
    const amount = Math.min(30, state.prey)
    next.prey -= amount
    next.rawBite += amount
    return [next, 'The bite moved ' + amount + ' from prey into the attacker’s raw energy.']
  }
  const amount = state.rawParticle + (rules.connected ? state.rawBite : 0)
  next.rawParticle = 0
  if (rules.connected) next.rawBite = 0
  next.usable += amount
  if (!amount && state.rawBite) return [next, 'The bite energy is stranded. Connect the attacker directly to a digestor.']
  if (!amount) return [next, 'Collect raw energy first, by particle contact or by biting.']
  return [next, 'The digestor made ' + amount + ' energy usable.' +
    (next.rawBite ? ' Bite energy is still stranded at the attacker.' : '')]
}

export const normalEnergy = 100
export const initialBudget = () => ({ reserve: 120, usable: 160, pool: 500, built: 0 })

export function fundCell(budget, guided) {
  const reserve = Math.min(budget.reserve, normalEnergy)
  const surplus = Math.min(Math.max(0, budget.usable - normalEnergy), normalEnergy - reserve)
  const shortfall = normalEnergy - reserve - surplus
  const pool = guided ? Math.min(shortfall, budget.pool) : 0
  if (reserve + surplus + pool < normalEnergy) return { budget, spent: null }
  return {
    budget: { reserve: budget.reserve - reserve, usable: budget.usable - surplus, pool: budget.pool - pool, built: budget.built + 1 },
    spent: { reserve, surplus, pool },
  }
}

// Small, seeded teaching model. Creatures compete for food; a paid build makes an offspring.
export const habitats = {
  patch: { label: 'Broad particle patches', food: 84, capture: { compact: 6, swimmer: 4 } },
  scattered: { label: 'Scattered particles', food: 64, capture: { compact: 4, swimmer: 8 } },
}
export const variants = {
  compact: { label: 'Compact grazer', color: '#65d497', cost: 5 },
  swimmer: { label: 'Mobile forager', color: '#8baef5', cost: 8 },
}
const count = (creatures, kind) => creatures.filter(creature => creature.body === kind).length
const frame = (population, round, births = 0, deaths = 0, mutations = 0, foodLeft = 0) => ({
  round, compact: count(population, 'compact'), swimmer: count(population, 'swimmer'), births, deaths, mutations, foodLeft,
})

export function startPond(seed = 2026) {
  const population = Array.from({ length: 12 }, () => ({ body: 'compact', blueprint: 'compact', age: 0, energy: 0, reproduced: false }))
  return { round: 0, seed, population, history: [frame(population, 0)] }
}

export function pondRound(state, habitatName, mutation) {
  const habitat = habitats[habitatName]
  let seed = state.seed
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const queue = state.population.map(creature => ({ ...creature }))
  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const current = queue[i]
    queue[i] = queue[j]
    queue[j] = current
  }
  let foodLeft = habitat.food
  let deaths = 0
  let mutations = 0
  const adults = []
  const offspring = []
  for (const creature of queue) {
    const gathered = Math.min(foodLeft, habitat.capture[creature.body])
    foodLeft -= gathered
    creature.energy += gathered - 2
    creature.age++
    if (creature.energy < 0) { deaths++; continue }
    if (creature.energy >= variants[creature.blueprint].cost) {
      if (!creature.reproduced && mutation > 0 && random() < mutation) {
        creature.blueprint = creature.blueprint === 'compact' ? 'swimmer' : 'compact'
        mutations++
      }
      creature.reproduced = true
      const cost = variants[creature.blueprint].cost
      if (creature.energy >= cost) {
        creature.energy -= cost
        offspring.push({ body: creature.blueprint, blueprint: creature.blueprint, age: 0, energy: 0, reproduced: false })
      }
    }
    if (creature.age < 4) adults.push(creature)
    else deaths++
  }
  const population = adults.concat(offspring)
  const round = state.round + 1
  return {
    round, seed, population,
    history: [...state.history.slice(-59), frame(population, round, offspring.length, deaths, mutations, foodLeft)],
  }
}
