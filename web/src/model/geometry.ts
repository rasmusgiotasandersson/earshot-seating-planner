import type { Compound, Decor, Id, Layout, Room, Seat, Settings, Table, TableKind } from './types'

export const OFFSET = 0.3
const SIDE_PITCH = 0.62
const END_PITCH = 0.65
const ROUND_PITCH = 0.8

export interface Dims {
  /** rect: full length and width; round/half: diameter in both */
  w: number
  h: number
  r: number
}

export function tableDims(t: Table): Dims {
  if (t.kind === 'rect') return { w: t.w, h: t.h, r: Math.hypot(t.w, t.h) / 2 }
  return { w: t.w, h: t.w, r: t.w / 2 }
}

/** How many chairs fit along each side of a table, before anything is in the way and whether or not the side is switched on. */
export function seatCounts(t: Table): { long: number; end: number; round: number; flat: number } {
  if (t.kind === 'rect') {
    return { long: Math.max(1, Math.floor(t.w / SIDE_PITCH)), end: Math.floor(t.h / END_PITCH), round: 0, flat: 0 }
  }
  const R = t.w / 2 + OFFSET
  const arc = t.kind === 'round' ? 2 * Math.PI * R : Math.PI * R
  return { long: 0, end: 0, round: Math.max(2, Math.floor(arc / ROUND_PITCH)), flat: t.kind === 'half' ? Math.max(1, Math.floor(t.w / SIDE_PITCH)) : 0 }
}

/** Chairs a table has by default, from the sides that are switched on. */
export function chairTotal(t: Table): number {
  const c = seatCounts(t)
  return t.kind === 'rect' ? (t.top ? c.long : 0) + (t.bottom ? c.long : 0) + (t.ends ? 2 * c.end : 0) : c.round + (t.flat ? c.flat : 0)
}

/** A new table sized to hold at least `seats` chairs. */
export function newTable(id: string, name: string, kind: TableKind, seats: number, x: number, y: number): Table {
  const t: Table = { id, name, kind, x, y, rot: 0, w: 1.5, h: kind === 'rect' ? 0.9 : 1.5, top: true, bottom: true, ends: true }
  return resizeForSeats(t, seats)
}

export function resizeForSeats(t: Table, seats: number): Table {
  const n = { ...t }
  if (t.kind === 'rect') {
    n.h = Math.max(t.h, 0.9)
    for (let w = 1.2; w < 30; w += 0.05) {
      n.w = Math.round(w * 100) / 100
      if (chairTotal(n) >= seats) break
    }
  } else {
    for (let d = 1.1; d < 12; d += 0.05) {
      n.w = n.h = Math.round(d * 100) / 100
      if (chairTotal(n) >= seats) break
    }
  }
  return n
}

const rad = (deg: number) => (deg * Math.PI) / 180

export function toWorld(t: { x: number; y: number; rot: number }, lx: number, ly: number): [number, number] {
  const a = rad(t.rot)
  const c = Math.cos(a)
  const s = Math.sin(a)
  return [t.x + lx * c - ly * s, t.y + lx * s + ly * c]
}

export function toLocal(t: { x: number; y: number; rot: number }, x: number, y: number): [number, number] {
  const a = rad(t.rot)
  const c = Math.cos(a)
  const s = Math.sin(a)
  const dx = x - t.x
  const dy = y - t.y
  return [dx * c + dy * s, -dx * s + dy * c]
}

interface Slot {
  on: boolean
  idx: number
  lx: number
  ly: number
  angle: number
  side: string
}

function slots(t: Table): Slot[] {
  const d = tableDims(t)
  const c = seatCounts(t)
  const out: Slot[] = []
  if (t.kind === 'rect') {
    const L = d.w
    const W = d.h
    const n = c.long
    for (let i = 0; i < n; i++) {
      const lx = -L / 2 + ((i + 0.5) * L) / n
      out.push({ idx: i, lx, ly: -(W / 2 + OFFSET), angle: -Math.PI / 2, side: 'top', on: t.top })
      out.push({ idx: n + i, lx, ly: W / 2 + OFFSET, angle: Math.PI / 2, side: 'bottom', on: t.bottom })
    }
    for (let j = 0; j < c.end; j++) {
      const ly = -W / 2 + ((j + 0.5) * W) / c.end
      out.push({ idx: 2 * n + j, lx: L / 2 + OFFSET, ly, angle: 0, side: 'right', on: t.ends })
      out.push({ idx: 2 * n + c.end + j, lx: -(L / 2 + OFFSET), ly, angle: Math.PI, side: 'left', on: t.ends })
    }
  } else if (t.kind === 'round') {
    const R = d.r + OFFSET
    for (let k = 0; k < c.round; k++) {
      const a = (2 * Math.PI * k) / c.round - Math.PI / 2
      out.push({ idx: k, lx: R * Math.cos(a), ly: R * Math.sin(a), angle: a, side: 'arc', on: true })
    }
  } else {
    const R = d.r + OFFSET
    for (let k = 0; k < c.round; k++) {
      const a = -Math.PI + ((k + 0.5) * Math.PI) / c.round
      out.push({ idx: k, lx: R * Math.cos(a), ly: R * Math.sin(a), angle: a, side: 'arc', on: true })
    }
    for (let i = 0; i < c.flat; i++)
      out.push({ idx: c.round + i, lx: -d.r + ((i + 0.5) * 2 * d.r) / c.flat, ly: OFFSET, angle: Math.PI / 2, side: 'flat', on: !!t.flat })
  }
  return out
}

/** The point of the table's outline nearest to a world point. */
export function nearestOnTable(t: Table, x: number, y: number): [number, number] {
  const d = tableDims(t)
  const [lx, ly] = toLocal(t, x, y)
  if (t.kind === 'rect') {
    const cx = Math.max(-d.w / 2, Math.min(d.w / 2, lx))
    const cy = Math.max(-d.h / 2, Math.min(d.h / 2, ly))
    if (cx === lx && cy === ly) {
      // inside: nearest edge
      const e = [d.w / 2 - Math.abs(lx), d.h / 2 - Math.abs(ly)]
      return e[0] < e[1] ? toWorld(t, Math.sign(lx || 1) * d.w / 2, ly) : toWorld(t, lx, Math.sign(ly || 1) * d.h / 2)
    }
    return toWorld(t, cx, cy)
  }
  const cand: [number, number][] = []
  const len = Math.hypot(lx, ly) || 1
  if (t.kind === 'round' || ly <= 0) cand.push([(lx / len) * d.r, (ly / len) * d.r])
  else cand.push([(lx / len) * d.r, 0])
  if (t.kind === 'half') cand.push([Math.max(-d.r, Math.min(d.r, lx)), 0])
  cand.sort((p, q) => Math.hypot(p[0] - lx, p[1] - ly) - Math.hypot(q[0] - lx, q[1] - ly))
  return toWorld(t, cand[0][0], cand[0][1])
}

/** Is the world point inside the table's footprint, grown by `margin`? */
export function insideTable(t: Table, x: number, y: number, margin = 0): boolean {
  const d = tableDims(t)
  const [lx, ly] = toLocal(t, x, y)
  if (t.kind === 'rect') return Math.abs(lx) <= d.w / 2 + margin && Math.abs(ly) <= d.h / 2 + margin
  if (t.kind === 'round') return Math.hypot(lx, ly) <= d.r + margin
  return Math.hypot(lx, ly) <= d.r + margin && ly <= margin
}

export function insideDecor(c: Decor, x: number, y: number, margin = 0): boolean {
  const [lx, ly] = toLocal(c, x, y)
  if (c.kind === 'pillar' || c.kind === 'plant') return Math.hypot(lx, ly) <= Math.max(c.w, c.h) / 2 + margin
  return Math.abs(lx) <= c.w / 2 + margin && Math.abs(ly) <= c.h / 2 + margin
}

/** Decor that physically blocks chairs. */
/** Doors and windows belong in a wall: put one against the nearest wall, facing into the room. */
export function snapToWall(c: Decor, room: { w: number; h: number }): void {
  if (c.kind !== 'door' && c.kind !== 'window') return
  const d = [c.y, room.h - c.y, c.x, room.w - c.x]
  const wall = d.indexOf(Math.min(...d))
  const half = c.h / 2
  if (wall === 0) { c.y = half; c.rot = 180; c.x = Math.min(room.w - c.w / 2, Math.max(c.w / 2, c.x)) }
  else if (wall === 1) { c.y = room.h - half; c.rot = 0; c.x = Math.min(room.w - c.w / 2, Math.max(c.w / 2, c.x)) }
  else if (wall === 2) { c.x = half; c.rot = 90; c.y = Math.min(room.h - c.w / 2, Math.max(c.w / 2, c.y)) }
  else { c.x = room.w - half; c.rot = 270; c.y = Math.min(room.h - c.w / 2, Math.max(c.w / 2, c.y)) }
  c.x = Math.round(c.x * 100) / 100
  c.y = Math.round(c.y * 100) / 100
}

export const BLOCKING: Decor['kind'][] = ['stage', 'bar', 'buffet', 'pillar', 'plant', 'piano']

function boundary(t: Table): [number, number][] {
  const d = tableDims(t)
  const pts: [number, number][] = []
  const step = 0.2
  if (t.kind === 'rect') {
    const hw = d.w / 2
    const hh = d.h / 2
    for (let x = -hw; x <= hw + 1e-9; x += step) pts.push([x, -hh], [x, hh])
    for (let y = -hh; y <= hh + 1e-9; y += step) pts.push([-hw, y], [hw, y])
  } else {
    const count = Math.max(24, Math.round((2 * Math.PI * d.r) / step))
    const span = t.kind === 'round' ? 2 * Math.PI : Math.PI
    const a0 = t.kind === 'round' ? 0 : -Math.PI
    for (let i = 0; i <= count; i++) {
      const a = a0 + (span * i) / count
      pts.push([d.r * Math.cos(a), d.r * Math.sin(a)])
    }
    if (t.kind === 'half') for (let x = -d.r; x <= d.r; x += step) pts.push([x, 0])
  }
  return pts.map(([lx, ly]) => toWorld(t, lx, ly))
}

/**
 * Who you would plausibly be in extended conversation with: the nearest neighbour on either side,
 * the next nearest, and whoever sits across the table when it is narrow enough. Weight 0 means out of earshot.
 */
export function nearWeight(dist: number, facing: boolean): number {
  if (dist <= 0.9) return 1
  if (facing && dist <= 1.75) return dist <= 1.55 ? 0.5 : 0.3
  if (dist <= 1.65) return 0.6
  return 0
}

export interface PlanLike {
  tables: Table[]
  compounds?: Compound[]
  decor: Decor[]
  removedSeats: Id[]
  addedSeats?: Id[]
  turned?: Record<Id, Id>
  room: Pick<Room, 'w' | 'h'>
  settings: Pick<Settings, 'coupleLink'>
}

export function topoKey(seatIds: string[]): string {
  const s = [...seatIds].sort().join('|')
  let h = 5381
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0
  return `${seatIds.length}:${(h >>> 0).toString(36)}`
}

export function computeLayout(doc: PlanLike): Layout {
  const { tables, room, decor, settings } = doc
  const gone = new Set(doc.removedSeats)
  const added = new Set(doc.addedSeats ?? [])
  const turned = doc.turned ?? {}
  const all: (Seat & { ti: number; present: boolean })[] = []
  const removed: Layout['removed'] = []
  tables.forEach((t, ti) => {
    for (const s of slots(t)) {
      const id = `${t.id}:${s.idx}`
      const present = s.on ? !gone.has(id) : added.has(id)
      let [x, y] = toWorld(t, s.lx, s.ly)
      let angle = s.angle + rad(t.rot)
      let tableId = t.id
      let side = s.side
      let lx = s.lx
      let own = ti
      // a chair in a corner can be turned to face, and belong to, the neighbouring table
      const other = turned[id] ? tables.findIndex((o) => o.id === turned[id]) : -1
      if (other >= 0 && other !== ti) {
        const [px, py] = nearestOnTable(tables[other], x, y)
        const len = Math.hypot(x - px, y - py)
        if (len > 1e-6) {
          const nx = (x - px) / len
          const ny = (y - py) / len
          x = px + nx * OFFSET
          y = py + ny * OFFSET
          angle = Math.atan2(ny, nx)
          tableId = tables[other].id
          side = 'turned'
          lx = toLocal(tables[other], x, y)[0]
          own = other
        }
      }
      all.push({ id, tableId, idx: s.idx, x, y, angle, side, lx, base: s.on, ti: own, present })
    }
  })
  // Chairs that do not fit: inside another table, outside the room, inside blocking decor.
  let alive = all.filter((c) => {
    const blocked =
      tables.some((t, ti) => ti !== c.ti && insideTable(t, c.x, c.y, 0.14)) ||
      c.x < 0.2 || c.y < 0.2 || c.x > room.w - 0.2 || c.y > room.h - 0.2 ||
      decor.some((d) => BLOCKING.includes(d.kind) && insideDecor(d, c.x, c.y, 0.1))
    if (blocked && c.present) removed.push({ x: c.x, y: c.y, tableId: c.tableId })
    return !blocked
  })
  // Two chairs of different tables squeezed into the same gap: only one fits. Chairs already in use win.
  const kept: typeof alive = []
  for (const c of [...alive].sort((a, b) => Number(b.present) - Number(a.present))) {
    if (kept.some((k) => k.ti !== c.ti && Math.hypot(k.x - c.x, k.y - c.y) < 0.45)) {
      if (c.present) removed.push({ x: c.x, y: c.y, tableId: c.tableId })
    } else kept.push(c)
  }
  const keptIds = new Set(kept.map((c) => c.id))
  alive = alive.filter((c) => keptIds.has(c.id))

  // Tables whose footprints touch form one cluster.
  const parent = tables.map((_, i) => i)
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])))
  const bounds = tables.map(boundary)
  for (let i = 0; i < tables.length; i++)
    for (let j = i + 1; j < tables.length; j++) {
      const reach = tableDims(tables[i]).r + tableDims(tables[j]).r + 0.2
      if (Math.hypot(tables[i].x - tables[j].x, tables[i].y - tables[j].y) > reach) continue
      const touch =
        bounds[i].some(([x, y]) => insideTable(tables[j], x, y, 0.1)) ||
        bounds[j].some(([x, y]) => insideTable(tables[i], x, y, 0.1))
      if (touch) parent[find(i)] = find(j)
    }
  // Tables designated as one table always share a cluster.
  for (const c of doc.compounds ?? []) {
    const idx = c.tableIds.map((id) => tables.findIndex((t) => t.id === id)).filter((i) => i >= 0)
    for (const i of idx.slice(1)) parent[find(i)] = find(idx[0])
  }
  const cluster = new Map<Id, number>()
  tables.forEach((t, i) => cluster.set(t.id, find(i)))

  // free spots where a chair would fit but none is placed: ghosts the user can click to add
  const spare: Seat[] = alive.filter((c) => !c.present).map(({ ti, present, ...s }) => s)
  alive = alive.filter((c) => c.present)
  const seats: Seat[] = alive.map(({ ti, present, ...s }) => s)
  const seatById = new Map(seats.map((s) => [s.id, s]))
  const seatIndex = new Map(seats.map((s, i) => [s.id, i]))
  const near: Layout['near'] = []
  const links: Layout['links'] = []
  for (let i = 0; i < seats.length; i++)
    for (let j = i + 1; j < seats.length; j++) {
      const a = seats[i]
      const b = seats[j]
      if (cluster.get(a.tableId) !== cluster.get(b.tableId)) continue
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      const facing = Math.cos(a.angle - b.angle) < -0.7
      const w = nearWeight(d, facing)
      if (w > 0) near.push([i, j, w])
      let link = d <= 1.0
      if (!link && settings.coupleLink === 'close' && a.tableId === b.tableId) {
        const opposite = (a.side === 'top' && b.side === 'bottom') || (a.side === 'bottom' && b.side === 'top')
        link = opposite && Math.abs(a.lx - b.lx) <= 0.7
      }
      if (link) links.push([i, j])
    }
  return { seats, seatById, seatIndex, cluster, near, links, removed, spare, topo: topoKey(seats.map((x) => x.id)) }
}

export function nearestSeat(layout: Layout, x: number, y: number, maxDist = 0.6): Seat | null {
  let best: Seat | null = null
  let bd = maxDist
  for (const s of layout.seats) {
    const d = Math.hypot(s.x - x, s.y - y)
    if (d < bd) {
      bd = d
      best = s
    }
  }
  return best
}

/** Axis-aligned bounds of a table in world space. */
export function tableBounds(t: Table): { minX: number; minY: number; maxX: number; maxY: number } {
  const pts = boundary(t)
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const [x, y] of pts) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x)
    minY = Math.min(minY, y); maxY = Math.max(maxY, y)
  }
  return { minX, minY, maxX, maxY }
}

/** Snap a dragged table's position so its edges meet those of nearby tables. */
export function snapTable(t: Table, others: Table[], tolerance = 0.22): { x: number; y: number } {
  const b = tableBounds(t)
  let dx = 0
  let dy = 0
  let bx = tolerance
  let by = tolerance
  for (const o of others) {
    const ob = tableBounds(o)
    // only snap while the tables are roughly beside each other
    const overlapY = b.minY < ob.maxY + 0.3 && b.maxY > ob.minY - 0.3
    const overlapX = b.minX < ob.maxX + 0.3 && b.maxX > ob.minX - 0.3
    const xs = overlapY ? [ob.minX - b.maxX, ob.maxX - b.minX, ob.minX - b.minX, ob.maxX - b.maxX, o.x - t.x] : []
    const ys = overlapX ? [ob.minY - b.maxY, ob.maxY - b.minY, ob.minY - b.minY, ob.maxY - b.maxY, o.y - t.y] : []
    for (const v of xs) if (Math.abs(v) < bx) { bx = Math.abs(v); dx = v }
    for (const v of ys) if (Math.abs(v) < by) { by = Math.abs(v); dy = v }
  }
  return { x: t.x + dx, y: t.y + dy }
}
