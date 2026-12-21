import { describe, expect, it } from 'vitest'
import { fitColor } from './colors'
import { compile } from './compile'
import { makeDemo } from './demo'
import { computeLayout, newTable } from './geometry'
import { resolveKnows } from './knows'
import type { Doc, Table } from './types'
import { exportEvents, parseEvents } from './exchange'
import { deleteTables, joinTables, splitCompound, tableIdsOf, unitIdOf } from './units'

const idx = (d: Doc, name: string) => d.guests.findIndex((g) => g.name === name)

describe('who knows whom', () => {
  const d = makeDemo()
  const k = resolveKnows(d)
  it('same group knows each other, other groups do not', () => {
    expect(k[idx(d, 'Harry Potter')][idx(d, 'Luna Lovegood')]).toBe(true)
    expect(k[idx(d, 'Harry Potter')][idx(d, 'Frodo Baggins')]).toBe(false)
  })
  it('person-person exceptions apply over the group defaults', () => {
    expect(k[idx(d, 'Gandalf')][idx(d, 'Albus Dumbledore')]).toBe(true)
    expect(k[idx(d, 'Gandalf')][idx(d, 'Yoda')]).toBe(true)
    expect(k[idx(d, 'Boba Fett')][idx(d, 'Yoda')]).toBe(false) // person-person breaks group default
    expect(k[idx(d, 'Han Solo')][idx(d, 'Emperor Palpatine')]).toBe(false)
  })
  it('is symmetric', () => {
    for (let i = 0; i < k.length; i++) for (let j = 0; j < k.length; j++) expect(k[i][j]).toBe(k[j][i])
  })
  it('keeps villains in separate worlds and does not make unrelated franchises acquaintances', () => {
    expect(k[idx(d, 'Maleficent')][idx(d, 'Cruella de Vil')]).toBe(false)
    expect(k[idx(d, 'Cruella de Vil')][idx(d, 'Ursula')]).toBe(false)
    expect(k[idx(d, 'Jafar')][idx(d, 'Loki')]).toBe(false)
    expect(k[idx(d, 'Peter Parker')][idx(d, 'Cogsworth')]).toBe(false)
  })
})

describe('demo', () => {
  it('has room for about 100 guests and gives alignment a strong match weight', () => {
    const d = makeDemo()
    expect(d.guests).toHaveLength(102)
    expect(d.tables).toHaveLength(11)
    expect(computeLayout(d).seats.length).toBeGreaterThanOrEqual(d.guests.length)
    const alignment = d.rules.find((r) => d.labels.find((l) => l.id === r.labelId)?.name === 'Alignment')
    expect(alignment?.weight).toBeGreaterThan(1)
  })
})

const round = (id: string, x: number, y: number, n = 8): Table => newTable(id, id, 'round', n, x, y)

describe('layout', () => {
  const base = (): Doc => ({ ...makeDemo(), tables: [], decor: [], reservations: [], removedSeats: [] })

  it('gives a round table one chair per seat and a hearing graph', () => {
    const d = base()
    d.tables = [round('a', 5, 5)]
    const l = computeLayout(d)
    expect(l.seats.length).toBeGreaterThanOrEqual(8)
    expect(l.near.length).toBeGreaterThan(8)
    expect(l.links.length).toBeGreaterThanOrEqual(8) // ring neighbours
  })

  it('removes chairs that no longer fit when tables are pushed together', () => {
    const d = base()
    d.tables = [round('a', 5, 5), round('b', 9.6, 5)]
    const full = computeLayout(d).seats.length
    expect(full).toBeGreaterThanOrEqual(16)
    expect(new Set(computeLayout(d).cluster.values()).size).toBe(2)
    d.tables[1].x = 5 + d.tables[0].w / 2 + d.tables[1].w / 2 // tables touch: chairs in the gap vanish and the tables share a cluster
    const joined = computeLayout(d)
    expect(joined.seats.length).toBeLessThan(full)
    expect(new Set(joined.cluster.values()).size).toBe(1)
    expect(joined.removed.length).toBeGreaterThan(0)
  })

  it('removes chairs outside the room and keeps them stable by id', () => {
    const d = base()
    d.tables = [round('a', 0.5, 5)]
    const l = computeLayout(d)
    expect(l.seats.length).toBeLessThan(newTable('a', 'a', 'round', 8, 0, 0).w * 5)
    expect(l.seats.every((s) => s.id.startsWith('a:'))).toBe(true)
  })

  it('does not let tables far apart hear each other', () => {
    const d = base()
    d.tables = [round('a', 4, 5), round('b', 12, 5)]
    const l = computeLayout(d)
    for (const [i, j] of l.near) expect(l.seats[i].tableId).toBe(l.seats[j].tableId)
  })
})

describe('compile', () => {
  it('seats hand-removed chairs nowhere and keeps ids stable', () => {
    const d: Doc = { ...makeDemo(), tables: [], decor: [], reservations: [], removedSeats: [] }
    d.tables = [round('a', 5, 5)]
    const all = computeLayout(d)
    d.removedSeats = [all.seats[0].id]
    const l = computeLayout(d)
    expect(l.seats).toHaveLength(all.seats.length - 1)
    expect(l.spare.map((s) => s.id)).toEqual([all.seats[0].id])
    expect(l.topo).not.toBe(all.topo)
  })
  it('treats strangers groups and parent-child links in the knows graph', () => {
    const d = makeDemo()
    d.groups[0].intra = 'strangers'
    const k = resolveKnows(d)
    expect(k[idx(d, 'Luke Skywalker')][idx(d, 'Yoda')]).toBe(false)
    expect(k[idx(d, 'Grogu')][idx(d, 'Din Djarin')]).toBe(true)
  })
  it('a group marked everyone knows every guest, unless an exception says otherwise', () => {
    const d = makeDemo()
    d.groups[0].intra = 'everyone'
    let k = resolveKnows(d)
    const host = d.guests.findIndex((g) => g.groupId === d.groups[0].id)
    expect(d.guests.every((_, j) => j === host || k[host][j])).toBe(true)
    d.exceptions.push({ id: 'x', a: { t: 'guest', id: d.guests[host].id }, b: { t: 'guest', id: d.guests[idx(d, 'Yoda')].id }, knows: false })
    k = resolveKnows(d)
    expect(k[host][idx(d, 'Yoda')]).toBe(false)
  })
  it('reports too few seats', () => {
    const d = makeDemo()
    d.tables = [round('a', 5, 5)]
    expect(compile(d, computeLayout(d)).error).toMatch(/seats/)
  })

  it('turns young children into requirements next to a parent, honouring per-child exceptions', () => {
    const d = makeDemo()
    const l = computeLayout(d)
    let p = JSON.parse(compile(d, l).json)
    expect(p.requirements.map((r: { child: number }) => r.child).sort()).toEqual([idx(d, 'Grogu'), idx(d, 'Lilo')].sort())
    d.guests[idx(d, 'Lilo')].family = { seat: 'never', with: 'default' }
    p = JSON.parse(compile(d, l).json)
    expect(p.requirements).toHaveLength(1)
  })

  it('exclusive reservations keep everybody else away and let all reserved guests in', () => {
    const d = makeDemo()
    d.reservations = [
      { id: 'r1', who: { t: 'guest', id: d.guests[idx(d, 'Mickey Mouse')].id }, where: { t: 'table', id: d.tables[0].id }, exclusive: true },
      { id: 'r2', who: { t: 'guest', id: d.guests[idx(d, 'Minnie Mouse')].id }, where: { t: 'table', id: d.tables[0].id }, exclusive: true },
    ]
    const l = computeLayout(d)
    const p = JSON.parse(compile(d, l).json)
    const table0 = l.seats.flatMap((s, i) => (s.tableId === d.tables[0].id ? [i] : []))
    const mickey = idx(d, 'Mickey Mouse')
    const minnie = idx(d, 'Minnie Mouse')
    const luke = idx(d, 'Luke Skywalker')
    expect(p.allowed[mickey].sort()).toEqual(table0.sort())
    expect(p.allowed[minnie].sort()).toEqual(table0.sort())
    expect(p.allowed[luke].some((s: number) => table0.includes(s))).toBe(false)
    expect(p.couples.length).toBe(11)
  })
})

describe('compound tables', () => {
  const mk = () => {
    const d = makeDemo()
    d.tables = [newTable('a', 'A', 'rect', 6, 5, 5), newTable('b', 'B', 'rect', 6, 5, 9), newTable('c', 'C', 'round', 6, 12, 5)]
    d.guests = d.guests.slice(0, 6).map((g) => ({ ...g, partnerId: null, parents: [] }))
    d.decor = []
    d.reservations = []
    d.removedSeats = []
    return d
  }
  it('joins into one unit that rules and earshot treat as one', () => {
    const d = mk()
    const before = computeLayout(d)
    expect(before.cluster.get('a')).not.toBe(before.cluster.get('b'))
    const id = joinTables(d, ['a', 'b'])!
    expect(d.compounds).toHaveLength(1)
    const after = computeLayout(d)
    expect(after.cluster.get('a')).toBe(after.cluster.get('b'))
    expect(tableIdsOf(d, id)).toEqual(['a', 'b'])
    expect(unitIdOf(d, 'a')).toBe(id)
  })
  it('a reservation on a joined table allows seats at every member', () => {
    const d = mk()
    const id = joinTables(d, ['a', 'b'])!
    d.reservations = [{ id: 'r', who: { t: 'guest', id: d.guests[0].id }, where: { t: 'table', id }, exclusive: false }]
    const c = compile(d, computeLayout(d))
    const allowed = JSON.parse(c.json).allowed[0] as number[]
    const l = computeLayout(d)
    expect(allowed.length).toBe(l.seats.filter((s) => s.tableId !== 'c').length)
  })
  it('splitting copies reservations to the members; deleting a member dissolves a pair', () => {
    const d = mk()
    const id = joinTables(d, ['a', 'b'])!
    d.reservations = [{ id: 'r', who: { t: 'guest', id: 'x' }, where: { t: 'table', id }, exclusive: false }]
    splitCompound(d, id)
    expect(d.compounds).toHaveLength(0)
    expect(d.reservations.map((r) => r.where.id).sort()).toEqual(['a', 'b'])
    joinTables(d, ['a', 'b'])
    deleteTables(d, ['a'])
    expect(d.compounds).toHaveLength(0)
  })
  it('keeps a manually removed chair available to bring back', () => {
    const d = mk()
    d.removedSeats = ['a:0']
    const l = computeLayout(d)
    expect(l.seatById.has('a:0')).toBe(false)
    expect(l.spare.map((s) => s.id)).toContain('a:0')
  })
})

describe('free chair spots and corners', () => {
  const plan = (tables: Table[], extra: Partial<Doc> = {}): Doc => ({ ...makeDemo(), tables, compounds: [], decor: [], reservations: [], removedSeats: [], addedSeats: [], turned: {}, ...extra })
  it('shows ghost chairs on switched-off ends and the flat side of a half-round table', () => {
    const r = { ...newTable('r', 'R', 'rect', 6, 6, 6), ends: false }
    const h = newTable('h', 'H', 'half', 6, 12, 6)
    const l = computeLayout(plan([r, h]))
    expect(l.spare.filter((s) => s.tableId === 'r' && (s.side === 'left' || s.side === 'right')).length).toBeGreaterThan(0)
    expect(l.spare.filter((s) => s.tableId === 'h' && s.side === 'flat').length).toBeGreaterThan(0)
    const spot = l.spare.find((s) => s.side === 'flat')!
    const l2 = computeLayout(plan([r, h], { addedSeats: [spot.id] }))
    expect(l2.seatById.has(spot.id)).toBe(true)
  })
  it('keeps one chair where tables meet in a T, and lets it be turned to the other table', () => {
    const bar = { ...newTable('bar', 'Bar', 'rect', 8, 8, 5), top: false }
    const stem = { ...newTable('stem', 'Stem', 'rect', 8, 8, 5), rot: 90, x: 8, y: 5 + 0.45 + 2.5, ends: true }
    const base = computeLayout(plan([bar, stem]))
    expect(new Set(base.seats.map((s) => s.tableId)).size).toBe(2)
    const near = base.seats.filter((s) => s.tableId === 'stem' && Math.hypot(s.x - 8, s.y - 5.9) < 1.6)
    // every chair of the stem near the bar is at least 0.45 m from every bar chair
    for (const s of near) for (const b of base.seats.filter((x) => x.tableId === 'bar')) expect(Math.hypot(s.x - b.x, s.y - b.y)).toBeGreaterThanOrEqual(0.45)
    const c = base.seats.find((s) => s.tableId === 'stem')!
    const t = computeLayout(plan([bar, stem], { turned: { [c.id]: 'bar' } }))
    expect(t.seatById.get(c.id)?.tableId ?? 'bar').toBe('bar')
  })
})

describe('continuous fit color scale', () => {
  it('returns neutral gray for missing values', () => {
    expect(fitColor(null)).toBe('#9aa0a6')
    expect(fitColor(undefined)).toBe('#9aa0a6')
  })
  it('returns green for exact target match', () => {
    expect(fitColor(0.5, 0.5)).toBe('#46b34d')
    expect(fitColor(0.2, 0.2)).toBe('#46b34d')
  })
  it('returns blue for knowing too few and red for knowing too many', () => {
    expect(fitColor(0.0, 0.5)).toBe('#3986e7')
    expect(fitColor(1.0, 0.5)).toBe('#e44447')
  })
  it('interpolates smoothly for intermediate values', () => {
    const c1 = fitColor(0.25, 0.5)
    const c2 = fitColor(0.75, 0.5)
    expect(c1).toMatch(/^#[0-9a-f]{6}$/)
    expect(c2).toMatch(/^#[0-9a-f]{6}$/)
    expect(c1).not.toBe('#3986e7')
    expect(c1).not.toBe('#46b34d')
  })
})


describe('saving events to a file', () => {
  it('round-trips events and leaves out the example', () => {
    const doc = makeDemo()
    const events = [{ id: 'example', title: 'Example', example: true, updated: 0, step: 'seating' as const }, { id: 'a', title: 'Party', updated: 1, step: 'guests' as const }]
    const out = parseEvents(exportEvents(events, { example: doc, a: doc }))
    expect('events' in out && out.events.length).toBe(1)
    expect('events' in out && out.events[0].title).toBe('Party')
    expect('events' in out && out.events[0].doc.guests.length).toBe(doc.guests.length)
  })
  it('refuses other files', () => {
    expect('error' in parseEvents('hello')).toBe(true)
    expect('error' in parseEvents('{"kind":"other","events":[]}')).toBe(true)
    expect('error' in parseEvents(`{"kind":"earshot-events","version":1,"events":[]}`)).toBe(true)
  })
})
