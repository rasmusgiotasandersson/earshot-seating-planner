import { useMemo } from 'react'
import { computeLayout } from './geometry'
import { resolveKnows } from './knows'
import { useStore } from './store'
import type { Doc, Id, Layout } from './types'

export function useLayout(): Layout {
  const { tables, decor, room, settings } = useStore((s) => s.doc)
  return useMemo(
    () => computeLayout({ tables, decor, room, settings } as Doc),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tables, decor, room.w, room.h, settings.earshot, settings.coupleLink],
  )
}

export function useKnows(): boolean[][] {
  const { guests, groups, exceptions } = useStore((s) => s.doc)
  return useMemo(() => resolveKnows({ guests, groups, exceptions } as Doc), [guests, groups, exceptions])
}

export interface Seating {
  seatGuest: Map<Id, Id>
  guestSeat: Map<Id, Id>
}

/** The current arrangement restricted to seats that still exist. */
export function useSeating(layout: Layout): Seating {
  const seating = useStore((s) => s.doc.seating)
  return useMemo(() => {
    const seatGuest = new Map<Id, Id>()
    const guestSeat = new Map<Id, Id>()
    for (const [g, s] of Object.entries(seating)) {
      if (layout.seatById.has(s) && !seatGuest.has(s)) {
        seatGuest.set(s, g)
        guestSeat.set(g, s)
      }
    }
    return { seatGuest, guestSeat }
  }, [seating, layout])
}

export interface Stats {
  /** share of people within earshot that the seated guest knows, per seat id */
  fraction: Map<Id, number>
  target: Map<Id, number>
  meanFraction: number
  meanDeviation: number
  seated: number
  unseated: number
  couplesTotal: number
  couplesTogether: number
}

export function computeStats(doc: Doc, layout: Layout, seating: Seating, knows: boolean[][]): Stats {
  const gi = new Map(doc.guests.map((g, i) => [g.id, i]))
  const known = new Float64Array(layout.seats.length)
  const total = new Float64Array(layout.seats.length)
  const guestAt = layout.seats.map((s) => seating.seatGuest.get(s.id))
  for (const [a, b, w] of layout.near) {
    const ga = guestAt[a]
    const gb = guestAt[b]
    if (!ga || !gb) continue
    const k = knows[gi.get(ga)!]?.[gi.get(gb)!] ? w : 0
    total[a] += w; total[b] += w
    known[a] += k; known[b] += k
  }
  const fraction = new Map<Id, number>()
  const target = new Map<Id, number>()
  let dev = 0, frac = 0, cnt = 0
  layout.seats.forEach((s, i) => {
    const g = guestAt[i]
    if (!g) return
    const guest = doc.guests[gi.get(g)!]
    const table = doc.tables.find((t) => t.id === s.tableId)
    const t = guest.target ?? table?.target ?? doc.settings.target
    target.set(s.id, t)
    if (total[i] > 0) {
      const f = known[i] / total[i]
      fraction.set(s.id, f)
      dev += Math.abs(f - t); frac += f; cnt++
    }
  })
  const linked = new Set(layout.links.map(([a, b]) => `${a}-${b}`))
  let couplesTotal = 0, couplesTogether = 0
  for (const g of doc.guests) {
    if (!g.partnerId || g.id > g.partnerId) continue
    couplesTotal++
    const a = layout.seatIndex.get(seating.guestSeat.get(g.id) ?? '')
    const b = layout.seatIndex.get(seating.guestSeat.get(g.partnerId) ?? '')
    if (a !== undefined && b !== undefined && (linked.has(`${Math.min(a, b)}-${Math.max(a, b)}`))) couplesTogether++
  }
  const seated = seating.guestSeat.size
  return {
    fraction, target,
    meanFraction: cnt ? frac / cnt : 0,
    meanDeviation: cnt ? dev / cnt : 0,
    seated,
    unseated: doc.guests.length - seated,
    couplesTotal, couplesTogether,
  }
}

export function useStats(layout: Layout, seating: Seating, knows: boolean[][]): Stats {
  const doc = useStore((s) => s.doc)
  return useMemo(() => computeStats(doc, layout, seating, knows), [doc, layout, seating, knows])
}
