import { familyRequirements } from '../model/compile'
import { useLayout } from '../model/derive'
import { uid, useReadOnly, useStore } from '../model/store'
import { describeWho, MODIFIER_NAME, seatLabel, unitName } from '../model/units'
import { Num, Section } from '../panels/ui'
import { StepNav } from './common'

export function StepRules() {
  const doc = useStore((s) => s.doc)
  const update = useStore((s) => s.update)
  const set = useStore((s) => s.set)
  const showSpare = useStore((s) => s.showSpare)
  const readOnly = useReadOnly()
  const layout = useLayout()
  const k = doc.settings.kids
  const ageLabel = doc.labels.find((l) => l.kind === 'number' && l.name.toLowerCase() === 'age')
  const childCount = familyRequirements(doc).size

  return (
    <div className="panel">
      <fieldset disabled={readOnly} className="plain-fieldset">
        <Section title="Reserved tables and chairs">
          <p className="hint">Right-click a table or a chair on the plan (or just click it) to reserve it for a person, a group or a kind of guest, or to take a chair out. Hover to see what is reserved. {MODIFIER_NAME}-click or Shift-click selects several tables so you can join them into one table with a single set of rules.</p>
          {doc.reservations.length > 0 ? (
            <ul className="list tight">
              {doc.reservations.map((r) => (
                <li key={r.id}>
                  <div className="row">
                    <span className="grow small"><b>{describeWho(doc, r.who)}</b> → {r.where.t === 'table' ? unitName(doc, r.where.id) : seatLabel(doc, r.where.id)}{r.exclusive ? ', and no one else' : ''}</span>
                    <button className="icon" aria-label="Remove this reservation" onClick={() => update((d) => { d.reservations = d.reservations.filter((x) => x.id !== r.id) })}>✕</button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="small muted">Nothing is reserved yet.</p>
          )}
          <label className="check"><input type="checkbox" checked={showSpare} onChange={(e) => set({ showSpare: e.target.checked })} /> Show all free chair spots</label>
          <p className="small muted">
            {layout.seats.length} chairs for {doc.guests.length} guests.
            {doc.removedSeats.length > 0 && <> {doc.removedSeats.length} taken out. <button className="link" onClick={() => update((d) => { d.removedSeats = [] })}>Bring all back</button></>}
          </p>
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
