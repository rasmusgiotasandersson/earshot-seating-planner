import { useRef, useState } from 'react'
import { EXAMPLE_ID, useStore } from './model/store'

const when = (t: number) => (t ? new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '')

export function Home() {
  const events = useStore((s) => s.events)
  const docs = useStore((s) => s.docs)
  const { openEvent, createEvent, copyEvent, deleteEvent } = useStore.getState()
  const mine = events.filter((e) => !e.example).sort((a, b) => b.updated - a.updated)
  const example = events.find((e) => e.example)
  const fileInput = useRef<HTMLInputElement>(null)
  const [note, setNote] = useState('')
  const save = () => {
    const url = URL.createObjectURL(new Blob([useStore.getState().exportText()], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `earshot-events-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }
  const open = async (file: File | undefined) => {
    if (!file) return
    const r = useStore.getState().importText(await file.text())
    setNote('error' in r ? r.error : `Added ${r.added} ${r.added === 1 ? 'event' : 'events'} from the file.`)
    if (fileInput.current) fileInput.current.value = ''
  }

  return (
    <div className="home">
      <header className="top">
        <div className="brand"><span className="logo">◐</span> Table Seating</div>
      </header>
      <div className="home-body">
        <div className="home-head">
          <div>
            <h1>Your events</h1>
            <p className="muted">Seating plans for weddings, birthdays, dinners and more.</p>
          </div>
          <button className="btn primary big" onClick={createEvent}>＋ New event</button>
        </div>
        <div className="cards">
          {mine.map((e) => {
            const d = docs[e.id]
            return (
              <div key={e.id} className="event-card" onClick={() => openEvent(e.id)}>
                <h3>{e.title || 'Untitled event'}</h3>
                <p>{d?.guests.length ?? 0} guests · {d?.tables.length ?? 0} tables</p>
                <p className="muted small">Edited {when(e.updated)}</p>
                <div className="row" onClick={(ev) => ev.stopPropagation()}>
                  <button className="link" onClick={() => copyEvent(e.id)}>Duplicate</button>
                  <button className="link danger-link" onClick={() => { if (confirm(`Delete "${e.title}"? This cannot be undone.`)) deleteEvent(e.id) }}>Delete</button>
                </div>
              </div>
            )
          })}
          {example && (
            <div className="event-card example" onClick={() => openEvent(EXAMPLE_ID)}>
              <span className="badge">Read-only</span>
              <h3>{example.title}</h3>
              <p>{docs[EXAMPLE_ID]?.guests.length} guests across {docs[EXAMPLE_ID]?.groups.length} franchises and universes.</p>
              <p className="muted small">Look around, or make a copy to edit it.</p>
              <div className="row" onClick={(ev) => ev.stopPropagation()}>
                <button className="link" onClick={() => copyEvent(EXAMPLE_ID)}>Make a copy</button>
              </div>
            </div>
          )}
        </div>
        <div className="file-row muted small">
          <p>Your events are kept in this browser on this computer. Save them to a file to keep a copy or move them to another computer.</p>
          <div className="row">
            <button className="link" onClick={save} disabled={!mine.length}>Save all events to a file</button>
            <button className="link" onClick={() => fileInput.current?.click()}>Open events from a file</button>
            <a className="link" href="guide.html" target="_blank" rel="noreferrer">Guide</a>
          </div>
          <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={(e) => open(e.target.files?.[0])} />
          {note && <p role="status">{note}</p>}
        </div>
      </div>
    </div>
  )
}
