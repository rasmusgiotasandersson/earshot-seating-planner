import { describe, expect, it } from 'vitest'
import { compile } from './compile'
import { makeDemo } from './demo'
import { computeLayout } from './geometry'
import { resolveKnows } from './knows'
import type { Doc, Table } from './types'

const idx = (d: Doc, name: string) => d.guests.findIndex((g) => g.name === name)

describe('who knows whom', () => {
  const d = makeDemo()
  const k = resolveKnows(d)
  it('same group knows each other, other groups do not', () => {
    expect(k[idx(d, 'Harry Potter')][idx(d, 'Luna Lovegood')]).toBe(true)
    expect(k[idx(d, 'Harry Potter')][idx(d, 'Frodo Baggins')]).toBe(false)
  })
  it('group, person-group and person-person exceptions apply, most specific last', () => {
    expect(k[idx(d, 'Mickey Mouse')][idx(d, 'Harry Potter')]).toBe(true) // person-group
    expect(k[idx(d, 'Goofy')][idx(d, 'Luke Skywalker')]).toBe(true) // group-group
    expect(k[idx(d, 'Boba Fett')][idx(d, 'Yoda')]).toBe(false) // person-person breaks group default
    expect(k[idx(d, 'Han Solo')][idx(d, 'Emperor Palpatine')]).toBe(false)
  })
  it('is symmetric', () => {
    for (let i = 0; i < k.length; i++) for (let j = 0; j < k.length; j++) expect(k[i][j]).toBe(k[j][i])
  })
})

const round = (id: string, x: number, y: number, n = 8): Table => ({ id, name: id, kind: 'round', x, y, rot: 0, n, m: 0, top: true, bottom: true })

describe('layout', () => {
  const base = (): Doc => ({ ...makeDemo(), tables: [], decor: [], reservations: [], pins: {}, seating: {} })

  it('gives a round table one chair per seat and a hearing graph', () => {
    const d = base()
    d.tables = [round('a', 5, 5)]
    const l = computeLayout(d)
    expect(l.seats).toHaveLength(8)
    expect(l.near.length).toBeGreaterThan(8)
    expect(l.links.length).toBeGreaterThanOrEqual(8) // ring neighbours
  })

  it('removes chairs that no longer fit when tables are pushed together', () => {
    const d = base()
    d.tables = [round('a', 5, 5), round('b', 9.6, 5)]
    expect(computeLayout(d).seats).toHaveLength(16)
    expect(new Set(computeLayout(d).cluster.values()).size).toBe(2)
    d.tables[1].x = 6.6 // tables touch: chairs in the gap vanish and the tables share a cluster
    const joined = computeLayout(d)
    expect(joined.seats.length).toBeLessThan(16)
    expect(new Set(joined.cluster.values()).size).toBe(1)
    expect(joined.removed.length).toBeGreaterThan(0)
  })

  it('removes chairs outside the room and keeps them stable by id', () => {
    const d = base()
    d.tables = [round('a', 0.5, 5)]
    const l = computeLayout(d)
    expect(l.seats.length).toBeLessThan(8)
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
  it('reports too few seats', () => {
    const d = makeDemo()
    d.tables = [round('a', 5, 5)]
    expect(compile(d, computeLayout(d)).error).toMatch(/seats/)
  })

  it('exclusive reservations keep everybody else away and let all reserved guests in', () => {
    const d = makeDemo()
    const l = computeLayout(d)
    const p = JSON.parse(compile(d, l).json)
    const head = l.seats.flatMap((s, i) => (s.tableId === 't_head' ? [i] : []))
    const mickey = idx(d, 'Mickey Mouse')
    const minnie = idx(d, 'Minnie Mouse')
    const luke = idx(d, 'Luke Skywalker')
    expect(p.allowed[mickey].sort()).toEqual(head.sort())
    expect(p.allowed[minnie].sort()).toEqual(head.sort())
    expect(p.allowed[luke].some((s: number) => head.includes(s))).toBe(false)
    expect(p.couples.length).toBe(7)
  })
})
