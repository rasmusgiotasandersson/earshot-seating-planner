import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { nearestSeat, snapTable, tableDims, toWorld } from '../model/geometry'
import { initials, shortNames, textOn } from '../model/names'
import { useKnows, useLayout, useSeating, useStats } from '../model/derive'
import { useStore } from '../model/store'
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

const ringColor = (dev: number) => (dev <= 0.15 ? '#3fae6a' : dev <= 0.3 ? '#e0a526' : '#d8504a')

export function PlanCanvas() {
  const doc = useStore((s) => s.doc)
  const tab = useStore((s) => s.tab)
  const selTable = useStore((s) => s.selTable)
  const selDecor = useStore((s) => s.selDecor)
  const selGuest = useStore((s) => s.selGuest)
  const hoverSeat = useStore((s) => s.hoverSeat)
  const showEarshot = useStore((s) => s.showEarshot)
  const showSat = useStore((s) => s.showSatisfaction)
  const update = useStore((s) => s.update)
  const set = useStore((s) => s.set)

  const layout = useLayout()
  const seating = useSeating(layout)
  const knows = useKnows()
  const stats = useStats(layout, seating, knows)
  const nameStyle = doc.room.nameStyle ?? 'full'
  const names = useMemo(() => (nameStyle === 'full' ? new Map(doc.guests.map((g) => [g.id, g.name])) : shortNames(doc.guests)), [doc.guests, nameStyle])
  const guestById = useMemo(() => new Map(doc.guests.map((g) => [g.id, g])), [doc.guests])
  const gIndex = useMemo(() => new Map(doc.guests.map((g, i) => [g.id, i])), [doc.guests])
  const groupColor = useMemo(() => new Map(doc.groups.map((g) => [g.id, g.color])), [doc.groups])

  const wrap = useRef<HTMLDivElement>(null)
  const svg = useRef<SVGSVGElement>(null)
  const [size, setSize] = useState({ w: 800, h: 600 })
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 40 })
  const viewRef = useRef(view)
  viewRef.current = view
  const drag = useRef<Drag | null>(null)
  const [ghost, setGhost] = useState<{ gid: Id; x: number; y: number } | null>(null)
  const [dropSeat, setDropSeat] = useState<Id | null>(null)
  const fitted = useRef(false)
  const touched = useRef(false)

  const fit = useCallback(() => {
    const pad = 1.2
    const k = Math.min(size.w / (doc.room.w + 2 * pad), size.h / (doc.room.h + 2 * pad))
    setView({ k, x: (size.w - doc.room.w * k) / 2, y: (size.h - doc.room.h * k) / 2 })
  }, [size, doc.room.w, doc.room.h])

  useEffect(() => {
    const el = wrap.current!
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    setSize({ w: el.clientWidth, h: el.clientHeight })
    return () => ro.disconnect()
  }, [])
  // keep the room fitted until the user pans or zooms themselves
  useEffect(() => {
    if (size.w > 50 && !touched.current) {
      fitted.current = true
      fit()
    }
  }, [size, fit])
  useEffect(() => {
    const on = () => {
      touched.current = false
      fit()
    }
    window.addEventListener('fit-plan', on)
    return () => window.removeEventListener('fit-plan', on)
  }, [fit])

  // wheel zoom needs a non-passive listener
  useEffect(() => {
    const el = svg.current!
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      touched.current = true
      const r = el.getBoundingClientRect()
      const cx = e.clientX - r.left
      const cy = e.clientY - r.top
      setView((v) => {
        const k = Math.max(8, Math.min(220, v.k * Math.exp(-e.deltaY * 0.0015)))
        const f = k / v.k
        return { k, x: cx - (cx - v.x) * f, y: cy - (cy - v.y) * f }
      })
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  const world = (clientX: number, clientY: number): [number, number] => {
    const r = svg.current!.getBoundingClientRect()
    const v = viewRef.current
    return [(clientX - r.left - v.x) / v.k, (clientY - r.top - v.y) / v.k]
  }

  const begin = (e: React.PointerEvent, d: Drag) => {
    e.stopPropagation()
    svg.current!.setPointerCapture(e.pointerId)
    drag.current = d
  }

  const onBackgroundDown = (e: React.PointerEvent) => {
    svg.current!.setPointerCapture(e.pointerId)
    drag.current = { kind: 'pan', sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y }
    set({ selTable: null, selDecor: null, selGuest: null })
  }

  const moveGuestTo = (gid: Id, seatId: Id) => {
    update((d) => {
      const from = d.seating[gid]
      const occupant = Object.entries(d.seating).find(([, s]) => s === seatId)?.[0]
      if (occupant === gid) return
      d.seating[gid] = seatId
      if (d.pins[gid]) d.pins[gid] = seatId
      if (occupant) {
        if (from) {
          d.seating[occupant] = from
          if (d.pins[occupant]) d.pins[occupant] = from
        } else {
          delete d.seating[occupant]
          delete d.pins[occupant]
        }
      }
    })
  }

  const onMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    if (d.kind === 'pan') {
      touched.current = true
      setView((v) => ({ ...v, x: d.vx + e.clientX - d.sx, y: d.vy + e.clientY - d.sy }))
    } else if (d.kind === 'table') {
      const [wx, wy] = world(e.clientX, e.clientY)
      let nx = Math.round((wx - d.ox) * 20) / 20
      let ny = Math.round((wy - d.oy) * 20) / 20
      update((dd) => {
        const t = dd.tables.find((x) => x.id === d.id)
        if (!t) return
        t.x = nx
        t.y = ny
        if (!e.altKey) {
          const s = snapTable(t, dd.tables.filter((o) => o.id !== t.id))
          nx = s.x
          ny = s.y
        }
        t.x = Math.round(nx * 100) / 100
        t.y = Math.round(ny * 100) / 100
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
      } else {
        set({ selGuest: d.gid })
      }
      setGhost(null)
      setDropSeat(null)
    }
  }

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const gid = e.dataTransfer.getData('text/guest')
    if (!gid) return
    const [wx, wy] = world(e.clientX, e.clientY)
    const s = nearestSeat(layout, wx, wy, 0.8)
    if (s) moveGuestTo(gid, s.id)
    setDropSeat(null)
  }

  const editing = tab === 'room'
  const seatsMode = tab === 'seating'

  const focusSeat = hoverSeat ?? (selGuest ? seating.guestSeat.get(selGuest) ?? null : null)
  const focus = focusSeat ? layout.seatById.get(focusSeat) : null
  const focusIdx = focusSeat ? layout.seatIndex.get(focusSeat) : undefined
  const focusGuest = focusSeat ? seating.seatGuest.get(focusSeat) : undefined
  const earshotLines = useMemo(() => {
    if (focusIdx === undefined) return []
    return layout.near.filter(([a, b]) => a === focusIdx || b === focusIdx).map(([a, b, w]) => ({ other: layout.seats[a === focusIdx ? b : a], w }))
  }, [layout, focusIdx])

  const couples = useMemo(() => {
    const out: { a: Id; b: Id }[] = []
    for (const g of doc.guests) if (g.partnerId && g.id < g.partnerId) out.push({ a: g.id, b: g.partnerId })
    return out
  }, [doc.guests])

  const seatedList = layout.seats.flatMap((s) => {
    const gid = seating.seatGuest.get(s.id)
    return gid ? [{ seat: s, guest: guestById.get(gid)! }] : []
  })

  const selT = doc.tables.find((t) => t.id === selTable)
  const selD = doc.decor.find((d) => d.id === selDecor)
  const rotHandle = (o: { x: number; y: number; rot: number }, extent: number): [number, number] => toWorld(o, 0, -extent - 0.7)

  return (
    <div className="plan" ref={wrap}>
      <svg
        ref={svg}
        width={size.w}
        height={size.h}
        onPointerDown={onBackgroundDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onDragOver={(e) => {
          e.preventDefault()
          const [wx, wy] = world(e.clientX, e.clientY)
          setDropSeat(nearestSeat(layout, wx, wy, 0.8)?.id ?? null)
        }}
        onDragLeave={() => setDropSeat(null)}
        onDrop={onDrop}
      >
        <defs>
          <FloorDefs />
          <FurnitureDefs />
        </defs>
        <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
          <Floor room={doc.room} />

          {doc.decor.map((c) => (
            <g key={c.id} onPointerDown={editing ? (e) => { const [wx, wy] = world(e.clientX, e.clientY); set({ selDecor: c.id, selTable: null }); begin(e, { kind: 'decor', id: c.id, ox: wx - c.x, oy: wy - c.y }) } : undefined} style={{ cursor: editing ? 'move' : undefined }}>
              <DecorShape c={c} selected={selDecor === c.id && editing} />
            </g>
          ))}

          {doc.tables.map((t) => (
            <g key={t.id} onPointerDown={editing ? (e) => { const [wx, wy] = world(e.clientX, e.clientY); set({ selTable: t.id, selDecor: null }); begin(e, { kind: 'table', id: t.id, ox: wx - t.x, oy: wy - t.y }) } : undefined} style={{ cursor: editing ? 'move' : undefined }}>
              <TableBody t={t} room={doc.room} selected={selTable === t.id && editing} />
            </g>
          ))}

          {doc.room.placeSettings && layout.seats.map((s) => <PlaceSetting key={s.id} x={s.x} y={s.y} angle={s.angle} />)}

          {editing && layout.removed.map((r, i) => <Chair key={i} style={doc.room.chairStyle} x={r.x} y={r.y} angle={0} ghost />)}

          {/* couples */}
          {couples.map(({ a, b }) => {
            const sa = layout.seatById.get(seating.guestSeat.get(a) ?? '')
            const sb = layout.seatById.get(seating.guestSeat.get(b) ?? '')
            if (!sa || !sb || Math.hypot(sa.x - sb.x, sa.y - sb.y) > 2.2) return null
            const mx = (sa.x + sb.x) / 2
            const my = (sa.y + sb.y) / 2
            return (
              <g key={a + b} pointerEvents="none">
                <line x1={sa.x} y1={sa.y} x2={sb.x} y2={sb.y} stroke="#f06292" strokeWidth={0.07} strokeLinecap="round" opacity={0.55} />
                <text x={mx} y={my + 0.05} textAnchor="middle" fontSize={0.2}>❤</text>
              </g>
            )
          })}

          {/* earshot of the focused seat, under chairs so it never hides people */}
          {showEarshot && focus && !ghost && (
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

          {layout.seats.map((s) => (
            <g
              key={s.id}
              onPointerEnter={() => set({ hoverSeat: s.id })}
              onPointerLeave={() => set({ hoverSeat: null })}
            >
              <Chair style={doc.room.chairStyle} x={s.x} y={s.y} angle={s.angle} />
              <circle cx={s.x} cy={s.y} r={0.27} fill="transparent" />
              {dropSeat === s.id && <circle cx={s.x} cy={s.y} r={0.3} fill="#5b8def" opacity={0.35} stroke="#5b8def" strokeWidth={0.04} pointerEvents="none" />}
            </g>
          ))}

          {seatedList.map(({ seat, guest }) => {
            const color = (guest.groupId && groupColor.get(guest.groupId)) || '#9aa0a6'
            const f = stats.fraction.get(seat.id)
            const t = stats.target.get(seat.id) ?? doc.settings.target
            const dev = f === undefined ? null : Math.abs(f - t)
            const pinned = doc.pins[guest.id] === seat.id
            const sel = selGuest === guest.id
            const nx = Math.cos(seat.angle)
            const ny = Math.sin(seat.angle)
            const ax = seat.x - nx * 0.05
            const ay = seat.y - ny * 0.05
            // names beside a rectangular side would overlap each other, so they run along the chair's axis
            const vertical = (seat.side === 'top' || seat.side === 'bottom') && Math.abs(ny) > 0.8
            const anchor = nx > 0.35 ? 'start' : nx < -0.35 ? 'end' : 'middle'
            const dragging = ghost?.gid === guest.id
            const lx = seat.x + nx * 0.58
            const ly = seat.y + ny * 0.58
            return (
              <g key={guest.id} opacity={dragging ? 0.35 : 1}
                onPointerDown={(e) => seatsMode && begin(e, { kind: 'guest', gid: guest.id, sx: e.clientX, sy: e.clientY, active: false })}
                onPointerEnter={() => set({ hoverSeat: seat.id })}
                onPointerLeave={() => set({ hoverSeat: null })}
                style={{ cursor: seatsMode ? 'grab' : 'default' }}
              >
                {showSat && dev !== null && <circle cx={ax} cy={ay} r={0.2} fill="none" stroke={ringColor(dev)} strokeWidth={0.05} />}
                {sel && <circle cx={ax} cy={ay} r={0.28} fill="none" stroke="#5b8def" strokeWidth={0.04} />}
                <circle cx={ax} cy={ay} r={0.165} fill={color} stroke="#ffffffcc" strokeWidth={0.02} />
                <text x={ax} y={ay + 0.05} textAnchor="middle" fontSize={0.13} fontWeight={700} fill={textOn(color)} pointerEvents="none">{initials(guest.name)}</text>
                {pinned && <text x={ax + 0.13} y={ay - 0.1} fontSize={0.16} pointerEvents="none">📌</text>}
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

          {/* handles for the selected table/decor */}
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
        <button onClick={() => setView((v) => ({ ...v, k: Math.min(220, v.k * 1.25), x: size.w / 2 - (size.w / 2 - v.x) * 1.25, y: size.h / 2 - (size.h / 2 - v.y) * 1.25 }))}>＋</button>
        <button onClick={() => setView((v) => ({ ...v, k: Math.max(8, v.k / 1.25), x: size.w / 2 - (size.w / 2 - v.x) / 1.25, y: size.h / 2 - (size.h / 2 - v.y) / 1.25 }))}>－</button>
      </div>
      <Legend />
    </div>
  )
}

function Legend() {
  const groups = useStore((s) => s.doc.groups)
  const showSat = useStore((s) => s.showSatisfaction)
  return (
    <div className="legend">
      {groups.map((g) => (
        <span key={g.id}><i style={{ background: g.color }} />{g.name}</span>
      ))}
      {showSat && (
        <>
          <span className="sep" />
          <span title="Ring colour shows how close each guest's share of known neighbours is to their target"><b>Ring = share of neighbours known vs target:</b></span>
          <span><i className="ring" style={{ borderColor: '#3fae6a' }} />within 15 pts</span>
          <span><i className="ring" style={{ borderColor: '#e0a526' }} />15–30 pts off</span>
          <span><i className="ring" style={{ borderColor: '#d8504a' }} />over 30 pts off</span>
        </>
      )}
    </div>
  )
}
