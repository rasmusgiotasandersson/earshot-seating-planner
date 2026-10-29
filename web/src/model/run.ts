import { compile } from './compile'
import { computeLayout } from './geometry'
import { useStore } from './store'
import { optimize } from '../engine/client'

let handle: { stop: () => void } | null = null

export function startOptimize() {
  const st = useStore.getState()
  const doc = st.doc
  const layout = computeLayout(doc)
  const c = compile(doc, layout)
  if (c.error) {
    st.set({ run: { ...st.run, running: false, error: c.error } })
    return
  }
  // One undo step for the whole run.
  st.update(() => {})
  const start = doc.settings.refine && c.start.every((s) => s >= 0) ? c.start : null
  const seed = doc.settings.seed > 0 ? doc.settings.seed : Math.floor(Math.random() * 1e9)
  st.set({ run: { running: true, progress: 0, temperature: doc.settings.t0, acceptance: 0, history: [], error: null } })
  handle = optimize(
    { problem: c.json, start, seed, steps: doc.settings.steps, t0: doc.settings.t0, t1: doc.settings.t1 },
    (p) => {
      const s = useStore.getState()
      const seating: Record<string, string> = {}
      p.report.assignment.forEach((seat, i) => {
        if (seat >= 0) seating[doc.guests[i].id] = layout.seats[seat].id
      })
      useStore.setState({
        // quiet update: the run is already one undo step
        doc: { ...s.doc, seating },
        run: {
          running: !p.done,
          progress: p.progress,
          temperature: p.temperature,
          acceptance: p.acceptance,
          history: [...s.run.history, p.best],
          error: null,
        },
      })
    },
    (message) => useStore.setState((s) => ({ run: { ...s.run, running: false, error: message } })),
  )
}

export function stopOptimize() {
  handle?.stop()
}
