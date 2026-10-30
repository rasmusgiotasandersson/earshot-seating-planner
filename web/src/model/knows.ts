import type { Doc, Guest, Ref, Who } from './types'

export function matchWho(g: Guest, who: Who): boolean {
  switch (who.t) {
    case 'guest':
      return g.id === who.id
    case 'group':
      return g.groupId === who.id
    case 'label': {
      const v = g.labels[who.labelId]
      return v !== undefined && v !== '' && String(v) === String(who.value)
    }
    case 'range': {
      const v = Number(g.labels[who.labelId])
      if (g.labels[who.labelId] === undefined || g.labels[who.labelId] === '' || Number.isNaN(v)) return false
      return (who.lo === null || v >= who.lo) && (who.hi === null || v <= who.hi)
    }
  }
}

function matchesRef(g: Guest, r: Ref): boolean {
  return r.t === 'guest' ? g.id === r.id : g.groupId === r.id
}

/**
 * Who knows whom. Start from "same group knows each other" (a group marked 'everyone' knows all guests); apply exceptions from least to most
 * specific (group-group, person-group, person-person), list order breaking ties; couples always know
 * each other. Returns knows[i][j] indexed like doc.guests.
 */
export function resolveKnows(doc: Doc): boolean[][] {
  const gs = doc.guests
  const n = gs.length
  const k: boolean[][] = Array.from({ length: n }, () => new Array(n).fill(false))
  const strangers = new Set(doc.groups.filter((g) => g.intra === 'strangers').map((g) => g.id))
  const everyone = new Set(doc.groups.filter((g) => g.intra === 'everyone').map((g) => g.id))
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++)
      k[i][j] =
        i !== j &&
        ((gs[i].groupId !== null && gs[i].groupId === gs[j].groupId && !strangers.has(gs[i].groupId!)) ||
          (gs[i].groupId !== null && everyone.has(gs[i].groupId!)) ||
          (gs[j].groupId !== null && everyone.has(gs[j].groupId!)))
  const spec = (e: { a: Ref; b: Ref }) => (e.a.t === 'guest' ? 1 : 0) + (e.b.t === 'guest' ? 1 : 0)
  const ordered = doc.exceptions.map((e, i) => ({ e, i })).sort((x, y) => spec(x.e) - spec(y.e) || x.i - y.i)
  for (const { e } of ordered) {
    const as: number[] = []
    const bs: number[] = []
    for (let i = 0; i < n; i++) {
      if (matchesRef(gs[i], e.a)) as.push(i)
      if (matchesRef(gs[i], e.b)) bs.push(i)
    }
    for (const i of as) for (const j of bs) if (i !== j) k[i][j] = k[j][i] = e.knows
  }
  const idx = new Map(gs.map((g, i) => [g.id, i]))
  for (const g of gs) {
    if (!g.partnerId) continue
    const i = idx.get(g.id)!
    const j = idx.get(g.partnerId)
    if (j !== undefined) k[i][j] = k[j][i] = true
  }
  for (const g of gs)
    for (const p of g.parents ?? []) {
      const i = idx.get(g.id)!
      const j = idx.get(p.id)
      if (j !== undefined) k[i][j] = k[j][i] = true
    }
  return k
}
