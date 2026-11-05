import type { FloorStyle, Room } from '../model/types'

/** Deterministic pseudo-random so textures don't change between renders. */
function rnd(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

const PLANK_TONES = ['#c79a63', '#bf9059', '#d0a26b', '#b98a55', '#c99d66']

function Planks() {
  const r = rnd(7)
  const rows = 8
  const h = 0.16
  const len = 1.4
  const items: React.ReactNode[] = []
  for (let i = 0; i < rows; i++) {
    const off = r() * len
    for (const dx of [off - len, off]) {
      const tone = PLANK_TONES[Math.floor(r() * PLANK_TONES.length)]
      items.push(<rect key={`${i}-${dx}`} x={dx} y={i * h} width={len} height={h} fill={tone} stroke="#795533" strokeOpacity={0.52} strokeWidth={0.009} />)
      items.push(<path key={`g${i}-${dx}`} d={`M${dx + 0.08} ${i * h + h * 0.34}Q${dx + 0.42} ${i * h + h * 0.25} ${dx + 0.78} ${i * h + h * 0.35}T${dx + 1.28} ${i * h + h * 0.32}M${dx + 0.18} ${i * h + h * 0.72}Q${dx + 0.55} ${i * h + h * 0.63} ${dx + 0.95} ${i * h + h * 0.74}`} fill="none" stroke="#6e492c" strokeOpacity={0.2} strokeWidth={0.006} />)
      items.push(<line key={`gl${i}-${dx}`} x1={dx + 0.03} x2={dx + len - 0.03} y1={i * h + 0.012} y2={i * h + 0.012} stroke="#f3d8ad" strokeOpacity={0.45} strokeWidth={0.006} />)
    }
  }
  return (
    <pattern id="floor-planks" width={len} height={rows * h} patternUnits="userSpaceOnUse">
      {items}
    </pattern>
  )
}

function Checker() {
  return (
    <pattern id="floor-checker" width={1.2} height={1.2} patternUnits="userSpaceOnUse">
      <rect width={1.2} height={1.2} fill="#efe9dc" />
      <rect width={0.6} height={0.6} fill="#c9bfa8" />
      <rect x={0.6} y={0.6} width={0.6} height={0.6} fill="#c9bfa8" />
      <path d="M0.6 0H1.2V0.6M0 0.6H0.6V1.2" fill="none" stroke="#fff" strokeOpacity={0.5} strokeWidth={0.018} />
      <rect width={1.2} height={1.2} fill="none" stroke="#a89f8a" strokeWidth={0.01} />
      <path d="M0.6 0V1.2M0 0.6H1.2" stroke="#a89f8a" strokeWidth={0.006} />
    </pattern>
  )
}

function Tiles() {
  const r = rnd(11)
  const cells: React.ReactNode[] = []
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      const l = 0.5 + r() * 0.08
      cells.push(<rect key={`${i}${j}`} x={i * 0.5 + 0.01} y={j * 0.5 + 0.01} width={0.48} height={0.48} rx={0.01} fill={`hsl(18 ${42 + r() * 8}% ${l * 100 - 2}%)`} />)
    }
  return (
    <pattern id="floor-tiles" width={2} height={2} patternUnits="userSpaceOnUse">
      <rect width={2} height={2} fill="#7d4a35" />
      {cells}
    </pattern>
  )
}

function Carpet() {
  const r = rnd(3)
  const dots: React.ReactNode[] = []
  for (let i = 0; i < 160; i++)
    dots.push(<circle key={i} cx={r() * 1.6} cy={r() * 1.6} r={0.008 + r() * 0.01} fill={r() > 0.5 ? '#6d2f45' : '#a14a67'} opacity={0.5} />)
  return (
    <pattern id="floor-carpet" width={1.6} height={1.6} patternUnits="userSpaceOnUse">
      <rect width={1.6} height={1.6} fill="#8a3a55" />
      {dots}
    </pattern>
  )
}

function Concrete() {
  const r = rnd(5)
  const dots: React.ReactNode[] = []
  for (let i = 0; i < 220; i++)
    dots.push(<circle key={i} cx={r() * 2.4} cy={r() * 2.4} r={0.006 + r() * 0.012} fill={r() > 0.5 ? '#8b8d90' : '#b7b9bb'} opacity={0.5} />)
  return (
    <pattern id="floor-concrete" width={2.4} height={2.4} patternUnits="userSpaceOnUse">
      <rect width={2.4} height={2.4} fill="#a3a5a8" />
      {dots}
      <path d="M0 0H2.4M0 0V2.4" stroke="#7c7e81" strokeWidth={0.015} />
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
  const shades = ['#c49a6a', '#b78959', '#d0a878', '#bd9160']
  for (let row = -2; row < 6; row++) for (let col = -2; col < 6; col++) {
    const x = col * 0.4, y = row * 0.4
    boards.push(<g key={`${row}:${col}`} transform={`translate(${x} ${y})`}>
      <path d="M0 0H0.38V0.38H0.8M0 0.4H0.38V0.8" fill={shades[(row - col + 8) % shades.length]} stroke="#79583d" strokeOpacity={0.6} strokeWidth={0.012} />
      <path d="M0.025 0.025H0.35V0.35M0.425 0.425H0.75V0.75" fill="none" stroke="#f0d6b0" strokeOpacity={0.5} strokeWidth={0.008} />
    </g>)
  }
  return <pattern id="floor-herringbone" width={1.6} height={1.6} patternUnits="userSpaceOnUse">{boards}</pattern>
}

function Terrazzo() {
  const r = rnd(27)
  const chips: React.ReactNode[] = []
  for (let i = 0; i < 75; i++) {
    const x = r() * 2, y = r() * 2
    chips.push(<ellipse key={i} cx={x} cy={y} rx={0.018 + r() * 0.035} ry={0.012 + r() * 0.028} transform={`rotate(${r() * 180} ${x} ${y})`} fill={['#b77d68', '#6d8c83', '#d2b772', '#8290a0'][i % 4]} opacity={0.65} />)
  }
  return <pattern id="floor-terrazzo" width={2} height={2} patternUnits="userSpaceOnUse"><rect width={2} height={2} fill="#eee8dc" />{chips}</pattern>
}

function Sage() {
  return <pattern id="floor-sage" width={1.2} height={1.2} patternUnits="userSpaceOnUse"><rect width={1.2} height={1.2} fill="#829487" /><path d="M0 0H1.2M0 0V1.2" stroke="#d5d8c8" strokeOpacity={0.32} strokeWidth={0.012} /><path d="M0.2 0.2H1M0.2 0.6H1M0.2 1H1" stroke="#556c60" strokeOpacity={0.22} strokeWidth={0.008} /></pattern>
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
      {!printFriendly && <rect x={0} y={0} width={room.w} height={room.h} fill="url(#room-vignette)" pointerEvents="none" />}
      {!printFriendly && <rect x={0} y={0} width={room.w} height={room.h} fill="url(#floor-light)" pointerEvents="none" />}
    </g>
  )
}
