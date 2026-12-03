export function phenotype(shape, count, withExtra = true) {
  const points = shape.slice(0, count)
  const bonds = points.flatMap((point, index) => {
    const chain = index ? [[index - 1, index, false]] : []
    return withExtra ? chain.concat(point.extra.map(from => [from, index, true])) : chain
  })
  return { points, bonds }
}

export function stepSignals(input, weight, found, direction) {
  return input.map((previous, index) => index === input.length - 1
    ? [found ? 1 : 0, found ? direction : previous[1]]
    : input[index + 1].map(value => Math.max(-2, Math.min(2, value * weight)) + 0))
}

const exampleTypes = new Set(['base', 'depot', 'sensor', 'generator', 'attacker', 'injector', 'muscle', 'defender', 'reconnector', 'detonator', 'digestor', 'memory', 'communicator', 'void'])
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value)

export function readGenome(source) {
  const genome = source?.structuredContent?.genome ?? source?.genome ?? source?.structuredContent ?? source
  if (!isObject(genome) || !Array.isArray(genome.genes) || !genome.genes.length || genome.genes.length > 100) {
    throw new Error('Choose a JSON genome with 1–100 genes.')
  }
  for (const gene of genome.genes) {
    if (!isObject(gene) || !Array.isArray(gene.nodes) || gene.nodes.length > 1000) {
      throw new Error('Each gene needs a nodes array with up to 1,000 entries.')
    }
    for (const node of gene.nodes) {
      if (!isObject(node) || (Object.hasOwn(node, 'cellType') && !isObject(node.cellType))) {
        throw new Error('Each node must be a JSON object with an optional cellType object.')
      }
      const type = Object.keys(node.cellType ?? { base: {} })[0] ?? 'base'
      if (!exampleTypes.has(type)) throw new Error('Unknown ALIEN 5 cell type.')
    }
  }
  return genome
}

export const nodeType = node => Object.keys(node?.cellType ?? {})[0] ?? 'base'
