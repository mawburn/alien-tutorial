export const inputs = [
  ...Array.from({ length: 8 }, (_, i) => 'In ' + i),
  ...Array.from({ length: 4 }, (_, i) => 'Mem ' + i),
  'Energy', 'Attacked', 'Age', 'Speed',
]
export const outputs = [
  ...Array.from({ length: 8 }, (_, i) => 'Out ' + i),
  ...Array.from({ length: 4 }, (_, i) => 'Mem ' + i),
]

export const activationLabels = {
  identity: 'Identity', tanh: 'Tanh', binary: 'Binary step', abs: 'Absolute value', gaussian: 'Gaussian', mod: 'Mod',
}
const clamp = (value, low, high) => Math.max(low, Math.min(high, value))
const activations = {
  identity: value => value,
  tanh: Math.tanh,
  binary: value => value >= .0001 ? 1 : 0,
  abs: Math.abs,
  gaussian: value => Math.exp(-2 * value * value),
  mod: value => ((value + 1) % 2 + 2) % 2 - 1,
}

export function networkPreset(preset) {
  const rows = outputs.map((_, row) => ({
    weights: inputs.map((_, column) => row === column ? 1 : 0),
    bias: 0,
    activation: 'identity',
  }))
  if (preset === 'depot') {
    rows[0].weights[0] = 0
    rows[0].weights[12] = 1
    rows[0].bias = -1
  }
  if (preset === 'remember') {
    rows[8].weights[8] = 0
    rows[8].weights[1] = 1
    rows[1].weights[1] = 0
    rows[1].weights[8] = 1
  }
  return rows
}

export function collectInputs(neighbors, weights, memory, telemetry) {
  const incoming = Array.from({ length: 8 }, (_, i) =>
    neighbors.reduce((sum, signals, j) => sum + signals[i] * weights[j], 0))
  return [...incoming, ...memory, ...telemetry]
}

export function networkCycle(values, network) {
  const gateOpen = values[0] > .1
  const result = network.map(({ weights, bias, activation }, row) => {
    if (row >= 8 && !gateOpen) return values[row]
    const sum = weights.reduce((total, weight, i) =>
      row >= 8 && i === 0 ? total : total + weight * values[i], bias)
    return clamp(activations[activation](sum), -2, 2)
  })
  return { signals: result.slice(0, 8), memory: result.slice(8), gateOpen }
}

export const arena = { width: 100, height: 60 }
export const wanderStart = () => ({
  x: 30, y: 37, memory: 0, ticks: 0, sensor: [0, 0, 0, 0], muscle: [0, 0], trail: [[30, 37]],
})

export function creatureTick(state, target, setup) {
  const dx = target.x - state.x
  const dy = target.y - state.y
  const distance = Math.hypot(dx, dy)
  const found = setup.visible && distance <= setup.range
  const sensor = found ? [1, Math.atan2(dy, dx) / Math.PI, .5, 1 / (1 + distance / 128)] : [0, ...state.sensor.slice(1)]
  const incoming = state.sensor[0] * setup.weight
  const incomingDirection = state.sensor[1] * setup.weight
  const strength = setup.mode === 'remember' ? Math.max(incoming, .35) : incoming
  const steering = setup.mode === 'flee' ? activations.mod(incomingDirection + 1)
    : setup.mode === 'remember' && incoming <= .1 ? state.memory : incomingDirection
  const stride = 2.4 * clamp(strength, -1, 1)
  const x = clamp(state.x + Math.cos(steering * Math.PI) * stride, 3, arena.width - 3)
  const y = clamp(state.y + Math.sin(steering * Math.PI) * stride, 3, arena.height - 3)
  return {
    x, y, sensor, muscle: [strength, steering], ticks: state.ticks + 1,
    memory: incoming > .1 ? incomingDirection : state.memory,
    trail: [...state.trail.slice(-79), [x, y]],
  }
}
