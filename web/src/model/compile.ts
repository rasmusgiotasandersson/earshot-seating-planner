import { resolveKnows, matchWho } from './knows'
import { tableIdsOf } from './units'
import type { Doc, Id, Layout } from './types'

export interface Compiled {
  json: string
  error?: string
}

/** Children who must sit next to a parent, with the parents who qualify. */
export function familyRequirements(doc: Doc): Map<Id, Id[]> {
  const out = new Map<Id, Id[]>()
  const ageLabel = doc.labels.find((l) => l.kind === 'number' && l.name.toLowerCase() === 'age')
  const k = doc.settings.kids
  for (const g of doc.guests) {
    const parents = (g.parents ?? []).filter((p) => doc.guests.some((x) => x.id === p.id))
    if (!parents.length || g.partnerId) continue
    const mode = g.family?.seat ?? 'auto'
    let applies = mode === 'always'
    if (mode === 'auto' && k.enabled && ageLabel) {
      const age = Number(g.labels[ageLabel.id])
      applies = g.labels[ageLabel.id] !== undefined && g.labels[ageLabel.id] !== '' && age < k.maxAge
    }
    if (!applies) continue
    const wanted = g.family?.with && g.family.with !== 'default' ? g.family.with : k.with
    const pick = wanted === 'either' ? parents : parents.filter((p) => p.role === wanted)
    out.set(g.id, (pick.length ? pick : parents).map((p) => p.id))
  }
  return out
}

/** Resolve groups, exceptions, labels and geometry into the plain graphs the engine optimises over. */
export function compile(doc: Doc, layout: Layout): Compiled {
  const guests = doc.guests
  const n = guests.length
  const S = layout.seats.length
  if (S < n) return { json: '', error: `${n} guests but only ${S} seats. Add seats in the Room tab.` }

  const k = resolveKnows(doc)
  const knows = k.map((row, i) => row.flatMap((v, j) => (v && j > i ? [j] : [])))

  const idx = new Map(guests.map((g, i) => [g.id, i]))
  const couples: [number, number][] = []
  const inCouple = new Set<number>()
  guests.forEach((g, i) => {
    const j = g.partnerId ? idx.get(g.partnerId) : undefined
    if (j !== undefined && j > i && !inCouple.has(i) && !inCouple.has(j)) {
      couples.push([i, j])
      inCouple.add(i)
      inCouple.add(j)
    }
  })

  const clusterIds = [...new Set(layout.cluster.values())]
  const table_of = layout.seats.map((s) => clusterIds.indexOf(layout.cluster.get(s.tableId)!))

  const seatsOfTable = (id: Id) => {
    const ids = tableIdsOf(doc, id)
    return layout.seats.flatMap((s, i) => (ids.includes(s.tableId) ? [i] : []))
  }
  const allowed: (number[] | null)[] = guests.map(() => null)
  // Reservations restrict a matching guest to the table or seat; an exclusive one also keeps everybody
  // who is not on any reservation for that table away from it.
  const tablesWithGuests = new Map<Id, Set<number>>()
  for (const r of doc.reservations) {
    const set = r.where.t === 'table' ? seatsOfTable(r.where.id) : layout.seatIndex.has(r.where.id) ? [layout.seatIndex.get(r.where.id)!] : []
    guests.forEach((g, i) => {
      if (!matchWho(g, r.who)) return
      const prev = allowed[i]
      allowed[i] = prev ? prev.filter((x) => set.includes(x)) : set
      if (r.where.t === 'table') {
        if (!tablesWithGuests.has(r.where.id)) tablesWithGuests.set(r.where.id, new Set())
        tablesWithGuests.get(r.where.id)!.add(i)
      }
    })
  }
  for (const r of doc.reservations) {
    if (!r.exclusive || r.where.t !== 'table') continue
    const set = seatsOfTable(r.where.id)
    const on = tablesWithGuests.get(r.where.id) ?? new Set<number>()
    guests.forEach((_, i) => {
      if (!on.has(i)) allowed[i] = (allowed[i] ?? Array.from({ length: S }, (_, k) => k)).filter((x) => !set.includes(x))
    })
  }

  const requirements = [...familyRequirements(doc)].map(([child, parents]) => ({ child: idx.get(child)!, parents: parents.map((p) => idx.get(p)!) }))
  const seat_target = layout.seats.map(() => null)
  const person_target = guests.map((g) => g.target ?? null)

  const rules = doc.rules.flatMap((r) => {
    const lab = doc.labels.find((l) => l.id === r.labelId)
    if (!r.enabled || !lab) return []
    const base = { kind: r.mode, weight: r.weight, scope: r.scope }
    if (lab.kind === 'number') {
      return [{ ...base, values: { type: 'num', v: guests.map((g) => (typeof g.labels[lab.id] === 'number' ? (g.labels[lab.id] as number) : numeric(g.labels[lab.id])) ) } }]
    }
    const cats = new Map<string, number>()
    const v = guests.map((g) => {
      const x = g.labels[lab.id]
      if (x === undefined || x === '') return -1
      const key = String(x)
      if (!cats.has(key)) cats.set(key, cats.size)
      return cats.get(key)!
    })
    return [{ ...base, values: { type: 'cat', v } }]
  })

  const problem = {
    num_seats: S,
    num_people: n,
    knows,
    near: layout.near,
    links: layout.links,
    table_of,
    couples,
    allowed,
    target: doc.settings.target,
    seat_target,
    person_target,
    rules,
    requirements,
  }
  return { json: JSON.stringify(problem) }
}

function numeric(v: string | number | undefined): number | null {
  if (v === undefined || v === '') return null
  const x = Number(v)
  return Number.isNaN(x) ? null : x
}
