import { useMemo, useState } from 'react'
import { initials, textOn } from '../model/names'
import { uid, useReadOnly, useStore } from '../model/store'
import type { Group, Guest, Id } from '../model/types'
import { Dialog, Field, PALETTE, RefSelect, removeGuest, setPartner } from '../panels/ui'
import { CapStatus, Page, StepNav } from './common'

type Tab = 'people' | 'relations' | 'labels'

const PRESETS: { name: string; kind: 'category' | 'number' }[] = [
  { name: 'Age', kind: 'number' },
  { name: 'Child', kind: 'category' },
  { name: 'Sex', kind: 'category' },
  { name: 'Diet', kind: 'category' },
  { name: 'Language', kind: 'category' },
]

export function StepGuests() {
  const doc = useStore((s) => s.doc)
  const update = useStore((s) => s.update)
  const setStep = useStore((s) => s.setStep)
  const readOnly = useReadOnly()
  const [tab, setTab] = useState<Tab>('people')
  const [open, setOpen] = useState<Id | null>(null)
  const [confirm, setConfirm] = useState(false)
  const n = doc.guests.length
  const over = doc.cap !== null && n > doc.cap

  return (
    <Page>
      <div className="page-head">
        <h1>Who's coming?</h1>
        <CapStatus count={n} cap={doc.cap} />
      </div>
      <div className="subtabs">
        {([['people', 'Groups & people'], ['relations', 'Who knows whom'], ['labels', 'Details']] as [Tab, string][]).map(([id, label]) => (
          <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>
      <fieldset disabled={readOnly} className="plain-fieldset">
        {tab === 'people' && <People onOpen={setOpen} />}
        {tab === 'relations' && <Relations onOpen={setOpen} />}
        {tab === 'labels' && <Labels />}
      </fieldset>
      {open && <PersonDialog id={open} onClose={() => setOpen(null)} />}
      {confirm && (
        <Dialog title="You have more guests than your limit" onClose={() => setConfirm(false)}>
          <p>You have {n} guests but the limit is {doc.cap}: that's {n - (doc.cap ?? 0)} too many.</p>
          <div className="row end">
            <button className="btn" onClick={() => setConfirm(false)}>Keep editing</button>
            <button className="btn primary" onClick={() => { update((d) => { d.cap = d.guests.length }); setConfirm(false); setStep('floor') }}>Raise the limit to {n}</button>
          </div>
        </Dialog>
      )}
      <StepNav nextLabel="The guest list is complete →" onNext={() => (over && !readOnly ? setConfirm(true) : setStep('floor'))} disabled={n === 0} />
    </Page>
  )
}

function People({ onOpen }: { onOpen: (id: Id) => void }) {
  const doc = useStore((s) => s.doc)
  const update = useStore((s) => s.update)
  const [name, setName] = useState('')
  const [intra, setIntra] = useState<Group['intra']>('know')

  const addGroup = () => {
    if (!name.trim()) return
    update((d) => d.groups.push({ id: uid(), name: name.trim(), color: PALETTE[d.groups.length % PALETTE.length], intra }))
    setName('')
  }

  return (
    <>
      <p className="hint">Add a group, such as a family or a team, then add the people who belong to it.</p>
      <div className="group-grid">
        {doc.groups.map((g) => (
          <GroupCard key={g.id} group={g} onOpen={onOpen} />
        ))}
        <div className="group-card new">
          <h3>New group</h3>
          <input placeholder="e.g. Bride's family" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addGroup()} />
          <label className="field"><span>People in this group</span>
            <select value={intra} onChange={(e) => setIntra(e.target.value as Group['intra'])}>
              <option value="know">all know each other</option>
              <option value="strangers">don't know each other</option>
              <option value="everyone">know everyone</option>
            </select>
          </label>
          <button className="btn primary" disabled={!name.trim()} onClick={addGroup}>Add group</button>
        </div>
      </div>
      {doc.guests.some((g) => !g.groupId) && (
        <div className="group-card">
          <h3>Without a group</h3>
          <div className="chips">
            {doc.guests.filter((g) => !g.groupId).map((g) => <button key={g.id} className="guestchip" onClick={() => onOpen(g.id)}>{g.name}</button>)}
          </div>
        </div>
      )}
    </>
  )
}

function GroupCard({ group, onOpen }: { group: Group; onOpen: (id: Id) => void }) {
  const doc = useStore((s) => s.doc)
  const update = useStore((s) => s.update)
  const [text, setText] = useState('')
  const members = doc.guests.filter((g) => g.groupId === group.id)
  const patch = (fn: (g: Group) => void, key?: string) => update((d) => { const x = d.groups.find((y) => y.id === group.id); if (x) fn(x) }, key)

  const add = () => {
    const names = text.split(/[\n,;]/).map((x) => x.trim()).filter(Boolean)
    if (!names.length) return
    update((d) => { for (const nm of names) d.guests.push({ id: uid(), name: nm, groupId: group.id, labels: {}, partnerId: null }) })
    setText('')
  }

  return (
    <div className="group-card">
      <div className="row">
        <input type="color" value={group.color} onChange={(e) => patch((x) => { x.color = e.target.value }, 'col' + group.id)} />
        <input className="grow plain strong" value={group.name} onChange={(e) => patch((x) => { x.name = e.target.value }, 'gn' + group.id)} />
        <span className="muted small">{members.length}</span>
        <button className="icon" title="Delete group and its people" onClick={() => {
          if (members.length && !window.confirm(`Delete "${group.name}" and its ${members.length} people?`)) return
          update((d) => {
            for (const m of members) removeGuest(d, m.id)
            d.groups = d.groups.filter((x) => x.id !== group.id)
            d.exceptions = d.exceptions.filter((e) => !(e.a.t === 'group' && e.a.id === group.id) && !(e.b.t === 'group' && e.b.id === group.id))
            d.reservations = d.reservations.filter((r) => !(r.who.t === 'group' && r.who.id === group.id))
          })
        }}>✕</button>
      </div>
      <select className="intra" value={group.intra} onChange={(e) => patch((x) => { x.intra = e.target.value as Group['intra'] })}>
        <option value="know">Everyone in this group knows each other</option>
        <option value="strangers">Nobody in this group knows each other</option>
        <option value="everyone">Everyone in this group knows every guest</option>
      </select>
      <div className="chips">
        {members.map((g) => {
          const label = [g.partnerId ? '❤' : '', (g.parents?.length ?? 0) > 0 ? '👶' : ''].join('')
          return (
            <span key={g.id} className="guestchip" onClick={() => onOpen(g.id)}>
              <i style={{ background: group.color, color: textOn(group.color) }}>{initials(g.name)}</i>{g.name} {label}
            </span>
          )
        })}
      </div>
      <input placeholder="Add people… (Enter, or paste a list)" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} onPaste={(e) => {
        const t = e.clipboardData.getData('text')
        if (/[\n,;]/.test(t)) { e.preventDefault(); setText((x) => x + t) }
      }} />
    </div>
  )
}

function PersonDialog({ id, onClose }: { id: Id; onClose: () => void }) {
  const doc = useStore((s) => s.doc)
  const update = useStore((s) => s.update)
  const readOnly = useReadOnly()
  const g = doc.guests.find((x) => x.id === id)
  if (!g) return null
  const patch = (fn: (x: Guest) => void, key?: string) => update((d) => { const x = d.guests.find((y) => y.id === id); if (x) fn(x) }, key)
  const parents = g.parents ?? []
  const others = doc.guests.filter((x) => x.id !== id)

  return (
    <Dialog title={g.name || 'Guest'} onClose={onClose}>
      <fieldset disabled={readOnly} className="plain-fieldset stack">
        <Field label="Name"><input value={g.name} onChange={(e) => patch((x) => { x.name = e.target.value }, 'nm' + id)} /></Field>
        <Field label="Group">
          <select value={g.groupId ?? ''} onChange={(e) => patch((x) => { x.groupId = e.target.value || null })}>
            <option value="">No group</option>
            {doc.groups.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </Field>
        <Field label="Partner" hint="Couples are always seated together.">
          <select value={g.partnerId ?? ''} onChange={(e) => update((d) => setPartner(d, id, e.target.value || null))}>
            <option value="">No partner</option>
            {doc.guests.filter((x) => x.id !== id && (!x.partnerId || x.partnerId === id)).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </Field>
        <div className="field">
          <span>Parents</span>
          {[0, 1].map((i) => {
            const p = parents[i]
            if (i === 1 && !parents[0]) return null
            return (
              <div className="row" key={i}>
                <select value={p?.id ?? ''} onChange={(e) => patch((x) => {
                  const list = [...(x.parents ?? [])]
                  if (!e.target.value) list.splice(i, 1)
                  else list[i] = { id: e.target.value, role: list[i]?.role ?? 'parent' }
                  x.parents = list
                })}>
                  <option value="">{i === 0 ? 'No parents in the guest list' : 'Add the other parent…'}</option>
                  {others.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </select>
                {p && (
                  <select className="narrow-select" value={p.role} onChange={(e) => patch((x) => { x.parents![i].role = e.target.value as 'mother' })}>
                    <option value="parent">parent</option>
                    <option value="mother">mother</option>
                    <option value="father">father</option>
                  </select>
                )}
              </div>
            )
          })}
        </div>
        {parents.length > 0 && (
          <div className="grid2">
            <Field label="Sits next to a parent" hint="Follows the age rule set under Seat rules.">
              <select value={g.family?.seat ?? 'auto'} onChange={(e) => patch((x) => { x.family = { seat: e.target.value as 'auto', with: x.family?.with ?? 'default' } })}>
                <option value="auto">According to the rule</option>
                <option value="always">Always, whatever their age</option>
                <option value="never">Never</option>
              </select>
            </Field>
            <Field label="Next to">
              <select value={g.family?.with ?? 'default'} onChange={(e) => patch((x) => { x.family = { seat: x.family?.seat ?? 'auto', with: e.target.value as 'either' } })}>
                <option value="default">According to the rule</option>
                <option value="either">Either parent</option>
                <option value="mother">The mother</option>
                <option value="father">The father</option>
              </select>
            </Field>
          </div>
        )}
        {doc.labels.map((l) => (
          <Field key={l.id} label={l.name}><LabelInput guest={g} labelId={l.id} /></Field>
        ))}
        <button className="btn danger" onClick={() => { update((d) => removeGuest(d, id)); onClose() }}>Remove {g.name}</button>
      </fieldset>
    </Dialog>
  )
}

function LabelInput({ guest, labelId }: { guest: Guest; labelId: Id }) {
  const doc = useStore((s) => s.doc)
  const update = useStore((s) => s.update)
  const def = doc.labels.find((l) => l.id === labelId)!
  const set = (val: string) => update((d) => {
    const x = d.guests.find((y) => y.id === guest.id)!
    if (val === '') delete x.labels[labelId]
    else x.labels[labelId] = def.kind === 'number' ? parseFloat(val) : val
  }, 'lab' + guest.id + labelId)
  const values = [...new Set(doc.guests.map((x) => x.labels[labelId]).filter((v) => v !== undefined && v !== ''))]
  return (
    <>
      <input type={def.kind === 'number' ? 'number' : 'text'} list={'dl-' + labelId} value={String(guest.labels[labelId] ?? '')} onChange={(e) => set(e.target.value)} />
      {def.kind === 'category' && <datalist id={'dl-' + labelId}>{values.map((v) => <option key={String(v)} value={String(v)} />)}</datalist>}
    </>
  )
}

function Relations({ onOpen }: { onOpen: (id: Id) => void }) {
  const doc = useStore((s) => s.doc)
  const update = useStore((s) => s.update)
  const couples = doc.guests.filter((g) => g.partnerId && g.id < g.partnerId)
  const kids = doc.guests.filter((g) => (g.parents?.length ?? 0) > 0)
  const nameOf = (id: Id) => doc.guests.find((g) => g.id === id)?.name ?? '?'

  return (
    <>
      <h2>Exceptions</h2>
      <p className="hint">By default people know each other within a group and nobody knows anyone outside it. Add an exception where that isn't true: between two people, a person and a group, or two groups. The most specific one wins.</p>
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

      <h2>Couples and families</h2>
      <p className="hint">Set these on a person: click a name under Groups & people. Couples are seated together; children can be seated next to a parent.</p>
      <ul className="plain-list">
        {couples.map((g) => <li key={g.id}><button className="link" onClick={() => onOpen(g.id)}>{g.name} ❤ {nameOf(g.partnerId!)}</button></li>)}
        {kids.map((g) => <li key={g.id}><button className="link" onClick={() => onOpen(g.id)}>{g.name} 👶 child of {g.parents!.map((p) => nameOf(p.id)).join(' and ')}</button></li>)}
        {!couples.length && !kids.length && <li className="muted">None yet.</li>}
      </ul>
    </>
  )
}

function Labels() {
  const doc = useStore((s) => s.doc)
  const update = useStore((s) => s.update)
  const have = new Set(doc.labels.map((l) => l.name.toLowerCase()))
  const byGroup = useMemo(() => {
    const m = new Map<string, Guest[]>()
    for (const g of doc.guests) m.set(g.groupId ?? '', [...(m.get(g.groupId ?? '') ?? []), g])
    return m
  }, [doc.guests])

  return (
    <>
      <p className="hint">Add details such as age or diet to your guests. They can be used to seat people together or apart, and to reserve tables, in later steps.</p>
      <div className="chips">
        {doc.labels.map((l) => (
          <span key={l.id} className="guestchip static">
            <input className="plain" value={l.name} onChange={(e) => update((d) => { d.labels.find((x) => x.id === l.id)!.name = e.target.value }, 'ln' + l.id)} />
            <select value={l.kind} onChange={(e) => update((d) => { d.labels.find((x) => x.id === l.id)!.kind = e.target.value as 'number' })}>
              <option value="category">text</option>
              <option value="number">number</option>
            </select>
            <button className="icon" onClick={() => update((d) => {
              d.labels = d.labels.filter((x) => x.id !== l.id)
              d.rules = d.rules.filter((r) => r.labelId !== l.id)
              d.reservations = d.reservations.filter((r) => !((r.who.t === 'label' || r.who.t === 'range') && r.who.labelId === l.id))
              for (const g of d.guests) delete g.labels[l.id]
            })}>✕</button>
          </span>
        ))}
        {PRESETS.filter((p) => !have.has(p.name.toLowerCase())).map((p) => (
          <button key={p.name} className="chip" onClick={() => update((d) => d.labels.push({ id: uid(), name: p.name, kind: p.kind }))}>+ {p.name}</button>
        ))}
        <button className="chip" onClick={() => update((d) => d.labels.push({ id: uid(), name: 'Label ' + (d.labels.length + 1), kind: 'category' }))}>+ Other</button>
      </div>
      {doc.labels.length > 0 && (
        <div className="table-wrap">
          <table className="grid">
            <thead><tr><th>Guest</th>{doc.labels.map((l) => <th key={l.id}>{l.name}</th>)}</tr></thead>
            <tbody>
              {doc.groups.map((gr) => (byGroup.get(gr.id) ?? []).map((g, i) => (
                <tr key={g.id}>
                  <td><i className="dot" style={{ background: gr.color }} />{g.name}{i === 0 && <span className="muted small"> · {gr.name}</span>}</td>
                  {doc.labels.map((l) => <td key={l.id}><LabelInput guest={g} labelId={l.id} /></td>)}
                </tr>
              )))}
              {(byGroup.get('') ?? []).map((g) => (
                <tr key={g.id}><td>{g.name}</td>{doc.labels.map((l) => <td key={l.id}><LabelInput guest={g} labelId={l.id} /></td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

