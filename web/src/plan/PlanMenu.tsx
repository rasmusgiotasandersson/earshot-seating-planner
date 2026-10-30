import { useEffect, useRef, useState } from 'react'
import { uid, useReadOnly, useStore } from '../model/store'
import { useLayout } from '../model/derive'
import { nearestOnTable } from '../model/geometry'
import { deleteTables, describeWho, joinTables, rotateTables, seatLabel, selectionUnit, setSeatPresent, splitCompound, unitName } from '../model/units'
import type { Doc, Id, Reservation, Who } from '../model/types'

export type MenuTarget = { t: 'seat'; id: Id; spare: boolean } | { t: 'tables'; ids: Id[] }

type Kind = Who['t']

function firstWho(d: Doc, kind: Kind): Who | null {
  if (kind === 'guest') return d.guests[0] ? { t: 'guest', id: d.guests[0].id } : null
  if (kind === 'group') return d.groups[0] ? { t: 'group', id: d.groups[0].id } : null
  if (kind === 'label') {
    const l = d.labels.find((x) => x.kind === 'category')
    return l ? { t: 'label', labelId: l.id, value: valuesOf(d, l.id)[0] ?? '' } : null
  }
  const l = d.labels.find((x) => x.kind === 'number')
  return l ? { t: 'range', labelId: l.id, lo: null, hi: null } : null
}

function valuesOf(d: Doc, labelId: Id): string[] {
  return [...new Set(d.guests.map((g) => g.labels[labelId]).filter((v) => v !== undefined && v !== '').map(String))].sort()
}

const KIND_NAMES: Record<Kind, string> = { guest: 'A person', group: 'A group', label: 'Everyone with a detail', range: 'Everyone in a number range' }

/** Pick who a reservation is for, and add it. */
function ReserveForm({ where, table, onDone }: { where: Reservation['where']; table: boolean; onDone: () => void }) {
  const doc = useStore((s) => s.doc)
  const update = useStore((s) => s.update)
  const kinds = (['guest', 'group', 'label', 'range'] as Kind[]).filter((k) => firstWho(doc, k))
  const [who, setWho] = useState<Who | null>(() => firstWho(doc, kinds[0] ?? 'guest'))
  const [only, setOnly] = useState(false)
  if (!kinds.length || !who) return <p className="small muted">Add guests first.</p>
  const patch = (p: Partial<Who>) => setWho({ ...who, ...p } as Who)
  return (
    <div className="menu-form">
      <select value={who.t} onChange={(e) => setWho(firstWho(doc, e.target.value as Kind))}>
        {kinds.map((k) => <option key={k} value={k}>{KIND_NAMES[k]}</option>)}
      </select>
      {who.t === 'guest' && (
        <select value={who.id} onChange={(e) => patch({ id: e.target.value })}>
          {doc.guests.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      )}
      {who.t === 'group' && (
        <select value={who.id} onChange={(e) => patch({ id: e.target.value })}>
          {doc.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      )}
      {who.t === 'label' && (
        <div className="row">
          <select value={who.labelId} onChange={(e) => setWho({ t: 'label', labelId: e.target.value, value: valuesOf(doc, e.target.value)[0] ?? '' })}>
            {doc.labels.filter((l) => l.kind === 'category').map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
          <span className="small">is</span>
          <select value={who.value} onChange={(e) => patch({ value: e.target.value })}>
            {valuesOf(doc, who.labelId).map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </div>
      )}
      {who.t === 'range' && (
        <div className="row">
          <select value={who.labelId} onChange={(e) => patch({ labelId: e.target.value })}>
            {doc.labels.filter((l) => l.kind === 'number').map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
          <input className="narrow" type="number" placeholder="from" value={who.lo ?? ''} onChange={(e) => patch({ lo: e.target.value === '' ? null : parseFloat(e.target.value) })} />
          <span className="small">to</span>
          <input className="narrow" type="number" placeholder="to" value={who.hi ?? ''} onChange={(e) => patch({ hi: e.target.value === '' ? null : parseFloat(e.target.value) })} />
        </div>
      )}
      {table && <label className="small row"><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} /> No one else may sit here</label>}
      <button className="btn" onClick={() => { update((d) => d.reservations.push({ id: uid(), who, where, exclusive: table && only })); onDone() }}>
        Reserve {table ? 'this table' : 'this chair'}
      </button>
    </div>
  )
}

export function PlanMenu({ target, x, y, step, onClose }: { target: MenuTarget; x: number; y: number; step: string; onClose: () => void }) {
  const doc = useStore((s) => s.doc)
  const update = useStore((s) => s.update)
  const set = useStore((s) => s.set)
  const readOnly = useReadOnly()
  const layout = useLayout()
  const [adding, setAdding] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ x, y })

  useEffect(() => {
    const down = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) onClose() }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('pointerdown', down, true)
    window.addEventListener('keydown', key)
    return () => { window.removeEventListener('pointerdown', down, true); window.removeEventListener('keydown', key) }
  }, [onClose])

  // keep the menu inside the plan after it grows
  useEffect(() => {
    const el = ref.current
    const parent = el?.parentElement
    if (!el || !parent) return
    setPos({ x: Math.max(6, Math.min(x, parent.clientWidth - el.offsetWidth - 6)), y: Math.max(6, Math.min(y, parent.clientHeight - el.offsetHeight - 6)) })
  }, [x, y, adding, doc.reservations.length])

  const editing = !readOnly
  const floor = step === 'floor' && editing

  let body: React.ReactNode
  if (target.t === 'seat') {
    const seatId = target.id
    const rs = doc.reservations.filter((r) => r.where.t === 'seat' && r.where.id === seatId)
    const seat = layout.seatById.get(seatId) ?? layout.spare.find((x) => x.id === seatId)
    const absent = !layout.seatById.has(seatId)
    const home = seatId.slice(0, seatId.lastIndexOf(':'))
    // another table close enough that this chair could face it instead (a corner where tables meet)
    let neighbour: { id: string; name: string } | null = null
    if (seat && !absent) {
      let best = 0.95
      for (const t of doc.tables) {
        if (t.id === seat.tableId) continue
        const [px, py] = nearestOnTable(t, seat.x, seat.y)
        const dist = Math.hypot(px - seat.x, py - seat.y)
        if (dist < best) { best = dist; neighbour = { id: t.id, name: t.name } }
      }
    }
    const turnedTo = doc.turned[seatId]
    body = (
      <>
        <h4>{seatLabel(doc, seatId)}</h4>
        {absent && <p className="small muted">No chair here.</p>}
        {!absent && <Reservations rs={rs} readOnly={readOnly} />}
        {editing && !absent && (adding ? <ReserveForm where={{ t: 'seat', id: seatId }} table={false} onDone={() => setAdding(false)} /> : <button className="menu-item" onClick={() => setAdding(true)}>Reserve this chair…</button>)}
        {editing && !absent && turnedTo && (
          <button className="menu-item" onClick={() => { update((d) => { delete d.turned[seatId] }); onClose() }}>Turn back to {unitName(doc, home)}</button>
        )}
        {editing && !absent && !turnedTo && neighbour && (
          <button className="menu-item" onClick={() => { const n = neighbour!.id; update((d) => { d.turned[seatId] = n }); onClose() }}>Turn to face {neighbour.name}</button>
        )}
        {editing && seat && (
          <button className="menu-item" onClick={() => { update((d) => setSeatPresent(d, seat, absent)); onClose() }}>
            {absent ? 'Add a chair here' : 'Remove this chair'}
          </button>
        )}
      </>
    )
  } else {
    const ids = target.ids
    const unit = selectionUnit(doc, ids)
    const compound = unit ? doc.compounds.find((c) => c.id === unit) : undefined
    const rs = unit ? doc.reservations.filter((r) => r.where.t === 'table' && r.where.id === unit) : []
    const tables = doc.tables.filter((t) => ids.includes(t.id))
    const rename = (name: string) => update((d) => {
      if (compound) { const c = d.compounds.find((x) => x.id === compound.id); if (c) c.name = name }
      else { const t = d.tables.find((x) => x.id === unit); if (t) t.name = name }
    }, 'rename-' + unit)
    body = (
      <>
        {unit ? (
          editing ? <input className="menu-title" value={unitName(doc, unit)} onChange={(e) => rename(e.target.value)} aria-label="Table name" /> : <h4>{unitName(doc, unit)}</h4>
        ) : (
          <h4>{tables.length} tables selected</h4>
        )}
        {compound && <p className="small muted">{compound.tableIds.length} tables joined as one.</p>}
        {unit && <Reservations rs={rs} readOnly={readOnly} />}
        {unit && editing && (adding ? <ReserveForm where={{ t: 'table', id: unit }} table onDone={() => setAdding(false)} /> : <button className="menu-item" onClick={() => setAdding(true)}>Reserve this table…</button>)}
        {!unit && <p className="small muted">Join them to treat them as one table with shared rules.</p>}
        {editing && tables.length > 1 && !compound && <button className="menu-item" onClick={() => { update((d) => { joinTables(d, ids) }); onClose() }}>Join into one table</button>}
        {editing && compound && <button className="menu-item" onClick={() => { update((d) => splitCompound(d, compound.id)); onClose() }}>Split into separate tables</button>}
        {floor && (
          <>
            <button className="menu-item" onClick={() => update((d) => rotateTables(d.tables.filter((t) => ids.includes(t.id)), 90))}>Rotate 90°</button>
            <button className="menu-item danger" onClick={() => { update((d) => deleteTables(d, ids)); set({ selTables: [] }); onClose() }}>Delete {tables.length > 1 ? 'tables' : 'table'}</button>
          </>
        )}
      </>
    )
  }

  return (
    <div className="plan-menu" ref={ref} style={{ left: pos.x, top: pos.y }} onPointerDown={(e) => e.stopPropagation()} onContextMenu={(e) => e.preventDefault()}>
      {body}
    </div>
  )
}

function Reservations({ rs, readOnly }: { rs: Reservation[]; readOnly: boolean }) {
  const doc = useStore((s) => s.doc)
  const update = useStore((s) => s.update)
  if (!rs.length) return <p className="small muted">Anyone may sit here.</p>
  return (
    <ul className="menu-list">
      {rs.map((r) => (
        <li key={r.id}>
          <span>{describeWho(doc, r.who)}{r.exclusive ? ' (and no one else)' : ''}</span>
          {!readOnly && <button className="icon" aria-label="Remove this reservation" onClick={() => update((d) => { d.reservations = d.reservations.filter((x) => x.id !== r.id) })}>✕</button>}
        </li>
      ))}
    </ul>
  )
}
