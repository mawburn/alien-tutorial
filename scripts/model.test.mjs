import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { cells, shapes } from '../docs/lessons.mjs'
import { nodeType, phenotype, readGenome, stepSignals } from '../docs/model.mjs'

const data = async name => JSON.parse(await readFile(new URL('../docs/data/' + name, import.meta.url)))

test('all eight shapes preserve every construction prefix and unit bond', async () => {
  const geometry = await data('shapes.json')
  assert.equal(Object.keys(geometry).length, 8)
  for (const [key] of shapes) {
    assert.equal(geometry[key].length, 37, key)
    for (let n = 1; n <= 37; n++) {
      const { points, bonds } = phenotype(geometry[key], n)
      assert.equal(points.length, n)
      assert.equal(phenotype(geometry[key], n, false).bonds.length, n - 1)
      assert.equal(new Set(points.map(p => p.x + ',' + p.y)).size, n, key + ' has distinct points')
      for (const [from, to] of bonds) {
        assert.ok(from >= 0 && from < to && to < n, key + ' has ordered edges')
        assert.ok(Math.abs(Math.hypot(points[to].x - points[from].x, points[to].y - points[from].y) - 1) < .001, key)
      }
    }
  }
})

test('signals use the previous cycle and relay toward the head', () => {
  let values = [[0, 0], [0, 0], [0, 0], [0, 0]]
  for (let i = 0; i < 3; i++) values = stepSignals(values, 1, true, -.4)
  assert.deepEqual(values, [[0, 0], [1, -.4], [1, -.4], [1, -.4]])
  assert.deepEqual(stepSignals(values, 1, true, -.4)[0], [1, -.4])
  assert.deepEqual(stepSignals(values, 0, true, -.4)[0], [0, 0])
  assert.deepEqual(stepSignals(values, 1, false, .7).at(-1), [0, -.4])
})

test('bundled examples and wrapped imports match the ALIEN 5 cell categories', async () => {
  for (const name of ['blue_omnivore_2muscles', 'herbivore_live_complete', 'red_hunter', 'yellow_omnivore', 'branching']) {
    const genome = readGenome(await data(name + '.json'))
    assert.equal(readGenome({ structuredContent: { genome } }), genome)
    for (const gene of genome.genes) for (const node of gene.nodes) assert.ok(cells[nodeType(node)])
  }
  assert.throws(() => readGenome({ genes: [{ nodes: [null] }] }), /node/)
  assert.throws(() => readGenome({ genes: [] }), /genes/)
})
