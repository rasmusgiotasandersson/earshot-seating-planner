import { Num, Section } from './ui'
import { uid, useStore } from '../model/store'
import type { LabelKind } from '../model/types'

const PRESETS: { name: string; kind: LabelKind; hint: string }[] = [
  { name: 'Age', kind: 'number', hint: 'number' },
  { name: 'Child', kind: 'category', hint: 'Yes / No' },
  { name: 'Sex', kind: 'category', hint: 'category' },
  { name: 'Diet', kind: 'category', hint: 'category' },
  { name: 'Side', kind: 'category', hint: 'bride / groom' },
  { name: 'Language', kind: 'category', hint: 'category' },
]

export function LabelsPanel() {
  const doc = useStore((s) => s.doc)
  const update = useStore((s) => s.update)
  const have = new Set(doc.labels.map((l) => l.name.toLowerCase()))

  return (
    <div className="panel">
      <Section title="Labels">
        <p className="hint">Tag guests with anything: categories (Child, Diet) or numbers (Age). Set each guest's values in the Guests tab, then say below how labels should be spread.</p>
        <ul className="list tight">
          {doc.labels.map((l) => (
            <li key={l.id}>
              <div className="item">
                <input className="grow plain" value={l.name} onChange={(e) => update((d) => { d.labels.find((x) => x.id === l.id)!.name = e.target.value }, 'ln-' + l.id)} />
                <select value={l.kind} onChange={(e) => update((d) => { d.labels.find((x) => x.id === l.id)!.kind = e.target.value as LabelKind })}>
                  <option value="category">category</option>
                  <option value="number">number</option>
                </select>
                <button className="icon" onClick={() => update((d) => {
                  d.labels = d.labels.filter((x) => x.id !== l.id)
                  d.rules = d.rules.filter((r) => r.labelId !== l.id)
                  d.reservations = d.reservations.filter((r) => !(r.who.t === 'label' && r.who.labelId === l.id))
                  for (const g of d.guests) delete g.labels[l.id]
                })}>✕</button>
              </div>
            </li>
          ))}
        </ul>
        <div className="chips">
          {PRESETS.filter((p) => !have.has(p.name.toLowerCase())).map((p) => (
            <button key={p.name} className="chip" title={p.hint} onClick={() => update((d) => d.labels.push({ id: uid(), name: p.name, kind: p.kind }))}>+ {p.name}</button>
          ))}
          <button className="chip" onClick={() => update((d) => d.labels.push({ id: uid(), name: 'Label ' + (d.labels.length + 1), kind: 'category' }))}>+ Custom</button>
        </div>
      </Section>

      <Section title="How labels are used">
        <p className="hint"><b>Distribute</b> pushes neighbours apart (different values side by side); <b>match</b> pulls similar values together (children together, a language group). Weight 1 is as strong as the knowing goal.</p>
        <ul className="list tight">
          {doc.rules.map((r) => (
            <li key={r.id}>
              <div className="rule">
                <input type="checkbox" checked={r.enabled} onChange={(e) => update((d) => { d.rules.find((x) => x.id === r.id)!.enabled = e.target.checked })} />
                <select value={r.mode} onChange={(e) => update((d) => { d.rules.find((x) => x.id === r.id)!.mode = e.target.value as 'match' })}>
                  <option value="distribute">Distribute</option>
                  <option value="match">Match</option>
                </select>
                <select value={r.labelId} onChange={(e) => update((d) => { d.rules.find((x) => x.id === r.id)!.labelId = e.target.value })}>
                  {doc.labels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
                <select value={r.scope} onChange={(e) => update((d) => { d.rules.find((x) => x.id === r.id)!.scope = e.target.value as 'near' })}>
                  <option value="near">within earshot</option>
                  <option value="table">at the table</option>
                </select>
                <span className="small">weight</span>
                <div className="narrow"><Num value={r.weight} min={0} max={10} step={0.1} onChange={(v) => update((d) => { d.rules.find((x) => x.id === r.id)!.weight = v }, 'rw-' + r.id)} /></div>
                <button className="icon" onClick={() => update((d) => { d.rules = d.rules.filter((x) => x.id !== r.id) })}>✕</button>
              </div>
            </li>
          ))}
        </ul>
        <button className="btn" disabled={!doc.labels.length} onClick={() => update((d) => d.rules.push({ id: uid(), labelId: d.labels[0].id, mode: 'distribute', weight: 1, scope: 'near', enabled: true }))}>+ Add rule</button>
      </Section>
    </div>
  )
}
