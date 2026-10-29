import { useEffect } from 'react'
import { GroupsPanel } from './panels/GroupsPanel'
import { GuestsPanel } from './panels/GuestsPanel'
import { LabelsPanel } from './panels/LabelsPanel'
import { RoomPanel } from './panels/RoomPanel'
import { SeatingPanel } from './panels/SeatingPanel'
import { PlanCanvas } from './plan/PlanCanvas'
import { resetDemo, useStore, type Tab } from './model/store'

const TABS: { id: Tab; label: string }[] = [
  { id: 'guests', label: 'Guests' },
  { id: 'groups', label: 'Groups' },
  { id: 'labels', label: 'Labels' },
  { id: 'room', label: 'Room' },
  { id: 'seating', label: 'Seating' },
]

export default function App() {
  const tab = useStore((s) => s.tab)
  const set = useStore((s) => s.set)
  const undo = useStore((s) => s.undo)
  const redo = useStore((s) => s.redo)
  const canUndo = useStore((s) => s.past.length > 0)
  const canRedo = useStore((s) => s.future.length > 0)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return
      const mod = e.metaKey || e.ctrlKey
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        e.shiftKey ? redo() : undo()
      } else if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault()
        redo()
      } else if (!mod && (e.key === 'Delete' || e.key === 'Backspace')) {
        const s = useStore.getState()
        if (s.tab !== 'room') return
        if (s.selTable) {
          const id = s.selTable
          s.update((d) => { d.tables = d.tables.filter((t) => t.id !== id); d.reservations = d.reservations.filter((r) => !(r.where.t === 'table' && r.where.id === id)) })
          set({ selTable: null })
        } else if (s.selDecor) {
          const id = s.selDecor
          s.update((d) => { d.decor = d.decor.filter((t) => t.id !== id) })
          set({ selDecor: null })
        }
      } else if (!mod && e.key.toLowerCase() === 'r') {
        const s = useStore.getState()
        const step = e.shiftKey ? -15 : 15
        if (s.tab === 'room' && s.selTable) s.update((d) => { const t = d.tables.find((x) => x.id === s.selTable); if (t) t.rot = (t.rot + step + 360) % 360 })
        else if (s.tab === 'room' && s.selDecor) s.update((d) => { const t = d.decor.find((x) => x.id === s.selDecor); if (t) t.rot = (t.rot + step + 360) % 360 })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undo, redo, set])

  return (
    <div className="app">
      <header className="top">
        <div className="brand"><span className="logo">◐</span> Table Seating</div>
        <nav>
          {TABS.map((t) => (
            <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => set({ tab: t.id })}>{t.label}</button>
          ))}
        </nav>
        <div className="actions">
          <button disabled={!canUndo} onClick={undo} title="Undo (⌘Z)">↶</button>
          <button disabled={!canRedo} onClick={redo} title="Redo (⇧⌘Z)">↷</button>
          <button onClick={() => { if (confirm('Replace the current plan with the demo (Star Wars, Harry Potter, Disney, Lord of the Rings)?')) resetDemo() }}>Load demo</button>
        </div>
      </header>
      <main>
        <aside>
          {tab === 'guests' && <GuestsPanel />}
          {tab === 'groups' && <GroupsPanel />}
          {tab === 'labels' && <LabelsPanel />}
          {tab === 'room' && <RoomPanel />}
          {tab === 'seating' && <SeatingPanel />}
        </aside>
        <PlanCanvas />
      </main>
    </div>
  )
}
