import { newTable } from './geometry'
import type { Decor, Doc, Exception, Guest, Reservation, Table } from './types'

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '')

type Row = [name: string, alignment: 'Good' | 'Evil', age: number, kind?: 'Child']

const FRANCHISES: { id: string; name: string; color: string; people: Row[] }[] = [
  {
    id: 'starwars', name: 'Star Wars', color: '#e0a526',
    people: [
      ['Luke Skywalker', 'Good', 38], ['Leia Organa', 'Good', 38], ['Han Solo', 'Good', 42], ['Chewbacca', 'Good', 200],
      ['Obi-Wan Kenobi', 'Good', 57], ['Yoda', 'Good', 900], ['Darth Vader', 'Evil', 45], ['Emperor Palpatine', 'Evil', 66],
      ['Boba Fett', 'Evil', 48], ['Lando Calrissian', 'Good', 44], ['Din Djarin', 'Good', 40], ['Grogu', 'Good', 5, 'Child'],
    ],
  },
  {
    id: 'hp', name: 'Harry Potter', color: '#b3262f',
    people: [
      ['Harry Potter', 'Good', 17], ['Ginny Weasley', 'Good', 16], ['Ron Weasley', 'Good', 17], ['Hermione Granger', 'Good', 17],
      ['Albus Dumbledore', 'Good', 115], ['Severus Snape', 'Good', 38], ['Lord Voldemort', 'Evil', 71], ['Draco Malfoy', 'Evil', 17],
      ['Rubeus Hagrid', 'Good', 63], ['Luna Lovegood', 'Good', 16], ['Neville Longbottom', 'Good', 17],
    ],
  },
  {
    id: 'disney', name: 'Disney', color: '#2b6fd6',
    people: [
      ['Mickey Mouse', 'Good', 95], ['Minnie Mouse', 'Good', 95], ['Donald Duck', 'Good', 90], ['Goofy', 'Good', 92],
      ['Elsa', 'Good', 25], ['Anna', 'Good', 21], ['Kristoff', 'Good', 24], ['Belle', 'Good', 20], ['The Beast', 'Good', 24],
      ['Maleficent', 'Evil', 60], ['Cruella de Vil', 'Evil', 52], ['Jafar', 'Evil', 45], ['Nani Pelekai', 'Good', 19], ['Lilo', 'Good', 7, 'Child'],
    ],
  },
  {
    id: 'lotr', name: 'Lord of the Rings', color: '#2f8f5b',
    people: [
      ['Frodo Baggins', 'Good', 33], ['Samwise Gamgee', 'Good', 38], ['Gandalf', 'Good', 2000], ['Aragorn', 'Good', 87],
      ['Arwen', 'Good', 2700], ['Legolas', 'Good', 2931], ['Gimli', 'Good', 139], ['Gollum', 'Evil', 589],
      ['Saruman', 'Evil', 2000], ['Bilbo Baggins', 'Good', 131], ['Galadriel', 'Good', 8000],
    ],
  },
]

const COUPLES: [string, string][] = [
  ['Han Solo', 'Leia Organa'], ['Harry Potter', 'Ginny Weasley'], ['Ron Weasley', 'Hermione Granger'],
  ['Mickey Mouse', 'Minnie Mouse'], ['Anna', 'Kristoff'], ['Belle', 'The Beast'], ['Aragorn', 'Arwen'],
]

export function makeDemo(): Doc {
  const labels = [
    { id: 'l_align', name: 'Alignment', kind: 'category' as const },
    { id: 'l_age', name: 'Age', kind: 'number' as const },
    { id: 'l_child', name: 'Child', kind: 'category' as const },
  ]
  const guests: Guest[] = []
  for (const f of FRANCHISES)
    for (const [name, align, age, kid] of f.people) {
      guests.push({
        id: 'g_' + slug(name), name, groupId: f.id, partnerId: null,
        labels: { l_align: align, l_age: age, l_child: kid ? 'Yes' : 'No' },
      })
    }
  for (const [a, b] of COUPLES) {
    const ga = guests.find((g) => g.name === a)!
    const gb = guests.find((g) => g.name === b)!
    ga.partnerId = gb.id
    gb.partnerId = ga.id
  }
  const g = (name: string) => 'g_' + slug(name)
  const child = (kid: string, parent: string, role: 'mother' | 'father' | 'parent') => {
    guests.find((x) => x.name === kid)!.parents = [{ id: g(parent), role }]
  }
  child('Grogu', 'Din Djarin', 'father')
  child('Lilo', 'Nani Pelekai', 'parent')
  const exceptions: Exception[] = [
    { id: 'e1', a: { t: 'group', id: 'disney' }, b: { t: 'group', id: 'starwars' }, knows: true },
    { id: 'e2', a: { t: 'guest', id: g('Mickey Mouse') }, b: { t: 'group', id: 'hp' }, knows: true },
    { id: 'e3', a: { t: 'guest', id: g('Gandalf') }, b: { t: 'guest', id: g('Albus Dumbledore') }, knows: true },
    { id: 'e4', a: { t: 'guest', id: g('Gandalf') }, b: { t: 'guest', id: g('Yoda') }, knows: true },
    { id: 'e5', a: { t: 'guest', id: g('Rubeus Hagrid') }, b: { t: 'guest', id: g('Chewbacca') }, knows: true },
    { id: 'e6', a: { t: 'guest', id: g('Boba Fett') }, b: { t: 'guest', id: g('Yoda') }, knows: false },
    { id: 'e7', a: { t: 'guest', id: g('Han Solo') }, b: { t: 'guest', id: g('Emperor Palpatine') }, knows: false },
    { id: 'e8', a: { t: 'guest', id: g('Gollum') }, b: { t: 'guest', id: g('Legolas') }, knows: false },
  ]
  const rect = (id: string, name: string, x: number, y: number, rot: number, w: number, h: number, sides: Partial<Table>): Table => ({
    id, name, kind: 'rect', x, y, rot, w, h, top: true, bottom: true, ends: false, ...sides,
  })
  const tables: Table[] = [
    rect('t_head', 'Honorary table', 10, 2.2, 0, 3.9, 0.9, { top: false }),
    { ...newTable('t_a', 'Table A', 'round', 7, 4.5, 4.8) },
    { ...newTable('t_b', 'Table B', 'round', 7, 4.5, 8.4) },
    { ...newTable('t_c', 'Table C', 'round', 7, 4.5, 12.0) },
    { ...newTable('t_d', 'Table D', 'round', 7, 15.5, 4.8) },
    { ...newTable('t_e', 'Table E', 'round', 7, 15.5, 8.4) },
    { ...newTable('t_f', 'Table F', 'round', 7, 15.5, 12.0) },
  ]
  const decor: Decor[] = [
    { id: 'd_stage', kind: 'stage', name: 'Stage', x: 2.5, y: 1.6, w: 3.6, h: 1.8, rot: 0 },
    { id: 'd_dance', kind: 'dancefloor', name: 'Dance floor', x: 10, y: 6.8, w: 5.4, h: 4.0, rot: 0 },
    { id: 'd_bar', kind: 'bar', name: 'Bar', x: 18.2, y: 12.8, w: 2.8, h: 0.8, rot: 0 },
    { id: 'd_win1', kind: 'window', name: 'Window', x: 5.5, y: 0.1, w: 2.4, h: 0.2, rot: 0 },
    { id: 'd_win2', kind: 'window', name: 'Window', x: 14.5, y: 0.1, w: 2.4, h: 0.2, rot: 0 },
    { id: 'd_door', kind: 'door', name: 'Entrance', x: 10, y: 13.9, w: 1.8, h: 0.3, rot: 0 },
    { id: 'd_plant1', kind: 'plant', name: 'Plant', x: 0.8, y: 1.2, w: 0.8, h: 0.8, rot: 0 },
    { id: 'd_plant2', kind: 'plant', name: 'Plant', x: 19.2, y: 1.2, w: 0.8, h: 0.8, rot: 0 },
  ]
  const reservations: Reservation[] = [
    ...['Mickey Mouse', 'Minnie Mouse', 'Albus Dumbledore', 'Yoda', 'Gandalf', 'Galadriel']
      .filter((n) => guests.some((x) => x.name === n))
      .map((n, i) => ({ id: 'r' + i, who: { t: 'guest' as const, id: g(n) }, where: { t: 'table' as const, id: 't_head' }, exclusive: true })),
  ]
  return {
    guests,
    groups: FRANCHISES.map(({ id, name, color }) => ({ id, name, color, intra: 'know' as const })),
    labels,
    exceptions,
    rules: [
      { id: 'u1', labelId: 'l_align', mode: 'match', weight: 2, scope: 'near', enabled: true },
    ],
    reservations,
    tables,
    compounds: [],
    decor,
    removedSeats: [],
    addedSeats: [],
    turned: {},
    room: { w: 20, h: 14, floor: 'planks', tableStyle: 'linen', chairStyle: 'chiavari', centerpieces: true, placeSettings: true, nameStyle: 'full' },
    settings: { target: 0.5, coupleLink: 'close', batch: 6, kids: { enabled: true, maxAge: 8, with: 'either' } },
    arrangements: [],
    currentId: null,
    cap: 52,
  }
}
