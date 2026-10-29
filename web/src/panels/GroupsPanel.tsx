import { useMemo, useState } from 'react'
import { useKnows } from '../model/derive'
import { PALETTE, RefSelect, Section } from './ui'
import { uid, useStore } from '../model/store'

export function GroupsPanel() {
  const doc = useStore((s) => s.doc)
  const update = useStore((s) => s.update)
  const knows = useKnows()
  const [name, setName] = useState('')
  const counts = useMemo(() => {
    const m = new Map<string | null, number>()
    for (const g of doc.guests) m.set(g.groupId, (m.get(g.groupId) ?? 0) + 1)
    return m
  }, [doc.guests])
  const total = knows.reduce((s, r) => s + r.filter(Boolean).length, 0) / 2
  const possible = (doc.guests.length * (doc.guests.length - 1)) / 2

  const add = () => {
    if (!name.trim()) return
    update((d) => d.groups.push({ id: uid(), name: name.trim(), color: PALETTE[d.groups.length % PALETTE.length] }))
    setName('')
  }

  return (
    <div className="panel">
      <Section title="Groups">
        <p className="hint">Everyone in a group knows each other. People in different groups do not, unless an exception below says so.</p>
        <ul className="list tight">
          {doc.groups.map((g) => (
            <li key={g.id}>
              <div className="item">
                <input type="color" value={g.color} onChange={(e) => update((d) => { d.groups.find((x) => x.id === g.id)!.color = e.target.value }, 'col-' + g.id)} />
                <input className="grow plain" value={g.name} onChange={(e) => update((d) => { d.groups.find((x) => x.id === g.id)!.name = e.target.value }, 'gn-' + g.id)} />
                <span className="muted small">{counts.get(g.id) ?? 0}</span>
                <button className="icon" title="Delete group" onClick={() => update((d) => {
                  d.groups = d.groups.filter((x) => x.id !== g.id)
                  for (const x of d.guests) if (x.groupId === g.id) x.groupId = null
                  d.exceptions = d.exceptions.filter((e) => !(e.a.t === 'group' && e.a.id === g.id) && !(e.b.t === 'group' && e.b.id === g.id))
                  d.reservations = d.reservations.filter((r) => !(r.who.t === 'group' && r.who.id === g.id))
                })}>✕</button>
              </div>
            </li>
          ))}
        </ul>
        <div className="row">
          <input placeholder="New group…" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
          <button className="btn primary" onClick={add}>Add</button>
        </div>
      </Section>

      <Section title="Exceptions" aside={<span className="muted small">{total} of {possible} pairs know each other</span>}>
        <p className="hint">Break the default between two people, a person and a group, or two groups. More specific exceptions win: group–group, then person–group, then person–person.</p>
        <ul className="list tight">
          {doc.exceptions.map((e) => (
            <li key={e.id}>
              <div className="exc">
                <RefSelect doc={doc} value={e.a} onChange={(r) => update((d) => { d.exceptions.find((x) => x.id === e.id)!.a = r })} />
                <select className={e.knows ? 'good' : 'bad'} value={e.knows ? '1' : '0'} onChange={(ev) => update((d) => { d.exceptions.find((x) => x.id === e.id)!.knows = ev.target.value === '1' })}>
                  <option value="1">know</option>
                  <option value="0">don't know</option>
                </select>
                <RefSelect doc={doc} value={e.b} onChange={(r) => update((d) => { d.exceptions.find((x) => x.id === e.id)!.b = r })} />
                <button className="icon" onClick={() => update((d) => { d.exceptions = d.exceptions.filter((x) => x.id !== e.id) })}>✕</button>
              </div>
            </li>
          ))}
        </ul>
        <button className="btn" disabled={doc.groups.length < 1} onClick={() => update((d) => d.exceptions.push({ id: uid(), a: { t: 'group', id: d.groups[0].id }, b: { t: 'group', id: d.groups[Math.min(1, d.groups.length - 1)].id }, knows: true }))}>+ Add exception</button>
      </Section>
    </div>
  )
}
