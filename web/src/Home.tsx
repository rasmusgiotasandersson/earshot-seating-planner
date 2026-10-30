import { EXAMPLE_ID, useStore } from './model/store'

const when = (t: number) => (t ? new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '')

export function Home() {
  const events = useStore((s) => s.events)
  const docs = useStore((s) => s.docs)
  const { openEvent, createEvent, copyEvent, deleteEvent } = useStore.getState()
  const mine = events.filter((e) => !e.example).sort((a, b) => b.updated - a.updated)
  const example = events.find((e) => e.example)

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
              <span className="badge">Example</span>
              <h3>{example.title.replace('Example: ', '')}</h3>
              <p>{docs[EXAMPLE_ID]?.guests.length} guests from Star Wars, Harry Potter, Disney and Lord of the Rings.</p>
              <p className="muted small">Read-only. Look around, or make a copy to change it.</p>
              <div className="row" onClick={(ev) => ev.stopPropagation()}>
                <button className="link" onClick={() => copyEvent(EXAMPLE_ID)}>Make a copy</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
