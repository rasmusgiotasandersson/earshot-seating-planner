import { compile } from './compile'
import { computeLayout } from './geometry'
import { ARRANGEMENT_VERSION, uid, useStore } from './store'
import type { Arrangement, Doc, Id, Layout } from './types'
import { evaluate, optimize } from '../engine/client'

let stopped = false
let handle: { stop: () => void } | null = null

/** 100 for a perfect plan, falling as the average miss per guest grows. */
export function scoreOf(energy: number, guests: number): number {
  return Math.round(100 * (1 - Math.min(1, Math.sqrt(Math.max(0, energy) / Math.max(1, guests)))))
}

function seatingOf(doc: Doc, layout: Layout, assignment: number[]): Record<Id, Id> {
  const seating: Record<Id, Id> = {}
  assignment.forEach((seat, i) => {
    if (seat >= 0) seating[doc.guests[i].id] = layout.seats[seat].id
  })
  return seating
}

function runOne(problem: string, seed: number, steps: number, onDraft: (a: number[]) => void) {
  return new Promise<{ assignment: number[]; energy: number; acceptance: number }>((resolve, reject) => {
    handle = optimize(
      { problem, start: null, seed, steps, t0: 0.3, t1: 0.004 },
      (p) => {
        onDraft(p.report.assignment)
        useStore.setState((s) => ({ run: { ...s.run, progress: p.progress } }))
        if (p.done) resolve({ assignment: p.report.assignment, energy: p.report.energy, acceptance: p.acceptance })
      },
      reject,
    )
  })
}

export async function generate() {
  const st = useStore.getState()
  if (st.run.running) return
  const doc = st.doc
  const layout = computeLayout(doc)
  const c = compile(doc, layout)
  if (c.error) {
    st.set({ run: { ...st.run, error: c.error } })
    return
  }
  const total = doc.settings.batch
  const steps = Math.max(60_000, Math.min(400_000, doc.guests.length * 3000))
  stopped = false
  st.set({ run: { running: true, index: 0, total, progress: 0, error: null }, viewId: null })
  const plan = { tables: doc.tables, compounds: doc.compounds, decor: doc.decor, removedSeats: doc.removedSeats, addedSeats: doc.addedSeats, turned: doc.turned, w: doc.room.w, h: doc.room.h }
  let best: Arrangement | null = null
  try {
    for (let k = 0; k < total && !stopped; k++) {
      useStore.setState((s) => ({ run: { ...s.run, index: k, progress: 0 } }))
      const t0 = performance.now()
      const r = await runOne(c.json, Math.floor(Math.random() * 1e9), steps, (a) =>
        useStore.setState({ draft: { seating: seatingOf(doc, layout, a) } }),
      )
      const arr: Arrangement = {
        id: uid(), version: ARRANGEMENT_VERSION, seating: seatingOf(doc, layout, r.assignment), energy: r.energy, score: scoreOf(r.energy, doc.guests.length),
        at: Date.now(), topo: layout.topo, plan: structuredClone(plan),
      }
      // developer log: the cost curve is not for end users
      console.debug('[seating]', { run: k + 1, steps, energy: r.energy, score: arr.score, acceptance: r.acceptance, ms: Math.round(performance.now() - t0) })
      if (!best || arr.score > best.score) best = arr
      useStore.getState().updateResult((d) => {
        d.arrangements.push(arr)
        if (!d.currentId) d.currentId = arr.id
      })
    }
  } catch (e) {
    useStore.setState((s) => ({ run: { ...s.run, error: String(e) } }))
  }
  useStore.setState((s) => ({ draft: null, viewId: best?.id ?? null, run: { ...s.run, running: false, progress: 1 } }))
}

export function stopGenerate() {
  stopped = true
  handle?.stop()
}

/** Re-score an arrangement after hand edits. */
export async function rescore(id: Id) {
  const { doc } = useStore.getState()
  const arr = doc.arrangements.find((a) => a.id === id)
  if (!arr) return
  const layout = computeLayout(doc)
  if (layout.topo !== arr.topo) return
  const c = compile(doc, layout)
  if (c.error) return
  const assignment = doc.guests.map((g) => layout.seatIndex.get(arr.seating[g.id] ?? '') ?? -1)
  const r = await evaluate(c.json, assignment)
  useStore.getState().updateResult((d) => {
    const a = d.arrangements.find((x) => x.id === id)
    if (a) {
      a.energy = r.energy
      a.score = scoreOf(r.energy, d.guests.length)
    }
  })
}
