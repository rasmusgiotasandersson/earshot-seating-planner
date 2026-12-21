import { create } from 'zustand'
import { makeDemo } from './demo'
import { computeLayout } from './geometry'
import { exportEvents, parseEvents } from './exchange'
import type { Doc, EventMeta, Id, Step } from './types'

export const uid = () => Math.random().toString(36).slice(2, 9)

const KEY = 'table-seating-v2'
// Bump when shipping a new app version so persisted results from the old optimizer are discarded.
export const ARRANGEMENT_VERSION = 3
export const EXAMPLE_ID = 'example'

export function blankDoc(): Doc {
  const d = makeDemo()
  return {
    ...d,
    cap: null, guests: [], groups: [{ id: uid(), name: 'Hosts', color: '#e0a526', intra: 'everyone' }], labels: [], exceptions: [], rules: [], reservations: [],
    tables: [], compounds: [], decor: [], removedSeats: [], addedSeats: [], turned: {}, arrangements: [], currentId: null,
    room: { ...d.room, w: 18, h: 12 },
  }
}

interface Saved {
  events: EventMeta[]
  docs: Record<Id, Doc>
  currentId: Id | null
  arrangementVersion?: number
}

function exampleMeta(updated = 0): EventMeta {
  return { id: EXAMPLE_ID, title: 'Example', example: true, updated, step: 'seating' }
}

function load(): Saved {
  let saved: Saved | null = null
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) saved = JSON.parse(raw) as Saved
  } catch {
    /* start fresh */
  }
  const events = (saved?.events ?? []).filter((e) => e.id !== EXAMPLE_ID)
  const docs = { ...(saved?.docs ?? {}) }
  for (const k of Object.keys(docs)) {
    const doc = docs[k]
    const arrangements = (doc.arrangements ?? []).filter((a) => a.version === ARRANGEMENT_VERSION)
    docs[k] = {
      ...doc,
      compounds: doc.compounds ?? [], addedSeats: doc.addedSeats ?? [], turned: doc.turned ?? {},
      arrangements,
      currentId: arrangements.some((a) => a.id === doc.currentId) ? doc.currentId : null,
    }
  }
  if (saved?.arrangementVersion !== ARRANGEMENT_VERSION) {
    for (const doc of Object.values(docs)) {
      doc.arrangements = []
      doc.currentId = null
    }
  }
  // The example always shows the current demo data; only generated arrangements are kept.
  const old = docs[EXAMPLE_ID]
  const demo = makeDemo()
  const topo = computeLayout(demo).topo
  const kept = (old?.arrangements ?? []).filter((a) => a.topo === topo)
  docs[EXAMPLE_ID] = { ...demo, arrangements: kept, currentId: kept.some((a) => a.id === old?.currentId) ? old!.currentId : null }
  const loaded = { events: [exampleMeta(), ...events], docs, currentId: null }
  if (saved?.arrangementVersion !== ARRANGEMENT_VERSION) {
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...loaded, arrangementVersion: ARRANGEMENT_VERSION } satisfies Saved))
    } catch {
      /* storage unavailable: stale results are still ignored in memory */
    }
  }
  return loaded
}

export interface Draft {
  seating: Record<Id, Id>
}

export type ColorBy = 'group' | 'fit' | Id

interface Store {
  events: EventMeta[]
  docs: Record<Id, Doc>
  currentId: Id | null
  doc: Doc
  past: Doc[]
  future: Doc[]
  /** Selected tables on the floor plan; clicking a table of a compound selects all of it. */
  selTables: Id[]
  selDecor: Id | null
  hoverSeat: Id | null
  viewId: Id | null
  draft: Draft | null
  colorBy: ColorBy
  highlight: { labelId: Id; value: string } | null
  showCouples: boolean
  showFamilies: boolean
  showEarshot: boolean
  /** Advanced: draw every free chair spot, not only the one under the pointer. */
  showSpare: boolean
  rank: 'score' | 'time'
  run: { running: boolean; index: number; total: number; progress: number; error: string | null }

  update: (fn: (d: Doc) => void, coalesce?: string) => void
  /** Allowed even on the read-only example: generated results are not edits. */
  updateResult: (fn: (d: Doc) => void) => void
  undo: () => void
  redo: () => void
  openEvent: (id: Id) => void
  goHome: () => void
  createEvent: () => void
  copyEvent: (id: Id) => void
  /** The saved events as file text. */
  exportText: () => string
  /** Add the events in a file's text; returns how many were added, or an error message. */
  importText: (text: string) => { added: number } | { error: string }
  deleteEvent: (id: Id) => void
  setTitle: (title: string) => void
  setStep: (step: Step) => void
  set: (p: Partial<Store>) => void
}

const initial = load()
let lastKey = ''
let lastAt = 0

const emptyRun = { running: false, index: 0, total: 0, progress: 0, error: null }

export const useStore = create<Store>((set, get) => {
  const commit = (doc: Doc, extra: Partial<Store> = {}) => {
    const { currentId, docs, events } = get()
    set({
      doc,
      docs: currentId ? { ...docs, [currentId]: doc } : docs,
      events: events.map((e) => (e.id === currentId ? { ...e, updated: Date.now() } : e)),
      ...extra,
    })
  }
  const isExample = () => get().currentId === EXAMPLE_ID

  return {
    events: initial.events,
    docs: initial.docs,
    currentId: null,
    doc: blankDoc(),
    past: [],
    future: [],
    selTables: [],
    selDecor: null,
    hoverSeat: null,
    viewId: null,
    draft: null,
    colorBy: 'group',
    highlight: null,
    showCouples: false,
    showFamilies: false,
    showEarshot: false,
    showSpare: false,
    rank: 'score',
    run: emptyRun,

    update: (fn, coalesce) => {
      if (isExample() || !get().currentId) return
      const { doc, past } = get()
      const next = structuredClone(doc)
      fn(next)
      const now = Date.now()
      const merge = coalesce !== undefined && coalesce === lastKey && now - lastAt < 900
      lastKey = coalesce ?? ''
      lastAt = now
      commit(next, { past: merge ? past : [...past.slice(-60), doc], future: [] })
    },
    updateResult: (fn) => {
      if (!get().currentId) return
      const next = structuredClone(get().doc)
      fn(next)
      commit(next)
    },
    undo: () => {
      const { past, doc, future } = get()
      if (!past.length || isExample()) return
      commit(past[past.length - 1], { past: past.slice(0, -1), future: [doc, ...future] })
    },
    redo: () => {
      const { past, doc, future } = get()
      if (!future.length || isExample()) return
      commit(future[0], { past: [...past, doc], future: future.slice(1) })
    },
    openEvent: (id) => {
      const stored = get().docs[id]
      if (!stored) return
      const arrangements = stored.arrangements.filter((a) => a.version === ARRANGEMENT_VERSION)
      const doc = arrangements.length === stored.arrangements.length ? stored : {
        ...stored,
        arrangements,
        currentId: arrangements.some((a) => a.id === stored.currentId) ? stored.currentId : null,
      }
      set({
        currentId: id, doc, docs: doc === stored ? get().docs : { ...get().docs, [id]: doc },
        past: [], future: [], selTables: [], selDecor: null, viewId: null, draft: null,
        run: emptyRun, highlight: null, colorBy: 'group',
      })
    },
    goHome: () => set({ currentId: null }),
    createEvent: () => {
      const id = uid()
      const doc = blankDoc()
      set((s) => ({
        events: [...s.events, { id, title: 'Untitled event', updated: Date.now(), step: 'event' }],
        docs: { ...s.docs, [id]: doc },
      }))
      get().openEvent(id)
    },
    copyEvent: (id) => {
      const src = get().docs[id]
      const meta = get().events.find((e) => e.id === id)
      if (!src || !meta) return
      const nid = uid()
      const title = meta.example ? 'My copy of the example' : meta.title + ' (copy)'
      set((s) => ({
        events: [...s.events, { id: nid, title, updated: Date.now(), step: meta.example ? 'guests' : meta.step }],
        docs: { ...s.docs, [nid]: structuredClone(src) },
      }))
      get().openEvent(nid)
    },
    exportText: () => exportEvents(get().events, get().docs),
    importText: (text) => {
      const parsed = parseEvents(text)
      if ('error' in parsed) return parsed
      const metas: EventMeta[] = []
      const docs: Record<Id, Doc> = {}
      for (const e of parsed.events) {
        const id = uid()
        metas.push({ id, title: e.title, updated: Date.now(), step: e.step ?? 'guests' })
        docs[id] = { ...blankDoc(), ...e.doc }
      }
      set((s) => ({ events: [...s.events, ...metas], docs: { ...s.docs, ...docs } }))
      return { added: metas.length }
    },
    deleteEvent: (id) => {
      if (id === EXAMPLE_ID) return
      set((s) => {
        const docs = { ...s.docs }
        delete docs[id]
        return { events: s.events.filter((e) => e.id !== id), docs, currentId: s.currentId === id ? null : s.currentId }
      })
    },
    setTitle: (title) => {
      if (isExample()) return
      set((s) => ({ events: s.events.map((e) => (e.id === s.currentId ? { ...e, title } : e)) }))
    },
    setStep: (step) => set((s) => ({ events: s.events.map((e) => (e.id === s.currentId ? { ...e, step } : e)), selTables: [], selDecor: null })),
    set: (p) => set(p),
  }
})

let timer: number | undefined
useStore.subscribe((s, prev) => {
  if (s.docs === prev.docs && s.events === prev.events) return
  window.clearTimeout(timer)
  timer = window.setTimeout(() => {
    try {
      const { events, docs } = useStore.getState()
      localStorage.setItem(KEY, JSON.stringify({ events, docs, currentId: null, arrangementVersion: ARRANGEMENT_VERSION } satisfies Saved))
    } catch {
      /* storage full or unavailable: the plan still works, it just won't persist */
    }
  }, 300)
})

export function useReadOnly(): boolean {
  return useStore((s) => s.currentId === EXAMPLE_ID)
}

export function useStep(): Step {
  return useStore((s) => s.events.find((e) => e.id === s.currentId)?.step ?? 'event')
}
