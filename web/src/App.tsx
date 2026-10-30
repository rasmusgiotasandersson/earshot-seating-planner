import { useEffect } from 'react'
import { EventView } from './wizard/EventView'
import { Home } from './Home'
import { useStore } from './model/store'
import { deleteTables, rotateTables } from './model/units'

export default function App() {
  const currentId = useStore((s) => s.currentId)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return
      const s = useStore.getState()
      const step = s.events.find((x) => x.id === s.currentId)?.step
      const mod = e.metaKey || e.ctrlKey
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        e.shiftKey ? s.redo() : s.undo()
      } else if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault()
        s.redo()
      } else if (!mod && step === 'floor' && (e.key === 'Delete' || e.key === 'Backspace')) {
        if (s.selTables.length) {
          const ids = s.selTables
          s.update((d) => deleteTables(d, ids))
          s.set({ selTables: [] })
        } else if (s.selDecor) {
          const id = s.selDecor
          s.update((d) => { d.decor = d.decor.filter((t) => t.id !== id) })
          s.set({ selDecor: null })
        }
      } else if (!mod && step === 'floor' && e.key.toLowerCase() === 'r') {
        const d = e.shiftKey ? -15 : 15
        if (s.selTables.length) s.update((doc) => rotateTables(doc.tables.filter((t) => s.selTables.includes(t.id)), d))
        else if (s.selDecor) s.update((doc) => { const t = doc.decor.find((x) => x.id === s.selDecor); if (t && t.kind !== 'door' && t.kind !== 'window') t.rot = (t.rot + d + 360) % 360 })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return currentId ? <EventView /> : <Home />
}
