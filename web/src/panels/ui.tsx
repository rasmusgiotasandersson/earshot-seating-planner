import type { ReactNode } from 'react'
import type { Doc, Id, Ref } from '../model/types'

export function Section({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="section">
      <header>
        <h3>{title}</h3>
        {aside}
      </header>
      {children}
    </section>
  )
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  )
}

export function Num({ value, onChange, min, max, step = 1 }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number }) {
  return (
    <input
      type="number"
      value={Number.isFinite(value) ? value : ''}
      min={min}
      max={max}
      step={step}
      onChange={(e) => {
        const v = parseFloat(e.target.value)
        if (!Number.isNaN(v)) onChange(Math.min(max ?? Infinity, Math.max(min ?? -Infinity, v)))
      }}
    />
  )
}

export function Dialog({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="overlay" onPointerDown={onClose}>
      <div className={'dialog' + (wide ? ' wide' : '')} onPointerDown={(e) => e.stopPropagation()}>
        <header>
          <h2>{title}</h2>
          <button className="icon" onClick={onClose} aria-label="Close">✕</button>
        </header>
        {children}
      </div>
    </div>
  )
}

export const PALETTE = ['#e0a526', '#b3262f', '#2b6fd6', '#2f8f5b', '#8e5bd6', '#e4742f', '#13a3a8', '#d6508e', '#6b7280', '#7a9a1f']

export const refValue = (r: Ref) => (r.t === 'guest' ? 'p:' : 'g:') + r.id
export const parseRef = (v: string): Ref => ({ t: v[0] === 'p' ? 'guest' : 'group', id: v.slice(2) })

export function RefSelect({ doc, value, onChange }: { doc: Doc; value: Ref; onChange: (r: Ref) => void }) {
  return (
    <select value={refValue(value)} onChange={(e) => onChange(parseRef(e.target.value))}>
      <optgroup label="Groups">
        {doc.groups.map((g) => (
          <option key={g.id} value={'g:' + g.id}>{g.name}</option>
        ))}
      </optgroup>
      <optgroup label="People">
        {doc.guests.map((g) => (
          <option key={g.id} value={'p:' + g.id}>{g.name}</option>
        ))}
      </optgroup>
    </select>
  )
}

/** Remove every trace of a guest from the document. */
export function removeGuest(d: Doc, id: Id) {
  d.guests = d.guests.filter((g) => g.id !== id)
  for (const g of d.guests) {
    if (g.partnerId === id) g.partnerId = null
    if (g.parents) g.parents = g.parents.filter((p) => p.id !== id)
  }
  for (const a of d.arrangements) delete a.seating[id]
  d.exceptions = d.exceptions.filter((e) => !(e.a.t === 'guest' && e.a.id === id) && !(e.b.t === 'guest' && e.b.id === id))
  d.reservations = d.reservations.filter((r) => !(r.who.t === 'guest' && r.who.id === id))
}

export function setPartner(d: Doc, id: Id, partner: Id | null) {
  const g = d.guests.find((x) => x.id === id)
  if (!g) return
  for (const x of d.guests) if (x.partnerId === id || (g.partnerId && x.id === g.partnerId)) x.partnerId = null
  g.partnerId = null
  if (partner) {
    const p = d.guests.find((x) => x.id === partner)
    if (p) {
      if (p.partnerId) {
        const old = d.guests.find((x) => x.id === p.partnerId)
        if (old) old.partnerId = null
      }
      g.partnerId = partner
      p.partnerId = id
    }
  }
}
