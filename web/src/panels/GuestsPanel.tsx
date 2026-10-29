import { useMemo, useState } from 'react'
import { initials, textOn } from '../model/names'
import { PALETTE, Section, removeGuest, setPartner } from './ui'
import { uid, useStore } from '../model/store'
import type { Id } from '../model/types'

export function GuestsPanel() {
  const doc = useStore((s) => s.doc)
  const update = useStore((s) => s.update)
  const selGuest = useStore((s) => s.selGuest)
  const set = useStore((s) => s.set)
  const [q, setQ] = useState('')
  const [name, setName] = useState('')
  const [group, setGroup] = useState<Id | ''>('')
  const [bulk, setBulk] = useState(false)
  const [bulkText, setBulkText] = useState('')
  const [open, setOpen] = useState<Id | null>(null)

  const color = useMemo(() => new Map(doc.groups.map((g) => [g.id, g.color])), [doc.groups])
  const shown = doc.guests.filter((g) => g.name.toLowerCase().includes(q.toLowerCase()))

  const add = () => {
    const n = name.trim()
    if (!n) return
    update((d) => d.guests.push({ id: uid(), name: n, groupId: group || null, labels: {}, partnerId: null }))
    setName('')
  }

  const addBulk = () => {
    update((d) => {
      for (const line of bulkText.split('\n')) {
        const [n, gname] = line.split(',').map((x) => x.trim())
        if (!n) continue
        let gid: Id | null = group || null
        if (gname) {
          let g = d.groups.find((x) => x.name.toLowerCase() === gname.toLowerCase())
          if (!g) {
            g = { id: uid(), name: gname, color: PALETTE[d.groups.length % PALETTE.length] }
            d.groups.push(g)
          }
          gid = g.id
        }
        d.guests.push({ id: uid(), name: n, groupId: gid, labels: {}, partnerId: null })
      }
    })
    setBulkText('')
    setBulk(false)
  }

  return (
    <div className="panel">
      <Section title={`Guests (${doc.guests.length})`} aside={<button className="link" onClick={() => setBulk(!bulk)}>{bulk ? 'Single' : 'Paste list'}</button>}>
        {bulk ? (
          <div className="stack">
            <textarea rows={6} placeholder={'One guest per line.\n"Name, Group" creates the group if needed.'} value={bulkText} onChange={(e) => setBulkText(e.target.value)} />
            <button className="btn primary" onClick={addBulk}>Add guests</button>
          </div>
        ) : (
          <div className="row">
            <input placeholder="Add a guest…" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
            <select value={group} onChange={(e) => setGroup(e.target.value)} title="Group">
              <option value="">No group</option>
              {doc.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
            <button className="btn primary" onClick={add}>Add</button>
          </div>
        )}
        <input className="search" placeholder="Search guests" value={q} onChange={(e) => setQ(e.target.value)} />
      </Section>
      <ul className="list">
        {shown.map((g) => {
          const c = (g.groupId && color.get(g.groupId)) || '#9aa0a6'
          const isOpen = open === g.id
          return (
            <li key={g.id} className={selGuest === g.id ? 'sel' : ''}>
              <div className="item" onClick={() => { setOpen(isOpen ? null : g.id); set({ selGuest: g.id }) }}>
                <span className="avatar" style={{ background: c, color: textOn(c) }}>{initials(g.name)}</span>
                <span className="grow">{g.name}</span>
                {g.partnerId && <span title="Couple">❤</span>}
                <span className="muted small">{doc.groups.find((x) => x.id === g.groupId)?.name ?? '—'}</span>
              </div>
              {isOpen && (
                <div className="detail" onClick={(e) => e.stopPropagation()}>
                  <label className="field"><span>Name</span><input value={g.name} onChange={(e) => update((d) => { d.guests.find((x) => x.id === g.id)!.name = e.target.value }, 'name-' + g.id)} /></label>
                  <label className="field"><span>Group</span>
                    <select value={g.groupId ?? ''} onChange={(e) => update((d) => { d.guests.find((x) => x.id === g.id)!.groupId = e.target.value || null })}>
                      <option value="">No group</option>
                      {doc.groups.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                    </select>
                  </label>
                  <label className="field"><span>Partner</span>
                    <select value={g.partnerId ?? ''} onChange={(e) => update((d) => setPartner(d, g.id, e.target.value || null))}>
                      <option value="">Not part of a couple</option>
                      {doc.guests.filter((x) => x.id !== g.id && (!x.partnerId || x.partnerId === g.id)).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                    </select>
                  </label>
                  {doc.labels.map((l) => (
                    <label className="field" key={l.id}><span>{l.name}</span>
                      {l.kind === 'number' ? (
                        <input type="number" value={(g.labels[l.id] as number | undefined) ?? ''} onChange={(e) => update((d) => {
                          const x = d.guests.find((y) => y.id === g.id)!
                          if (e.target.value === '') delete x.labels[l.id]; else x.labels[l.id] = parseFloat(e.target.value)
                        }, 'lab-' + g.id + l.id)} />
                      ) : (
                        <>
                          <input list={'dl-' + l.id} value={String(g.labels[l.id] ?? '')} onChange={(e) => update((d) => {
                            const x = d.guests.find((y) => y.id === g.id)!
                            if (e.target.value === '') delete x.labels[l.id]; else x.labels[l.id] = e.target.value
                          }, 'lab-' + g.id + l.id)} />
                          <datalist id={'dl-' + l.id}>
                            {[...new Set(doc.guests.map((x) => x.labels[l.id]).filter((v) => v !== undefined && v !== ''))].map((v) => <option key={String(v)} value={String(v)} />)}
                          </datalist>
                        </>
                      )}
                    </label>
                  ))}
                  <label className="field"><span>Should know (% of neighbours)</span>
                    <div className="row">
                      <input type="range" min={0} max={100} step={5} value={Math.round((g.target ?? doc.settings.target) * 100)} onChange={(e) => update((d) => { d.guests.find((x) => x.id === g.id)!.target = parseInt(e.target.value) / 100 }, 'tg-' + g.id)} />
                      <span className="small">{g.target == null ? 'default' : Math.round(g.target * 100) + '%'}</span>
                      {g.target != null && <button className="link" onClick={() => update((d) => { d.guests.find((x) => x.id === g.id)!.target = null })}>reset</button>}
                    </div>
                  </label>
                  <button className="btn danger" onClick={() => { update((d) => removeGuest(d, g.id)); setOpen(null) }}>Remove guest</button>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
