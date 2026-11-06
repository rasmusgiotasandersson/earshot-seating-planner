import { tableDims } from '../model/geometry'
import type { ChairStyle, Decor, Room, Table, TableStyle } from '../model/types'

export const TABLE_STYLES: { id: TableStyle; label: string }[] = [
  { id: 'linen', label: 'White linen' },
  { id: 'wood', label: 'Oak' },
  { id: 'dark', label: 'Black lacquer' },
  { id: 'marble', label: 'Marble' },
  { id: 'walnut', label: 'Smoked walnut' },
  { id: 'blush', label: 'Rose linen' },
  { id: 'sage', label: 'Sage linen' },
]
export const CHAIR_STYLES: { id: ChairStyle; label: string }[] = [
  { id: 'chiavari', label: 'Gold chiavari' },
  { id: 'banquet', label: 'Velvet banquet' },
  { id: 'wood', label: 'Wooden' },
  { id: 'stool', label: 'Round stool' },
  { id: 'bentwood', label: 'Bentwood bistro' },
  { id: 'crossback', label: 'Cross-back' },
  { id: 'ghost', label: 'Ivory slipcover' },
  { id: 'wishbone', label: 'Wishbone' },
]

export function FurnitureDefs() {
  return (
    <>
      <filter id="soft-shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx={0} dy={0.06} stdDeviation={0.1} floodColor="#000" floodOpacity={0.35} />
      </filter>
      <filter id="table-shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx={0.04} dy={0.085} stdDeviation={0.095} floodColor="#1b1209" floodOpacity={0.34} />
      </filter>
      <filter id="chair-shadow" x="-40%" y="-40%" width="180%" height="180%">
        <feDropShadow dx={0.01} dy={0.03} stdDeviation={0.03} floodColor="#000" floodOpacity={0.35} />
      </filter>
      <linearGradient id="tbl-linen" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fffdf8" />
        <stop offset="1" stopColor="#ece5d6" />
      </linearGradient>
      <linearGradient id="tbl-wood" x1="0" y1="0" x2="1" y2="0.2">
        <stop offset="0" stopColor="#c08a52" />
        <stop offset="0.5" stopColor="#a8733f" />
        <stop offset="1" stopColor="#b58049" />
      </linearGradient>
      <linearGradient id="tbl-dark" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#3b3f48" />
        <stop offset="1" stopColor="#17181c" />
      </linearGradient>
      <linearGradient id="tbl-marble" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fafafb" />
        <stop offset="1" stopColor="#d9dde4" />
      </linearGradient>
      <linearGradient id="tbl-walnut" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#68452f"/><stop offset="0.5" stopColor="#875b3c"/><stop offset="1" stopColor="#5b3c2b"/></linearGradient>
      <linearGradient id="tbl-blush" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff7f2"/><stop offset="1" stopColor="#e8c9c1"/></linearGradient>
      <linearGradient id="tbl-sage" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#eef0e6"/><stop offset="1" stopColor="#c4d0c1"/></linearGradient>
      <linearGradient id="tbl-light" x1="0" y1="0" x2="0.9" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.28"/><stop offset="0.48" stopColor="#fff" stopOpacity="0.04"/><stop offset="1" stopColor="#26190e" stopOpacity="0.08"/></linearGradient>
      <linearGradient id="chair-light" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.35"/><stop offset="0.55" stopColor="#fff" stopOpacity="0.02"/><stop offset="1" stopColor="#21150e" stopOpacity="0.12"/></linearGradient>
      <linearGradient id="chair-wood" x1="0" y1="0" x2="0.9" y2="1"><stop offset="0" stopColor="#e1bd88"/><stop offset="0.55" stopColor="#c49a64"/><stop offset="1" stopColor="#997044"/></linearGradient>
      <linearGradient id="chair-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f8dc78"/><stop offset="0.5" stopColor="#d3a735"/><stop offset="1" stopColor="#9a6d1e"/></linearGradient>
      <linearGradient id="chair-velvet" x1="0" y1="0" x2="0.9" y2="1"><stop offset="0" stopColor="#8c3b50"/><stop offset="0.5" stopColor="#642238"/><stop offset="1" stopColor="#3f1425"/></linearGradient>
      <linearGradient id="chair-ivory" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fffef9"/><stop offset="0.7" stopColor="#ede7da"/><stop offset="1" stopColor="#d4cbbb"/></linearGradient>
      <linearGradient id="gloss" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity={0.32} />
        <stop offset="0.45" stopColor="#fff" stopOpacity={0.04} />
        <stop offset="1" stopColor="#fff" stopOpacity={0} />
      </linearGradient>
      <pattern id="grain" width={0.9} height={0.12} patternUnits="userSpaceOnUse">
        <path d="M0 0.025C0.3 0.005 0.6 0.045 0.9 0.025M0 0.052C0.25 0.07 0.55 0.035 0.9 0.058M0 0.09C0.25 0.1 0.55 0.07 0.9 0.09" stroke="#422815" strokeOpacity={0.28} strokeWidth={0.006} fill="none" />
        <path d="M0 0.038C0.3 0.023 0.6 0.055 0.9 0.038" stroke="#f3d1a4" strokeOpacity={0.25} strokeWidth={0.004} fill="none" />
      </pattern>
      <pattern id="linen-weave" width={0.055} height={0.055} patternUnits="userSpaceOnUse">
        <path d="M0 0.014H0.055M0 0.042H0.055" stroke="#9b8c76" strokeOpacity={0.16} strokeWidth={0.004}/>
        <path d="M0.014 0V0.055M0.042 0V0.055" stroke="#fff" strokeOpacity={0.38} strokeWidth={0.004}/>
      </pattern>
      <pattern id="veins" width={1.6} height={1.6} patternUnits="userSpaceOnUse">
        <path d="M0 0.3C0.4 0.5 0.7 0.1 1.1 0.5S1.5 0.9 1.6 1M0.2 1.6C0.5 1.1 0.8 1.3 1.2 0.9" stroke="#8c94a3" strokeOpacity={0.4} strokeWidth={0.012} fill="none" />
        <path d="M0 0.31C0.4 0.51 0.7 0.11 1.1 0.51S1.5 0.91 1.6 1.01" stroke="#fff" strokeOpacity={0.55} strokeWidth={0.005} fill="none" />
        <path d="M0.18 1.58C0.5 1.08 0.8 1.28 1.2 0.88" stroke="#fff" strokeOpacity={0.48} strokeWidth={0.005} fill="none" />
      </pattern>
      <radialGradient id="stage-fill" cx="50%" cy="40%" r="80%">
        <stop offset="0" stopColor="#4a3a5a" />
        <stop offset="1" stopColor="#2a2034" />
      </radialGradient>
      <linearGradient id="dance" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#2c3350" />
        <stop offset="0.5" stopColor="#4a3a7a" />
        <stop offset="1" stopColor="#2c4f6e" />
      </linearGradient>
    </>
  )
}

function Shape({ t, inset = 0, ...rest }: { t: Table; inset?: number } & React.SVGProps<SVGElement>) {
  const d = tableDims(t)
  const p = rest as Record<string, unknown>
  if (t.kind === 'rect')
    return <rect x={-d.w / 2 + inset} y={-d.h / 2 + inset} width={d.w - 2 * inset} height={d.h - 2 * inset} rx={0.05} {...p} />
  const r = d.r - inset
  if (t.kind === 'round') return <circle r={r} {...p} />
  return <path d={`M${-r} 0A${r} ${r} 0 0 1 ${r} 0Z`} {...p} />
}

const BASE: Record<TableStyle, string> = { linen: 'url(#tbl-linen)', wood: 'url(#tbl-wood)', dark: 'url(#tbl-dark)', marble: 'url(#tbl-marble)', walnut: 'url(#tbl-walnut)', blush: 'url(#tbl-blush)', sage: 'url(#tbl-sage)' }

export function TableBody({ t, room, selected, reserved, printFriendly = false }: { t: Table; room: Room; selected: boolean; reserved?: boolean; printFriendly?: boolean }) {
  const style = room.tableStyle
  const d = tableDims(t)
  return (
    <g transform={`translate(${t.x} ${t.y}) rotate(${t.rot})`}>
      {printFriendly ? <Shape t={t} fill="#fff" stroke="#111" strokeWidth={0.035} /> : <>
      <g filter="url(#table-shadow)">
        <Shape t={t} fill={BASE[style]} stroke={style === 'linen' ? '#cfc6b2' : '#00000033'} strokeWidth={0.015} />
      </g>
      {(style === 'wood' || style === 'walnut') && <Shape t={t} fill="url(#grain)" />}
      {style === 'marble' && <Shape t={t} fill="url(#veins)" />}
      {style === 'linen' && <Shape t={t} inset={0.07} fill="none" stroke="#d8cfbb" strokeWidth={0.012} />}
      {style === 'dark' && <Shape t={t} inset={0.04} fill="none" stroke="#ffffff22" strokeWidth={0.01} />}
      {(style === 'blush' || style === 'sage') && <Shape t={t} inset={0.07} fill="none" stroke={style === 'blush' ? '#d4aaa0' : '#a9b8a8'} strokeWidth={0.012} />}
      {(style === 'linen' || style === 'blush' || style === 'sage') && <Shape t={t} fill="url(#linen-weave)" />}
      {room.tableColor && room.tableColor !== 'natural' && <Shape t={t} fill={SURFACE_TINTS[room.tableColor]} opacity={0.2} style={{ mixBlendMode: 'multiply' }} />}
      <Shape t={t} fill="url(#tbl-light)" />
      <Shape t={t} inset={0.008} fill="none" stroke="#30271f" strokeOpacity={0.78} strokeWidth={0.018} />
      <Shape t={t} inset={0.025} fill="none" stroke="#ffffff" strokeOpacity={0.33} strokeWidth={0.008} />
      <Shape t={t} fill="url(#gloss)" />
      {reserved && <Shape t={t} fill="#e0a52622" stroke="#e0a526" strokeWidth={0.05} strokeDasharray="0.1 0.07" />}
      {selected && <Shape t={t} fill="none" stroke="#5b8def" strokeWidth={0.05} strokeDasharray="0.12 0.08" />}
      <TableDecoration t={t} d={d} kind={room.tableDecor ?? (room.centerpieces ? 'flowers' : 'none')} />
      </>}
    </g>
  )
}

function TableDecoration({ t, d, kind }: { t: Table; d: ReturnType<typeof tableDims>; kind: string }) {
  if (kind === 'none') return null
  const count = Math.max(1, Math.floor(d.w / 2.2))
  const positions = t.kind === 'rect'
    ? Array.from({ length: count }, (_, i) => -d.w / 2 + ((i + 0.5) * d.w) / count)
    : [0]
  return <g>{positions.map((x, i) => {
    const y = t.kind === 'half' ? -d.r * 0.4 : 0
    return <g key={i} transform={`translate(${x} ${y})`}>
      {kind === 'flowers' && <>
        <ellipse cy="0.07" rx="0.17" ry="0.08" fill="#b6a78e" stroke="#756b5b" strokeWidth="0.018" />
        <path d="M-0.1 0.04L-0.07-0.18M0 0.04L0.02-0.23M0.1 0.04L0.08-0.16" stroke="#52714b" strokeWidth="0.018" />
        <path d="M-0.07-0.14Q-0.25-0.32-0.16-0.4Q-0.02-0.43-0.02-0.2M0.02-0.19Q0.1-0.43 0.24-0.36Q0.3-0.25 0.06-0.12" fill="#d7b7a1" stroke="#9d766d" strokeWidth="0.018" />
        <circle cx="0.01" cy="-0.29" r="0.11" fill="#e5c6ab" stroke="#a98570" strokeWidth="0.016" />
      </>}
      {kind === 'candles' && <>
        <ellipse cy="0.05" rx="0.22" ry="0.1" fill="#c9b894" stroke="#8a7e68" strokeWidth="0.018" />
        <rect x="-0.13" y="-0.23" width="0.09" height="0.25" rx="0.02" fill="#fff4d8" stroke="#c8b994" strokeWidth="0.012" />
        <rect x="0.04" y="-0.3" width="0.09" height="0.32" rx="0.02" fill="#fff4d8" stroke="#c8b994" strokeWidth="0.012" />
        <path d="M-0.085-0.24Q-0.14-0.32-0.085-0.37Q-0.03-0.32-0.085-0.24M0.085-0.31Q0.03-0.39 0.085-0.44Q0.14-0.39 0.085-0.31" fill="#e9a94c" />
      </>}
      {kind === 'lamp' && <>
        <ellipse cy="0.08" rx="0.2" ry="0.07" fill="#9c8a6f" stroke="#625542" strokeWidth="0.018" />
        <path d="M-0.13-0.12Q0-0.28 0.13-0.12L0.08 0.02H-0.08Z" fill="#f5e8c9" stroke="#988464" strokeWidth="0.016" />
        <path d="M-0.07 0.01V0.07M0.07 0.01V0.07" stroke="#7a6343" strokeWidth="0.018" />
        <circle cy="-0.1" r="0.045" fill="#f4c76e" opacity="0.72" />
      </>}
      {kind === 'bread' && <>
        <ellipse rx="0.28" ry="0.19" fill="#b89463" stroke="#785c3b" strokeWidth="0.025" />
        <ellipse rx="0.22" ry="0.13" fill="#d8bc8f" stroke="#f0dfbd" strokeWidth="0.018" />
        <path d="M-0.13 0.02Q-0.16-0.06-0.1-0.1Q-0.03-0.14 0-0.04Q0.06-0.14 0.13-0.1Q0.2-0.04 0.13 0.04" fill="#c99151" stroke="#9b6d3e" strokeWidth="0.012" />
      </>}
      {kind === 'water' && <>
        <path d="M-0.1-0.25H0.1L0.08-0.14Q0.21-0.05 0.17 0.14Q0.14 0.24 0 0.24Q-0.14 0.24-0.17 0.14Q-0.21-0.05-0.08-0.14Z" fill="#d9edf0" fillOpacity="0.8" stroke="#718b91" strokeWidth="0.018" />
        <path d="M-0.14 0.05Q0 0.09 0.14 0.05" fill="none" stroke="#82b7c4" strokeWidth="0.035" />
        <path d="M-0.08-0.25V-0.32H0.08V-0.25" fill="none" stroke="#718b91" strokeWidth="0.018" />
      </>}
    </g>
  })}</g>
}

export const SURFACE_TINTS = { natural: 'transparent', blue: '#6c9ecb', green: '#7da783', rose: '#d88991', slate: '#73808d' }

/** A plate and cutlery at a chair, on the table side. */
export function PlaceSetting({ x, y, angle }: { x: number; y: number; angle: number }) {
  const deg = (angle * 180) / Math.PI + 90
  return (
    <g transform={`translate(${x} ${y}) rotate(${deg})`} pointerEvents="none">
      <g transform="translate(0 0.43)">
        <circle r={0.128} fill="#fff" stroke="#342d27" strokeWidth={0.014} />
        <circle r={0.112} fill="none" stroke="#a69d90" strokeWidth={0.006} />
        <circle r={0.077} fill="none" stroke="#c6beb2" strokeWidth={0.005} />
        <path d="M-0.17 -0.075V0.075M-0.19 -0.045V-0.015M-0.19 0.015V0.045" fill="none" stroke="#38322d" strokeWidth={0.012} strokeLinecap="round" />
        <path d="M0.16 -0.075V0.075Q0.19 0.03 0.16 -0.015" fill="none" stroke="#38322d" strokeWidth={0.012} strokeLinecap="round" />
      </g>
    </g>
  )
}

export function Chair({ style, x, y, angle, ghost, tint, color = 'natural', small, printFriendly = false }: { style: ChairStyle; x: number; y: number; angle: number; ghost?: boolean; tint?: string; color?: keyof typeof SURFACE_TINTS; small?: boolean; printFriendly?: boolean }) {
  const deg = (angle * 180) / Math.PI + 90
  return (
    <g transform={`translate(${x} ${y}) rotate(${deg}) scale(${small ? 0.72 : 1})`} opacity={ghost ? 0.22 : 1} filter={ghost ? undefined : 'url(#chair-shadow)'}>
      {printFriendly ? <><rect x={-0.19} y={-0.17} width={0.38} height={0.35} rx={0.02} fill="#fff" stroke="#111" strokeWidth={0.025}/><path d="M-0.19 -0.17V-0.25Q0 -0.34 0.19 -0.25V-0.17" fill="#fff" stroke="#111" strokeWidth={0.025}/></> : <>
      {style === 'wood' && (
        <>
          <rect x={-0.2} y={-0.19} width={0.4} height={0.4} rx={0.05} fill="url(#chair-wood)" stroke="#7a5430" strokeWidth={0.012} />
          <rect x={-0.2} y={-0.27} width={0.4} height={0.07} rx={0.03} fill="#8e6338" stroke="#5e3f20" strokeWidth={0.01} />
          <path d="M-0.12 -0.1H0.12M-0.12 0H0.12M-0.12 0.1H0.12" stroke="#a7804f" strokeWidth={0.008} />
        </>
      )}
      {style === 'banquet' && (
        <>
          <rect x={-0.205} y={-0.2} width={0.41} height={0.42} rx={0.07} fill={tint ?? 'url(#chair-velvet)'} stroke="#3a0f1d" strokeWidth={0.012} />
          <rect x={-0.19} y={-0.29} width={0.38} height={0.1} rx={0.05} fill={tint ?? '#7d2a43'} stroke="#3a0f1d" strokeWidth={0.012} />
          <path d="M-0.13 -0.17Q0 -0.22 0.13 -0.17" fill="none" stroke="#e5a7b4" strokeOpacity={0.42} strokeWidth={0.018} strokeLinecap="round" />
          <ellipse cx={-0.05} cy={0.0} rx={0.09} ry={0.12} fill="#fff" opacity={0.1} />
        </>
      )}
      {style === 'chiavari' && (
        <>
          <rect x={-0.19} y={-0.18} width={0.38} height={0.38} rx={0.045} fill="url(#chair-gold)" stroke="#8d6a14" strokeWidth={0.012} />
          <rect x={-0.15} y={-0.14} width={0.3} height={0.3} rx={0.04} fill="#f6efdc" stroke="#e6d9b3" strokeWidth={0.008} />
          <path d="M-0.19 -0.2Q0 -0.34 0.19 -0.2" fill="none" stroke="#d4a93c" strokeWidth={0.035} strokeLinecap="round" />
          <path d="M-0.19 -0.2Q0 -0.34 0.19 -0.2" fill="none" stroke="#fff3b8" strokeWidth={0.01} strokeLinecap="round" opacity={0.7} />
        </>
      )}
      {style === 'stool' && (
        <>
          <circle r={0.2} fill="#3a3d45" stroke="#17181c" strokeWidth={0.012} />
          <circle r={0.15} fill="none" stroke="#ffffff30" strokeWidth={0.01} />
          <ellipse cx={-0.06} cy={-0.07} rx={0.07} ry={0.05} fill="#fff" opacity={0.15} />
        </>
      )}
      {style === 'bentwood' && <><circle r={0.19} fill="#a76b3e" stroke="#5f3923" strokeWidth={0.025}/><circle r={0.12} fill="#c58d5e"/><path d="M-0.15 -0.1Q0 -0.33 0.15 -0.1" fill="none" stroke="#70452a" strokeWidth={0.035} strokeLinecap="round"/></>}
      {style === 'crossback' && <><rect x={-0.19} y={-0.18} width={0.38} height={0.38} rx={0.05} fill="#bd9362" stroke="#69492f" strokeWidth={0.018}/><path d="M-0.14 -0.14L0.14 -0.02M0.14 -0.14L-0.14 -0.02" stroke="#775337" strokeWidth={0.035}/><rect x={-0.2} y={-0.27} width={0.4} height={0.09} rx={0.04} fill="#8a6240"/></>}
      {style === 'ghost' && <><rect x={-0.2} y={-0.2} width={0.4} height={0.42} rx={0.09} fill="url(#chair-ivory)" stroke="#c9c0ae" strokeWidth={0.014}/><path d="M-0.2 -0.16Q0 -0.34 0.2 -0.16" fill="#fffdf7" stroke="#d8d0c1" strokeWidth={0.018}/><path d="M-0.12 -0.12V0.08M0.12 -0.12V0.08" stroke="#e3dccf" strokeWidth={0.012}/></>}
      {style === 'wishbone' && <><rect x={-0.18} y={-0.16} width={0.36} height={0.34} rx={0.06} fill="#c6a47c" stroke="#795c3d" strokeWidth={0.015}/><path d="M-0.18 -0.14Q-0.22 -0.34 0 -0.3Q0.22 -0.34 0.18 -0.14M-0.12 -0.08L0 0.02L0.12 -0.08" fill="none" stroke="#76583b" strokeWidth={0.025} strokeLinecap="round"/></>}
      {color !== 'natural' && <rect x={-0.17} y={-0.16} width={0.34} height={0.31} rx={0.06} fill={SURFACE_TINTS[color]} opacity={0.24} style={{ mixBlendMode: 'multiply' }} pointerEvents="none" />}
      {!printFriendly && <path d="M-0.15 -0.15Q0 -0.2 0.15 -0.15" fill="none" stroke="url(#chair-light)" strokeWidth={0.035} strokeLinecap="round" pointerEvents="none" />}
      </>}
    </g>
  )
}

export function DecorShape({ c, selected }: { c: Decor; selected: boolean }) {
  const sel = selected ? { stroke: '#5b8def', strokeWidth: 0.05, strokeDasharray: '0.12 0.08' } : {}
  const label = (
    <text y={0.05} textAnchor="middle" fontSize={Math.min(0.3, c.h * 0.4)} fill="#171411" stroke="#fff" strokeOpacity={0.98} strokeWidth={0.13} strokeLinejoin="round" paintOrder="stroke" fontWeight={700} pointerEvents="none" style={{ letterSpacing: '0.05em' }}>
      {c.name.toUpperCase()}
    </text>
  )
  return (
    <g transform={`translate(${c.x} ${c.y}) rotate(${c.rot})`}>
      {c.kind === 'stage' && (
        <g filter="url(#table-shadow)">
          <rect x={-c.w / 2} y={-c.h / 2} width={c.w} height={c.h} rx={0.06} fill="url(#stage-fill)" stroke="#6d5a85" strokeWidth={0.03} />
          <rect x={-c.w / 2 + 0.1} y={-c.h / 2 + 0.1} width={c.w - 0.2} height={c.h - 0.2} fill="none" stroke="#ffffff20" strokeWidth={0.015} />
          {label}
        </g>
      )}
      {c.kind === 'dancefloor' && (
        <g>
          <rect x={-c.w / 2} y={-c.h / 2} width={c.w} height={c.h} rx={0.05} fill="url(#dance)" stroke="#ffffff40" strokeWidth={0.02} />
          {Array.from({ length: Math.floor(c.w / 0.6) }, (_, i) =>
            Array.from({ length: Math.floor(c.h / 0.6) }, (_, j) => (
              <rect key={`${i}-${j}`} x={-c.w / 2 + 0.06 + i * 0.6} y={-c.h / 2 + 0.06 + j * 0.6} width={0.5} height={0.5} fill={(i + j) % 2 ? '#ffffff14' : '#ffffff05'} />
            )),
          )}
          {label}
        </g>
      )}
      {(c.kind === 'bar' || c.kind === 'buffet') && (
        <g filter="url(#table-shadow)">
          <rect x={-c.w / 2} y={-c.h / 2} width={c.w} height={c.h} rx={0.06} fill={c.kind === 'bar' ? '#4a3223' : '#6b6f78'} stroke="#00000055" strokeWidth={0.02} />
          <rect x={-c.w / 2 + 0.05} y={-c.h / 2 + 0.05} width={c.w - 0.1} height={c.h - 0.1} rx={0.04} fill="url(#gloss)" />
          {label}
        </g>
      )}
      {c.kind === 'piano' && (
        <g filter="url(#table-shadow)">
          <path d={`M${-c.w / 2} ${-c.h / 2}H${c.w / 2}V${c.h / 2 - 0.3}Q${c.w / 4} ${c.h / 2 + 0.1} ${-c.w / 2} ${c.h / 2}Z`} fill="#16171b" />
          <rect x={-c.w / 2} y={-c.h / 2} width={c.w} height={0.14} fill="#f4f1e8" />
        </g>
      )}
      {c.kind === 'door' && (
        <g>
          <rect x={-c.w / 2} y={-c.h / 2} width={c.w} height={c.h} fill="#e9d9b6" stroke="#6b5430" strokeWidth={0.02} />
          <path transform={`scale(${c.flip ? -1 : 1} ${c.outward ? -1 : 1})`} d={`M${-c.w / 2} ${c.h / 2}A${c.w} ${c.w} 0 0 1 0 ${-c.w + c.h / 2}`} fill="none" stroke="#6b5430" strokeWidth={0.015} strokeDasharray="0.06 0.05" />
          <text y={-0.35} textAnchor="middle" fontSize={0.22} fill="#171411" stroke="#fff" strokeWidth={0.12} strokeLinejoin="round" paintOrder="stroke" fontWeight={700}>{c.name}</text>
        </g>
      )}
      {c.kind === 'window' && (
        <g>
          <rect x={-c.w / 2} y={-c.h / 2} width={c.w} height={c.h} fill="#bfe3f5" stroke="#f4f1e8" strokeWidth={0.06} />
          <path d={`M0 ${-c.h / 2}V${c.h / 2}`} stroke="#f4f1e8" strokeWidth={0.04} />
        </g>
      )}
      {c.kind === 'pillar' && <circle r={c.w / 2} fill="#d6d3cc" stroke="#8d8a82" strokeWidth={0.03} filter="url(#table-shadow)" />}
      {c.kind === 'plant' && (
        <g filter="url(#table-shadow)">
          <circle r={c.w / 2} fill="#2f6b3f" />
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <ellipse key={a} cx={0.18 * Math.cos((a * Math.PI) / 180)} cy={0.18 * Math.sin((a * Math.PI) / 180)} rx={0.17} ry={0.08} transform={`rotate(${a} ${0.18 * Math.cos((a * Math.PI) / 180)} ${0.18 * Math.sin((a * Math.PI) / 180)})`} fill="#3f8f55" opacity={0.9} />
          ))}
          <circle r={0.07} fill="#5db074" />
        </g>
      )}
      {c.kind === 'rug' && (
        <g>
          <rect x={-c.w / 2} y={-c.h / 2} width={c.w} height={c.h} rx={0.05} fill="#7a2f45" stroke="#d9b86a" strokeWidth={0.04} />
          <rect x={-c.w / 2 + 0.2} y={-c.h / 2 + 0.2} width={c.w - 0.4} height={c.h - 0.4} fill="none" stroke="#d9b86a" strokeWidth={0.015} />
        </g>
      )}
      {selected && <rect x={-c.w / 2 - 0.05} y={-c.h / 2 - 0.05} width={c.w + 0.1} height={c.h + 0.1} fill="none" {...sel} pointerEvents="none" />}
    </g>
  )
}
