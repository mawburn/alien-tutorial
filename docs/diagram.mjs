import { cells } from './lessons.mjs'

export const line = (length, y = 0, offset = 0) => Array.from({ length }, (_, index) => ({ x: index + offset, y }))
export const chain = points => points.slice(1).map((_, index) => [index, index + 1, false])

export function diagram(canvas) {
  const context = canvas.getContext('2d')
  let frame
  let positions = []
  let radius = 0
  const observer = new ResizeObserver(() => paint())
  observer.observe(canvas)
  const paint = () => {
    if (!frame || !canvas.clientWidth || !canvas.clientHeight) return
    const { points, bonds = [], labels = [], types = [], highlights = [], focus = -1, show = points.length, captions = [], ghostFrom = show } = frame
    const dpr = Math.min(devicePixelRatio || 1, 2)
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    context.setTransform(dpr, 0, 0, dpr, 0, 0)
    if (!points.length) return
    const minX = Math.min(...points.map(p => p.x))
    const maxX = Math.max(...points.map(p => p.x))
    const minY = Math.min(...points.map(p => p.y))
    const maxY = Math.max(...points.map(p => p.y))
    const step = Math.min(77, (width - 44) / Math.max(1, maxX - minX), (height - 76) / Math.max(1, maxY - minY))
    radius = Math.min(23, step * .36)
    positions = points.map(p => [(p.x - (minX + maxX) / 2) * step + width / 2, (p.y - (minY + maxY) / 2) * step + height / 2])
    for (const [a, b, extra] of bonds) {
      if (!positions[a] || !positions[b] || a >= ghostFrom || b >= ghostFrom) continue
      context.beginPath()
      context.moveTo(...positions[a])
      context.lineTo(...positions[b])
      context.strokeStyle = extra ? '#6da89a' : '#456b63'
      context.lineWidth = extra ? 1.25 : Math.min(7, radius * .42)
      context.stroke()
    }
    positions.forEach(([x, y], index) => {
      if (index >= show) return
      const color = cells[types[index]]?.[2] ?? '#79dfc2'
      const ghost = index >= ghostFrom
      if (ghost) {
        context.beginPath()
        context.arc(x, y, radius, 0, 2 * Math.PI)
        context.strokeStyle = '#4e6e67'
        context.lineWidth = 1
        context.setLineDash([3, 4])
        context.stroke()
        context.setLineDash([])
        return
      }
      const glow = context.createRadialGradient(x, y, radius * .55, x, y, radius * 2.25)
      glow.addColorStop(0, color + (highlights.includes(index) ? '85' : '50'))
      glow.addColorStop(1, color + '00')
      context.fillStyle = glow
      context.fillRect(x - radius * 2.25, y - radius * 2.25, radius * 4.5, radius * 4.5)
      const fill = context.createRadialGradient(x - radius * .33, y - radius * .4, 0, x, y, radius * 1.12)
      fill.addColorStop(0, color + 'ff')
      fill.addColorStop(.36, color + 'bb')
      fill.addColorStop(1, '#172b2d')
      context.beginPath()
      context.arc(x, y, radius, 0, 2 * Math.PI)
      context.fillStyle = fill
      context.fill()
      context.strokeStyle = color
      context.lineWidth = Math.min(1.5, radius / 3)
      context.stroke()
      if (focus === index || highlights.includes(index)) {
        context.beginPath()
        context.arc(x, y, radius + Math.min(5, radius * .3), 0, 2 * Math.PI)
        context.strokeStyle = focus === index ? '#fff2c2' : color + 'aa'
        context.lineWidth = 1
        context.stroke()
      }
      if (labels[index] && radius >= 7) {
        context.font = '600 ' + Math.max(9, Math.min(16, radius * .77)) + 'px Consolas, monospace'
        context.textAlign = 'center'
        context.textBaseline = 'middle'
        context.fillStyle = '#071717'
        context.fillText(labels[index], x, y + 1)
      }
    })
    for (const [index, label] of captions) {
      if (!positions[index]) continue
      const [x, y] = positions[index]
      context.fillStyle = '#d7eae5'
      context.font = '13px system-ui'
      context.textAlign = 'center'
      context.textBaseline = 'middle'
      context.fillText(label, x, y - radius - 20)
    }
  }
  return {
    set(data) { frame = data; paint() },
    hit(event) {
      const { left, top } = canvas.getBoundingClientRect()
      return positions.findIndex(([x, y], index) => index < (frame.ghostFrom ?? frame.show ?? frame.points.length)
        && Math.hypot(x - event.clientX + left, y - event.clientY + top) <= radius + 4)
    },
    close() { observer.disconnect() },
  }
}
