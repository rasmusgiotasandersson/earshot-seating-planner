import { useLayout } from '../model/derive'
import { chairTotal, snapToWall, newTable, resizeForSeats } from '../model/geometry'
import { uid, useReadOnly, useStore } from '../model/store'
import type { ChairStyle, DecorKind, FloorStyle, SurfaceColor, Table, TableKind, TableStyle } from '../model/types'
import { FLOORS } from '../plan/Floor'
import { CHAIR_STYLES, TABLE_STYLES } from '../plan/Furniture'
import { Field, Num, Section } from '../panels/ui'
import { compoundOf, deleteTables, joinTables, MODIFIER_NAME, selectionUnit, splitCompound } from '../model/units'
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
const SURFACE_COLORS: { id: SurfaceColor; label: string }[] = [
  { id: 'natural', label: 'Natural' }, { id: 'blue', label: 'Blue' }, { id: 'green', label: 'Green' }, { id: 'rose', label: 'Rose' }, { id: 'slate', label: 'Slate' },
]

export function StepFloor() {
  const doc = useStore((s) => s.doc)
  const update = useStore((s) => s.update)
  const selTables = useStore((s) => s.selTables)
  const selDecor = useStore((s) => s.selDecor)
  const set = useStore((s) => s.set)
  const showSpare = useStore((s) => s.showSpare)
  const readOnly = useReadOnly()
  const layout = useLayout()
  const { room } = doc
  const t = selTables.length === 1 ? doc.tables.find((x) => x.id === selTables[0]) : undefined
  const unit = selectionUnit(doc, selTables)
  const compound = doc.compounds.find((c) => c.id === unit)
  const partOf = t ? compoundOf(doc, t.id) : undefined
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
    set({ selTables: [id], selDecor: null })
  }
  const patchT = (fn: (x: Table) => void, key?: string) => update((d) => { const x = d.tables.find((y) => y.id === t?.id); if (x) fn(x) }, key)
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
          <p className="hint">Drag tables to move them and the ↻ handle to rotate. Push tables together and chairs that no longer fit disappear. {MODIFIER_NAME}-click or Shift-click selects several tables; right-click for more, such as joining them into one table. Right-click a chair to take it out or bring it back.</p>
          <p className="hint">Hover beside a table to see a free spot where a chair would fit: click it to add a chair. Where tables meet, right-click a chair to turn it towards the other table.{doc.removedSeats.length > 0 && <> <button className="link" onClick={() => update((d) => { d.removedSeats = [] })}>Bring back the {doc.removedSeats.length} taken out</button></>}</p>
          <label className="check"><input type="checkbox" checked={showSpare} onChange={(e) => set({ showSpare: e.target.checked })} /> Show all free chair spots</label>
          {selTables.length > 1 && !compound && (
            <div className="inspector">
              <b>{selTables.length} tables selected</b>
              <button className="btn" onClick={() => update((d) => { joinTables(d, selTables) })}>Join into one table</button>
              <p className="hint">A joined table has one name and one set of reservations. Neighbours and people facing each other across the join count as sitting together.</p>
            </div>
          )}
          {compound && (
            <div className="inspector">
              <Field label="Name of the joined table"><input value={compound.name} onChange={(e) => update((d) => { const c = d.compounds.find((x) => x.id === compound.id); if (c) c.name = e.target.value }, 'cn')} /></Field>
              <p className="hint">{compound.tableIds.length} tables joined, {layout.seats.filter((x) => compound.tableIds.includes(x.tableId)).length} chairs. Right-click it to reserve it for someone.</p>
              <div className="row">
                <button className="btn" onClick={() => update((d) => splitCompound(d, compound.id))}>Split apart</button>
                <button className="btn danger" onClick={() => { update((d) => deleteTables(d, compound.tableIds)); set({ selTables: [] }) }}>Delete</button>
              </div>
            </div>
          )}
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
              {t.kind === 'half' && (
                <div className="row checks">
                  <label><input type="checkbox" checked={!!t.flat} onChange={(e) => patchT((x) => { x.flat = e.target.checked })} /> chairs along the flat side</label>
                </div>
              )}
              {t.kind === 'rect' && (
                <div className="row checks">
                  <label><input type="checkbox" checked={t.top} onChange={(e) => patchT((x) => { x.top = e.target.checked })} /> chairs on top</label>
                  <label><input type="checkbox" checked={t.bottom} onChange={(e) => patchT((x) => { x.bottom = e.target.checked })} /> bottom</label>
                  <label><input type="checkbox" checked={t.ends} onChange={(e) => patchT((x) => { x.ends = e.target.checked })} /> ends</label>
                </div>
              )}
              <p className="hint">{fitting(t.id)} of {chairTotal(t)} chairs fit here.</p>
              {partOf && (
                <p className="hint">Part of “{partOf.name}”. <button className="link" onClick={() => set({ selTables: partOf.tableIds })}>Select the whole table</button></p>
              )}
              <div className="row">
                <button className="btn" onClick={() => { const id = uid(); update((d) => { const x = d.tables.find((y) => y.id === t.id)!; d.tables.push({ ...x, id, name: x.name + ' copy', x: x.x + 0.8, y: x.y + 0.8 }) }); set({ selTables: [id] }) }}>Duplicate</button>
                <button className="btn danger" onClick={() => { update((d) => deleteTables(d, [t.id])); set({ selTables: [] }) }}>Delete</button>
              </div>
            </div>
          ) : (
            doc.tables.length > 0 && selTables.length === 0 && <p className="hint">Click a table to change its size or number of seats.</p>
          )}
        </Section>

        <Section title="Room furniture">
          <div className="chips">
            {DECOR.map((x) => (
              <button key={x.kind} className="chip" onClick={() => { const id = uid(); update((d) => { const c = { id, kind: x.kind, name: x.name, x: d.room.w / 2, y: d.room.h / 2, w: x.w, h: x.h, rot: 0 }; snapToWall(c, d.room); d.decor.push(c) }); set({ selDecor: id, selTables: [] }) }}>+ {x.name}</button>
            ))}
          </div>
          {dc ? (
            <div className="inspector">
              <Field label="Name"><input value={dc.name} onChange={(e) => patchD((x) => { x.name = e.target.value }, 'dn')} /></Field>
              <div className="grid3">
                <Field label="Width"><Num value={dc.w} min={0.2} max={30} step={0.1} onChange={(v) => patchD((x) => { x.w = v }, 'dw')} /></Field>
                <Field label="Depth"><Num value={dc.h} min={0.2} max={30} step={0.1} onChange={(v) => patchD((x) => { x.h = v }, 'dh')} /></Field>
                {dc.kind !== 'door' && dc.kind !== 'window' && <Field label="Rotation"><Num value={dc.rot} min={0} max={359} step={5} onChange={(v) => patchD((x) => { x.rot = v }, 'dr')} /></Field>}
              </div>
              {dc.kind === 'door' && (
                <div className="grid2">
                  <Field label="Opens"><select value={dc.outward ? 'out' : 'in'} onChange={(e) => patchD((x) => { x.outward = e.target.value === 'out' }, 'do')}><option value="in">Into the room</option><option value="out">Out of the room</option></select></Field>
                  <Field label="Hinges"><select value={dc.flip ? 'right' : 'left'} onChange={(e) => patchD((x) => { x.flip = e.target.value === 'right' }, 'df')}><option value="left">On the left</option><option value="right">On the right</option></select></Field>
                </div>
              )}
              <button className="btn danger" onClick={() => { update((d) => { d.decor = d.decor.filter((y) => y.id !== dc.id) }); set({ selDecor: null }) }}>Delete</button>
            </div>
          ) : (
            <p className="hint">Stages, bars, serving areas and pillars take up room, so chairs don't fit there.</p>
          )}
        </Section>

        <Section title="Room and style">
          <div className="grid2">
            <Field label="Width (m)"><Num value={room.w} min={4} max={80} step={0.5} onChange={(v) => update((d) => { d.room.w = v; d.decor.forEach((c) => snapToWall(c, d.room)) }, 'rw')} /></Field>
            <Field label="Depth (m)"><Num value={room.h} min={4} max={80} step={0.5} onChange={(v) => update((d) => { d.room.h = v; d.decor.forEach((c) => snapToWall(c, d.room)) }, 'rh')} /></Field>
          </div>
          <Field label="Floor">
            <select value={room.floor} onChange={(e) => update((d) => { d.room.floor = e.target.value as FloorStyle })}>
              {FLOORS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
            </select>
          </Field>
          <Field label="Floor color">
            <select value={room.floorColor ?? 'natural'} onChange={(e) => update((d) => { d.room.floorColor = e.target.value as SurfaceColor })}>
              {SURFACE_COLORS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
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
          <div className="grid2">
            <Field label="Table color">
              <select value={room.tableColor ?? 'natural'} onChange={(e) => update((d) => { d.room.tableColor = e.target.value as SurfaceColor })}>
                {SURFACE_COLORS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </Field>
            <Field label="Chair color">
              <select value={room.chairColor ?? 'natural'} onChange={(e) => update((d) => { d.room.chairColor = e.target.value as SurfaceColor })}>
                {SURFACE_COLORS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </Field>
          </div>
          <div className="row checks">
            <Field label="Table decorations">
              <select value={room.tableDecor ?? (room.centerpieces ? 'flowers' : 'none')} onChange={(e) => update((d) => { d.room.tableDecor = e.target.value as typeof d.room.tableDecor; delete d.room.centerpieces })}>
                <option value="none">None</option>
                <option value="flowers">Flowers in a vase</option>
                <option value="candles">Candles</option>
                <option value="lamp">Table lamp</option>
                <option value="bread">Bread baskets</option>
                <option value="water">Water carafe</option>
              </select>
            </Field>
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
