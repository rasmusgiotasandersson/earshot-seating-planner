import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { familyRequirements } from '../model/compile'
import { categoryColors, fitColor, labelColor, numberRange } from '../model/colors'
import { useKnows, useStats, useView } from '../model/derive'
import { nearestSeat, snapTable, tableDims, toWorld } from '../model/geometry'
import { initials, shortNames, textOn } from '../model/names'
import { rescore } from '../model/run'
import { useReadOnly, useStep, useStore } from '../model/store'
import type { Id } from '../model/types'
import { Floor, FloorDefs } from './Floor'
import { Chair, DecorShape, FurnitureDefs, PlaceSetting, TableBody } from './Furniture'

interface View { x: number; y: number; k: number }

type Drag =
  | { kind: 'pan'; sx: number; sy: number; vx: number; vy: number }
  | { kind: 'table'; id: Id; ox: number; oy: number }
  | { kind: 'decor'; id: Id; ox: number; oy: number }
  | { kind: 'rotate'; id: Id; decor?: boolean }
  | { kind: 'guest'; gid: Id; sx: number; sy: number; active: boolean }

export function PlanCanvas() {
  const doc = useStore((s) => s.doc)
  const step = useStep()
  const readOnly = useReadOnly()
  const selTable = useStore((s) => s.selTable)
  const selDecor = useStore((s) => s.selDecor)
  const selSeat = useStore((s) => s.selSeat)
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
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 40 })
  const viewRef = useRef(view)
  viewRef.current = view
  const drag = useRef<Drag | null>(null)
  const [ghost, setGhost] = useState<{ gid: Id; x: number; y: number } | null>(null)
  const [dropSeat, setDropSeat] = useState<Id | null>(null)
  const touched = useRef(false)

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
    set({ selTable: null, selDecor: null, selSeat: null })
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
    } else if (d.kind === 'table') {
      const [wx, wy] = world(e.clientX, e.clientY)
      update((dd) => {
        const t = dd.tables.find((x) => x.id === d.id)
        if (!t) return
        t.x = Math.round((wx - d.ox) * 20) / 20
        t.y = Math.round((wy - d.oy) * 20) / 20
        if (!e.altKey) {
          const s = snapTable(t, dd.tables.filter((o) => o.id !== t.id))
          t.x = Math.round(s.x * 100) / 100
          t.y = Math.round(s.y * 100) / 100
        }
      }, 'move-' + d.id)
    } else if (d.kind === 'decor') {
      const [wx, wy] = world(e.clientX, e.clientY)
      update((dd) => {
        const c = dd.decor.find((x) => x.id === d.id)
        if (c) {
          c.x = Math.round((wx - d.ox) * 20) / 20
          c.y = Math.round((wy - d.oy) * 20) / 20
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

  const reservedTables = useMemo(() => new Set(doc.reservations.flatMap((r) => (r.where.t === 'table' ? [r.where.id] : []))), [doc.reservations])
  const reservedSeats = useMemo(() => new Set(doc.reservations.flatMap((r) => (r.where.t === 'seat' ? [r.where.id] : []))), [doc.reservations])

  const seatedList = layout.seats.flatMap((s) => {
    const gid = seating.seatGuest.get(s.id)
    return gid ? [{ seat: s, guest: guestById.get(gid)! }].filter((x) => x.guest) : []
  })

  const selT = v.tables.find((t) => t.id === selTable)
  const selD = v.decor.find((d) => d.id === selDecor)
  const rotHandle = (o: { x: number; y: number; rot: number }, extent: number): [number, number] => toWorld(o, 0, -extent - 0.7)

  const avatarColor = (guestId: Id, seatId: Id): string => {
    const g = guestById.get(guestId)!
    if (colorBy === 'fit') {
      const f = stats.fraction.get(seatId)
      return fitColor(f === undefined ? null : Math.abs(f - (stats.target.get(seatId) ?? doc.settings.target)))
    }
    if (colorBy !== 'group') return labelColor(doc, g, colorBy, cats, range)
    return (g.groupId && groupColor.get(g.groupId)) || '#9aa0a6'
  }
  const dimmed = (g: { labels: Record<string, string | number> }) => !!highlight && String(g.labels[highlight.labelId] ?? '') !== highlight.value

  return (
    <div className="plan" ref={wrap}>
      <svg ref={svg} width={size.w} height={size.h} onPointerDown={onBackgroundDown} onPointerMove={onMove} onPointerUp={onUp}>
        <defs>
          <FloorDefs />
          <FurnitureDefs />
        </defs>
        <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
          <Floor room={{ ...doc.room, w: v.w, h: v.h }} />

          {v.decor.map((c) => (
            <g key={c.id} onPointerDown={editing ? (e) => { const [wx, wy] = world(e.clientX, e.clientY); set({ selDecor: c.id, selTable: null }); begin(e, { kind: 'decor', id: c.id, ox: wx - c.x, oy: wy - c.y }) } : undefined} style={{ cursor: editing ? 'move' : undefined }}>
              <DecorShape c={c} selected={selDecor === c.id && editing} />
            </g>
          ))}

          {v.tables.map((t) => (
            <g key={t.id}
              onPointerDown={editing ? (e) => { const [wx, wy] = world(e.clientX, e.clientY); set({ selTable: t.id, selDecor: null }); begin(e, { kind: 'table', id: t.id, ox: wx - t.x, oy: wy - t.y }) } : rulesMode ? (e) => { e.stopPropagation(); set({ selTable: t.id, selSeat: null }) } : undefined}
              style={{ cursor: editing ? 'move' : rulesMode ? 'pointer' : undefined }}>
              <TableBody t={t} room={doc.room} selected={selTable === t.id && (editing || rulesMode)} reserved={rulesMode && reservedTables.has(t.id)} />
            </g>
          ))}

          {doc.room.placeSettings && layout.seats.map((s) => <PlaceSetting key={s.id} x={s.x} y={s.y} angle={s.angle} />)}

          {floorMode && layout.removed.map((r, i) => <Chair key={i} style={doc.room.chairStyle} x={r.x} y={r.y} angle={0} ghost />)}
          {rulesMode && layout.spare.map((s) => (
            <g key={s.id} onPointerDown={(e) => { e.stopPropagation(); set({ selSeat: s.id, selTable: null }) }} style={{ cursor: 'pointer' }}>
              <Chair style={doc.room.chairStyle} x={s.x} y={s.y} angle={s.angle} ghost />
              {selSeat === s.id && <circle cx={s.x} cy={s.y} r={0.3} fill="none" stroke="#5b8def" strokeWidth={0.05} />}
            </g>
          ))}

          {seatingMode && pairs.filter((p) => (p.kind === 'couple' ? showCouples : showFamilies)).map(({ a, b, kind }) => {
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

          {showEarshot && focus && !ghost && seatingMode && (
            <g pointerEvents="none">
              <circle cx={focus.x} cy={focus.y} r={doc.settings.earshot} fill="#5b8def" opacity={0.06} stroke="#5b8def" strokeOpacity={0.35} strokeWidth={0.02} strokeDasharray="0.1 0.08" />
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
            return (
              <g key={s.id}
                onPointerDown={rulesMode ? (e) => { e.stopPropagation(); set({ selSeat: s.id, selTable: null }) } : undefined}
                onPointerEnter={() => set({ hoverSeat: s.id })} onPointerLeave={() => set({ hoverSeat: null })}
                style={{ cursor: rulesMode ? 'pointer' : undefined }}>
                <Chair style={doc.room.chairStyle} x={s.x} y={s.y} angle={s.angle} small={kid} />
                <circle cx={s.x} cy={s.y} r={0.27} fill="transparent" />
                {rulesMode && reservedSeats.has(s.id) && <circle cx={s.x} cy={s.y} r={0.24} fill="#e0a526" opacity={0.5} />}
                {rulesMode && selSeat === s.id && <circle cx={s.x} cy={s.y} r={0.3} fill="none" stroke="#5b8def" strokeWidth={0.05} />}
                {dropSeat === s.id && <circle cx={s.x} cy={s.y} r={0.3} fill="#5b8def" opacity={0.35} stroke="#5b8def" strokeWidth={0.04} pointerEvents="none" />}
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
            return (
              <g key={guest.id} opacity={dragging ? 0.35 : dimmed(guest) ? 0.22 : 1}
                onPointerDown={(e) => canSwap && begin(e, { kind: 'guest', gid: guest.id, sx: e.clientX, sy: e.clientY, active: false })}
                onPointerEnter={() => set({ hoverSeat: seat.id })} onPointerLeave={() => set({ hoverSeat: null })}
                style={{ cursor: canSwap ? 'grab' : 'default' }}>
                <circle cx={ax} cy={ay} r={r} fill={color} stroke="#ffffffcc" strokeWidth={0.02} />
                <text x={ax} y={ay + 0.045} textAnchor="middle" fontSize={kid ? 0.11 : 0.13} fontWeight={700} fill={textOn(color)} pointerEvents="none">{initials(guest.name)}</text>
                {view.k > 26 && (
                  <text
                    transform={vertical ? `translate(${lx} ${ly}) rotate(${ny < 0 ? -90 : 90})` : undefined}
                    textAnchor={vertical ? 'start' : anchor}
                    fontSize={0.165} fontWeight={600} fill="#fff" stroke="#1d1d1fcc" strokeWidth={0.05} paintOrder="stroke" pointerEvents="none"
                  >
                    {(() => {
                      const parts = (names.get(guest.id) ?? '').split(' ')
                      const lines = nameStyle === 'full' && parts.length > 1 ? [parts[0], parts.slice(1).join(' ')] : [parts.join(' ')]
                      const x = vertical ? 0 : lx
                      const y0 = (vertical ? 0 : ly) + 0.05 - (lines.length - 1) * 0.085
                      return lines.map((t, i) => <tspan key={i} x={x} y={y0 + i * 0.17}>{t}</tspan>)
                    })()}
                  </text>
                )}
              </g>
            )
          })}

          {editing && selT && (() => {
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
          {editing && selD && (() => {
            const [hx, hy] = rotHandle(selD, Math.max(selD.w, selD.h) / 2)
            return <circle cx={hx} cy={hy} r={0.17} fill="#fff" stroke="#5b8def" strokeWidth={0.05} style={{ cursor: 'grab' }} onPointerDown={(e) => begin(e, { kind: 'rotate', id: selD.id, decor: true })} />
          })()}

          {ghost && (() => {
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
        <button onClick={() => { touched.current = false; fit() }} title="Fit room in view">⤢ Fit</button>
        <button onClick={() => setView((s) => ({ ...s, k: Math.min(220, s.k * 1.25), x: size.w / 2 - (size.w / 2 - s.x) * 1.25, y: size.h / 2 - (size.h / 2 - s.y) * 1.25 }))}>＋</button>
        <button onClick={() => setView((s) => ({ ...s, k: Math.max(8, s.k / 1.25), x: size.w / 2 - (size.w / 2 - s.x) / 1.25, y: size.h / 2 - (size.h / 2 - s.y) / 1.25 }))}>－</button>
      </div>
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
        <span><i style={{ background: '#3fae6a' }} />Close to what you asked for</span>
        <span><i style={{ background: '#e0a526' }} />Somewhat off</span>
        <span><i style={{ background: '#d8504a' }} />Far off</span>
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
