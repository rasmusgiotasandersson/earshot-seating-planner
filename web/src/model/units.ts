import type { Doc, Id, Table, Who } from './types'

type TablesDoc = Pick<Doc, 'tables' | 'compounds'>

/** The table ids a reservation or selection refers to: a compound's members, or the table itself. */
export function tableIdsOf(doc: TablesDoc, id: Id): Id[] {
  const c = (doc.compounds ?? []).find((x) => x.id === id)
  return c ? c.tableIds : [id]
}

export function compoundOf(doc: TablesDoc, tableId: Id) {
  return (doc.compounds ?? []).find((c) => c.tableIds.includes(tableId))
}

/** The id rules attach to for a table: its compound if it has one, otherwise itself. */
export function unitIdOf(doc: TablesDoc, tableId: Id): Id {
  return compoundOf(doc, tableId)?.id ?? tableId
}

export function unitName(doc: TablesDoc, id: Id): string {
  return (doc.compounds ?? []).find((c) => c.id === id)?.name ?? doc.tables.find((t) => t.id === id)?.name ?? 'Table'
}

/** The selection a click on this table makes: the whole compound, or just the table. */
export function unitTables(doc: TablesDoc, tableId: Id): Id[] {
  return compoundOf(doc, tableId)?.tableIds ?? [tableId]
}

/** If the selection is exactly one table or exactly one whole compound, the id rules attach to. */
export function selectionUnit(doc: TablesDoc, sel: Id[]): Id | null {
  if (sel.length === 0) return null
  const c = compoundOf(doc, sel[0])
  if (c) return c.tableIds.length === sel.length && c.tableIds.every((t) => sel.includes(t)) ? c.id : null
  return sel.length === 1 ? sel[0] : null
}

export function seatLabel(doc: TablesDoc, seatId: Id): string {
  const i = seatId.lastIndexOf(':')
  const t = doc.tables.find((x) => x.id === seatId.slice(0, i))
  return `${t?.name ?? 'Table'}, chair ${Number(seatId.slice(i + 1)) + 1}`
}

export function describeWho(doc: Doc, who: Who): string {
  if (who.t === 'guest') return doc.guests.find((g) => g.id === who.id)?.name ?? 'Someone'
  if (who.t === 'group') return doc.groups.find((g) => g.id === who.id)?.name ?? 'A group'
  const label = doc.labels.find((l) => l.id === who.labelId)?.name ?? 'Detail'
  if (who.t === 'label') return `${label}: ${who.value}`
  if (who.lo !== null && who.hi !== null) return `${label} ${who.lo} to ${who.hi}`
  if (who.lo !== null) return `${label} ${who.lo} or more`
  if (who.hi !== null) return `${label} ${who.hi} or less`
  return `${label}: anyone`
}

/** Remove tables, and with them anything that pointed at them. A compound left with one table dissolves. */
export function deleteTables(d: Doc, ids: Id[]) {
  const gone = new Set(ids)
  d.tables = d.tables.filter((t) => !gone.has(t.id))
  const dead = new Set<Id>(ids)
  for (const c of d.compounds) {
    c.tableIds = c.tableIds.filter((t) => !gone.has(t))
    if (c.tableIds.length < 2) dead.add(c.id)
  }
  d.compounds = d.compounds.filter((c) => !dead.has(c.id))
  d.reservations = d.reservations.filter((r) => !(r.where.t === 'table' && dead.has(r.where.id)))
  const tableOf = (s: Id) => s.slice(0, s.lastIndexOf(':'))
  d.removedSeats = d.removedSeats.filter((s) => !gone.has(tableOf(s)))
  d.addedSeats = d.addedSeats.filter((s) => !gone.has(tableOf(s)))
  for (const [seat, t] of Object.entries(d.turned)) if (gone.has(tableOf(seat)) || gone.has(t)) delete d.turned[seat]
  d.reservations = d.reservations.filter((r) => !(r.where.t === 'seat' && gone.has(r.where.id.slice(0, r.where.id.lastIndexOf(':')))))
}

/** Designate tables as one. Existing compounds among them merge; their reservations carry over. */
export function joinTables(d: Doc, ids: Id[]): Id | null {
  const members = new Set<Id>()
  const merged = d.compounds.filter((c) => c.tableIds.some((t) => ids.includes(t)))
  for (const id of ids) if (d.tables.some((t) => t.id === id)) members.add(id)
  for (const c of merged) c.tableIds.forEach((t) => members.add(t))
  if (members.size < 2) return null
  const keep = merged[0]
  const id = keep?.id ?? Math.random().toString(36).slice(2, 9)
  for (const c of merged.slice(1)) for (const r of d.reservations) if (r.where.t === 'table' && r.where.id === c.id) r.where.id = id
  d.compounds = d.compounds.filter((c) => !merged.includes(c))
  d.compounds.push({ id, name: keep?.name ?? 'Joined table', tableIds: [...members] })
  return id
}

/** Dissolve a compound; its reservations apply to each of its tables instead. */
export function splitCompound(d: Doc, id: Id) {
  const c = d.compounds.find((x) => x.id === id)
  if (!c) return
  const mine = d.reservations.filter((r) => r.where.t === 'table' && r.where.id === id)
  d.reservations = d.reservations.filter((r) => !mine.includes(r))
  for (const r of mine) for (const t of c.tableIds) d.reservations.push({ ...r, id: Math.random().toString(36).slice(2, 9), where: { t: 'table', id: t } })
  d.compounds = d.compounds.filter((x) => x !== c)
}

/** Rotate tables in place, or as a rigid group around their centre when there are several. */
export function rotateTables(tables: Table[], deg: number) {
  if (tables.length === 1) {
    tables[0].rot = (((tables[0].rot + deg) % 360) + 360) % 360
    return
  }
  const cx = tables.reduce((a, t) => a + t.x, 0) / tables.length
  const cy = tables.reduce((a, t) => a + t.y, 0) / tables.length
  const a = (deg * Math.PI) / 180
  for (const t of tables) {
    const dx = t.x - cx
    const dy = t.y - cy
    t.x = Math.round((cx + dx * Math.cos(a) - dy * Math.sin(a)) * 100) / 100
    t.y = Math.round((cy + dx * Math.sin(a) + dy * Math.cos(a)) * 100) / 100
    t.rot = (((t.rot + deg) % 360) + 360) % 360
  }
}

export const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
export const MODIFIER_NAME = isMac ? '⌘' : 'Ctrl'
/** The platform's "add to selection" gesture (also Shift, which works everywhere). */
export const isAdditive = (e: { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean }) => e.shiftKey || (isMac ? e.metaKey : e.ctrlKey)

/** Put a chair in or take it out; `base` says whether its table side has chairs by default. */
export function setSeatPresent(d: Doc, seat: { id: Id; base: boolean }, on: boolean) {
  const without = (l: Id[]) => l.filter((x) => x !== seat.id)
  if (seat.base) d.removedSeats = on ? without(d.removedSeats) : [...without(d.removedSeats), seat.id]
  else d.addedSeats = on ? [...without(d.addedSeats), seat.id] : without(d.addedSeats)
}
