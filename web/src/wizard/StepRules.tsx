import { familyRequirements } from '../model/compile'
import { useLayout } from '../model/derive'
import { uid, useReadOnly, useStore } from '../model/store'
import type { Doc, Reservation, Who } from '../model/types'
import { Field, Num, Section } from '../panels/ui'
import { StepNav } from './common'

type WhoKind = 'guest' | 'group' | 'label' | 'range'

function whoKind(w: Who): WhoKind {
  return w.t
}

function defaultWho(d: Doc, kind: WhoKind): Who {
  if (kind === 'guest') return { t: 'guest', id: d.guests[0]?.id ?? '' }
  if (kind === 'group') return { t: 'group', id: d.groups[0]?.id ?? '' }
  if (kind === 'label') return { t: 'label', labelId: d.labels.find((l) => l.kind === 'category')?.id ?? '', value: '' }
  return { t: 'range', labelId: d.labels.find((l) => l.kind === 'number')?.id ?? '', lo: null, hi: null }
}

export function StepRules() {
  const doc = useStore((s) => s.doc)
  const update = useStore((s) => s.update)
  const selTable = useStore((s) => s.selTable)
  const selSeat = useStore((s) => s.selSeat)
  const set = useStore((s) => s.set)
  const readOnly = useReadOnly()
  const layout = useLayout()
  const k = doc.settings.kids
  const ageLabel = doc.labels.find((l) => l.kind === 'number' && l.name.toLowerCase() === 'age')
  const childCount = familyRequirements(doc).size
  const patchR = (id: string, fn: (r: Reservation) => void) => update((d) => { const r = d.reservations.find((x) => x.id === id); if (r) fn(r) })
  const seatName = (id: string) => {
    const s = layout.seatById.get(id) ?? layout.spare.find((x) => x.id === id)
    const t = doc.tables.find((x) => x.id === s?.tableId)
    return s && t ? `${t.name}, chair ${s.idx + 1}` : id
  }
  const removed = selSeat ? doc.removedSeats.includes(selSeat) : false
  const tableName = doc.tables.find((t) => t.id === selTable)?.name

  const addRule = () => update((d) => {
    const where: Reservation['where'] = selSeat && !d.removedSeats.includes(selSeat) ? { t: 'seat', id: selSeat } : { t: 'table', id: selTable ?? d.tables[0]?.id ?? '' }
    d.reservations.push({ id: uid(), who: defaultWho(d, 'guest'), where, exclusive: false })
  })

  return (
    <div className="panel">
      <fieldset disabled={readOnly} className="plain-fieldset">
        <Section title="Reserved tables and seats">
          <p className="hint">Decide who may sit at a table or in a particular seat. Click a table or chair on the plan to pick it, then add a rule.</p>
          <ul className="list tight">
            {doc.reservations.map((r) => (
              <li key={r.id}>
                <div className="rulecard">
                  <div className="row">
                    <select value={whoKind(r.who)} onChange={(e) => patchR(r.id, (x) => { x.who = defaultWho(doc, e.target.value as WhoKind) })}>
                      <option value="guest">This person</option>
                      <option value="group">Anyone in the group</option>
                      <option value="label">Anyone whose… is</option>
                      <option value="range">Anyone whose… is between</option>
                    </select>
                    <button className="icon" onClick={() => update((d) => { d.reservations = d.reservations.filter((x) => x.id !== r.id) })}>✕</button>
                  </div>
                  {r.who.t === 'guest' && (
                    <select value={r.who.id} onChange={(e) => patchR(r.id, (x) => { x.who = { t: 'guest', id: e.target.value } })}>
                      {doc.guests.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                    </select>
                  )}
                  {r.who.t === 'group' && (
                    <select value={r.who.id} onChange={(e) => patchR(r.id, (x) => { x.who = { t: 'group', id: e.target.value } })}>
                      {doc.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                    </select>
                  )}
                  {r.who.t === 'label' && (
                    <div className="row">
                      <select value={r.who.labelId} onChange={(e) => patchR(r.id, (x) => { if (x.who.t === 'label') x.who.labelId = e.target.value })}>
                        {doc.labels.filter((l) => l.kind === 'category').map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                      </select>
                      <span className="small">is</span>
                      <input value={r.who.value} placeholder="value" onChange={(e) => patchR(r.id, (x) => { if (x.who.t === 'label') x.who.value = e.target.value })} />
                    </div>
                  )}
                  {r.who.t === 'range' && (
                    <div className="row">
                      <select value={r.who.labelId} onChange={(e) => patchR(r.id, (x) => { if (x.who.t === 'range') x.who.labelId = e.target.value })}>
                        {doc.labels.filter((l) => l.kind === 'number').map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                      </select>
                      <input className="narrow" type="number" placeholder="min" value={r.who.lo ?? ''} onChange={(e) => patchR(r.id, (x) => { if (x.who.t === 'range') x.who.lo = e.target.value === '' ? null : parseFloat(e.target.value) })} />
                      <span className="small">to</span>
                      <input className="narrow" type="number" placeholder="max" value={r.who.hi ?? ''} onChange={(e) => patchR(r.id, (x) => { if (x.who.t === 'range') x.who.hi = e.target.value === '' ? null : parseFloat(e.target.value) })} />
                    </div>
                  )}
                  <div className="row">
                    <span className="small">may sit at</span>
                    <select value={r.where.t + ':' + r.where.id} onChange={(e) => patchR(r.id, (x) => { const [t, ...rest] = e.target.value.split(':'); x.where = { t: t as 'table', id: rest.join(':') } })}>
                      <optgroup label="Tables">{doc.tables.map((t) => <option key={t.id} value={'table:' + t.id}>{t.name}</option>)}</optgroup>
                      <optgroup label="Chairs">{layout.seats.map((s) => <option key={s.id} value={'seat:' + s.id}>{seatName(s.id)}</option>)}</optgroup>
                    </select>
                  </div>
                  {r.where.t === 'table' && (
                    <label className="small row"><input type="checkbox" checked={r.exclusive} onChange={(e) => patchR(r.id, (x) => { x.exclusive = e.target.checked })} /> No one else may sit at this table</label>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <button className="btn" disabled={!doc.tables.length || !doc.guests.length} onClick={addRule}>
            + Add a rule{selSeat && !removed ? ` for ${seatName(selSeat)}` : tableName ? ` for ${tableName}` : ''}
          </button>
        </Section>

        <Section title="Chairs">
          <p className="hint">Spare chairs stay available when seating unless you take them out. Click a chair on the plan to remove it; removed chairs show faintly and can be brought back.</p>
          {selSeat ? (
            <div className="card">
              <b>{seatName(selSeat)}</b>
              <div className="row">
                <button className="btn" onClick={() => update((d) => { d.removedSeats = removed ? d.removedSeats.filter((x) => x !== selSeat) : [...d.removedSeats, selSeat] })}>{removed ? 'Bring this chair back' : 'Remove this chair'}</button>
                <button className="link" onClick={() => set({ selSeat: null })}>Done</button>
              </div>
            </div>
          ) : doc.removedSeats.length > 0 ? (
            <p className="small muted">{doc.removedSeats.length} chairs removed by hand. {layout.seats.length} chairs for {doc.guests.length} guests.</p>
          ) : (
            <p className="small muted">{layout.seats.length} chairs for {doc.guests.length} guests.</p>
          )}
        </Section>

        <Section title="Children">
          <label className="row checks"><input type="checkbox" checked={k.enabled} onChange={(e) => update((d) => { d.settings.kids.enabled = e.target.checked })} /> Seat young children next to a parent</label>
          {k.enabled && (
            <>
              <div className="row checks">
                <span>Children younger than</span>
                <div className="narrow"><Num value={k.maxAge} min={1} max={30} onChange={(v) => update((d) => { d.settings.kids.maxAge = v })} /></div>
                <span>sit next to</span>
                <select value={k.with} onChange={(e) => update((d) => { d.settings.kids.with = e.target.value as 'either' })}>
                  <option value="either">either parent</option>
                  <option value="mother">the mother</option>
                  <option value="father">the father</option>
                </select>
              </div>
              <p className="hint">
                {ageLabel ? `Uses the "${ageLabel.name}" detail.` : 'Add an "Age" detail on the Guests step for this to apply.'} {childCount} {childCount === 1 ? 'child is' : 'children are'} affected. Set parents on each child under Guests; an individual child can be given an exception there.
              </p>
            </>
          )}
        </Section>

        <Section title="Seat together or apart">
          <p className="hint">Use a detail, such as age or diet, to bring similar guests together or spread them apart.</p>
          <ul className="list tight">
            {doc.rules.map((r) => (
              <li key={r.id}>
                <div className="rule">
                  <select value={r.mode} onChange={(e) => update((d) => { d.rules.find((x) => x.id === r.id)!.mode = e.target.value as 'match' })}>
                    <option value="match">Seat together</option>
                    <option value="distribute">Spread apart</option>
                  </select>
                  <select value={r.labelId} onChange={(e) => update((d) => { d.rules.find((x) => x.id === r.id)!.labelId = e.target.value })}>
                    {doc.labels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                  </select>
                  <select value={r.scope} onChange={(e) => update((d) => { d.rules.find((x) => x.id === r.id)!.scope = e.target.value as 'near' })}>
                    <option value="near">within earshot</option>
                    <option value="table">at the table</option>
                  </select>
                  <select value={String(r.weight)} onChange={(e) => update((d) => { d.rules.find((x) => x.id === r.id)!.weight = parseFloat(e.target.value) })}>
                    <option value="0.5">a little</option>
                    <option value="1">normally</option>
                    <option value="2">strongly</option>
                    <option value="4">very strongly</option>
                  </select>
                  <button className="icon" onClick={() => update((d) => { d.rules = d.rules.filter((x) => x.id !== r.id) })}>✕</button>
                </div>
              </li>
            ))}
          </ul>
          <button className="btn" disabled={!doc.labels.length} onClick={() => update((d) => d.rules.push({ id: uid(), labelId: d.labels[0].id, mode: 'match', weight: 1, scope: 'near', enabled: true }))}>+ Add</button>
        </Section>
      </fieldset>
      <div className="section"><StepNav nextLabel="Seating →" /></div>
    </div>
  )
}
