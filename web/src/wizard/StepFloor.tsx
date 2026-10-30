import { useLayout } from '../model/derive'
import { chairTotal, newTable, resizeForSeats } from '../model/geometry'
import { uid, useReadOnly, useStore } from '../model/store'
import type { ChairStyle, DecorKind, FloorStyle, Table, TableKind, TableStyle } from '../model/types'
import { FLOORS } from '../plan/Floor'
import { CHAIR_STYLES, TABLE_STYLES } from '../plan/Furniture'
import { Field, Num, Section } from '../panels/ui'
import { StepNav } from './common'

const DECOR: { kind: DecorKind; name: string; w: number; h: number }[] = [
  { kind: 'stage', name: 'Stage', w: 3.6, h: 1.8 },
  { kind: 'dancefloor', name: 'Dance floor', w: 4, h: 3 },
  { kind: 'bar', name: 'Bar', w: 3, h: 0.8 },
  { kind: 'buffet', name: 'Serving area', w: 3.2, h: 0.9 },
  { kind: 'door', name: 'Door', w: 1.6, h: 0.3 },
  { kind: 'window', name: 'Window', w: 2.4, h: 0.2 },
  { kind: 'piano', name: 'Piano', w: 1.6, h: 1.5 },
  { kind: 'rug', name: 'Rug', w: 3, h: 2 },
  { kind: 'pillar', name: 'Pillar', w: 0.6, h: 0.6 },
  { kind: 'plant', name: 'Plant', w: 0.8, h: 0.8 },
]

export function StepFloor() {
  const doc = useStore((s) => s.doc)
  const update = useStore((s) => s.update)
  const selTable = useStore((s) => s.selTable)
  const selDecor = useStore((s) => s.selDecor)
  const set = useStore((s) => s.set)
  const readOnly = useReadOnly()
  const layout = useLayout()
  const { room } = doc
  const t = doc.tables.find((x) => x.id === selTable)
  const dc = doc.decor.find((x) => x.id === selDecor)
  const seats = layout.seats.length
  const guests = doc.guests.length
  const fitting = (id: string) => layout.seats.filter((x) => x.tableId === id).length

  const addTable = (kind: TableKind) => {
    const id = uid()
    update((d) => {
      const k = d.tables.length % 5
      d.tables.push(newTable(id, 'Table ' + (d.tables.length + 1), kind, kind === 'rect' ? 10 : 8, d.room.w / 2 + k * 0.5, d.room.h / 2 + k * 0.5))
    })
    set({ selTable: id, selDecor: null })
  }
  const patchT = (fn: (x: Table) => void, key?: string) => update((d) => { const x = d.tables.find((y) => y.id === selTable); if (x) fn(x) }, key)
  const patchD = (fn: (x: (typeof doc.decor)[number]) => void, key?: string) => update((d) => { const x = d.decor.find((y) => y.id === selDecor); if (x) fn(x) }, key)

  return (
    <div className="panel">
      <div className={'seatcount ' + (seats < guests ? 'bad' : '')}>
        <b>{seats}</b> chairs for <b>{guests}</b> guests
        <span>{seats < guests ? `${guests - seats} more needed` : seats === guests ? 'a perfect fit' : `${seats - guests} to spare`}</span>
      </div>
      <fieldset disabled={readOnly} className="plain-fieldset">
        <Section title="Add a table">
          <div className="row">
            <button className="btn grow" onClick={() => addTable('rect')}>▭ Rectangle</button>
            <button className="btn grow" onClick={() => addTable('round')}>◯ Round</button>
            <button className="btn grow" onClick={() => addTable('half')}>◗ Half-round</button>
          </div>
          <p className="hint">Drag tables to move them and the ↻ handle to rotate. Push tables together to join them; chairs that no longer fit disappear on their own.</p>
          {t ? (
            <div className="inspector">
              <Field label="Name"><input value={t.name} onChange={(e) => patchT((x) => { x.name = e.target.value }, 'tn')} /></Field>
              <div className="grid2">
                <Field label="Seats"><Num value={chairTotal(t)} min={2} max={60} onChange={(v) => update((d) => { const i = d.tables.findIndex((y) => y.id === t.id); d.tables[i] = resizeForSeats(d.tables[i], v) })} /></Field>
                <Field label="Rotation (°)"><Num value={t.rot} min={0} max={359} step={5} onChange={(v) => patchT((x) => { x.rot = v }, 'tr')} /></Field>
              </div>
              {t.kind === 'rect' ? (
                <div className="grid2">
                  <Field label="Length (m)"><Num value={t.w} min={0.8} max={30} step={0.1} onChange={(v) => patchT((x) => { x.w = v }, 'tw')} /></Field>
                  <Field label="Width (m)"><Num value={t.h} min={0.5} max={5} step={0.1} onChange={(v) => patchT((x) => { x.h = v }, 'th')} /></Field>
                </div>
              ) : (
                <Field label="Diameter (m)"><Num value={t.w} min={0.8} max={12} step={0.1} onChange={(v) => patchT((x) => { x.w = x.h = v }, 'tw')} /></Field>
              )}
              {t.kind === 'rect' && (
                <div className="row checks">
                  <label><input type="checkbox" checked={t.top} onChange={(e) => patchT((x) => { x.top = e.target.checked })} /> chairs on top</label>
                  <label><input type="checkbox" checked={t.bottom} onChange={(e) => patchT((x) => { x.bottom = e.target.checked })} /> bottom</label>
                  <label><input type="checkbox" checked={t.ends} onChange={(e) => patchT((x) => { x.ends = e.target.checked })} /> ends</label>
                </div>
              )}
              <p className="hint">{fitting(t.id)} of {chairTotal(t)} chairs fit here.</p>
              <div className="row">
                <button className="btn" onClick={() => { const id = uid(); update((d) => { const x = d.tables.find((y) => y.id === t.id)!; d.tables.push({ ...x, id, name: x.name + ' copy', x: x.x + 0.8, y: x.y + 0.8 }) }); set({ selTable: id }) }}>Duplicate</button>
                <button className="btn danger" onClick={() => { update((d) => { d.tables = d.tables.filter((y) => y.id !== t.id); d.reservations = d.reservations.filter((r) => !(r.where.t === 'table' && r.where.id === t.id)) }); set({ selTable: null }) }}>Delete</button>
              </div>
            </div>
          ) : (
            doc.tables.length > 0 && <p className="hint">Click a table to change its size or number of seats.</p>
          )}
        </Section>

        <Section title="Room furniture">
          <div className="chips">
            {DECOR.map((x) => (
              <button key={x.kind} className="chip" onClick={() => { const id = uid(); update((d) => d.decor.push({ id, kind: x.kind, name: x.name, x: d.room.w / 2, y: d.room.h / 2, w: x.w, h: x.h, rot: 0 })); set({ selDecor: id, selTable: null }) }}>+ {x.name}</button>
            ))}
          </div>
          {dc ? (
            <div className="inspector">
              <Field label="Name"><input value={dc.name} onChange={(e) => patchD((x) => { x.name = e.target.value }, 'dn')} /></Field>
              <div className="grid3">
                <Field label="Width"><Num value={dc.w} min={0.2} max={30} step={0.1} onChange={(v) => patchD((x) => { x.w = v }, 'dw')} /></Field>
                <Field label="Depth"><Num value={dc.h} min={0.2} max={30} step={0.1} onChange={(v) => patchD((x) => { x.h = v }, 'dh')} /></Field>
                <Field label="Rotation"><Num value={dc.rot} min={0} max={359} step={5} onChange={(v) => patchD((x) => { x.rot = v }, 'dr')} /></Field>
              </div>
              <button className="btn danger" onClick={() => { update((d) => { d.decor = d.decor.filter((y) => y.id !== dc.id) }); set({ selDecor: null }) }}>Delete</button>
            </div>
          ) : (
            <p className="hint">Stages, bars, serving areas and pillars take up room, so chairs don't fit there.</p>
          )}
        </Section>

        <Section title="Room and style">
          <div className="grid2">
            <Field label="Width (m)"><Num value={room.w} min={4} max={80} step={0.5} onChange={(v) => update((d) => { d.room.w = v }, 'rw')} /></Field>
            <Field label="Depth (m)"><Num value={room.h} min={4} max={80} step={0.5} onChange={(v) => update((d) => { d.room.h = v }, 'rh')} /></Field>
          </div>
          <Field label="Floor">
            <select value={room.floor} onChange={(e) => update((d) => { d.room.floor = e.target.value as FloorStyle })}>
              {FLOORS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
            </select>
          </Field>
          <div className="grid2">
            <Field label="Tables">
              <select value={room.tableStyle} onChange={(e) => update((d) => { d.room.tableStyle = e.target.value as TableStyle })}>
                {TABLE_STYLES.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
              </select>
            </Field>
            <Field label="Chairs">
              <select value={room.chairStyle} onChange={(e) => update((d) => { d.room.chairStyle = e.target.value as ChairStyle })}>
                {CHAIR_STYLES.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
              </select>
            </Field>
          </div>
          <div className="row checks">
            <label><input type="checkbox" checked={room.centerpieces} onChange={(e) => update((d) => { d.room.centerpieces = e.target.checked })} /> Flowers</label>
            <label><input type="checkbox" checked={room.placeSettings} onChange={(e) => update((d) => { d.room.placeSettings = e.target.checked })} /> Place settings</label>
          </div>
          <Field label="Names on the plan">
            <select value={room.nameStyle} onChange={(e) => update((d) => { d.room.nameStyle = e.target.value as 'full' })}>
              <option value="full">First and last name</option>
              <option value="first">First name only</option>
            </select>
          </Field>
        </Section>
      </fieldset>
      <div className="section"><StepNav nextLabel="Seat rules →" /></div>
    </div>
  )
}
