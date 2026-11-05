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

function oklabToHex(L: number, a: number, b: number): string {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b

  const l = l_ * l_ * l_
  const m = m_ * m_ * m_
  const s = s_ * s_ * s_

  const rLin = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
  const gLin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
  const bLin = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s

  const toGamma = (c: number) => {
    const clamped = Math.max(0, Math.min(1, c))
    return clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055
  }

  const r = Math.round(toGamma(rLin) * 255)
  const g = Math.round(toGamma(gLin) * 255)
  const bVal = Math.round(toGamma(bLin) * 255)

  return '#' + [r, g, bVal].map((x) => x.toString(16).padStart(2, '0')).join('')
}

const OKLAB_BLUE = [0.62, -0.04, -0.16] as const
const OKLAB_GREEN = [0.68, -0.14, 0.10] as const
const OKLAB_RED = [0.62, 0.18, 0.08] as const

/**
 * Continuous, perceptually uniform diverging color scale in Oklab space:
 * - Blue: too few known people (deficit vs target)
 * - Green: good fit (matches target)
 * - Red: too many known people (surplus vs target)
 */
export function fitColor(fraction: number | null | undefined, target = 0.5): string {
  if (fraction === null || fraction === undefined || Number.isNaN(fraction)) return '#9aa0a6'
  const diff = fraction - target
  const u = diff < 0
    ? Math.max(-1, diff / Math.max(target, 0.01))
    : Math.min(1, diff / Math.max(1 - target, 0.01))

  let L: number, a: number, b: number
  if (u < 0) {
    const t = u + 1
    L = (1 - t) * OKLAB_BLUE[0] + t * OKLAB_GREEN[0]
    a = (1 - t) * OKLAB_BLUE[1] + t * OKLAB_GREEN[1]
    b = (1 - t) * OKLAB_BLUE[2] + t * OKLAB_GREEN[2]
  } else {
    const t = u
    L = (1 - t) * OKLAB_GREEN[0] + t * OKLAB_RED[0]
    a = (1 - t) * OKLAB_GREEN[1] + t * OKLAB_RED[1]
    b = (1 - t) * OKLAB_GREEN[2] + t * OKLAB_RED[2]
  }

  return oklabToHex(L, a, b)
}

export function labelColor(doc: Doc, g: Guest, labelId: Id, cats: Map<string, string>, range: [number, number]): string {
  const v = g.labels[labelId]
  if (v === undefined || v === '') return '#c4c7cc'
  const def = doc.labels.find((l) => l.id === labelId)
  if (def?.kind === 'number') return numberColor(Number(v), range[0], range[1])
  return cats.get(String(v)) ?? '#9aa0a6'
}
