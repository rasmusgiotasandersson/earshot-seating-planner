import type { Guest } from './types'

const TITLES = new Set(['the', 'lord', 'darth', 'emperor', 'dr', 'dr.', 'mr', 'mr.', 'mrs', 'mrs.', 'ms', 'ms.', 'prof', 'professor', 'sir', 'lady', 'king', 'queen', 'prince', 'princess', 'captain', 'uncle', 'aunt', 'count', 'baron'])

export function shortName(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length > 1 && TITLES.has(parts[0].toLowerCase())) return parts[parts.length - 1]
  return parts[0] ?? ''
}

/** Short labels for the plan; duplicates get the next word's initial. */
export function shortNames(guests: Guest[]): Map<string, string> {
  const base = guests.map((g) => shortName(g.name))
  const count = new Map<string, number>()
  base.forEach((n) => count.set(n, (count.get(n) ?? 0) + 1))
  return new Map(
    guests.map((g, i) => {
      if ((count.get(base[i]) ?? 0) < 2) return [g.id, base[i]]
      const rest = g.name.trim().split(/\s+/).slice(1)
      return [g.id, rest.length ? `${base[i]} ${rest[rest.length - 1][0]}.` : base[i]]
    }),
  )
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter((p) => !TITLES.has(p.toLowerCase()))
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2)
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

/** Readable text colour on top of a fill. */
export function textOn(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex)
  if (!m) return '#fff'
  const n = parseInt(m[1], 16)
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
  return lum > 0.62 ? '#1d1d1f' : '#ffffff'
}
