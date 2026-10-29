import { create } from 'zustand'
import { makeDemo } from './demo'
import type { Doc, Id } from './types'
import type { Report } from '../engine/client'

export type Tab = 'guests' | 'groups' | 'labels' | 'room' | 'seating'

export const uid = () => Math.random().toString(36).slice(2, 9)

const KEY = 'table-seating-doc-v1'

function load(): Doc {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as Doc
  } catch {
    /* fall through to demo */
  }
  return makeDemo()
}

interface Run {
  running: boolean
  progress: number
  temperature: number
  acceptance: number
  history: number[]
  error: string | null
}

interface Store {
  doc: Doc
  past: Doc[]
  future: Doc[]
  tab: Tab
  selTable: Id | null
  selDecor: Id | null
  selGuest: Id | null
  hoverSeat: Id | null
  showEarshot: boolean
  showSatisfaction: boolean
  report: Report | null
  run: Run
  update: (fn: (d: Doc) => void, coalesce?: string) => void
  setDoc: (d: Doc) => void
  undo: () => void
  redo: () => void
  set: (p: Partial<Store>) => void
}

let lastKey = ''
let lastAt = 0

export const useStore = create<Store>((set, get) => ({
  doc: load(),
  past: [],
  future: [],
  tab: 'seating',
  selTable: null,
  selDecor: null,
  selGuest: null,
  hoverSeat: null,
  showEarshot: true,
  showSatisfaction: true,
  report: null,
  run: { running: false, progress: 0, temperature: 0, acceptance: 0, history: [], error: null },
  update: (fn, coalesce) => {
    const { doc, past } = get()
    const next = structuredClone(doc)
    fn(next)
    const now = Date.now()
    const merge = coalesce !== undefined && coalesce === lastKey && now - lastAt < 900
    lastKey = coalesce ?? ''
    lastAt = now
    set({ doc: next, past: merge ? past : [...past.slice(-60), doc], future: [] })
  },
  setDoc: (d) => set({ doc: d, past: [...get().past.slice(-60), get().doc], future: [] }),
  undo: () => {
    const { past, doc, future } = get()
    if (!past.length) return
    set({ doc: past[past.length - 1], past: past.slice(0, -1), future: [doc, ...future] })
  },
  redo: () => {
    const { past, doc, future } = get()
    if (!future.length) return
    set({ doc: future[0], past: [...past, doc], future: future.slice(1) })
  },
  set: (p) => set(p),
}))

let timer: number | undefined
useStore.subscribe((s, prev) => {
  if (s.doc === prev.doc) return
  window.clearTimeout(timer)
  timer = window.setTimeout(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(s.doc))
    } catch {
      /* storage full or unavailable: the plan still works, it just won't persist */
    }
  }, 300)
})

export function resetDemo() {
  useStore.getState().setDoc(makeDemo())
}
