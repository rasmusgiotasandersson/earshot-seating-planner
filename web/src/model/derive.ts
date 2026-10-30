import { useMemo } from 'react'
import { familyRequirements } from './compile'
import { computeLayout } from './geometry'
import { resolveKnows } from './knows'
import { useStep, useStore } from './store'
import type { Arrangement, Compound, Decor, Doc, Id, Layout, Table } from './types'

export function useLayout(): Layout {
  const { tables, compounds, decor, room, settings, removedSeats, addedSeats, turned } = useStore((s) => s.doc)
  return useMemo(
    () => computeLayout({ tables, compounds, decor, removedSeats, addedSeats, turned, room, settings }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tables, compounds, decor, removedSeats, addedSeats, turned, room.w, room.h, settings.coupleLink],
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

function toSeating(layout: Layout, seating: Record<Id, Id>): Seating {
  const seatGuest = new Map<Id, Id>()
  const guestSeat = new Map<Id, Id>()
  for (const [g, s] of Object.entries(seating)) {
    if (layout.seatById.has(s) && !seatGuest.has(s)) {
      seatGuest.set(s, g)
      guestSeat.set(g, s)
    }
  }
  return { seatGuest, guestSeat }
}

export interface View {
  layout: Layout
  tables: Table[]
  compounds: Compound[]
  decor: Decor[]
  w: number
  h: number
  seating: Seating
  arrangement: Arrangement | null
  /** The viewed arrangement was made for a different set of chairs than the plan now has. */
  mismatch: boolean
  /** Guests added or removed since the arrangement was made. */
  stale: boolean
}

/** What the plan canvas shows: the floor plan, or on the seating step the arrangement being looked at. */
export function useView(): View {
  const doc = useStore((s) => s.doc)
  const step = useStep()
  const viewId = useStore((s) => s.viewId)
  const draft = useStore((s) => s.draft)
  const layout = useLayout()
  const seatingStep = step === 'seating'
  const arrangement =
    (seatingStep &&
      (doc.arrangements.find((a) => a.id === viewId) ??
        doc.arrangements.find((a) => a.id === doc.currentId) ??
        [...doc.arrangements].sort((a, b) => b.score - a.score)[0])) ||
    null
  const mismatch = !!arrangement && arrangement.topo !== layout.topo
  const snap = mismatch ? arrangement!.plan : null
  const snapLayout = useMemo(
    () => (snap ? computeLayout({ tables: snap.tables, compounds: snap.compounds, decor: snap.decor, removedSeats: snap.removedSeats, addedSeats: snap.addedSeats, turned: snap.turned, room: { w: snap.w, h: snap.h }, settings: doc.settings }) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [snap, doc.settings.coupleLink],
  )
  const useL = snapLayout ?? layout
  const seatingMap = seatingStep ? draft?.seating ?? arrangement?.seating ?? {} : {}
  const seating = useMemo(() => toSeating(useL, seatingMap), [useL, seatingMap])
  const stale = !!arrangement && doc.guests.some((g) => !arrangement.seating[g.id])
  return {
    layout: useL,
    tables: snap?.tables ?? doc.tables,
    compounds: snap ? snap.compounds ?? [] : doc.compounds,
    decor: snap?.decor ?? doc.decor,
    w: snap?.w ?? doc.room.w,
    h: snap?.h ?? doc.room.h,
    seating,
    arrangement,
    mismatch,
    stale,
  }
}

export interface Stats {
  /** share of people within earshot that the seated guest knows, per seat id */
  fraction: Map<Id, number>
  target: Map<Id, number>
  meanFraction: number
  meanDeviation: number
  seated: number
  couplesTotal: number
  couplesTogether: number
  familiesTotal: number
  familiesTogether: number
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
    const t = guest.target ?? doc.settings.target
    target.set(s.id, t)
    if (total[i] > 0) {
      const f = known[i] / total[i]
      fraction.set(s.id, f)
      dev += Math.abs(f - t); frac += f; cnt++
    }
  })
  const linked = new Set(layout.links.map(([a, b]) => `${a}-${b}`))
  const together = (x: Id, y: Id) => {
    const a = layout.seatIndex.get(seating.guestSeat.get(x) ?? '')
    const b = layout.seatIndex.get(seating.guestSeat.get(y) ?? '')
    return a !== undefined && b !== undefined && linked.has(`${Math.min(a, b)}-${Math.max(a, b)}`)
  }
  let couplesTotal = 0, couplesTogether = 0
  for (const g of doc.guests) {
    if (!g.partnerId || g.id > g.partnerId) continue
    couplesTotal++
    if (together(g.id, g.partnerId)) couplesTogether++
  }
  const fam = familyRequirements(doc)
  let familiesTogether = 0
  for (const [child, parents] of fam) if (parents.some((p) => together(child, p))) familiesTogether++
  return {
    fraction, target,
    meanFraction: cnt ? frac / cnt : 0,
    meanDeviation: cnt ? dev / cnt : 0,
    seated: seating.guestSeat.size,
    couplesTotal, couplesTogether,
    familiesTotal: fam.size, familiesTogether,
  }
}

export function useStats(layout: Layout, seating: Seating, knows: boolean[][]): Stats {
  const doc = useStore((s) => s.doc)
  return useMemo(() => computeStats(doc, layout, seating, knows), [doc, layout, seating, knows])
}
