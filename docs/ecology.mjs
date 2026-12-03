import { feed, initialFood, habitats, pondRound, startPond, variants } from './ecology-model.mjs'
import { button, lab, range } from './lab-ui.mjs'

const html = String.raw
const metric = (label, id) => html`<div class="eco-metric"><span>${label}</span><output id="${id}"></output></div>`
const toggle = (id, label, checked = true) => html`<label><input type="checkbox" id="${id}" ${checked ? 'checked' : ''}> ${label}</label>`

export function feedingExercise(root) {
  root.innerHTML = lab(html`
    <h2>Feeding conditions</h2>
    ${toggle('trigger', 'Attacker receives a trigger')}
    ${toggle('tagged', 'Sensor tags the prey')}
    ${toggle('allowed', 'Color pairing allows the bite')}
    ${toggle('connected', 'Attacker touches a digestor')}
    <div class="properties"><h3>Try it</h3><p>Absorb a particle or bite a creature, then digest. Disconnect the digestor and see where the next bite’s energy goes.</p></div>`,
    html`<div class="stage">
      <div class="stage-head"><h2>Follow the energy</h2>${button('food-reset', 'Reset')}</div>
      <div class="stage-content eco-flow">
        <section><h3>In the world</h3><div class="eco-metrics">
          ${metric('Energy particles', 'particles')}${metric('Prey energy', 'prey')}
        </div><div class="buttons">${button('absorb', 'Touch particles')}${button('bite', 'Bite creature')}</div></section>
        <section><h3>Inside the creature</h3><div class="eco-metrics">
          ${metric('Raw from particles', 'rawParticle')}${metric('Raw in attacker', 'rawBite')}${metric('Usable energy', 'usable')}
        </div><div class="buttons">${button('digest', 'Digest')}</div></section>
      </div>
      <div class="stage-foot"><span id="food-status" aria-live="polite"></span></div>
    </div>`)
  const $ = id => root.querySelector('#' + id)
  let state = initialFood()

  function show(message) {
    for (const [id, value] of Object.entries(state)) $(id).textContent = value
    $('food-status').textContent = message
  }
  for (const action of ['absorb', 'bite', 'digest']) {
    $(action).onclick = () => {
      const rules = Object.fromEntries(['trigger', 'tagged', 'allowed', 'connected'].map(id => [id, $(id).checked]))
      const [next, message] = feed(state, action, rules)
      state = next
      show(message)
    }
  }
  $('food-reset').onclick = () => {
    state = initialFood()
    for (const id of ['trigger', 'tagged', 'allowed', 'connected']) $(id).checked = true
    show('Energy units in this demonstration stay in the ledger.')
  }
  $('food-reset').onclick()
  return () => {}
}

export function evolutionExercise(root) {
  const groups = Object.entries(variants)
  root.innerHTML = lab(html`
    <h2>Experiment controls</h2>
    <label for="habitat">Food distribution</label>
    <select id="habitat">${Object.entries(habitats).map(([key, {label}]) => html`<option value="${key}">${label}</option>`).join('')}</select>
    ${range('mutation', 'Model mutation chance', 0, 50, 8)}
    <div class="properties"><h3>Try it</h3><p>Run ten rounds with mutations off. Reset, allow mutations, and run again. Change the food distribution mid-run and see which body becomes more common.</p></div>
    <p>Teaching model. Each round includes feeding, upkeep, reproduction and aging. Its rates are for this demo.</p>`,
    html`<div class="stage">
      <div class="stage-head"><h2>Population over time</h2><div class="buttons">${button('pond-reset','Reset')}${button('pond-step','One round')}${button('pond-run','Run 10 rounds')}</div></div>
      <div class="stage-content eco-flow">
        <div class="eco-metrics">${groups.map(([id, item]) => metric(item.label, id)).join('')}${metric('Total alive', 'population')}</div>
        <div class="chart-key">${groups.map(([, item]) => html`<span><i class="chip" style="--chip:${item.color}"></i>${item.label} · build cost ${item.cost}</span>`).join('')}</div>
        <div class="population-chart" id="population-chart" aria-hidden="true"></div>
        <div class="chart-key chart-axis"><span id="chart-start"></span><span id="chart-scale"></span><span id="chart-end"></span></div>
        <details><summary>Read the population counts</summary><div class="census"><table><thead><tr><th scope="col">Round</th><th scope="col">Grazer</th><th scope="col">Forager</th><th scope="col">Births</th><th scope="col">Deaths</th><th scope="col">Mutations</th></tr></thead><tbody id="census-body"></tbody></table></div></details>
      </div>
      <div class="stage-foot"><span id="pond-status" aria-live="polite"></span></div>
    </div>`)
  const $ = id => root.querySelector('#' + id)
  let state = startPond()

  function render() {
    const latest = state.history.at(-1)
    for (const [id] of groups) $(id).textContent = latest[id]
    $('population').textContent = state.population.length
    const scale = Math.max(1, ...state.history.map(row => row.compact + row.swimmer))
    $('population-chart').innerHTML = state.history.map(row => html`<div class="population-round">${groups.map(([id, item]) =>
      html`<div style="height:${row[id] / scale * 100}%;background:${item.color}" title="Round ${row.round} · ${item.label} ${row[id]}"></div>`).join('')}</div>`).join('')
    $('chart-start').textContent = 'Round ' + state.history[0].round
    $('chart-end').textContent = 'Round ' + latest.round
    $('chart-scale').textContent = 'Scale 0–' + scale + ' creatures'
    $('census-body').innerHTML = state.history.slice().reverse().map(row =>
      '<tr>' + ['round', 'compact', 'swimmer', 'births', 'deaths', 'mutations'].map(id => '<td>' + row[id] + '</td>').join('') + '</tr>').join('')
    $('mutation-value').textContent = $('mutation').value + '%'
    const habitat = habitats[$('habitat').value]
    const environment = habitat.food + ' food per round · capture up to ' + habitat.capture.compact + ' per grazer, ' + habitat.capture.swimmer + ' per forager.'
    $('pond-status').textContent = state.round
      ? latest.births + ' births · ' + latest.deaths + ' deaths · ' + latest.mutations + ' mutations in round ' + latest.round + '. ' + environment
      : '12 copies of one starting body. ' + environment
  }
  function run(rounds) {
    for (let i = 0; i < rounds; i++) state = pondRound(state, $('habitat').value, +$('mutation').value / 100)
    render()
  }
  $('pond-step').onclick = () => run(1)
  $('pond-run').onclick = () => run(10)
  $('pond-reset').onclick = () => { state = startPond(); render() }
  $('habitat').onchange = $('mutation').oninput = render
  render()
  return () => {}
}

const observations = [
  ['Creatures vs. cells', '705 lineages · 59,014 living cells', 'At step 42,448,146, Stone Pond counted 59,014 cells. Its then-largest lineage had 3,385 creatures, 2,009 genome variants and about one cell per creature.', 'Compare creature count with average cells per creature. A lineage can dominate by headcount with tiny bodies. Check whether it gains or loses share over multiple snapshots.'],
  ['What a creature eats', 'Sensor filters · attacker channel #2', 'A Detect creature sensor’s color mask tells you what can be tagged. A recent positive attacker #2 signal tells you it took energy. That value can persist, so sample near the event and inspect nearby target cells.', 'Compare observed bites with sensor filters. A target a sensor can see is a possible meal. A bite sample gives stronger evidence about which targets it actually reaches.'],
  ['Why growth stalls', 'External pool · usable energy · constructor #4', 'A constructor’s channel #4 becomes 1 on a successful build or 0 on an attempted placement that fails. If the constructor lacks energy, has no trigger or has finished, it may make no attempt and leave the network value unchanged.', 'Pause and inspect the parent’s usable energy, reserve, trigger and nearby geometry. Watch the pool and the number of newly created creatures together to see whether reproduction slows as energy runs out.'],
  ['Selection over time', 'Lineage counts · generations · created creatures', 'Statistics shows total creatures, cell numbers, energy, generations and lineage counts. ALIEN labels a new lineage when inherited mutation changes accumulate past a threshold, so one lineage can hold many genome variants.', 'Compare lineage shares across checkpoints, then open representative genomes. Look for differences in cell types, sensor filters, build costs or wiring. Change one environmental setting and replay from a checkpoint to test an explanation.'],
]

export function observationExercise(root) {
  root.innerHTML = lab(html`
    <h2>What are you observing?</h2>
    <div class="observation-picker">${observations.map(([label], index) => html`<button class="node-row" type="button" data-observation="${index}" aria-pressed="false">${label}</button>`).join('')}</div>
    <div class="properties"><h3>Stone Pond</h3><p>Recorded example and inspection workflows from the ALIEN sandbox. Use Statistics (Alt+3) to follow your own world.</p></div>`,
    '<div class="stage"><div class="stage-head"><h2 id="observation-title"></h2></div><div class="stage-content eco-flow" aria-live="polite"><section><p class="stat" id="observation-metric"></p><p id="observation-data"></p></section><section><h3>What to check next</h3><p id="observation-action"></p></section></div></div>')
  const buttons = [...root.querySelectorAll('[data-observation]')]
  function show(index) {
    const [label, metric, evidence, action] = observations[index]
    const labels = { title: label, metric, data: evidence, action }
    for (const [name, value] of Object.entries(labels)) root.querySelector('#observation-' + name).textContent = value
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)))
  }
  buttons.forEach((button, index) => { button.onclick = () => show(index) })
  show(0)
  return () => {}
}
