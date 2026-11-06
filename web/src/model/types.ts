export type Id = string

export interface Group {
  id: Id
  name: string
  color: string
  /** How the people inside the group relate by default; 'everyone' also knows every guest outside it. */
  intra: 'know' | 'strangers' | 'everyone'
}

export type LabelKind = 'category' | 'number'
export interface LabelDef {
  id: Id
  name: string
  kind: LabelKind
}

export interface ParentLink {
  id: Id
  role: 'mother' | 'father' | 'parent'
}

export interface Guest {
  id: Id
  name: string
  groupId: Id | null
  /** label id -> category text or number */
  labels: Record<Id, string | number>
  partnerId: Id | null
  parents?: ParentLink[]
  /** Per-child override of the family seating rule. */
  family?: { seat: 'auto' | 'always' | 'never'; with: 'default' | 'either' | 'mother' | 'father' }
  /** Overrides the share of neighbours this guest should know (0..1). */
  target?: number | null
}

export type Ref = { t: 'guest'; id: Id } | { t: 'group'; id: Id }

/** Pair that breaks the default relation. */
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
  | { t: 'label'; labelId: Id; value: string }
  | { t: 'range'; labelId: Id; lo: number | null; hi: number | null }

export interface Reservation {
  id: Id
  who: Who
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
  /** rect: length; round/half: diameter (metres) */
  w: number
  /** rect: width; round/half: same as w */
  h: number
  /** rect only: which sides get chairs */
  top: boolean
  bottom: boolean
  ends: boolean
  /** half-round only: chairs along the flat side */
  flat?: boolean
}

/** Tables designated as one table: they share reservations and hear each other. */
export interface Compound {
  id: Id
  name: string
  tableIds: Id[]
}

export type DecorKind = 'stage' | 'dancefloor' | 'bar' | 'buffet' | 'door' | 'window' | 'pillar' | 'plant' | 'rug' | 'piano'
export interface Decor {
  id: Id
  kind: DecorKind
  name: string
  x: number
  y: number
  w: number
  h: number
  rot: number
  /** door: hinges on the right instead of the left, seen from inside the room */
  flip?: boolean
  /** door: opens out of the room instead of into it */
  outward?: boolean
}

export type FloorStyle = 'planks' | 'checker' | 'tiles' | 'carpet' | 'concrete' | 'marble' | 'herringbone' | 'terrazzo' | 'sage'
export type TableStyle = 'linen' | 'wood' | 'dark' | 'marble' | 'walnut' | 'blush' | 'sage'
export type ChairStyle = 'wood' | 'banquet' | 'chiavari' | 'stool' | 'bentwood' | 'crossback' | 'ghost' | 'wishbone'
export type TableDecor = 'none' | 'flowers' | 'candles' | 'lamp' | 'bread' | 'water'
export type SurfaceColor = 'natural' | 'blue' | 'green' | 'rose' | 'slate'

export interface Room {
  w: number
  h: number
  floor: FloorStyle
  tableStyle: TableStyle
  chairStyle: ChairStyle
  tableDecor: TableDecor
  floorColor?: SurfaceColor
  tableColor?: SurfaceColor
  chairColor?: SurfaceColor
  /** Legacy saved preference, read once when migrating older plans. */
  centerpieces?: boolean
  placeSettings: boolean
  nameStyle: 'first' | 'full'
}

export interface Settings {
  /** Default share of neighbours a guest should know. */
  target: number
  coupleLink: 'close' | 'side'
  /** Arrangements made per click on Generate. */
  batch: number
  kids: {
    enabled: boolean
    /** Children younger than this sit next to a parent. */
    maxAge: number
    with: 'either' | 'mother' | 'father'
  }
}

export interface PlanSnapshot {
  tables: Table[]
  compounds?: Compound[]
  decor: Decor[]
  removedSeats: Id[]
  addedSeats?: Id[]
  turned?: Record<Id, Id>
  w: number
  h: number
}

export interface Arrangement {
  id: Id
  /** Optimizer/app version that produced this result. */
  version?: number
  /** guest id -> seat id */
  seating: Record<Id, Id>
  energy: number
  /** 0..100, higher is better */
  score: number
  at: number
  /** Which set of chairs this arrangement was made for. */
  topo: string
  plan: PlanSnapshot
}

export interface Doc {
  /** Optional cap on the number of guests. */
  cap: number | null
  guests: Guest[]
  groups: Group[]
  labels: LabelDef[]
  exceptions: Exception[]
  rules: LabelRule[]
  reservations: Reservation[]
  tables: Table[]
  /** Tables designated as one. Reservations may point at a compound id instead of a table id. */
  compounds: Compound[]
  decor: Decor[]
  /** Chairs taken out of the plan by hand. */
  removedSeats: Id[]
  /** Chairs added by hand where a table side has none by default. */
  addedSeats: Id[]
  /** chair id -> the table it was turned to face and belong to */
  turned: Record<Id, Id>
  room: Room
  settings: Settings
  arrangements: Arrangement[]
  currentId: Id | null
}

export type Step = 'event' | 'guests' | 'floor' | 'rules' | 'seating'

export interface EventMeta {
  id: Id
  title: string
  example?: boolean
  updated: number
  step: Step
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
  /** present by default on its table (its side is switched on) */
  base: boolean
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
  /** chairs that no longer fit, drawn as faint ghosts */
  removed: { x: number; y: number; tableId: Id }[]
  /** chairs removed by hand, drawn as faint ghosts that can be restored */
  spare: Seat[]
  topo: string
}
