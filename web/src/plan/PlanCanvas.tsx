import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { familyRequirements } from '../model/compile'
import { categoryColors, fitColor, labelColor, numberRange } from '../model/colors'
import { useKnows, useStats, useView } from '../model/derive'
import { nearestSeat, snapTable, snapToWall, tableDims, toWorld } from '../model/geometry'
import { initials, shortNames, textOn } from '../model/names'
import { rescore } from '../model/run'
import { useReadOnly, useStep, useStore } from '../model/store'
import type { Id } from '../model/types'
import { setSeatPresent, compoundOf, describeWho, isAdditive, isMac, seatLabel, tableIdsOf, unitIdOf, unitName, unitTables } from '../model/units'
import { PlanMenu, type MenuTarget } from './PlanMenu'
import { Floor, FloorDefs } from './Floor'
import { Chair, DecorShape, FurnitureDefs, PlaceSetting, TableBody } from './Furniture'

interface View { x: number; y: number; k: number }

function printView(w: number, h: number): View {
  const pad = 1.2
  const k = Math.min(1120 / (w + 2 * pad), 792 / (h + 2 * pad))
  return { k, x: (1120 - w * k) / 2, y: (792 - h * k) / 2 }
}

type Drag =
  | { kind: 'pan'; sx: number; sy: number; vx: number; vy: number }
  | { kind: 'tables'; ids: Id[]; primary: Id; px: number; py: number; start: Map<Id, { x: number; y: number }>; moved: boolean; narrow: Id[] | null }
  | { kind: 'rotateGroup'; ids: Id[]; cx: number; cy: number; start: Map<Id, { x: number; y: number; rot: number }> }
  | { kind: 'decor'; id: Id; ox: number; oy: number }
  | { kind: 'rotate'; id: Id; decor?: boolean }
  | { kind: 'guest'; gid: Id; sx: number; sy: number; active: boolean }

export function PlanCanvas() {
  const doc = useStore((s) => s.doc)
  const step = useStep()
  const readOnly = useReadOnly()
  const selTables = useStore((s) => s.selTables)
  const selDecor = useStore((s) => s.selDecor)
  const hoverSeat = useStore((s) => s.hoverSeat)
  const colorBy = useStore((s) => s.colorBy)
  const highlight = useStore((s) => s.highlight)
  const showCouples = useStore((s) => s.showCouples)
  const showFamilies = useStore((s) => s.showFamilies)
  const showEarshot = useStore((s) => s.showEarshot)
  const update = useStore((s) => s.update)
  const updateResult = useStore((s) => s.updateResult)
  const set = useStore((s) => s.set)

  const v = useView()
  const { layout, seating } = v
  const knows = useKnows()
  const stats = useStats(layout, seating, knows)
  const nameStyle = doc.room.nameStyle
  const names = useMemo(() => (nameStyle === 'full' ? new Map(doc.guests.map((g) => [g.id, g.name])) : shortNames(doc.guests)), [doc.guests, nameStyle])
  const guestById = useMemo(() => new Map(doc.guests.map((g) => [g.id, g])), [doc.guests])
  const gIndex = useMemo(() => new Map(doc.guests.map((g, i) => [g.id, i])), [doc.guests])
  const groupColor = useMemo(() => new Map(doc.groups.map((g) => [g.id, g.color])), [doc.groups])
  const family = useMemo(() => familyRequirements(doc), [doc])
  const cats = useMemo(() => (colorBy !== 'group' && colorBy !== 'fit' ? categoryColors(doc, colorBy) : new Map<string, string>()), [doc, colorBy])
  const range = useMemo(() => (colorBy !== 'group' && colorBy !== 'fit' ? numberRange(doc, colorBy) : ([0, 1] as [number, number])), [doc, colorBy])

  const floorMode = step === 'floor'
  const rulesMode = step === 'rules'
  const seatingMode = step === 'seating'
  const editing = floorMode && !readOnly
  const canSwap = seatingMode && !readOnly && !v.mismatch && !!v.arrangement

  const wrap = useRef<HTMLDivElement>(null)
  const svg = useRef<SVGSVGElement>(null)
  const [size, setSize] = useState({ w: 800, h: 600 })
  const [printFriendly, setPrintFriendly] = useState(false)
  const [printing, setPrinting] = useState(false)
  const restorePrintStyle = useRef(false)
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 40 })
  const viewRef = useRef(view)
  viewRef.current = view
  const drag = useRef<Drag | null>(null)
  const showSpare = useStore((s) => s.showSpare)
  const [ghost, setGhost] = useState<{ gid: Id; x: number; y: number } | null>(null)
  const [dropSeat, setDropSeat] = useState<Id | null>(null)
  const [menu, setMenu] = useState<{ x: number; y: number; target: MenuTarget } | null>(null)
  const touched = useRef(false)
  useEffect(() => setMenu(null), [step])

  useEffect(() => {
    const afterPrint = () => {
      setPrinting(false)
      setPrintFriendly(restorePrintStyle.current)
    }
    window.addEventListener('afterprint', afterPrint)
    return () => window.removeEventListener('afterprint', afterPrint)
  }, [])

  const printPlan = () => {
    restorePrintStyle.current = printFriendly
    setPrintFriendly(true)
    setPrinting(true)
    requestAnimationFrame(() => requestAnimationFrame(() => window.print()))
  }

  const canvasSize = printing ? { w: 1120, h: 792 } : size

  const fit = useCallback(() => {
    const pad = 1.2
    const k = Math.min(size.w / (v.w + 2 * pad), size.h / (v.h + 2 * pad))
    setView({ k, x: (size.w - v.w * k) / 2, y: (size.h - v.h * k) / 2 })
  }, [size, v.w, v.h])

  useEffect(() => {
    const el = wrap.current!
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    setSize({ w: el.clientWidth, h: el.clientHeight })
    return () => ro.disconnect()
  }, [])
  // keep the room fitted until the user pans or zooms themselves
  useEffect(() => {
    if (size.w > 50 && !touched.current) fit()
  }, [size, fit])

  useEffect(() => {
    const el = svg.current!
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      touched.current = true
      const r = el.getBoundingClientRect()
      const cx = e.clientX - r.left
      const cy = e.clientY - r.top
      setView((s) => {
        const k = Math.max(8, Math.min(220, s.k * Math.exp(-e.deltaY * 0.0015)))
        const f = k / s.k
        return { k, x: cx - (cx - s.x) * f, y: cy - (cy - s.y) * f }
      })
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  const world = (clientX: number, clientY: number): [number, number] => {
    const r = svg.current!.getBoundingClientRect()
    const s = viewRef.current
    return [(clientX - r.left - s.x) / s.k, (clientY - r.top - s.y) / s.k]
  }

  const begin = (e: React.PointerEvent, d: Drag) => {
    e.stopPropagation()
    svg.current!.setPointerCapture(e.pointerId)
    drag.current = d
  }

  const onBackgroundDown = (e: React.PointerEvent) => {
    svg.current!.setPointerCapture(e.pointerId)
    drag.current = { kind: 'pan', sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y }
    set({ selTables: [], selDecor: null })
    setMenu(null)
  }

  const menuAt = (e: React.MouseEvent, target: MenuTarget) => {
    e.preventDefault()
    e.stopPropagation()
    const r = wrap.current!.getBoundingClientRect()
    setMenu({ x: e.clientX - r.left + 4, y: e.clientY - r.top + 4, target })
  }

  /** Select a table (all of its compound), or add it to / remove it from the selection with the platform's modifier. */
  const pickTable = (e: React.MouseEvent | React.PointerEvent, id: Id): { ids: Id[]; toggledOff: boolean } => {
    const unit = unitTables(doc, id)
    const cur = useStore.getState().selTables
    if (isAdditive(e)) {
      const on = unit.every((x) => cur.includes(x))
      const ids = on ? cur.filter((x) => !unit.includes(x)) : [...new Set([...cur, ...unit])]
      set({ selTables: ids, selDecor: null })
      return { ids, toggledOff: on }
    }
    if (unit.some((x) => !cur.includes(x))) {
      set({ selTables: unit, selDecor: null })
      return { ids: unit, toggledOff: false }
    }
    return { ids: cur, toggledOff: false }
  }

  const beginTables = (e: React.PointerEvent, id: Id) => {
    if (e.button !== 0 || (isMac && e.ctrlKey)) return
    setMenu(null)
    const additive = isAdditive(e)
    const before = useStore.getState().selTables
    const { ids, toggledOff } = pickTable(e, id)
    e.stopPropagation()
    if (toggledOff || !ids.length) return
    const [wx, wy] = world(e.clientX, e.clientY)
    const start = new Map(doc.tables.filter((t) => ids.includes(t.id)).map((t) => [t.id, { x: t.x, y: t.y }]))
    // pressing a table inside a larger selection drags the lot; a plain click then narrows to that table
    const unit = unitTables(doc, id)
    const narrow = !additive && before.length > unit.length && unit.every((x) => before.includes(x)) ? unit : null
    begin(e, { kind: 'tables', ids, primary: id, px: wx, py: wy, start, moved: false, narrow })
  }

  const moveGuestTo = (gid: Id, seatId: Id) => {
    const arrId = v.arrangement?.id
    if (!arrId) return
    updateResult((d) => {
      const a = d.arrangements.find((x) => x.id === arrId)
      if (!a) return
      const from = a.seating[gid]
      const occupant = Object.entries(a.seating).find(([, s]) => s === seatId)?.[0]
      if (occupant === gid) return
      a.seating[gid] = seatId
      if (occupant) {
        if (from) a.seating[occupant] = from
        else delete a.seating[occupant]
      }
    })
    void rescore(arrId)
  }

  const onMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    if (d.kind === 'pan') {
      touched.current = true
      setView((s) => ({ ...s, x: d.vx + e.clientX - d.sx, y: d.vy + e.clientY - d.sy }))
    } else if (d.kind === 'tables') {
      const [wx, wy] = world(e.clientX, e.clientY)
      d.moved = true
      update((dd) => {
        let dx = Math.round((wx - d.px) * 20) / 20
        let dy = Math.round((wy - d.py) * 20) / 20
        const p0 = d.start.get(d.primary)
        const tp = dd.tables.find((x) => x.id === d.primary)
        if (p0 && tp && !e.altKey) {
          const s2 = snapTable({ ...tp, x: p0.x + dx, y: p0.y + dy }, dd.tables.filter((o) => !d.ids.includes(o.id)))
          dx = Math.round((s2.x - p0.x) * 100) / 100
          dy = Math.round((s2.y - p0.y) * 100) / 100
        }
        for (const t of dd.tables) {
          const o = d.start.get(t.id)
          if (o) { t.x = Math.round((o.x + dx) * 100) / 100; t.y = Math.round((o.y + dy) * 100) / 100 }
        }
      }, 'move-' + d.ids.join())
    } else if (d.kind === 'rotateGroup') {
      const [wx, wy] = world(e.clientX, e.clientY)
      const delta = Math.round(((Math.atan2(wy - d.cy, wx - d.cx) * 180) / Math.PI + 90) / 5) * 5
      const a = (delta * Math.PI) / 180
      update((dd) => {
        for (const t of dd.tables) {
          const o = d.start.get(t.id)
          if (!o) continue
          const rx = o.x - d.cx
          const ry = o.y - d.cy
          t.x = Math.round((d.cx + rx * Math.cos(a) - ry * Math.sin(a)) * 100) / 100
          t.y = Math.round((d.cy + rx * Math.sin(a) + ry * Math.cos(a)) * 100) / 100
          t.rot = (((o.rot + delta) % 360) + 360) % 360
        }
      }, 'rotg-' + d.ids.join())
    } else if (d.kind === 'decor') {
      const [wx, wy] = world(e.clientX, e.clientY)
      update((dd) => {
        const c = dd.decor.find((x) => x.id === d.id)
        if (c) {
          c.x = Math.round((wx - d.ox) * 20) / 20
          c.y = Math.round((wy - d.oy) * 20) / 20
          snapToWall(c, dd.room)
        }
      }, 'move-' + d.id)
    } else if (d.kind === 'rotate') {
      const [wx, wy] = world(e.clientX, e.clientY)
      update((dd) => {
        const o = d.decor ? dd.decor.find((x) => x.id === d.id) : dd.tables.find((x) => x.id === d.id)
        if (!o) return
        const a = (Math.atan2(wy - o.y, wx - o.x) * 180) / Math.PI + 90
        o.rot = ((Math.round(a / 5) * 5) % 360 + 360) % 360
      }, 'rot-' + d.id)
    } else if (d.kind === 'guest') {
      if (!d.active && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 5) d.active = true
      if (d.active) {
        const [wx, wy] = world(e.clientX, e.clientY)
        setGhost({ gid: d.gid, x: wx, y: wy })
        setDropSeat(nearestSeat(layout, wx, wy, 0.7)?.id ?? null)
      }
    }
  }

  const onUp = (e: React.PointerEvent) => {
    const d = drag.current
    drag.current = null
    if (d?.kind === 'tables' && !d.moved && d.narrow) set({ selTables: d.narrow })
    if (svg.current?.hasPointerCapture(e.pointerId)) svg.current.releasePointerCapture(e.pointerId)
    if (d?.kind === 'guest') {
      if (d.active) {
        const [wx, wy] = world(e.clientX, e.clientY)
        const s = nearestSeat(layout, wx, wy, 0.7)
        if (s) moveGuestTo(d.gid, s.id)
      }
      setGhost(null)
      setDropSeat(null)
    }
  }

  const focusSeat = showEarshot ? hoverSeat : null
  const focus = focusSeat ? layout.seatById.get(focusSeat) : null
  const focusIdx = focusSeat ? layout.seatIndex.get(focusSeat) : undefined
  const focusGuest = focusSeat ? seating.seatGuest.get(focusSeat) : undefined
  const earshotLines = useMemo(() => {
    if (focusIdx === undefined) return []
    return layout.near.filter(([a, b]) => a === focusIdx || b === focusIdx).map(([a, b, w]) => ({ other: layout.seats[a === focusIdx ? b : a], w }))
  }, [layout, focusIdx])

  const pairs = useMemo(() => {
    const out: { a: Id; b: Id; kind: 'couple' | 'family' }[] = []
    for (const g of doc.guests) if (g.partnerId && g.id < g.partnerId) out.push({ a: g.id, b: g.partnerId, kind: 'couple' })
    for (const [c, ps] of family) for (const p of ps) out.push({ a: c, b: p, kind: 'family' })
    return out
  }, [doc.guests, family])

  const reservedTables = useMemo(() => new Set(doc.reservations.flatMap((r) => (r.where.t === 'table' ? tableIdsOf(doc, r.where.id) : []))), [doc])
  // what to say when hovering a table or chair
  const notes = useMemo(() => {
    const m = new Map<Id, string[]>()
    for (const r of doc.reservations) {
      const keys = r.where.t === 'table' ? tableIdsOf(doc, r.where.id) : [r.where.id]
      for (const k of keys) m.set(k, [...(m.get(k) ?? []), describeWho(doc, r.who) + (r.exclusive ? ' (and no one else)' : '')])
    }
    return m
  }, [doc])
  const hint = (name: string, id: Id, ids: Id[] = [id]) => {
    const rs = ids.flatMap((i) => notes.get(i) ?? [])
    return `${name}${rs.length ? ' — reserved for ' + [...new Set(rs)].join(', ') : ''}`
  }
  const menuSeat = menu?.target.t === 'seat' ? menu.target.id : null
  const compounds = v.compounds

  const seatedList = layout.seats.flatMap((s) => {
    const gid = seating.seatGuest.get(s.id)
    return gid ? [{ seat: s, guest: guestById.get(gid)! }].filter((x) => x.guest) : []
  })

  const selTs = v.tables.filter((t) => selTables.includes(t.id))
  const selD = v.decor.find((d) => d.id === selDecor)
  const rotHandle = (o: { x: number; y: number; rot: number }, extent: number): [number, number] => toWorld(o, 0, -extent - 0.7)

  const avatarColor = (guestId: Id, seatId: Id): string => {
    const g = guestById.get(guestId)!
    if (colorBy === 'fit') {
      const f = stats.fraction.get(seatId)
      const t = stats.target.get(seatId) ?? doc.settings.target
      return fitColor(f, t)
    }
    if (colorBy !== 'group') return labelColor(doc, g, colorBy, cats, range)
    return (g.groupId && groupColor.get(g.groupId)) || '#9aa0a6'
  }
  const dimmed = (g: { labels: Record<string, string | number> }) => !!highlight && String(g.labels[highlight.labelId] ?? '') !== highlight.value

  return (
    <div className={`plan${printFriendly ? ' print-friendly' : ''}`} ref={wrap}>
      <svg ref={svg} width={canvasSize.w} height={canvasSize.h} viewBox={printing ? '0 0 1120 792' : undefined} onPointerDown={onBackgroundDown} onPointerMove={onMove} onPointerUp={onUp} onContextMenu={(e) => e.preventDefault()}>
        <defs>
          <FloorDefs />
          <FurnitureDefs />
        </defs>
        <g transform={printing ? `translate(${printView(v.w, v.h).x} ${printView(v.w, v.h).y}) scale(${printView(v.w, v.h).k})` : `translate(${view.x} ${view.y}) scale(${view.k})`}>
          <Floor room={{ ...doc.room, w: v.w, h: v.h }} printFriendly={printFriendly} />

          {!printFriendly && v.decor.map((c) => (
            <g key={c.id} onPointerDown={editing ? (e) => { const [wx, wy] = world(e.clientX, e.clientY); set({ selDecor: c.id, selTables: [] }); begin(e, { kind: 'decor', id: c.id, ox: wx - c.x, oy: wy - c.y }) } : undefined} style={{ cursor: editing ? 'move' : undefined }}>
              <DecorShape c={c} selected={selDecor === c.id && editing} />
            </g>
          ))}

          {v.tables.map((t) => {
            const unitIds = unitTables({ tables: v.tables, compounds }, t.id)
            return (
              <g key={t.id}
                onPointerDown={editing ? (e) => beginTables(e, t.id) : rulesMode ? (e) => { if (e.button === 0 && !(isMac && e.ctrlKey)) { e.stopPropagation(); setMenu(null); pickTable(e, t.id); if (!isAdditive(e)) set({ selTables: unitIds }) } } : undefined}
                onClick={rulesMode ? (e) => { if (!isAdditive(e)) menuAt(e, { t: 'tables', ids: unitIds }) } : undefined}
                onContextMenu={editing || rulesMode ? (e) => {
                  const sel = useStore.getState().selTables
                  const ids = sel.includes(t.id) ? sel : unitIds
                  if (!sel.includes(t.id)) set({ selTables: ids, selDecor: null })
                  menuAt(e, { t: 'tables', ids })
                } : undefined}
                style={{ cursor: editing ? 'move' : rulesMode ? 'pointer' : undefined }}>
                <TableBody t={t} room={doc.room} selected={!printFriendly && selTables.includes(t.id) && (editing || rulesMode)} reserved={!printFriendly && rulesMode && reservedTables.has(t.id)} printFriendly={printFriendly} />
                {(editing || rulesMode) && <title>{hint(unitName({ tables: v.tables, compounds }, unitIdOf({ tables: v.tables, compounds }, t.id)), t.id, [t.id, unitIdOf({ tables: v.tables, compounds }, t.id)])}</title>}
              </g>
            )
          })}

          {!printFriendly && (floorMode || rulesMode) && compounds.map((c) => {
            const ts = v.tables.filter((t) => c.tableIds.includes(t.id))
            if (ts.length < 2) return null
            const cx = ts.reduce((a, t) => a + t.x, 0) / ts.length
            const cy = ts.reduce((a, t) => a + t.y, 0) / ts.length
            return (
              <g key={c.id} pointerEvents="none">
                {ts.map((t) => <circle key={t.id} cx={t.x} cy={t.y} r={0.1} fill="#e0a526" />)}
                {ts.slice(1).map((t) => <line key={t.id} x1={ts[0].x} y1={ts[0].y} x2={t.x} y2={t.y} stroke="#e0a526" strokeWidth={0.05} strokeDasharray="0.12 0.1" />)}
                <text x={cx} y={cy - 0.2} textAnchor="middle" fontSize={0.26} fontWeight={700} fill="#171411" stroke="#fff" strokeOpacity={0.98} strokeWidth={0.14} strokeLinejoin="round" paintOrder="stroke">{c.name}</text>
              </g>
            )
          })}

          {!printFriendly && doc.room.placeSettings && layout.seats.map((s) => <PlaceSetting key={s.id} x={s.x} y={s.y} angle={s.angle} />)}

          {!printFriendly && floorMode && showSpare && layout.removed.map((r, i) => <Chair key={i} style={doc.room.chairStyle} x={r.x} y={r.y} angle={0} ghost />)}
          {!printFriendly && (floorMode || rulesMode) && layout.spare.map((sp) => (
            <g key={sp.id} className={showSpare ? 'spare-spot all' : 'spare-spot'} onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => { if (editing && e.button === 0) { e.stopPropagation(); update((d) => setSeatPresent(d, sp, true)) } }}
              onContextMenu={(e) => menuAt(e, { t: 'seat', id: sp.id, spare: true })} style={{ cursor: editing ? 'copy' : 'default' }}>
              <title>{editing ? 'Free spot: click to add a chair, right-click for more' : 'No chair here'}</title>
              <Chair style={doc.room.chairStyle} x={sp.x} y={sp.y} angle={sp.angle} ghost />
              <circle cx={sp.x} cy={sp.y} r={0.3} fill="#5b8def26" stroke="#5b8def" strokeWidth={0.045} strokeDasharray="0.09 0.07" />
            </g>
          ))}

          {!printFriendly && seatingMode && pairs.filter((p) => (p.kind === 'couple' ? showCouples : showFamilies)).map(({ a, b, kind }) => {
            const sa = layout.seatById.get(seating.guestSeat.get(a) ?? '')
            const sb = layout.seatById.get(seating.guestSeat.get(b) ?? '')
            if (!sa || !sb || Math.hypot(sa.x - sb.x, sa.y - sb.y) > 2.4) return null
            return (
              <g key={a + b + kind} pointerEvents="none">
                <line x1={sa.x} y1={sa.y} x2={sb.x} y2={sb.y} stroke={kind === 'couple' ? '#f06292' : '#4a90d9'} strokeWidth={0.09} strokeLinecap="round" opacity={0.7} />
                <text x={(sa.x + sb.x) / 2} y={(sa.y + sb.y) / 2 + 0.06} textAnchor="middle" fontSize={0.2}>{kind === 'couple' ? '❤' : '👶'}</text>
              </g>
            )
          })}

          {!printFriendly && showEarshot && focus && !ghost && seatingMode && (
            <g pointerEvents="none">
              {earshotLines.map(({ other, w }) => {
                const og = seating.seatGuest.get(other.id)
                const known = focusGuest && og ? knows[gIndex.get(focusGuest)!]?.[gIndex.get(og)!] : undefined
                const col = known === undefined ? '#8a8f99' : known ? '#2fb061' : '#d8504a'
                return <line key={other.id} x1={focus.x} y1={focus.y} x2={other.x} y2={other.y} stroke={col} strokeWidth={0.04 + 0.05 * w} strokeLinecap="round" opacity={0.35 + 0.45 * w} strokeDasharray={known === false ? '0.1 0.1' : undefined} />
              })}
            </g>
          )}

          {layout.seats.map((s) => {
            const gid = seating.seatGuest.get(s.id)
            const kid = !!gid && family.has(gid)
            const menus = floorMode || rulesMode
            const open = (e: React.MouseEvent) => menuAt(e, { t: 'seat', id: s.id, spare: false })
            return (
              <g key={s.id}
                onPointerDown={menus ? (e) => { e.stopPropagation(); setMenu(null) } : undefined}
                onClick={menus ? open : undefined}
                onContextMenu={menus ? open : undefined}
                onPointerEnter={() => set({ hoverSeat: s.id })} onPointerLeave={() => set({ hoverSeat: null })}
                style={{ cursor: menus ? 'pointer' : undefined }}>
                {menus && <title>{hint(seatLabel(doc, s.id), s.id)}</title>}
                <Chair style={doc.room.chairStyle} x={s.x} y={s.y} angle={s.angle} small={kid} printFriendly={printFriendly} />
                {!printFriendly && <circle cx={s.x} cy={s.y} r={0.27} fill="transparent" />}
                {!printFriendly && menus && (notes.get(s.id)?.length ?? 0) > 0 && <circle cx={s.x} cy={s.y} r={0.24} fill="#e0a526" opacity={0.5} />}
                {!printFriendly && menuSeat === s.id && <circle cx={s.x} cy={s.y} r={0.3} fill="none" stroke="#5b8def" strokeWidth={0.05} />}
                {!printFriendly && dropSeat === s.id && <circle cx={s.x} cy={s.y} r={0.3} fill="#5b8def" opacity={0.35} stroke="#5b8def" strokeWidth={0.04} pointerEvents="none" />}
              </g>
            )
          })}

          {seatingMode && seatedList.map(({ seat, guest }) => {
            const color = avatarColor(guest.id, seat.id)
            const nx = Math.cos(seat.angle)
            const ny = Math.sin(seat.angle)
            const kid = family.has(guest.id)
            const ax = seat.x - nx * 0.05
            const ay = seat.y - ny * 0.05
            const r = kid ? 0.13 : 0.165
            // names beside a rectangular side would overlap each other, so they run along the chair's axis
            const vertical = (seat.side === 'top' || seat.side === 'bottom') && Math.abs(ny) > 0.8
            const anchor = nx > 0.35 ? 'start' : nx < -0.35 ? 'end' : 'middle'
            const lx = seat.x + nx * 0.58
            const ly = seat.y + ny * 0.58
            const dragging = ghost?.gid === guest.id
            const nameParts = (names.get(guest.id) ?? '').split(' ')
            const nameLines = nameStyle === 'full' && nameParts.length > 1 ? [nameParts[0], nameParts.slice(1).join(' ')] : [nameParts.join(' ')]
            const labelFont = printFriendly ? 0.19 : 0.165
            const labelWidth = Math.max(...nameLines.map((line) => line.length)) * labelFont * 0.66 + 0.18
            const labelHeight = labelFont * 1.5 + (nameLines.length - 1) * 0.17
            const labelX = vertical ? -0.08 : anchor === 'start' ? lx - 0.08 : anchor === 'end' ? lx - labelWidth + 0.08 : lx - labelWidth / 2
            const labelY = (vertical ? 0.05 : ly + 0.05) - (nameLines.length - 1) * 0.085 - labelFont * 0.83
            return (
              <g key={guest.id} opacity={dragging ? 0.35 : dimmed(guest) ? 0.22 : 1}
                onPointerDown={(e) => canSwap && begin(e, { kind: 'guest', gid: guest.id, sx: e.clientX, sy: e.clientY, active: false })}
                onPointerEnter={() => set({ hoverSeat: seat.id })} onPointerLeave={() => set({ hoverSeat: null })}
                style={{ cursor: canSwap ? 'grab' : 'default' }}>
                <title>
                  {colorBy === 'fit'
                    ? `${guest.name}: ${stats.fraction.has(seat.id) ? Math.round(stats.fraction.get(seat.id)! * 100) + '% known' : 'no one in earshot'} (target ${Math.round((stats.target.get(seat.id) ?? doc.settings.target) * 100)}%)`
                    : guest.name}
                </title>
                {!printFriendly && <><circle cx={ax} cy={ay} r={r} fill={color} stroke="#ffffffcc" strokeWidth={0.02} />
                <text x={ax} y={ay + 0.045} textAnchor="middle" fontSize={kid ? 0.11 : 0.13} fontWeight={700} fill={textOn(color)} pointerEvents="none">{initials(guest.name)}</text></>}
                {(view.k > 26 || printFriendly) && (
                  <g transform={vertical ? `translate(${lx} ${ly}) rotate(${ny < 0 ? -90 : 90})` : undefined} pointerEvents="none">
                    {!printFriendly && <rect x={labelX} y={labelY} width={labelWidth} height={labelHeight} rx={0.065} fill="#fffefa" fillOpacity={0.98} stroke="#514940" strokeOpacity={0.62} strokeWidth={0.012} filter="url(#chair-shadow)" />}
                    <text
                      textAnchor={vertical ? 'start' : anchor}
                      fontSize={labelFont} fontWeight={700} fill="#171411" pointerEvents="none"
                    >
                      {nameLines.map((line, i) => <tspan key={i} x={vertical ? 0 : lx} y={(vertical ? 0.05 : ly + 0.05) - (nameLines.length - 1) * 0.085 + i * 0.17}>{line}</tspan>)}
                    </text>
                  </g>
                )}
              </g>
            )
          })}

          {!printFriendly && editing && selTs.length === 1 && (() => {
            const selT = selTs[0]
            const [hx, hy] = rotHandle(selT, tableDims(selT).r)
            const [bx, by] = toWorld(selT, 0, -tableDims(selT).r - 0.1)
            return (
              <g>
                <line x1={bx} y1={by} x2={hx} y2={hy} stroke="#5b8def" strokeWidth={0.03} />
                <circle cx={hx} cy={hy} r={0.17} fill="#fff" stroke="#5b8def" strokeWidth={0.05} style={{ cursor: 'grab' }} onPointerDown={(e) => begin(e, { kind: 'rotate', id: selT.id })} />
                <text x={hx} y={hy + 0.07} textAnchor="middle" fontSize={0.2} pointerEvents="none">↻</text>
              </g>
            )
          })()}
          {!printFriendly && editing && selTs.length > 1 && (() => {
            const cx = selTs.reduce((a, t) => a + t.x, 0) / selTs.length
            const cy = selTs.reduce((a, t) => a + t.y, 0) / selTs.length
            const R = Math.max(...selTs.map((t) => Math.hypot(t.x - cx, t.y - cy) + tableDims(t).r)) + 0.7
            return (
              <g>
                <line x1={cx} y1={cy} x2={cx} y2={cy - R} stroke="#5b8def" strokeWidth={0.03} strokeDasharray="0.1 0.08" />
                <circle cx={cx} cy={cy - R} r={0.17} fill="#fff" stroke="#5b8def" strokeWidth={0.05} style={{ cursor: 'grab' }}
                  onPointerDown={(e) => begin(e, { kind: 'rotateGroup', ids: selTs.map((t) => t.id), cx, cy, start: new Map(selTs.map((t) => [t.id, { x: t.x, y: t.y, rot: t.rot }])) })} />
                <text x={cx} y={cy - R + 0.07} textAnchor="middle" fontSize={0.2} pointerEvents="none">↻</text>
              </g>
            )
          })()}
          {!printFriendly && editing && selD && selD.kind !== 'door' && selD.kind !== 'window' && (() => {
            const [hx, hy] = rotHandle(selD, Math.max(selD.w, selD.h) / 2)
            return <circle cx={hx} cy={hy} r={0.17} fill="#fff" stroke="#5b8def" strokeWidth={0.05} style={{ cursor: 'grab' }} onPointerDown={(e) => begin(e, { kind: 'rotate', id: selD.id, decor: true })} />
          })()}

          {!printFriendly && ghost && (() => {
            const g = guestById.get(ghost.gid)!
            const color = (g.groupId && groupColor.get(g.groupId)) || '#9aa0a6'
            return (
              <g pointerEvents="none">
                <circle cx={ghost.x} cy={ghost.y} r={0.24} fill={color} stroke="#fff" strokeWidth={0.04} filter="url(#table-shadow)" />
                <text x={ghost.x} y={ghost.y + 0.06} textAnchor="middle" fontSize={0.17} fontWeight={700} fill={textOn(color)}>{initials(g.name)}</text>
              </g>
            )
          })()}
        </g>
      </svg>
      <div className="plan-tools">
        <button className={printFriendly ? 'on' : ''} onClick={() => setPrintFriendly((on) => !on)} title="Use a high-contrast, print-friendly plan">◐ Print style</button>
        <button onClick={printPlan} title="Print the floor plan">Print</button>
        <button onClick={() => { touched.current = false; fit() }} title="Fit room in view">⤢ Fit</button>
        <button onClick={() => setView((s) => ({ ...s, k: Math.min(220, s.k * 1.25), x: size.w / 2 - (size.w / 2 - s.x) * 1.25, y: size.h / 2 - (size.h / 2 - s.y) * 1.25 }))}>＋</button>
        <button onClick={() => setView((s) => ({ ...s, k: Math.max(8, s.k / 1.25), x: size.w / 2 - (size.w / 2 - s.x) / 1.25, y: size.h / 2 - (size.h / 2 - s.y) / 1.25 }))}>－</button>
      </div>
      {menu && <PlanMenu target={menu.target} x={menu.x} y={menu.y} step={step} onClose={() => setMenu(null)} />}
      {seatingMode && <Legend />}
    </div>
  )
}

function Legend() {
  const doc = useStore((s) => s.doc)
  const colorBy = useStore((s) => s.colorBy)
  if (colorBy === 'fit')
    return (
      <div className="legend">
        <span>Too few you know</span>
        <span className="ramp" style={{ background: 'linear-gradient(90deg, #3986e7, #46b34d 50%, #e44447)' }} />
        <span>Too many</span>
        <span className="sep" />
        <span><i style={{ background: '#46b34d' }} />Good fit</span>
      </div>
    )
  if (colorBy !== 'group') {
    const def = doc.labels.find((l) => l.id === colorBy)
    if (!def) return null
    if (def.kind === 'number') {
      const [lo, hi] = numberRange(doc, colorBy)
      return <div className="legend"><span>{def.name}: {lo}</span><span className="ramp" /><span>{hi}</span></div>
    }
    return (
      <div className="legend">
        {[...categoryColors(doc, colorBy)].map(([val, c]) => <span key={val}><i style={{ background: c }} />{val}</span>)}
      </div>
    )
  }
  return (
    <div className="legend">
      {doc.groups.map((g) => <span key={g.id}><i style={{ background: g.color }} />{g.name}</span>)}
    </div>
  )
}
