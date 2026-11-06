import type { FloorStyle, Room } from '../model/types'

/** Deterministic pseudo-random so textures don't change between renders. */
function rnd(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

const PLANK_TONES = ['#a87545', '#bd8c55', '#d0a16a', '#ab7948', '#c6985f', '#b88750']

function Planks() {
  const r = rnd(7)
  const rows = 12
  const h = 0.19
  const len = 1.4
  const width = len * 6
  const stagger = [0, 0.47, 0.94, 0.24, 0.71, 1.18, 0.35, 0.82, 0.12, 0.59, 1.06, 0.24, 0.71, 1.18]
  const items: React.ReactNode[] = []
  for (let i = 0; i < rows; i++) {
    const y = i * h
    const off = stagger[i]
    for (let board = -1; board < 8; board++) {
      const x = board * len - off
      const boardIndex = ((board % 6) + 6) % 6
      const boardRandom = rnd(100 + i * 19 + boardIndex * 43)
      const tone = PLANK_TONES[(boardIndex * 5 + i * 3) % PLANK_TONES.length]
      const grain = boardRandom() > 0.5 ? '#704a2a' : '#f5d6a7'
      const gx = x + 0.08 + boardRandom() * 0.15
      const gy = y + h * (0.22 + boardRandom() * 0.1)
      items.push(<g key={`${i}-${board}`}>
        <rect x={x + 0.01} y={y + 0.01} width={len - 0.02} height={h - 0.02} fill={tone} stroke="#694725" strokeOpacity={0.46} strokeWidth={0.009} />
        <rect x={x + 0.018} y={y + 0.018} width={len - 0.036} height={h - 0.036} fill="url(#oak-board-light)" />
        <path d={`M${gx} ${gy}q0.28 ${-0.025 + boardRandom() * 0.05} 0.55 0t0.55 0t0.22 0M${x + 0.16} ${y + h * 0.72}q0.34 ${-0.018 + boardRandom() * 0.036} 0.68 0t0.5 0`} fill="none" stroke={grain} strokeOpacity={0.23} strokeWidth={0.007} />
        {boardRandom() > 0.86 && <g opacity="0.2"><ellipse cx={x + 0.52 + boardRandom() * 0.4} cy={y + h * 0.52} rx={0.055} ry={0.022} fill="none" stroke="#704a2c" strokeWidth={0.008} /><ellipse cx={x + 0.52 + boardRandom() * 0.4} cy={y + h * 0.52} rx={0.027} ry={0.009} fill="none" stroke="#704a2c" strokeWidth={0.006} /></g>}
        <path d={`M${x + 0.025} ${y + 0.019}H${x + len - 0.025}`} stroke="#f0d5ad" strokeOpacity={0.48} strokeWidth={0.006} />
        <path d={`M${x + 0.025} ${y + h - 0.02}H${x + len - 0.025}`} stroke="#694725" strokeOpacity={0.26} strokeWidth={0.006} />
      </g>)
    }
  }
  return (
    <pattern id="floor-planks" width={width} height={rows * h} patternUnits="userSpaceOnUse">
      {items}
    </pattern>
  )
}

function Checker() {
  const size = 0.6
  const tiles: React.ReactNode[] = []
  for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
    const x = col * size, y = row * size
    const light = (row + col) % 2 === 0
    tiles.push(<g key={`${row}-${col}`}>
      <rect x={x + 0.012} y={y + 0.012} width={size - 0.024} height={size - 0.024} rx={0.012} fill={light ? '#e8e2d6' : '#55534e'} stroke="#77746d" strokeWidth={0.012} />
      <rect x={x + 0.022} y={y + 0.022} width={size - 0.044} height={size - 0.044} fill={light ? 'url(#checker-light)' : 'url(#checker-dark)'} />
      <path d={`M${x + 0.035} ${y + 0.035}H${x + size - 0.035}M${x + 0.035} ${y + 0.035}V${y + size - 0.035}`} stroke={light ? '#fff' : '#a5a197'} strokeOpacity={light ? 0.5 : 0.22} strokeWidth={0.009} />
    </g>)
  }
  return (
    <pattern id="floor-checker" width={size * 4} height={size * 4} patternUnits="userSpaceOnUse">
      <rect width={size * 4} height={size * 4} fill="#8c887f" />
      {tiles}
    </pattern>
  )
}

function Tiles() {
  const r = rnd(11)
  const size = 0.5
  const count = 8
  const width = size * count
  const colors = ['#b9664c', '#c8795b', '#aa5a44', '#cd8264', '#b96f52', '#c27155', '#a95e49']
  const cells: React.ReactNode[] = []
  for (let row = 0; row < count; row++) for (let col = 0; col < count; col++) {
    const x = col * size, y = row * size
    const color = colors[Math.floor(r() * colors.length)]
    const cloud = ['#f4c3a0', '#8f493a', '#e4a27e', '#733d34'][Math.floor(r() * 4)]
    const cx = x + 0.12 + r() * 0.26, cy = y + 0.12 + r() * 0.26
    const rx = 0.08 + r() * 0.1, ry = 0.04 + r() * 0.08
    const wave = r() * 0.08 - 0.04
    cells.push(
      <g key={`${row}-${col}`}>
        <rect x={x + 0.018} y={y + 0.018} width={size - 0.036} height={size - 0.036} rx={0.018} fill={color} stroke="#744b3b" strokeOpacity={0.58} strokeWidth={0.012} />
        <rect x={x + 0.027} y={y + 0.027} width={size - 0.054} height={size - 0.054} rx={0.014} fill="url(#terracotta-glaze)" />
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} transform={`rotate(${r() * 180} ${cx} ${cy})`} fill={cloud} opacity={0.13 + r() * 0.08} />
        <path d={`M${x + 0.06} ${y + 0.16 + wave} Q${x + 0.2} ${y + 0.1 - wave} ${x + 0.32} ${y + 0.17 + wave} T${x + 0.44} ${y + 0.15}`} fill="none" stroke="#713d31" strokeOpacity={0.13} strokeWidth={0.009} />
        <path d={`M${x + 0.055} ${y + 0.445}H${x + 0.445}M${x + 0.055} ${y + 0.055}V${y + 0.445}`} fill="none" stroke="#f6cfb1" strokeOpacity={0.47} strokeWidth={0.009} />
        <path d={`M${x + 0.445} ${y + 0.055}V${y + 0.445}M${x + 0.055} ${y + 0.445}H${x + 0.445}`} fill="none" stroke="#713f32" strokeOpacity={0.33} strokeWidth={0.009} />
        {[0, 1, 2].map((n) => {
          const fx = x + 0.07 + r() * 0.36, fy = y + 0.07 + r() * 0.36
          return <circle key={n} cx={fx} cy={fy} r={0.005 + r() * 0.008} fill={n % 2 ? '#f8d6bd' : '#703b31'} opacity={0.2} />
        })}
      </g>,
    )
  }
  return (
    <pattern id="floor-tiles" width={width} height={width} patternUnits="userSpaceOnUse">
      <rect width={width} height={width} fill="#9b7c69" />
      {cells}
    </pattern>
  )
}

function Carpet() {
  const r = rnd(3)
  const details: React.ReactNode[] = []
  for (let i = 0; i < 240; i++) details.push(<circle key={`f${i}`} cx={r() * 2.4} cy={r() * 2.4} r={0.006 + r() * 0.009} fill={r() > 0.5 ? '#d495a5' : '#351c2a'} opacity={0.28} />)
  for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
    const x = col * 0.6 + 0.3, y = row * 0.6 + 0.3
    details.push(<g key={`m${row}-${col}`} transform={`translate(${x} ${y})`} fill="none" stroke="#d3a0aa" strokeOpacity="0.13" strokeWidth="0.012"><path d="M0 -0.19C0.13 -0.19 0.19 -0.13 0.19 0C0.19 0.13 0.13 0.19 0 0.19C-0.13 0.19 -0.19 0.13 -0.19 0C-0.19 -0.13 -0.13 -0.19 0 -0.19ZM0 -0.12C0.08 -0.12 0.12 -0.08 0.12 0C0.12 0.08 0.08 0.12 0 0.12"/><path d="M0 -0.23V0.23M-0.23 0H0.23"/></g>)
  }
  return (
    <pattern id="floor-carpet" width={2.4} height={2.4} patternUnits="userSpaceOnUse">
      <rect width={2.4} height={2.4} fill="#78394d" />
      <rect width={2.4} height={2.4} fill="url(#carpet-woven)" opacity="0.26" />
      {details}
    </pattern>
  )
}

function Concrete() {
  const r = rnd(5)
  const dots: React.ReactNode[] = []
  for (let i = 0; i < 300; i++) dots.push(<circle key={i} cx={r() * 4.8} cy={r() * 4.8} r={0.004 + r() * 0.012} fill={r() > 0.5 ? '#727579' : '#e1e0dc'} opacity={0.32} />)
  const clouds: React.ReactNode[] = []
  for (let i = 0; i < 9; i++) { const x = r() * 4.8, y = r() * 4.8; clouds.push(<ellipse key={i} cx={x} cy={y} rx={0.45 + r() * 0.65} ry={0.28 + r() * 0.42} fill={r() > 0.5 ? '#d0d0cc' : '#83868a'} opacity={0.09} />) }
  return (
    <pattern id="floor-concrete" width={4.8} height={4.8} patternUnits="userSpaceOnUse">
      <rect width={4.8} height={4.8} fill="#aaa9a5" />
      {clouds}
      {dots}
      <path d="M2.4 0V4.8M0 2.4H4.8" stroke="#777875" strokeOpacity="0.25" strokeWidth={0.012} />
      <path d="M2.412 0V4.8M0 2.412H4.8" stroke="#f0efeb" strokeOpacity="0.3" strokeWidth={0.008} />
    </pattern>
  )
}

function Marble() {
  const r = rnd(9)
  const veins: React.ReactNode[] = []
  for (let i = 0; i < 6; i++) {
    const x = r() * 2.4
    const y = r() * 2.4
    veins.push(
      <path key={i} d={`M${x} ${y} q ${0.4 + r() * 0.5} ${r() * 0.5 - 0.2} ${0.8 + r()} ${r() * 0.6 - 0.3} t ${0.6 + r() * 0.5} ${r() * 0.4 - 0.2}`} stroke="#8d95a3" strokeOpacity={0.35} strokeWidth={0.012 + r() * 0.012} fill="none" />,
    )
  }
  return (
    <pattern id="floor-marble" width={2.4} height={2.4} patternUnits="userSpaceOnUse">
      <rect width={2.4} height={2.4} fill="#eceef1" />
      {veins}
      <path d="M1.2 0V2.4M0 1.2H2.4" stroke="#b9bec8" strokeWidth={0.012} />
      <rect width={2.4} height={2.4} fill="none" stroke="#b9bec8" strokeWidth={0.02} />
    </pattern>
  )
}

function Herringbone() {
  const boards: React.ReactNode[] = []
  const tones = ['#ad7d4c', '#c3975e', '#b48350']
  for (let row = -2; row < 8; row++) for (let col = -2; col < 6; col++) {
    const x = col * 0.8 + (row % 2 === 0 ? 0 : 0.4), y = row * 0.2
    const tone = tones[(((col % 3) + 3) % 3 + row) % tones.length]
    boards.push(<g key={`${row}:${col}`}>
      <rect x={x + 0.008} y={y + 0.008} width={0.784} height={0.184} fill={tone} stroke="#684b30" strokeOpacity="0.5" strokeWidth="0.009" />
      <rect x={x + 0.018} y={y + 0.018} width={0.764} height={0.164} fill="url(#oak-board-light)" />
      <path d={`M${x + 0.06} ${y + 0.065}q0.2 -0.018 0.4 0t0.4 0M${x + 0.12} ${y + 0.14}q0.24 0.015 0.48 0`} fill="none" stroke="#704a2c" strokeOpacity="0.17" strokeWidth="0.006" />
      <path d={`M${x + 0.03} ${y + 0.02}H${x + 0.77}`} stroke="#f0d5ad" strokeOpacity="0.42" strokeWidth="0.006" />
    </g>)
  }
  return <pattern id="floor-herringbone" width={2.4} height={1.2} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width={2.4} height={1.2} fill="#98744f" />{boards}</pattern>
}

function Terrazzo() {
  const r = rnd(27)
  const chips: React.ReactNode[] = []
  for (let i = 0; i < 260; i++) {
    const x = r() * 4, y = r() * 4
    const large = i % 8 === 0
    const rx = large ? 0.035 + r() * 0.035 : 0.012 + r() * 0.025
    const ry = large ? 0.022 + r() * 0.03 : 0.008 + r() * 0.02
    chips.push(<g key={i} transform={`rotate(${r() * 180} ${x} ${y})`}>
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={['#a76655', '#55796f', '#c5a45f', '#727f91', '#d4c7af', '#895e50'][i % 6]} opacity={0.68} />
      {large && <ellipse cx={x - 0.006} cy={y - 0.004} rx={rx * 0.48} ry={ry * 0.48} fill="#f3eee5" opacity="0.2" />}
    </g>)
  }
  return <pattern id="floor-terrazzo" width={4} height={4} patternUnits="userSpaceOnUse"><rect width={4} height={4} fill="#e9e3d8" /><rect width={4} height={4} fill="url(#terrazzo-cloud)" opacity="0.22" />{chips}</pattern>
}

function Sage() {
  const r = rnd(41)
  const tiles: React.ReactNode[] = []
  const size = 0.66
  for (let row = 0; row < 6; row++) for (let col = 0; col < 6; col++) {
    const x = col * size, y = row * size
    const colors = ['#7f9185', '#87998d', '#788b80', '#8a9b90', '#829487']
    const color = colors[Math.floor(r() * colors.length)]
    const veinY = y + 0.12 + r() * 0.42
    tiles.push(<g key={`${row}-${col}`}>
      <rect x={x + 0.015} y={y + 0.015} width={size - 0.03} height={size - 0.03} rx="0.014" fill={color} stroke="#52665b" strokeOpacity="0.48" strokeWidth="0.012" />
      <rect x={x + 0.024} y={y + 0.024} width={size - 0.048} height={size - 0.048} fill="url(#sage-stone)" />
      <path d={`M${x + 0.08} ${veinY}q0.18 -0.07 0.34 0t0.17 0.03`} fill="none" stroke="#d4d7c9" strokeOpacity="0.2" strokeWidth="0.009" />
      {Array.from({ length: 3 }, (_, n) => <circle key={n} cx={x + 0.1 + r() * 0.45} cy={y + 0.1 + r() * 0.45} r={0.005 + r() * 0.008} fill="#d7d9cc" opacity="0.26" />)}
      <path d={`M${x + 0.035} ${y + 0.035}H${x + size - 0.035}M${x + 0.035} ${y + 0.035}V${y + size - 0.035}`} stroke="#e1e2d8" strokeOpacity="0.4" strokeWidth="0.008" />
    </g>)
  }
  return <pattern id="floor-sage" width={size * 6} height={size * 6} patternUnits="userSpaceOnUse"><rect width={size * 6} height={size * 6} fill="#657a6e" />{tiles}</pattern>
}

export const FLOORS: { id: FloorStyle; label: string; wall: string }[] = [
  { id: 'planks', label: 'Oak planks', wall: '#5b4026' },
  { id: 'checker', label: 'Checkerboard', wall: '#4b463c' },
  { id: 'tiles', label: 'Terracotta', wall: '#4a2c20' },
  { id: 'carpet', label: 'Burgundy carpet', wall: '#3d1b29' },
  { id: 'concrete', label: 'Polished concrete', wall: '#3f4144' },
  { id: 'marble', label: 'Marble', wall: '#5a5f69' },
  { id: 'herringbone', label: 'Herringbone oak', wall: '#59402d' },
  { id: 'terrazzo', label: 'Terrazzo', wall: '#77756e' },
  { id: 'sage', label: 'Sage stone', wall: '#4e6257' },
]

export function FloorDefs() {
  return (
    <>
      <Planks />
      <Checker />
      <Tiles />
      <Carpet />
      <Concrete />
      <Marble />
      <Herringbone />
      <Terrazzo />
      <Sage />
      <radialGradient id="room-vignette" cx="50%" cy="45%" r="75%">
        <stop offset="48%" stopColor="#fff" stopOpacity="0.08" />
        <stop offset="100%" stopColor="#20160f" stopOpacity="0.15" />
      </radialGradient>
      <linearGradient id="floor-light" x1="0" y1="0" x2="0.9" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.2"/><stop offset="0.52" stopColor="#fff" stopOpacity="0.035"/><stop offset="1" stopColor="#24180f" stopOpacity="0.09"/></linearGradient>
      <linearGradient id="terracotta-glaze" x1="0" y1="0" x2="0.9" y2="1"><stop offset="0" stopColor="#fff4e9" stopOpacity="0.23"/><stop offset="0.38" stopColor="#fff" stopOpacity="0.035"/><stop offset="1" stopColor="#5b3028" stopOpacity="0.18"/></linearGradient>
      <linearGradient id="oak-board-light" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f5d8ac" stopOpacity="0.15"/><stop offset="0.46" stopColor="#fff" stopOpacity="0.015"/><stop offset="1" stopColor="#654322" stopOpacity="0.12"/></linearGradient>
      <linearGradient id="checker-light" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.14"/><stop offset="1" stopColor="#8f897e" stopOpacity="0.06"/></linearGradient>
      <linearGradient id="checker-dark" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.07"/><stop offset="1" stopColor="#191918" stopOpacity="0.1"/></linearGradient>
      <pattern id="carpet-woven" width="0.035" height="0.035" patternUnits="userSpaceOnUse"><path d="M0 0.01H0.035M0.01 0V0.035" stroke="#e2b0b9" strokeOpacity="0.18" strokeWidth="0.008"/><path d="M0 0.027H0.035" stroke="#321e29" strokeOpacity="0.2" strokeWidth="0.006"/></pattern>
      <linearGradient id="marble-polish" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.25"/><stop offset="0.5" stopColor="#fff" stopOpacity="0.015"/><stop offset="1" stopColor="#7d8794" stopOpacity="0.08"/></linearGradient>
      <radialGradient id="terrazzo-cloud"><stop offset="0" stopColor="#fff" stopOpacity="0.22"/><stop offset="1" stopColor="#b9ae9c" stopOpacity="0.08"/></radialGradient>
      <linearGradient id="sage-stone" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.12"/><stop offset="0.55" stopColor="#fff" stopOpacity="0.015"/><stop offset="1" stopColor="#40584c" stopOpacity="0.13"/></linearGradient>
    </>
  )
}

export function Floor({ room, printFriendly = false }: { room: Room; printFriendly?: boolean }) {
  const wall = FLOORS.find((f) => f.id === room.floor)!.wall
  const t = 0.18
  return (
    <g>
      {!printFriendly && <rect x={-t} y={-t} width={room.w + 2 * t} height={room.h + 2 * t} fill={wall} rx={0.08} filter="url(#soft-shadow)" />}
      {printFriendly ? <rect x={0} y={0} width={room.w} height={room.h} fill="none" stroke="#111" strokeWidth={0.025} /> : <rect x={0} y={0} width={room.w} height={room.h} fill={`url(#floor-${room.floor})`} />}
      {!printFriendly && room.floorColor && room.floorColor !== 'natural' && <rect x={0} y={0} width={room.w} height={room.h} fill={SURFACE_TINTS[room.floorColor]} opacity={0.16} style={{ mixBlendMode: 'multiply' }} pointerEvents="none" />}
      {!printFriendly && <rect x={0} y={0} width={room.w} height={room.h} fill="url(#room-vignette)" pointerEvents="none" />}
      {!printFriendly && <rect x={0} y={0} width={room.w} height={room.h} fill="url(#floor-light)" pointerEvents="none" />}
    </g>
  )
}

const SURFACE_TINTS = { natural: 'transparent', blue: '#6c9ecb', green: '#7da783', rose: '#d88991', slate: '#73808d' }
