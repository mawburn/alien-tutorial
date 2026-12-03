import { button, lab, range } from './lab-ui.mjs'
import { activationLabels, arena, collectInputs, creatureTick, inputs, networkCycle, networkPreset, outputs, wanderStart } from './neural-model.mjs'

const html = String.raw
const format = value => Number(value.toFixed(3)).toString()
const options = values => values.map((value, index) => '<option value="' + index + '">' + value + '</option>').join('')
const labels = ['Found', 'Angle', 'Mass', 'Distance']
const valuesTable = (names, values) => names.map((name, index) =>
  '<tr><th scope="row">' + name + '</th><td>' + format(values[index]) + '</td></tr>').join('')

export function neuronExercise(root) {
  root.innerHTML = lab(html`
    <h2>Network setup</h2>
    <label for="wiring">Example</label><select id="wiring"><option value="relay">Default relay</option><option value="depot">Energy-sensitive depot</option><option value="remember">Remember the last direction</option></select>
    <label for="incoming">Incoming channel to edit</label><select id="incoming">${options(inputs.slice(0, 8))}</select>
    ${range('neighbor-a', 'Neighbor 1 signal', -2, 2, 1, .05)}
    ${range('neighbor-b', 'Neighbor 2 signal', -2, 2, 0, .05)}
    ${range('conn-a', 'Connection 1 weight', -1, 1, 1, .05)}
    ${range('conn-b', 'Connection 2 weight', -1, 1, 0, .05)}
    ${range('telemetry', 'Usable / normal energy', 0, 2, 1, .05)}
    <p>The other telemetry inputs are fixed in this demo. Set In 0 to 0 to close the memory gate.</p>`,
    html`<div class="stage">
    <div class="stage-head"><h2>Cell neural network</h2><div class="buttons">${button('neuron-reset','Reset activity')}${button('neuron-step','Step one cycle')}</div></div>
    <div class="stage-content neural-layout">
      <section class="neural-edit"><h3>Edit a connection</h3>
        <div class="neural-selects"><label>From <select id="input-address">${options(inputs)}</select></label><label>To <select id="output-address">${options(outputs)}</select></label></div>
        ${range('edge-weight', 'Neural weight', -4, 4, 1, .05)}
        ${range('row-bias', 'Output bias', -4, 4, 0, .05)}
        <label>Activation <select id="activation">${Object.entries(activationLabels).map(([id, label]) => html`<option value="${id}">${label}</option>`).join('')}</select></label>
        <p id="neuron-equation"></p>
      </section>
      <div class="neural-tables">
        <section><h3>Inputs</h3><table><tbody id="input-table"></tbody></table></section>
        <section><h3>Outputs</h3><table><tbody id="output-table"></tbody></table><p>Memory inputs update after each cycle.</p></section>
      </div>
    </div>
    <div class="stage-foot"><span id="neuron-status" aria-live="polite"></span></div>
  </div>`)
  const $ = id => root.querySelector('#' + id)
  const read = id => +$(id).value
  const makeNeighbors = () => [[1, .35, .5, .75, 0, 0, 0, 0], [0, -.35, 0, 0, 0, 0, 0, 0]]
  let neighbors = makeNeighbors()
  let rows = networkPreset('relay')
  let memory = [0, 0, 0, 0]
  let telemetry = [1, 0, .25, .2]
  let ticks = 0
  const current = () => collectInputs(neighbors, [read('conn-a'), read('conn-b')], memory, telemetry)

  function render() {
    const input = read('input-address')
    const output = read('output-address')
    const row = rows[output]
    const gateInput = input === 0 && output >= 8
    const incoming = read('incoming')
    const values = current()
    const { signals, memory: nextMemory, gateOpen } = networkCycle(values, rows)
    $('neighbor-a').value = neighbors[0][incoming]
    $('neighbor-b').value = neighbors[1][incoming]
    $('edge-weight').value = row.weights[input]
    $('edge-weight').disabled = gateInput
    $('row-bias').value = row.bias
    $('activation').value = row.activation
    for (const id of ['neighbor-a', 'neighbor-b', 'conn-a', 'conn-b', 'telemetry', 'edge-weight', 'row-bias']) {
      $(id + '-value').textContent = format(read(id))
    }
    $('input-table').innerHTML = valuesTable(inputs, values)
    $('output-table').innerHTML = valuesTable(outputs, [...signals, ...nextMemory])
    $('neuron-equation').textContent = gateInput ? 'In 0 opens the memory gate and contributes no weight to this output.'
      : 'Selected input contributes ' + format(row.weights[input] * values[input]) + '. Add the contributions and bias, then apply ' + activationLabels[row.activation] + '.'
    $('neuron-status').textContent = 'Cycle ' + ticks + ' · Next outputs shown · Memory gate ' + (gateOpen ? 'open' : 'closed')
  }
  $('wiring').onchange = () => {
    rows = networkPreset($('wiring').value)
    const focus = { relay: [0, 0], depot: [12, 0], remember: [1, 8] }[$('wiring').value]
    $('input-address').value = focus[0]
    $('output-address').value = focus[1]
    render()
  }
  for (const id of ['incoming', 'input-address', 'output-address']) $(id).onchange = render
  for (const id of ['conn-a', 'conn-b']) $(id).oninput = render
  $('neighbor-a').oninput = () => { neighbors[0][read('incoming')] = read('neighbor-a'); render() }
  $('neighbor-b').oninput = () => { neighbors[1][read('incoming')] = read('neighbor-b'); render() }
  $('telemetry').oninput = () => { telemetry[0] = read('telemetry'); render() }
  $('edge-weight').oninput = () => { rows[read('output-address')].weights[read('input-address')] = read('edge-weight'); render() }
  $('row-bias').oninput = () => { rows[read('output-address')].bias = read('row-bias'); render() }
  $('activation').onchange = () => { rows[read('output-address')].activation = $('activation').value; render() }
  $('neuron-step').onclick = () => { memory = networkCycle(current(), rows).memory; ticks++; render() }
  $('neuron-reset').onclick = () => {
    memory = [0, 0, 0, 0]; neighbors = makeNeighbors(); ticks = 0
    telemetry = [1, 0, .25, .2]
    $('telemetry').value = 1; $('conn-a').value = 1; $('conn-b').value = 0
    render()
  }
  render()
  return () => {}
}

export function behaviorExercise(root) {
  root.innerHTML = lab(html`
    <h2>Creature settings</h2>
    <label>Wiring <select id="behavior"><option value="approach">Approach food</option><option value="flee">Reverse direction · bias +1, Mod</option><option value="remember">Follow last direction when hidden</option></select></label>
    ${range('scan-range', 'Sensor range', 12, 100, 85)}
    ${range('motor-weight', 'Muscle connection weight', -1, 1, 1, .1)}
    <label><input type="checkbox" id="visible-food" checked> Food detectable</label>
    <div class="buttons">${button('food-left','Place food left')}${button('food-right','Place food right')}</div>
    <p>Move the food, then step. Try the same starting position with another wiring. In memory mode, hide the food after the creature has turned toward it.</p>`,
    html`<div class="stage">
      <div class="stage-head"><h2>Behavior preview</h2><div class="buttons">${button('behavior-reset','Reset creature')}${button('behavior-step','One cycle')}${button('behavior-run','Run 8 cycles')}</div></div>
      <div class="behavior-arena" id="arena" aria-label="Click or use the food placement buttons to move the target">
        <div id="target" class="behavior-marker target" aria-hidden="true">Food</div>
        <div id="swimmer" class="behavior-marker swimmer" aria-hidden="true">Creature</div>
      </div>
      <div class="stage-content behavior-readout">
        <section><h3>Sensor outputs</h3><table><tbody id="sensor-output"></tbody></table></section>
        <section><h3>Muscle inputs</h3><table><tbody id="muscle-input"></tbody></table></section>
      </div>
      <div class="stage-foot"><span id="behavior-status" aria-live="polite"></span></div>
    </div>`)
  const $ = id => root.querySelector('#' + id)
  const board = $('arena')
  let state = wanderStart()
  let target = { x: 77, y: 17 }
  function place(element, point) {
    element.style.left = point.x / arena.width * 100 + '%'
    element.style.top = point.y / arena.height * 100 + '%'
  }
  function render() {
    place($('target'), target)
    place($('swimmer'), state)
    $('target').classList.toggle('dimmed', !$('visible-food').checked)
    board.querySelectorAll('.trail').forEach(mark => mark.remove())
    for (const [x, y] of state.trail.slice(0, -1)) {
      const mark = document.createElement('i')
      mark.className = 'trail'
      mark.setAttribute('aria-hidden', 'true')
      place(mark, { x, y })
      board.prepend(mark)
    }
    for (const id of ['scan-range', 'motor-weight']) $(id + '-value').textContent = $(id).value
    $('sensor-output').innerHTML = valuesTable(labels, state.sensor)
    $('muscle-input').innerHTML = valuesTable(['Strength', 'Direction'], state.muscle)
    $('behavior-status').textContent = 'Cycle ' + state.ticks + ' · Distance to food ' + format(Math.hypot(target.x - state.x, target.y - state.y)) + ' · Last direction in memory ' + format(state.memory)
  }
  function run(cycles) {
    const setup = { mode: $('behavior').value, visible: $('visible-food').checked, weight: +$('motor-weight').value, range: +$('scan-range').value }
    for (let i = 0; i < cycles; i++) state = creatureTick(state, target, setup)
    render()
  }
  $('food-left').onclick = () => { target = { x: 15, y: 15 }; render() }
  $('food-right').onclick = () => { target = { x: 77, y: 17 }; render() }
  board.onclick = event => {
    const rect = board.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width * arena.width
    const y = (event.clientY - rect.top) / rect.height * arena.height
    target = { x: Math.max(5, Math.min(95, x)), y: Math.max(5, Math.min(55, y)) }
    render()
  }
  $('behavior-step').onclick = () => run(1)
  $('behavior-run').onclick = () => run(8)
  $('behavior-reset').onclick = () => { state = wanderStart(); render() }
  $('visible-food').onchange = $('scan-range').oninput = $('motor-weight').oninput = render
  render()
  return () => {}
}
