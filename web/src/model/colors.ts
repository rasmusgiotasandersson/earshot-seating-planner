import type { Doc, Guest, Id } from './types'

export const CATEGORY_COLORS = ['#2b6fd6', '#e4742f', '#2f8f5b', '#b3262f', '#8e5bd6', '#13a3a8', '#d6508e', '#7a9a1f', '#e0a526', '#6b7280']

/** value -> colour for a categorical label, in order of first appearance. */
export function categoryColors(doc: Doc, labelId: Id): Map<string, string> {
  const m = new Map<string, string>()
  for (const g of doc.guests) {
    const v = g.labels[labelId]
    if (v === undefined || v === '') continue
    const k = String(v)
    if (!m.has(k)) m.set(k, CATEGORY_COLORS[m.size % CATEGORY_COLORS.length])
  }
  return m
}

/** Light-to-dark ramp for numbers. */
export function numberColor(v: number, lo: number, hi: number): string {
  const t = hi > lo ? (v - lo) / (hi - lo) : 0.5
  return `hsl(${210 - 170 * t} 70% ${62 - 18 * t}%)`
}

export function numberRange(doc: Doc, labelId: Id): [number, number] {
  const xs = doc.guests.map((g) => Number(g.labels[labelId])).filter((x) => !Number.isNaN(x))
  return xs.length ? [Math.min(...xs), Math.max(...xs)] : [0, 1]
}

export function fitColor(dev: number | null): string {
  if (dev === null) return '#9aa0a6'
  return dev <= 0.15 ? '#3fae6a' : dev <= 0.3 ? '#e0a526' : '#d8504a'
}

export function labelColor(doc: Doc, g: Guest, labelId: Id, cats: Map<string, string>, range: [number, number]): string {
  const v = g.labels[labelId]
  if (v === undefined || v === '') return '#c4c7cc'
  const def = doc.labels.find((l) => l.id === labelId)
  if (def?.kind === 'number') return numberColor(Number(v), range[0], range[1])
  return cats.get(String(v)) ?? '#9aa0a6'
}
