import { newTable } from './geometry'
import type { Decor, Doc, Exception, Guest, Reservation, Table } from './types'

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '')

type Row = [name: string, alignment: 'Good' | 'Evil', age: number, kind?: 'Child']

// Characters know others in their franchise or Disney universe, not across those groups.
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
  // Disney villains stay in separate universes and do not automatically know one another.
  {
    id: 'sleeping_beauty', name: 'Sleeping Beauty', color: '#8e5bd6',
    people: [['Maleficent', 'Evil', 60]],
  },
  {
    id: '101_dalmatians', name: '101 Dalmatians', color: '#656b78',
    people: [['Cruella de Vil', 'Evil', 52]],
  },
  {
    id: 'little_mermaid', name: 'The Little Mermaid', color: '#258c91',
    people: [['Ursula', 'Evil', 50]],
  },
  {
    id: 'marvel', name: 'Marvel', color: '#d72d32',
    people: [
      ['Tony Stark', 'Good', 48], ['Steve Rogers', 'Good', 105], ['Natasha Romanoff', 'Good', 35], ['Thor', 'Good', 1500],
      ['Bruce Banner', 'Good', 49], ['Peter Parker', 'Good', 18], ['Wanda Maximoff', 'Good', 29], ['Vision', 'Good', 3],
      ['Stephen Strange', 'Good', 42], ['Loki', 'Evil', 1050], ['Thanos', 'Evil', 1000], ['Doctor Doom', 'Evil', 40],
    ],
  },
  {
    id: 'dc', name: 'DC', color: '#2876bd',
    people: [
      ['Bruce Wayne', 'Good', 35], ['Clark Kent', 'Good', 35], ['Diana Prince', 'Good', 5000], ['Barry Allen', 'Good', 30],
      ['Arthur Curry', 'Good', 35], ['Selina Kyle', 'Good', 30], ['Kara Zor-El', 'Good', 25],
      ['Joker', 'Evil', 40], ['Lex Luthor', 'Evil', 45], ['Harley Quinn', 'Evil', 30],
    ],
  },
  {
    id: 'shrek', name: 'Shrek', color: '#73a63a',
    people: [
      ['Shrek', 'Good', 30], ['Fiona', 'Good', 30], ['Donkey', 'Good', 35], ['Puss in Boots', 'Good', 30],
      ['Lord Farquaad', 'Evil', 40], ['Fairy Godmother', 'Evil', 80],
    ],
  },
  {
    id: 'narnia', name: 'The Chronicles of Narnia', color: '#b98840',
    people: [
      ['Peter Pevensie', 'Good', 18], ['Susan Pevensie', 'Good', 16], ['Edmund Pevensie', 'Good', 15],
      ['Lucy Pevensie', 'Good', 12, 'Child'], ['Aslan', 'Good', 100], ['The White Witch', 'Evil', 50],
    ],
  },
]

const COUPLES: [string, string][] = [
  ['Han Solo', 'Leia Organa'], ['Harry Potter', 'Ginny Weasley'], ['Ron Weasley', 'Hermione Granger'],
  ['Mickey Mouse', 'Minnie Mouse'], ['Donald Duck', 'Daisy Duck'], ['Anna', 'Kristoff'], ['Belle', 'The Beast'],
  ['Aragorn', 'Arwen'], ['Aladdin', 'Jasmine'], ['Wanda Maximoff', 'Vision'], ['Shrek', 'Fiona'],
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
    newTable('t_1', 'Table 1', 'round', 10, 3, 3),
    newTable('t_2', 'Table 2', 'round', 10, 9, 3),
    newTable('t_3', 'Table 3', 'round', 10, 15, 3),
    newTable('t_4', 'Table 4', 'round', 10, 21, 3),
    newTable('t_5', 'Table 5', 'round', 10, 3, 9),
    newTable('t_6', 'Table 6', 'round', 10, 9, 9),
    newTable('t_7', 'Table 7', 'round', 10, 15, 9),
    newTable('t_8', 'Table 8', 'round', 10, 21, 9),
    newTable('t_9', 'Table 9', 'round', 10, 6, 15),
    newTable('t_10', 'Table 10', 'round', 10, 12, 15),
    newTable('t_11', 'Table 11', 'round', 10, 18, 15),
  ]
  const decor: Decor[] = [
    { id: 'd_win1', kind: 'window', name: 'Window', x: 7, y: 0.1, w: 3.0, h: 0.2, rot: 0 },
    { id: 'd_win2', kind: 'window', name: 'Window', x: 17, y: 0.1, w: 3.0, h: 0.2, rot: 0 },
    { id: 'd_door', kind: 'door', name: 'Entrance', x: 12, y: 17.9, w: 1.8, h: 0.3, rot: 0 },
  ]
  const reservations: Reservation[] = []
  return {
    guests,
    groups: FRANCHISES.map(({ id, name, color }) => ({ id, name, color, intra: 'know' as const })),
    labels,
    exceptions,
    rules: [
      { id: 'u1', labelId: 'l_align', mode: 'match', weight: 4, scope: 'near', enabled: true },
    ],
    reservations,
    tables,
    compounds: [],
    decor,
    removedSeats: [],
    addedSeats: [],
    turned: {},
    room: { w: 24, h: 18, floor: 'planks', tableStyle: 'linen', chairStyle: 'chiavari', tableDecor: 'flowers', placeSettings: true, nameStyle: 'full' },
    settings: { target: 0.5, coupleLink: 'close', batch: 6, kids: { enabled: true, maxAge: 8, with: 'either' } },
    arrangements: [],
    currentId: null,
    cap: 110,
  }
}
