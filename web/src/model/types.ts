export type Id = string

export interface Group {
  id: Id
  name: string
  color: string
}

export type LabelKind = 'category' | 'number'
export interface LabelDef {
  id: Id
  name: string
  kind: LabelKind
}

export interface Guest {
  id: Id
  name: string
  groupId: Id | null
  /** label id -> category text or number */
  labels: Record<Id, string | number>
  partnerId: Id | null
  /** Overrides the share of neighbours this guest should know (0..1). */
  target?: number | null
}

export type Ref = { t: 'guest'; id: Id } | { t: 'group'; id: Id }

/** Pair that breaks the default (same group knows, different groups do not). */
export interface Exception {
  id: Id
  a: Ref
  b: Ref
  knows: boolean
}

export interface LabelRule {
  id: Id
  labelId: Id
  mode: 'distribute' | 'match'
  weight: number
  scope: 'near' | 'table'
  enabled: boolean
}

export type Who =
  | { t: 'guest'; id: Id }
  | { t: 'group'; id: Id }
  | { t: 'label'; labelId: Id; op: 'eq' | 'lt' | 'gt'; value: string | number }

export interface Reservation {
  id: Id
  who: Who
  /** table id or seat id */
  where: { t: 'table'; id: Id } | { t: 'seat'; id: Id }
  /** Nobody else may sit at that table. */
  exclusive: boolean
}

export type TableKind = 'rect' | 'round' | 'half'

export interface Table {
  id: Id
  name: string
  kind: TableKind
  x: number
  y: number
  /** degrees */
  rot: number
  /** rect: seats along each long side; round/half: seats around the circumference */
  n: number
  /** rect: seats at each short end */
  m: number
  top: boolean
  bottom: boolean
  /** Share of neighbours people at this table should know, overriding the global target. */
  target?: number | null
}

export type DecorKind = 'stage' | 'dancefloor' | 'bar' | 'buffet' | 'door' | 'pillar' | 'plant' | 'rug' | 'piano'
export interface Decor {
  id: Id
  kind: DecorKind
  name: string
  x: number
  y: number
  w: number
  h: number
  rot: number
}

export type FloorStyle = 'planks' | 'checker' | 'tiles' | 'carpet' | 'concrete' | 'marble'
export type TableStyle = 'linen' | 'wood' | 'dark' | 'marble'
export type ChairStyle = 'wood' | 'banquet' | 'chiavari' | 'stool'

export interface Room {
  w: number
  h: number
  floor: FloorStyle
  tableStyle: TableStyle
  chairStyle: ChairStyle
  centerpieces: boolean
  placeSettings: boolean
  /** Names drawn on the plan: first names only, or full names. */
  nameStyle?: 'first' | 'full'
}

export interface Settings {
  /** Default share of neighbours a guest should know. */
  target: number
  /** Earshot radius in metres. */
  earshot: number
  /** Couples may sit next to, across or diagonal from each other, or only side by side. */
  coupleLink: 'close' | 'side'
  steps: number
  t0: number
  t1: number
  seed: number
  /** Start from the current arrangement instead of a random one. */
  refine: boolean
}

export interface Doc {
  guests: Guest[]
  groups: Group[]
  labels: LabelDef[]
  exceptions: Exception[]
  rules: LabelRule[]
  reservations: Reservation[]
  tables: Table[]
  decor: Decor[]
  room: Room
  settings: Settings
  /** guest id -> seat id (current arrangement) */
  seating: Record<Id, Id>
  /** guest id -> seat id that the optimiser must keep */
  pins: Record<Id, Id>
}

export interface Seat {
  id: Id
  tableId: Id
  idx: number
  x: number
  y: number
  /** outward direction of the chair back, radians */
  angle: number
  /** which side of the table (for couple links across a rectangular table) */
  side: string
  /** position along the table's own x axis, for across/diagonal couple links */
  lx: number
}

export interface Layout {
  seats: Seat[]
  seatById: Map<Id, Seat>
  seatIndex: Map<Id, number>
  /** table id -> cluster index (tables pushed together share one) */
  cluster: Map<Id, number>
  /** seat index pairs within earshot with weights */
  near: [number, number, number][]
  links: [number, number][]
  /** chair slots that no longer fit, drawn as faint ghosts */
  removed: { x: number; y: number; tableId: Id }[]
}
