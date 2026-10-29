import { CHAIR_STYLES, TABLE_STYLES } from '../plan/Furniture'
import { FLOORS } from '../plan/Floor'
import { Field, Num, Section } from './ui'
import { useLayout } from '../model/derive'
import { uid, useStore } from '../model/store'
import type { ChairStyle, DecorKind, FloorStyle, Table, TableKind, TableStyle } from '../model/types'

const DECOR: { kind: DecorKind; name: string; w: number; h: number }[] = [
  { kind: 'stage', name: 'Stage', w: 3.6, h: 1.8 },
  { kind: 'dancefloor', name: 'Dance floor', w: 4, h: 3 },
  { kind: 'bar', name: 'Bar', w: 3, h: 0.8 },
  { kind: 'buffet', name: 'Buffet', w: 3.2, h: 0.9 },
  { kind: 'piano', name: 'Piano', w: 1.6, h: 1.5 },
  { kind: 'rug', name: 'Rug', w: 3, h: 2 },
  { kind: 'door', name: 'Door', w: 1.6, h: 0.3 },
  { kind: 'pillar', name: 'Pillar', w: 0.6, h: 0.6 },
  { kind: 'plant', name: 'Plant', w: 0.8, h: 0.8 },
]

export function RoomPanel() {
  const doc = useStore((s) => s.doc)
  const update = useStore((s) => s.update)
  const selTable = useStore((s) => s.selTable)
  const selDecor = useStore((s) => s.selDecor)
  const set = useStore((s) => s.set)
  const { room } = doc
  const layout = useLayout()
  const fitting = (id: string) => layout.seats.filter((x) => x.tableId === id).length
  const t = doc.tables.find((x) => x.id === selTable)
  const dc = doc.decor.find((x) => x.id === selDecor)
  const seatCount = (x: Table) => (x.kind === 'rect' ? (x.top ? x.n : 0) + (x.bottom ? x.n : 0) + 2 * x.m : x.n)

  const addTable = (kind: TableKind) => {
    const id = uid()
    update((d) => {
      d.tables.push({
        id, kind, name: 'Table ' + (d.tables.length + 1),
        x: d.room.w / 2 + (d.tables.length % 4) * 0.4, y: d.room.h / 2 + (d.tables.length % 4) * 0.4, rot: 0,
        n: kind === 'rect' ? 4 : kind === 'round' ? 8 : 6, m: 0, top: true, bottom: true,
      })
    })
    set({ selTable: id, selDecor: null })
  }
  const patchT = (fn: (x: Table) => void, key?: string) => update((d) => { const x = d.tables.find((y) => y.id === selTable); if (x) fn(x) }, key)
  const patchD = (fn: (x: (typeof doc.decor)[number]) => void, key?: string) => update((d) => { const x = d.decor.find((y) => y.id === selDecor); if (x) fn(x) }, key)

  return (
    <div className="panel">
      <Section title="Room">
        <div className="grid2">
          <Field label="Width (m)"><Num value={room.w} min={4} max={80} step={0.5} onChange={(v) => update((d) => { d.room.w = v }, 'rw')} /></Field>
          <Field label="Depth (m)"><Num value={room.h} min={4} max={80} step={0.5} onChange={(v) => update((d) => { d.room.h = v }, 'rh')} /></Field>
        </div>
        <Field label="Floor">
          <select value={room.floor} onChange={(e) => update((d) => { d.room.floor = e.target.value as FloorStyle })}>
            {FLOORS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
          </select>
        </Field>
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
        <Field label="Names on the plan">
          <select value={room.nameStyle ?? 'full'} onChange={(e) => update((d) => { d.room.nameStyle = e.target.value as 'full' })}>
            <option value="full">First and last name</option>
            <option value="first">First name only</option>
          </select>
        </Field>
        <div className="row checks">
          <label><input type="checkbox" checked={room.centerpieces} onChange={(e) => update((d) => { d.room.centerpieces = e.target.checked })} /> Flowers</label>
          <label><input type="checkbox" checked={room.placeSettings} onChange={(e) => update((d) => { d.room.placeSettings = e.target.checked })} /> Place settings</label>
        </div>
      </Section>

      <Section title="Tables">
        <div className="row">
          <button className="btn" onClick={() => addTable('rect')}>▭ Rectangle</button>
          <button className="btn" onClick={() => addTable('round')}>◯ Round</button>
          <button className="btn" onClick={() => addTable('half')}>◗ Half-round</button>
        </div>
        <p className="hint">Drag tables to move them, the ↻ handle to rotate. Push tables edge to edge to join them; chairs that no longer fit disappear. Hold Alt to turn snapping off.</p>
        {t ? (
          <div className="inspector">
            <Field label="Name"><input value={t.name} onChange={(e) => patchT((x) => { x.name = e.target.value }, 'tn')} /></Field>
            {t.kind === 'rect' ? (
              <>
                <div className="grid2">
                  <Field label="Seats per long side (n)"><Num value={t.n} min={1} max={20} onChange={(v) => patchT((x) => { x.n = v })} /></Field>
                  <Field label="Seats per end (m)"><Num value={t.m} min={0} max={4} onChange={(v) => patchT((x) => { x.m = v })} /></Field>
                </div>
                <div className="row checks">
                  <label><input type="checkbox" checked={t.top} onChange={(e) => patchT((x) => { x.top = e.target.checked })} /> Seats on top</label>
                  <label><input type="checkbox" checked={t.bottom} onChange={(e) => patchT((x) => { x.bottom = e.target.checked })} /> on bottom</label>
                </div>
              </>
            ) : (
              <Field label="Seats around the circumference"><Num value={t.n} min={2} max={24} onChange={(v) => patchT((x) => { x.n = v })} /></Field>
            )}
            <div className="grid2">
              <Field label="Rotation (°)"><Num value={t.rot} min={0} max={359} step={5} onChange={(v) => patchT((x) => { x.rot = v }, 'tr')} /></Field>
              <Field label="Seats that fit">{fitting(t.id)} of {seatCount(t)}</Field>
            </div>
            <Field label="Know-share for this table" hint="Overrides the global target for people seated here, e.g. 100% for a kids' table.">
              <div className="row">
                <input type="range" min={0} max={100} step={5} value={Math.round((t.target ?? doc.settings.target) * 100)} onChange={(e) => patchT((x) => { x.target = parseInt(e.target.value) / 100 }, 'tt')} />
                <span className="small">{t.target == null ? 'default' : Math.round(t.target * 100) + '%'}</span>
                {t.target != null && <button className="link" onClick={() => patchT((x) => { x.target = null })}>reset</button>}
              </div>
            </Field>
            <div className="row">
              <button className="btn" onClick={() => { const id = uid(); update((d) => { const x = d.tables.find((y) => y.id === t.id)!; d.tables.push({ ...x, id, name: x.name + ' copy', x: x.x + 0.8, y: x.y + 0.8 }) }); set({ selTable: id }) }}>Duplicate</button>
              <button className="btn danger" onClick={() => { update((d) => { d.tables = d.tables.filter((y) => y.id !== t.id); d.reservations = d.reservations.filter((r) => !(r.where.t === 'table' && r.where.id === t.id)) }); set({ selTable: null }) }}>Delete</button>
            </div>
          </div>
        ) : (
          <ul className="list tight">
            {doc.tables.map((x) => (
              <li key={x.id}><div className="item" onClick={() => set({ selTable: x.id, selDecor: null })}><span className="grow">{x.name}</span><span className="muted small">{fitting(x.id)} seats</span></div></li>
            ))}
          </ul>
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
              <Field label="Width"><Num value={dc.w} min={0.3} max={30} step={0.1} onChange={(v) => patchD((x) => { x.w = v }, 'dw')} /></Field>
              <Field label="Depth"><Num value={dc.h} min={0.3} max={30} step={0.1} onChange={(v) => patchD((x) => { x.h = v }, 'dh')} /></Field>
              <Field label="Rotation"><Num value={dc.rot} min={0} max={359} step={5} onChange={(v) => patchD((x) => { x.rot = v }, 'dr')} /></Field>
            </div>
            <button className="btn danger" onClick={() => { update((d) => { d.decor = d.decor.filter((y) => y.id !== dc.id) }); set({ selDecor: null }) }}>Delete</button>
          </div>
        ) : (
          <p className="hint">Stages, bars and pillars block chairs; dance floors and rugs don't.</p>
        )}
      </Section>
    </div>
  )
}
