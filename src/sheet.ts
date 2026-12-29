import type { PageRecord } from './storage'

// Opposite faces of a leaf share the same two physical pockets.
export function pocketLoads(front?: PageRecord, back?: PageRecord) {
  const count = (slot: number) =>
    Number(!!front?.slots[slot]) + Number(!!back?.slots[slot])
  return { upper: count(0), lower: count(1), single: (front ?? back)?.slots.length === 1 }
}

type Paint = (transform: string, normalZ: number) => void
type Panel = (left: number, width: number, clip?: string) => Paint
const { PI, sin, cos } = Math

function smooth(x: number) {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}

function sleeveAngle(t: number, u: number) {
  const delay = .29 * u ** 1.6
  const arc = smooth((t - delay) / .70)
  const peel = .56 * u ** 3 * sin(PI * Math.min(1, t / .48)) ** 2
  const bend = .30 * sin(2 * PI * t) * sin(PI * t) * (1 - u)
  return PI * arc + peel + bend
}

// An empty corner can curl around diagonal lines beyond the edge of a card.
// Integrating along their common normal keeps each strip the same length,
// and the first strip stays attached to the rigid panel along its full edge.
function freeCorner(panel: Panel, left: number, span: number, height: number, bottom: boolean) {
  const edge = bottom ? height : 0
  const seam = height * .49
  const rise = Math.abs(edge - seam)
  const diagonal = Math.hypot(rise, span)
  const nx = rise / diagonal
  const ny = (bottom ? 1 : -1) * span / diagonal
  const reach = span * nx
  const count = 12
  const step = reach / count
  const px = (x: number, y: number) => x + 'px ' + y + 'px'
  const start = (u: number) => px(span * u, edge)
  const end = (u: number) => px(span, seam + (edge - seam) * u)
  const base = panel(left, span, 'polygon(' + [
    start(0), end(0), px(span, height - edge), px(0, height - edge),
  ].join(',') + ')')
  const strips = Array.from({ length: count }, (_, i) => {
    // A subpixel overlap hides raster seams at fractional display scales.
    const a = (i - .85 / step) / count
    const b = (i + 1) / count
    return panel(left, span, 'polygon(' + [start(a), end(a), end(b), start(b)].join(',') + ')')
  })

  return (transform: string, angle: number, t: number) => {
    base(transform, cos(angle))
    const peel = .54 * sin(PI * Math.min(1, t / .45)) ** 2
    const lag = 1.12 * sin(PI * smooth((t - .15) / .85))
    let along = 0, z = 0
    strips.forEach((paint, i) => {
      const u = (i + .5) / count
      const curl = u * (peel - lag)
      const offset = ny * edge
      const before = offset + i * step
      const after = offset + along
      const local = ' translate3d(' + nx * after + 'px,' + ny * after + 'px,' + z + 'px)' +
        ' rotate3d(' + ny + ',' + -nx + ',0,' + curl + 'rad)' +
        ' translate3d(' + -nx * before + 'px,' + -ny * before + 'px,0)'
      paint(transform + local, cos(angle) * cos(curl) - nx * sin(angle) * sin(curl))
      along += step * cos(curl)
      z += step * sin(curl)
    })
  }
}

export function createSheet(panel: Panel, width: number, height: number,
  rigid: boolean, upper: number, lower: number, single = false) {
  const cards = rigid ? 0 : upper + lower
  const onePocket = !single && cards > 0 && (!upper || !lower)
  const duration = rigid ? 720 : 980 + 45 * cards
  const links: { size: number; u: number; paint: (transform: string, angle: number, t: number) => void }[] = []

  function strip(from: number, to: number, parts: number) {
    const size = (to - from) * width / parts
    for (let i = 0; i < parts; i++) {
      const left = from * width + i * size
      const paint = panel(left, size)
      links.push({size, u: (left + size / 2) / width, paint: (pose, angle) => paint(pose, cos(angle))})
    }
  }

  if (!cards) {
    strip(0, 1, rigid ? 1 : 28)
  } else {
    // Only the unfilled margins flex. The photo itself occupies one flat panel.
    strip(0, .08, 3)
    if (onePocket) {
      links.push({size: width * .92, u: .5,
        paint: freeCorner(panel, width * .08, width * .92, height, upper > 0)})
    } else {
      strip(.08, .92, 1)
      strip(.92, 1, 3)
    }
  }

  function draw(t: number) {
    let x = 0, z = 0
    const body = PI * smooth((t - .055) / .87)
    for (const {size, u, paint} of links) {
      let angle = rigid ? PI * smooth(t) : sleeveAngle(t, u)
      if (cards) {
        const flex = Math.max(0, (Math.abs(u - .5) - .42) / .08)
        angle = body + (angle - body) * flex / (1 + .14 * cards)
      }
      paint('translate3d(' + x + 'px,0,' + z + 'px) rotateY(' + -angle + 'rad)', angle, t)
      x += size * cos(angle)
      z += size * sin(angle)
    }
    return x / width
  }
  return {duration, draw}
}
