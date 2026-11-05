import { newTable } from './geometry'
import type { Decor, Doc, Exception, Guest, Reservation, Table } from './types'

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '')

type Row = [name: string, alignment: 'Good' | 'Evil', age: number, kind?: 'Child']

// Disney is split into sub-worlds; characters only know others within their own world.
const FRANCHISES: { id: string; name: string; color: string; people: Row[] }[] = [
  {
    id: 'starwars', name: 'Star Wars', color: '#e0a526',
    people: [
      ['Luke Skywalker', 'Good', 38], ['Leia Organa', 'Good', 38], ['Han Solo', 'Good', 42], ['Chewbacca', 'Good', 200],
      ['Obi-Wan Kenobi', 'Good', 57], ['Yoda', 'Good', 900], ['Darth Vader', 'Evil', 45], ['Emperor Palpatine', 'Evil', 66],
      ['Boba Fett', 'Evil', 48], ['Lando Calrissian', 'Good', 44], ['Din Djarin', 'Good', 40], ['Grogu', 'Good', 5, 'Child'],
      ['Ahsoka Tano', 'Good', 36], ['Padmé Amidala', 'Good', 27], ['Mace Windu', 'Good', 50], ['Poe Dameron', 'Good', 36],
    ],
  },
  {
    id: 'hp', name: 'Harry Potter', color: '#b3262f',
    people: [
      ['Harry Potter', 'Good', 17], ['Ginny Weasley', 'Good', 16], ['Ron Weasley', 'Good', 17], ['Hermione Granger', 'Good', 17],
      ['Albus Dumbledore', 'Good', 115], ['Severus Snape', 'Good', 38], ['Lord Voldemort', 'Evil', 71], ['Draco Malfoy', 'Evil', 17],
      ['Rubeus Hagrid', 'Good', 63], ['Luna Lovegood', 'Good', 16], ['Neville Longbottom', 'Good', 17],
      ['Nymphadora Tonks', 'Good', 25], ['Sirius Black', 'Good', 36], ['Dobby', 'Good', 37],
    ],
  },
  {
    id: 'lotr', name: 'Lord of the Rings', color: '#2f8f5b',
    people: [
      ['Frodo Baggins', 'Good', 33], ['Samwise Gamgee', 'Good', 38], ['Gandalf', 'Good', 2000], ['Aragorn', 'Good', 87],
      ['Arwen', 'Good', 2700], ['Legolas', 'Good', 2931], ['Gimli', 'Good', 139], ['Gollum', 'Evil', 589],
      ['Saruman', 'Evil', 2000], ['Bilbo Baggins', 'Good', 131], ['Galadriel', 'Good', 8000],
      ['Merry', 'Good', 37], ['Pippin', 'Good', 29], ['Éowyn', 'Good', 24],
    ],
  },
  // Disney Classic (Mickey's world)
  {
    id: 'classic', name: 'Disney Classic', color: '#2b6fd6',
    people: [
      ['Mickey Mouse', 'Good', 95], ['Minnie Mouse', 'Good', 95], ['Donald Duck', 'Good', 90],
      ['Goofy', 'Good', 92], ['Daisy Duck', 'Good', 88], ['Pluto', 'Good', 93],
    ],
  },
  // Frozen world
  {
    id: 'frozen', name: 'Frozen', color: '#6ab4f5',
    people: [
      ['Elsa', 'Good', 25], ['Anna', 'Good', 21], ['Kristoff', 'Good', 24], ['Olaf', 'Good', 3],
    ],
  },
  // Beauty and the Beast world
  {
    id: 'beauty', name: 'Beauty & the Beast', color: '#d6508e',
    people: [
      ['Belle', 'Good', 20], ['The Beast', 'Good', 24], ['Lumière', 'Good', 40], ['Cogsworth', 'Good', 50],
    ],
  },
  // Aladdin world
  {
    id: 'aladdin', name: 'Aladdin', color: '#e4742f',
    people: [
      ['Aladdin', 'Good', 20], ['Jasmine', 'Good', 18], ['Genie', 'Good', 10000], ['Jafar', 'Evil', 45],
    ],
  },
  // Lilo & Stitch world
  {
    id: 'lilo_stitch', name: 'Lilo & Stitch', color: '#13a3a8',
    people: [
      ['Nani Pelekai', 'Good', 19], ['Lilo', 'Good', 7, 'Child'], ['Stitch', 'Good', 2],
    ],
  },
  // Disney Villains (all know each other — they all move in the same circles)
  {
    id: 'villains', name: 'Disney Villains', color: '#8e5bd6',
    people: [
      ['Maleficent', 'Evil', 60], ['Cruella de Vil', 'Evil', 52], ['Ursula', 'Evil', 50],
    ],
  },
]

const COUPLES: [string, string][] = [
  ['Han Solo', 'Leia Organa'], ['Harry Potter', 'Ginny Weasley'], ['Ron Weasley', 'Hermione Granger'],
  ['Mickey Mouse', 'Minnie Mouse'], ['Donald Duck', 'Daisy Duck'], ['Anna', 'Kristoff'], ['Belle', 'The Beast'],
  ['Aragorn', 'Arwen'], ['Aladdin', 'Jasmine'],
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
    // Cross-universe "wise mentor" bonds
    { id: 'e3', a: { t: 'guest', id: g('Gandalf') }, b: { t: 'guest', id: g('Albus Dumbledore') }, knows: true },
    { id: 'e4', a: { t: 'guest', id: g('Gandalf') }, b: { t: 'guest', id: g('Yoda') }, knows: true },
    { id: 'e5', a: { t: 'guest', id: g('Rubeus Hagrid') }, b: { t: 'guest', id: g('Chewbacca') }, knows: true },
    // Rivalries and estrangements within Star Wars
    { id: 'e6', a: { t: 'guest', id: g('Boba Fett') }, b: { t: 'guest', id: g('Yoda') }, knows: false },
    { id: 'e7', a: { t: 'guest', id: g('Han Solo') }, b: { t: 'guest', id: g('Emperor Palpatine') }, knows: false },
    // LotR estrangement
    { id: 'e8', a: { t: 'guest', id: g('Gollum') }, b: { t: 'guest', id: g('Legolas') }, knows: false },
  ]
  const tables: Table[] = [
    newTable('t_1', 'Table 1', 'round', 10, 5.5, 5.5),
    newTable('t_2', 'Table 2', 'round', 10, 11.5, 5.5),
    newTable('t_3', 'Table 3', 'round', 10, 17.5, 5.5),
    newTable('t_4', 'Table 4', 'round', 10, 5.5, 11.5),
    newTable('t_5', 'Table 5', 'round', 10, 11.5, 11.5),
    newTable('t_6', 'Table 6', 'round', 10, 17.5, 11.5),
    newTable('t_7', 'Table 7', 'round', 10, 11.5, 17.5),
  ]
  const decor: Decor[] = [
    { id: 'd_win1', kind: 'window', name: 'Window', x: 7, y: 0.1, w: 3.0, h: 0.2, rot: 0 },
    { id: 'd_win2', kind: 'window', name: 'Window', x: 13, y: 0.1, w: 3.0, h: 0.2, rot: 0 },
    { id: 'd_door', kind: 'door', name: 'Entrance', x: 11.5, y: 21.9, w: 1.8, h: 0.3, rot: 0 },
  ]
  const reservations: Reservation[] = []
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
    room: { w: 23, h: 22, floor: 'planks', tableStyle: 'linen', chairStyle: 'chiavari', centerpieces: true, placeSettings: true, nameStyle: 'full' },
    settings: { target: 0.5, coupleLink: 'close', batch: 6, kids: { enabled: true, maxAge: 8, with: 'either' } },
    arrangements: [],
    currentId: null,
    cap: 72,
  }
}
