import { cells, shapes } from './lessons.mjs'
import { phenotype, stepSignals, readGenome, nodeType } from './model.mjs'
import { diagram, chain, line } from './diagram.mjs'

const html = String.raw
const stage = (title, aria, buttons = '', footer = '') => html`
  <div class="stage">
    <div class="stage-head"><h2>${title}</h2><div class="buttons">${buttons}</div></div>
    <div class="viewport"><canvas role="img" aria-label="${aria}"></canvas></div>
    <div class="stage-foot">${footer}</div>
  </div>`
const lab = (controls, view) => '<div class="lab"><div class="controls">' + controls + '</div>' + view + '</div>'
const range = (id, label, min, max, value, step = 1) => html`
  <div class="range"><label for="${id}">${label}<output id="${id}-value"></output></label>
  <input id="${id}" type="range" min="${min}" max="${max}" value="${value}" step="${step}"></div>`
const button = (id, label) => html`<button id="${id}" class="button" type="button">${label}</button>`

export function shapeExercise(root, data) {
  root.innerHTML = lab(html`
    <h2>Shape generator</h2>
    <div class="picker" aria-label="Shape generator">${shapes.map(([key, name], index) => html`<button type="button" data-shape="${index}" aria-pressed="false">${name}</button>`).join('')}</div>
    ${range('size', 'Node count', 1, 37, 19)}
    <div class="properties"><h3 id="shape-name"></h3><p id="shape-description"></p><p class="mono" id="angle"></p></div>`,
    stage('Phenotype', 'Shape preview', button('restart','Reset') + button('step','Step') + button('play','Play'),
      '<span class="stat" id="shape-status" aria-live="polite"></span><label><input id="numbered" type="checkbox" checked> Node order</label><label><input id="braces" type="checkbox" checked> Extra bonds</label>'))
  const $ = selector => root.querySelector(selector)
  const canvas = $('canvas')
  const view = diagram(canvas)
  let selected = 3
  let count = 19
  let built = count
  let timer

  function render() {
    const [key, label, , angle, description] = shapes[selected]
    const braces = $('#braces').checked
    const { points, bonds } = phenotype(data[key], count, braces)
    const visible = bonds.filter(([, to]) => to < built).length
    $('#shape-name').textContent = label
    $('#shape-description').textContent = description
    $('#angle').textContent = 'Preferred front angle ' + angle + '°'
    $('#size-value').textContent = count
    $('#shape-status').textContent = built + ' / ' + count + ' cells · ' + visible + ' bonds'
    canvas.setAttribute('aria-label', label + ' phenotype, ' + built + ' of ' + count + ' nodes and ' + visible + ' visible bonds')
    $('#step').disabled = built === count
    $('#play').textContent = timer ? 'Pause' : 'Play'
    for (const item of root.querySelectorAll('[data-shape]')) item.setAttribute('aria-pressed', String(+item.dataset.shape === selected))
    view.set({ points, bonds, ghostFrom: built, focus: built - 1, labels: $('#numbered').checked ? points.map((_, i) => String(i)) : [] })
  }
  function pause() {
    clearInterval(timer)
    timer = undefined
  }
  root.querySelector('.picker').onclick = event => {
    const target = event.target.closest('[data-shape]')
    if (!target) return
    pause()
    selected = +target.dataset.shape
    count = built = shapes[selected][2]
    $('#size').value = count
    render()
  }
  $('#size').oninput = event => { pause(); count = built = +event.target.value; render() }
  $('#restart').onclick = () => { pause(); built = 0; render() }
  $('#step').onclick = () => { pause(); built = Math.min(count, built + 1); render() }
  $('#play').onclick = () => {
    if (timer) pause()
    else {
      if (built === count) built = 0
      timer = setInterval(() => {
        built++
        if (built >= count) pause()
        render()
      }, 230)
    }
    render()
  }
  $('#numbered').onchange = $('#braces').onchange = render
  render()
  return () => { pause(); view.close() }
}

export function cellExercise(root) {
  const options = Object.entries(cells).map(([key, [name]]) => html`<option value="${key}">${name}</option>`).join('')
  root.innerHTML = lab(html`
    <h2>Structure</h2><div class="node-list" id="nodes"></div>
    <label for="cell-type">Cell type of selected node</label><select id="cell-type">${options}</select>
    <label><input type="checkbox" id="homogeneous"> Homogeneous cell type</label>`,
    stage('Phenotype', 'Five-cell body plan', '', '<span class="stat" id="cell-status"></span>'))
  const $ = selector => root.querySelector(selector)
  const view = diagram($('canvas'))
  const types = ['digestor', 'base', 'muscle', 'base', 'sensor']
  const points = line(types.length).map((p, index) => ({ ...p, y: .22 * Math.sin(index * 1.15) }))
  let selected = 0
  $('#nodes').innerHTML = types.map((_, index) => html`<button type="button" class="node-row" data-index="${index}"><i class="chip"></i><span></span></button>`).join('')
  root.querySelector('.stage').insertAdjacentHTML('beforeend', '<div class="stage-content" aria-live="polite"><h3 id="cell-name"></h3><p id="cell-description"></p></div>')

  function render() {
    const effective = $('#homogeneous').checked ? types.map(() => types[0]) : types
    const type = types[selected]
    const [name, , , category, description] = cells[type]
    for (const item of root.querySelectorAll('[data-index]')) {
      const index = +item.dataset.index
      item.querySelector('.chip').style.setProperty('--chip', cells[effective[index]][2])
      item.querySelector('span').textContent = 'Node ' + index + ' · ' + cells[effective[index]][0]
      item.setAttribute('aria-pressed', String(index === selected))
    }
    $('#cell-type').value = type
    $('#cell-name').textContent = name + ' · ' + category
    const voidEnds = effective[0] === 'void' || effective.at(-1) === 'void'
    $('#cell-description').textContent = description + (voidEnds ? ' Warning: a gene begins or ends with a void cell.' : '')
    $('#cell-status').textContent = 'Node ' + selected + ' · builds ' + cells[effective[selected]][0]
    $('canvas').setAttribute('aria-label', effective.map(key => cells[key][0]).join(', ') + '. Node ' + selected + ' selected.')
    view.set({ points, bonds: chain(points), types: effective, labels: effective.map(key => cells[key][1]), focus: selected })
  }
  $('#nodes').onclick = event => {
    const target = event.target.closest('[data-index]')
    if (target) { selected = +target.dataset.index; render() }
  }
  $('canvas').onclick = event => {
    const index = view.hit(event)
    if (index >= 0) { selected = index; render() }
  }
  $('#cell-type').onchange = event => { types[selected] = event.target.value; render() }
  $('#homogeneous').onchange = render
  render()
  return view.close
}

export function constructionExercise(root) {
  root.innerHTML = lab(html`
    <h2>Constructor settings</h2>
    <label for="target">Gene to build</label><select id="target"><option value="0">Gene 0 · Root</option><option value="1">Gene 1 · Limb</option></select>
    <label><input type="checkbox" id="separate" checked> Separation</label>
    <label><input type="checkbox" id="funded" checked> Enough energy for the next cell</label>
    <div class="properties"><h3>Construction rules</h3><p>Branches build copies around the parent. Concatenations build copies end to end. Restart construction starts the shape over within one copy.</p></div>`,
    stage('Growth preview', 'Constructor and cells in build order', button('start-over', 'Reset') + button('grow', 'Build next cell'),
      '<span class="stat" id="growth-status" aria-live="polite"></span>'))
  const $ = selector => root.querySelector(selector)
  const canvas = $('canvas')
  const view = diagram(canvas)
  let built = 0

  function render() {
    const limb = $('#target').value === '1'
    const total = limb ? 4 : 6
    const separated = $('#separate').checked
    const finished = built === total
    const host = { x: built + .9 + (finished && separated ? .7 : 0), y: 0 }
    const points = [host, ...line(total)]
    const bonds = chain(points).slice(1)
    if (built && !(finished && separated)) bonds.push([built, 0, false])
    const outcome = separated ? 'Separate creature' : limb ? 'Attached limb' : 'Attached offspring'
    const state = finished ? outcome : built ? 'Under construction' : 'Ready'
    const summary = built + ' / ' + total + ' cells · ' + state + (!finished && !$('#funded').checked ? ' · low energy' : '')
    $('#growth-status').textContent = summary
    canvas.setAttribute('aria-label', summary)
    $('#grow').disabled = finished || !$('#funded').checked
    view.set({
      points, bonds, show: built + 1, types: ['generator'],
      labels: ['C', ...line(total).map((_, index) => String(index))],
      captions: [[0, 'Constructor']], focus: built > 0 ? built : 0,
    })
  }
  function reset() { built = 0; render() }
  $('#target').onchange = reset
  $('#separate').onchange = $('#funded').onchange = render
  $('#start-over').onclick = reset
  $('#grow').onclick = () => { built++; render() }
  render()
  return view.close
}

export function signalExercise(root) {
  root.innerHTML = lab(html`
    <h2>Sensor and relay</h2>
    <label><input checked type="checkbox" id="found"> Target in range</label>
    ${range('direction', 'Target direction', -1, 1, .25, .05)}
    ${range('weight', 'First-connection weight', 0, 1, 1, .05)}
    <div class="properties"><h3>Muscle at node 0</h3><p id="muscle-output" aria-live="polite"></p></div>
    <p>Each tick reads the previous cycle. Run four ticks to light up the whole chain.</p>`,
    stage('Signal preview', 'Muscles relay a signal from right to left', button('clear-signal', 'Reset') + button('tick', 'Tick'),
      '<span class="stat" id="signal-status"></span><span>Rightmost cell is the sensor</span>'))
  const $ = selector => root.querySelector(selector)
  const canvas = $('canvas')
  const view = diagram(canvas)
  const points = line(4)
  let signals, ticks
  const read = id => +$('#' + id).value
  const format = value => value.toFixed(2)

  function render() {
    $('#weight-value').textContent = format(read('weight'))
    $('#direction-value').textContent = format(read('direction'))
    $('#muscle-output').textContent = 'Strength ' + format(signals[0][0]) + ' · direction ' + format(signals[0][1])
    const label = 'Cycle ' + ticks + ' · channel #0 ' + signals.map(([value]) => format(value)).join(' / ')
    $('#signal-status').textContent = label
    canvas.setAttribute('aria-label', label)
    view.set({ points, bonds: chain(points), types: ['muscle', 'muscle', 'muscle', 'sensor'],
      labels: ['M', 'M', 'M', 'S'], highlights: signals.flatMap(([value], index) => value > 0 ? [index] : []),
      captions: signals.map(([strength], index) => [index, format(strength)]) })
  }
  function reset() {
    signals = points.map(() => [0, 0])
    ticks = 0
    render()
  }
  $('#clear-signal').onclick = reset
  $('#tick').onclick = () => {
    signals = stepSignals(signals, read('weight'), $('#found').checked, read('direction'))
    ticks++
    render()
  }
  $('#weight').oninput = $('#direction').oninput = render
  reset()
  return view.close
}

const libraryNames = ['Primitive Herbivore', 'Red Hunter', 'Yellow Omnivore', 'Blue Omnivore · two muscles', 'Branching lesson']
export const libraryFiles = ['herbivore_live_complete.json', 'red_hunter.json', 'yellow_omnivore.json', 'blue_omnivore_2muscles.json', 'branching.json']

export function libraryExercise(root, data, examples) {
  root.innerHTML = lab(html`
    <h2>Structure</h2>
    <label for="example">Genome</label><select id="example">${libraryNames.map((name, i) => html`<option value="${i}">${name}</option>`).join('')}</select>
    <label for="gene">Gene</label><select id="gene"></select>
    <div class="node-list" id="nodes" aria-label="Nodes"></div>
    <label for="file">Inspect a local JSON genome</label><input id="file" type="file" accept=".json,application/json">
    <p id="import-status" role="status"></p>`,
    stage('Phenotype', 'Selected gene body plan', '<button id="toggle-view" class="button" type="button" aria-pressed="false">Gene network</button>',
      '<span class="stat" id="library-status"></span>'))
  const $ = selector => root.querySelector(selector)
  const canvas = $('canvas')
  const stageNode = root.querySelector('.stage')
  const view = diagram(canvas)
  stageNode.querySelector('.viewport').insertAdjacentHTML('afterend', '<div id="gene-network" class="stage-content" hidden><h3>Constructor references</h3><ul id="edges"></ul></div>')
  stageNode.insertAdjacentHTML('beforeend', '<div class="stage-content" id="inspector"><h3 id="node-title"></h3><p id="node-description"></p><dl id="node-fields"></dl><details id="json"><summary>Raw JSON</summary><pre></pre></details></div>')
  let genome
  let geneIndex = 0
  let nodeIndex = 0
  let request = 0
  let localGenome

  function option(value, name) { return new Option(name, value) }
  function geneName(gene, i) {
    return 'Gene ' + i + (i === 0 ? ' · root' : '') + (typeof gene.name === 'string' && gene.name ? ' · ' + gene.name : '')
  }

  function load(genomeData) {
    genome = genomeData
    $('#gene').replaceChildren(...genome.genes.map((gene, index) => option(index, geneName(gene, index))))
    const edges = []
    genome.genes.forEach((gene, from) => gene.nodes.forEach((node, i) => {
      if (!Object.hasOwn(node, 'constructor') || !node.constructor) return
      const target = node.constructor.geneIndex ?? 0
      const item = document.createElement('li')
      item.textContent = 'Gene ' + from + ' · node ' + i + ' builds Gene ' + target + (node.constructor.separation ? ' · separates' : ' · stays attached')
      edges.push(item)
    }))
    if (!edges.length) {
      const empty = document.createElement('li')
      empty.textContent = 'No constructor references in this genome.'
      edges.push(empty)
    }
    $('#edges').replaceChildren(...edges.slice(0, 200))
    $('#edges').append(...(edges.length > 200 ? [Object.assign(document.createElement('li'), { textContent: 'Showing the first 200 references.' })] : []))
    chooseGene(0)
  }

  function chooseGene(index) {
    geneIndex = index
    nodeIndex = 0
    const { nodes } = genome.genes[index]
    const list = nodes.map((node, i) => {
      const btn = document.createElement('button')
      const [name, , color] = cells[nodeType(node)]
      btn.type = 'button'
      btn.className = 'node-row'
      btn.dataset.index = i
      btn.innerHTML = '<i class="chip"></i><span></span>'
      btn.firstElementChild.style.setProperty('--chip', color)
      btn.lastElementChild.textContent = 'Node ' + i + ' · ' + name + (Object.hasOwn(node, 'constructor') && node.constructor ? ' ◆' : '')
      return btn
    })
    $('#nodes').replaceChildren(...list)
    render()
  }

  function render() {
    const gene = genome.genes[geneIndex]
    const node = gene.nodes[nodeIndex]
    const type = nodeType(node)
    const modes = node?.cellType?.[type]?.mode
    const constructor = node && Object.hasOwn(node, 'constructor') ? node.constructor : null
    $('#node-title').textContent = node ? 'Node ' + nodeIndex + ' · ' + cells[type][0] : 'Empty gene'
    $('#node-description').textContent = node ? cells[type][4] : 'This gene has no cells to preview.'
    const properties = [
      ['Shape', shapes[gene.shape ?? 0]?.[1] ?? 'Unknown'],
      ['Connection distance', gene.connectionDistance ?? 1],
      ['Stiffness', gene.stiffness ?? 1],
      ['Customization color', node?.color ?? '—'],
      ['Mode', modes ? Object.keys(modes)[0] : '—'],
      ['Constructor', constructor ? 'Gene ' + (constructor.geneIndex ?? 0) + (constructor.separation ? ' · separates' : ' · stays attached') : '—'],
    ]
    $('#node-fields').replaceChildren(...properties.flatMap(([key, value]) => [
      Object.assign(document.createElement('dt'), { textContent: key }),
      Object.assign(document.createElement('dd'), { textContent: String(value) }),
    ]))
    $('#json pre').textContent = JSON.stringify({ frontAngle: genome.frontAngle, mutationRates: genome.mutationRates, gene: { ...gene, nodes: undefined }, node }, null, 2)
    for (const button of $('#nodes').children) button.setAttribute('aria-pressed', String(+button.dataset.index === nodeIndex))
    const geometry = data[shapes[gene.shape ?? 0]?.[0]]
    const usesGeometry = geometry && gene.nodes.length <= geometry.length && !gene.nodes.some(n => n.restartConstruction)
    const displayCount = Math.min(gene.nodes.length, 37)
    const points = line(displayCount).map((p, i) => ({ ...p, y: Math.sin(i) * .25 }))
    const plan = usesGeometry ? phenotype(geometry, displayCount) : { points, bonds: chain(points) }
    const types = gene.nodes.slice(0, displayCount).map(n => nodeType(gene.homogeneousCellType ? gene.nodes[0] : n))
    let status = genome.genes.length + ' genes · ' + gene.nodes.length + ' nodes'
    if (!usesGeometry) status += ' · sequence view'
    if (displayCount < gene.nodes.length) status += ' · first ' + displayCount + ' shown'
    $('#library-status').textContent = status
    canvas.setAttribute('aria-label', status + '. Selected node ' + nodeIndex)
    view.set({ ...plan, types, focus: nodeIndex, labels: types.map(key => cells[key][1]) })
  }

  $('#gene').onchange = event => chooseGene(+event.target.value)
  $('#example').onchange = event => { request++; load(event.target.value === 'local' ? localGenome : examples[+event.target.value]); $('#import-status').textContent = '' }
  $('#nodes').onclick = event => {
    const target = event.target.closest('[data-index]')
    if (target) { nodeIndex = +target.dataset.index; render() }
  }
  canvas.onclick = event => {
    const index = view.hit(event)
    if (index >= 0) { nodeIndex = index; render() }
  }
  $('#toggle-view').onclick = () => {
    const showNetwork = $('#gene-network').hidden
    $('#toggle-view').setAttribute('aria-pressed', String(showNetwork))
    $('#toggle-view').textContent = showNetwork ? 'Phenotype' : 'Gene network'
    $('#gene-network').hidden = !showNetwork
    root.querySelector('.viewport').hidden = showNetwork
  }
  $('#file').onchange = async event => {
    const id = ++request
    const [file] = event.target.files
    if (!file) return
    try {
      if (file.size > 2_000_000) throw new Error('Pick a JSON file under 2 MB.')
      const parsed = readGenome(JSON.parse(await file.text()))
      if (id !== request) return
      $('#example').querySelector('[value="local"]')?.remove()
      $('#example').add(option('local', typeof parsed.name === 'string' && parsed.name ? parsed.name.slice(0, 90) : 'Local genome'))
      $('#example').value = 'local'
      localGenome = parsed
      load(parsed)
      $('#import-status').textContent = 'Loaded locally.'
    } catch (error) {
      if (id === request) $('#import-status').textContent = error instanceof SyntaxError ? 'This file is not valid JSON.' : error.message
    } finally {
      if (id === request) event.target.value = ''
    }
  }
  load(examples[0])
  return () => { request++; view.close() }
}

const steps = [
  'Create a 600 × 400 world with 100,000 external energy and Adopt parameters off.',
  'Open Editor › Genome editor (Alt+W). Make Gene 0 a Segment with six nodes.',
  'Set nodes 0–4 to Muscle › Direct movement. Set node 5 to Sensor › Detect energy.',
  'Choose Create seed with energy and press Space to let the body grow.',
  'In edit mode (Alt+E), use Disc-shaped object network with Energy particles, inner radius 0, outer radius 4 and energy 30. Place it about 50 units away.',
  'Set Construction on node 2 to Gene 0 with Separation on and an auto-trigger interval, such as 60. Place another seed with energy and observe the population.',
]

export function buildExercise(root, getChecks, setChecks) {
  root.innerHTML = lab(html`
    <h2>Before you start</h2>
    <p>Use the ALIEN 5 desktop app. Keep the simulation paused during setup so you can place and inspect the seed.</p>
    <a href="https://www.alien-project.org/#download">Get ALIEN</a>
    <div class="properties"><h3>What you should see</h3><p>The seed grows and releases a swimmer. It moves toward a detected patch of energy. Copies can grow as long as constructors receive energy.</p></div>`,
    html`<div class="stage"><div class="stage-head"><h2>Desktop checklist</h2><span class="stat" id="checks"></span></div>
    <div class="stage-content"><ol class="checklist">${steps.map((step, i) => html`<li><label><input type="checkbox" data-task="${i}">${step}</label></li>`).join('')}</ol></div>
    <div class="stage-content properties"><h3>Check your understanding</h3><p>Which node should detect food for the default signal relay?</p>
    <div class="row" id="answers">${button('head', 'Node 0')}${button('tail', 'Node 5')}</div><p class="quiz-result" role="status"></p></div></div>`)
  const tasks = [...root.querySelectorAll('[data-task]')]
  function render() {
    const checked = getChecks()
    tasks.forEach((task, i) => { task.checked = checked.includes(i) })
    root.querySelector('#checks').textContent = checked.length + ' / ' + steps.length + ' checked'
  }
  tasks.forEach(task => { task.onchange = () => {
    setChecks(tasks.filter(item => item.checked).map(item => +item.dataset.task))
    render()
  } })
  root.querySelector('#answers').onclick = event => {
    if (event.target.id === 'tail') root.querySelector('.quiz-result').textContent = 'Correct. The receiver at node 4 listens to node 5, then the signal travels toward node 0.'
    if (event.target.id === 'head') root.querySelector('.quiz-result').textContent = 'Try the other end. A default node usually listens to the next node in the gene.'
  }
  render()
  return () => {}
}
