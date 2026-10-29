import { useMemo, useState } from 'react'
import { useKnows, useLayout, useSeating, useStats } from '../model/derive'
import { initials, textOn } from '../model/names'
import { startOptimize, stopOptimize } from '../model/run'
import { uid, useStore } from '../model/store'
import type { Doc, Id, Reservation, Who } from '../model/types'
import { Field, Num, Section } from './ui'

function Spark({ data }: { data: number[] }) {
  if (data.length < 2) return <svg className="spark" viewBox="0 0 100 28" />
  const max = Math.max(...data)
  const min = Math.min(...data)
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 100},${26 - ((v - min) / (max - min || 1)) * 24}`).join(' ')
  return (
    <svg className="spark" viewBox="0 0 100 28" preserveAspectRatio="none">
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth={1.6} vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

export function SeatingPanel() {
  const doc = useStore((s) => s.doc)
  const run = useStore((s) => s.run)
  const update = useStore((s) => s.update)
  const set = useStore((s) => s.set)
  const selGuest = useStore((s) => s.selGuest)
  const showEarshot = useStore((s) => s.showEarshot)
  const showSat = useStore((s) => s.showSatisfaction)
  const layout = useLayout()
  const seating = useSeating(layout)
  const knows = useKnows()
  const stats = useStats(layout, seating, knows)
  const [adv, setAdv] = useState(false)
  const s = doc.settings
  const patch = (fn: (x: Doc['settings']) => void, key?: string) => update((d) => fn(d.settings), key)

  const unseated = doc.guests.filter((g) => !seating.guestSeat.has(g.id))
  const groupColor = useMemo(() => new Map(doc.groups.map((g) => [g.id, g.color])), [doc.groups])
  const sel = doc.guests.find((g) => g.id === selGuest)
  const selSeat = sel ? seating.guestSeat.get(sel.id) : undefined
  const seatLabel = (id: Id) => {
    const seat = layout.seatById.get(id)
    const t = doc.tables.find((x) => x.id === seat?.tableId)
    return seat && t ? `${t.name} · seat ${seat.idx + 1}` : id
  }

  return (
    <div className="panel">
      <Section title="Optimise">
        <Field label={`Each guest should know ${Math.round(s.target * 100)}% of the people within earshot`} hint="50% is the sweet spot for mingling. 0% for a conference, 100% for a kids' table (set per table in Room, or per guest).">
          <input type="range" min={0} max={100} step={5} value={Math.round(s.target * 100)} onChange={(e) => patch((x) => { x.target = parseInt(e.target.value) / 100 }, 'target')} />
        </Field>
        <div className="row">
          {run.running ? (
            <button className="btn danger grow" onClick={stopOptimize}>■ Stop</button>
          ) : (
            <button className="btn primary grow big" onClick={startOptimize}>✦ Optimise seating</button>
          )}
          <button className="btn" disabled={run.running} title="Take everybody off their seats (pins stay)" onClick={() => update((d) => { d.seating = {} })}>Clear</button>
        </div>
        {(run.running || run.history.length > 0) && (
          <div className="run">
            <div className="bar"><i style={{ width: `${run.progress * 100}%` }} /></div>
            <div className="row small muted">
              <span>{run.running ? 'Annealing…' : 'Done'}</span>
              <span className="grow" />
              <span>T {run.temperature.toFixed(3)} · accepted {(run.acceptance * 100).toFixed(0)}%</span>
            </div>
            <Spark data={run.history} />
          </div>
        )}
        {run.error && <div className="alert">{run.error}</div>}
        <button className="link" onClick={() => setAdv(!adv)}>{adv ? 'Hide' : 'Show'} settings</button>
        {adv && (
          <div className="inspector">
            <div className="grid2">
              <Field label="Steps"><Num value={s.steps} min={1000} max={20000000} step={10000} onChange={(v) => patch((x) => { x.steps = v })} /></Field>
              <Field label="Seed (0 = random)"><Num value={s.seed} min={0} onChange={(v) => patch((x) => { x.seed = v })} /></Field>
              <Field label="Start temperature"><Num value={s.t0} min={0.001} step={0.05} onChange={(v) => patch((x) => { x.t0 = v })} /></Field>
              <Field label="End temperature"><Num value={s.t1} min={0.0001} step={0.001} onChange={(v) => patch((x) => { x.t1 = v })} /></Field>
              <Field label="Earshot (m)" hint="Seats within this distance can talk."><Num value={s.earshot} min={1} max={6} step={0.1} onChange={(v) => patch((x) => { x.earshot = v }, 'ear')} /></Field>
              <Field label="Couples sit">
                <select value={s.coupleLink} onChange={(e) => patch((x) => { x.coupleLink = e.target.value as 'close' })}>
                  <option value="close">next to, across or diagonal</option>
                  <option value="side">side by side only</option>
                </select>
              </Field>
            </div>
            <div className="row checks">
              <label><input type="checkbox" checked={s.refine} onChange={(e) => patch((x) => { x.refine = e.target.checked })} /> Refine current seating (use a low start temperature)</label>
            </div>
          </div>
        )}
      </Section>

      <Section title="Result">
        <div className="stats">
          <div><b>{Math.round(stats.meanFraction * 100)}%</b><span>know their neighbours</span></div>
          <div><b>{(stats.meanDeviation * 100).toFixed(0)} pts</b><span>average miss from target</span></div>
          <div><b>{stats.couplesTogether}/{stats.couplesTotal}</b><span>couples together</span></div>
          <div><b>{stats.seated}/{doc.guests.length}</b><span>seated of {layout.seats.length} seats</span></div>
        </div>
        <div className="row checks">
          <label><input type="checkbox" checked={showSat} onChange={(e) => set({ showSatisfaction: e.target.checked })} /> Target rings (green = right share of known neighbours)</label>
          <label><input type="checkbox" checked={showEarshot} onChange={(e) => set({ showEarshot: e.target.checked })} /> Earshot on hover</label>
        </div>
        <p className="hint">Hover a guest to see who is within earshot: green lines are people they know. Drag guests between seats to adjust by hand.</p>
        {sel && (
          <div className="card">
            <div className="row"><b className="grow">{sel.name}</b>
              <span className="muted small">{doc.groups.find((g) => g.id === sel.groupId)?.name}</span></div>
            {selSeat ? (
              <>
                <div className="small muted">{seatLabel(selSeat)}{stats.fraction.has(selSeat) && ` · knows ${Math.round(stats.fraction.get(selSeat)! * 100)}% of neighbours (target ${Math.round((stats.target.get(selSeat) ?? 0) * 100)}%)`}</div>
                <div className="row">
                  <button className="btn" onClick={() => update((d) => { if (d.pins[sel.id]) delete d.pins[sel.id]; else d.pins[sel.id] = selSeat })}>{doc.pins[sel.id] ? '📌 Unpin' : '📌 Pin to this seat'}</button>
                  <button className="btn" onClick={() => update((d) => { delete d.seating[sel.id]; delete d.pins[sel.id] })}>Unseat</button>
                </div>
              </>
            ) : <div className="small muted">Not seated. Drag them onto a seat.</div>}
          </div>
        )}
        {unseated.length > 0 && (
          <>
            <h4>Not seated ({unseated.length})</h4>
            <div className="chips">
              {unseated.map((g) => {
                const c = (g.groupId && groupColor.get(g.groupId)) || '#9aa0a6'
                return (
                  <span key={g.id} className="guestchip" draggable onDragStart={(e) => e.dataTransfer.setData('text/guest', g.id)} onClick={() => set({ selGuest: g.id })}>
                    <i style={{ background: c, color: textOn(c) }}>{initials(g.name)}</i>{g.name}
                  </span>
                )
              })}
            </div>
          </>
        )}
      </Section>

      <Reservations />
    </div>
  )
}

function whoKey(w: Who): string {
  return w.t === 'label' ? `l:${w.labelId}` : (w.t === 'guest' ? 'p:' : 'g:') + w.id
}

function Reservations() {
  const doc = useStore((s) => s.doc)
  const update = useStore((s) => s.update)
  const layout = useLayout()
  const patch = (id: Id, fn: (r: Reservation) => void) => update((d) => { const r = d.reservations.find((x) => x.id === id); if (r) fn(r) })

  return (
    <Section title="Reserved places">
      <p className="hint">Fix who sits where before optimising: an honorary table, the toastmaster's seat, a kids' table. <b>Only these</b> keeps everyone else away from that table.</p>
      <ul className="list tight">
        {doc.reservations.map((r) => (
          <li key={r.id}>
            <div className="exc wrap">
              <select value={whoKey(r.who)} onChange={(e) => {
                const v = e.target.value
                patch(r.id, (x) => {
                  if (v.startsWith('l:')) x.who = { t: 'label', labelId: v.slice(2), op: 'eq', value: '' }
                  else x.who = v.startsWith('p:') ? { t: 'guest', id: v.slice(2) } : { t: 'group', id: v.slice(2) }
                })
              }}>
                <optgroup label="Groups">{doc.groups.map((g) => <option key={g.id} value={'g:' + g.id}>{g.name}</option>)}</optgroup>
                <optgroup label="Guests">{doc.guests.map((g) => <option key={g.id} value={'p:' + g.id}>{g.name}</option>)}</optgroup>
                <optgroup label="By label">{doc.labels.map((l) => <option key={l.id} value={'l:' + l.id}>{l.name}…</option>)}</optgroup>
              </select>
              {r.who.t === 'label' && (
                <>
                  <select value={r.who.op} onChange={(e) => patch(r.id, (x) => { if (x.who.t === 'label') x.who.op = e.target.value as 'eq' })}>
                    <option value="eq">=</option><option value="lt">&lt;</option><option value="gt">&gt;</option>
                  </select>
                  <input className="narrow" value={String(r.who.value)} onChange={(e) => patch(r.id, (x) => { if (x.who.t === 'label') x.who.value = e.target.value })} />
                </>
              )}
              <span className="small">→</span>
              <select value={r.where.t + ':' + r.where.id} onChange={(e) => patch(r.id, (x) => { const [t, ...rest] = e.target.value.split(':'); x.where = { t: t as 'table', id: rest.join(':') } })}>
                <optgroup label="Tables">{doc.tables.map((t) => <option key={t.id} value={'table:' + t.id}>{t.name}</option>)}</optgroup>
                <optgroup label="Seats">{layout.seats.map((s) => <option key={s.id} value={'seat:' + s.id}>{doc.tables.find((t) => t.id === s.tableId)?.name} · {s.idx + 1}</option>)}</optgroup>
              </select>
              {r.where.t === 'table' && <label className="small" title="Nobody else may sit at this table"><input type="checkbox" checked={r.exclusive} onChange={(e) => patch(r.id, (x) => { x.exclusive = e.target.checked })} /> only these</label>}
              <button className="icon" onClick={() => update((d) => { d.reservations = d.reservations.filter((x) => x.id !== r.id) })}>✕</button>
            </div>
          </li>
        ))}
      </ul>
      <button className="btn" disabled={!doc.tables.length || !doc.guests.length} onClick={() => update((d) => d.reservations.push({ id: uid(), who: { t: 'guest', id: d.guests[0].id }, where: { t: 'table', id: d.tables[0].id }, exclusive: false }))}>+ Reserve</button>
    </Section>
  )
}
