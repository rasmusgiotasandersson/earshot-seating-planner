import { useEffect } from 'react'
import { EventView } from './wizard/EventView'
import { Home } from './Home'
import { useStore } from './model/store'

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
        if (s.selTable) {
          const id = s.selTable
          s.update((d) => { d.tables = d.tables.filter((t) => t.id !== id); d.reservations = d.reservations.filter((r) => !(r.where.t === 'table' && r.where.id === id)) })
          s.set({ selTable: null })
        } else if (s.selDecor) {
          const id = s.selDecor
          s.update((d) => { d.decor = d.decor.filter((t) => t.id !== id) })
          s.set({ selDecor: null })
        }
      } else if (!mod && step === 'floor' && e.key.toLowerCase() === 'r') {
        const d = e.shiftKey ? -15 : 15
        if (s.selTable) s.update((doc) => { const t = doc.tables.find((x) => x.id === s.selTable); if (t) t.rot = (t.rot + d + 360) % 360 })
        else if (s.selDecor) s.update((doc) => { const t = doc.decor.find((x) => x.id === s.selDecor); if (t) t.rot = (t.rot + d + 360) % 360 })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return currentId ? <EventView /> : <Home />
}
