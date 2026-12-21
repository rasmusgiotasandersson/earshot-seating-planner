import { newTable } from './geometry'
import type { Decor, Doc, Exception, Guest, Reservation, Table } from './types'

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '')

type Row = [name: string, mood: 'Calm' | 'Lively', age: number, kind?: 'Child']

// Guests know the others in their group, not across groups; the officiant, the photographer and the planner know no one.
const GROUPS: { id: string; name: string; color: string; people: Row[] }[] = [
  {
    id: 'lindqvist', name: 'The Lindqvists', color: '#e0a526',
    people: [
      ['Maja Lindqvist', 'Calm', 38], ['Erik Lindqvist', 'Calm', 38], ['Tomas Lindqvist', 'Calm', 42], ['Karin Lindqvist', 'Calm', 70],
      ['Gunnar Lindqvist', 'Calm', 57], ['Ingrid Lindqvist', 'Calm', 70], ['Ronja Holm', 'Lively', 45], ['Bertil Holm', 'Lively', 66],
      ['Stellan Holm', 'Lively', 48], ['Ulla Bergman', 'Calm', 44], ['Jonas Lindqvist', 'Calm', 40], ['Ella Lindqvist', 'Calm', 5, 'Child'],
      ['Saga Lindqvist', 'Calm', 36], ['Annika Bergman', 'Calm', 27], ['Lars Bergman', 'Calm', 50], ['Petra Holm', 'Calm', 36],
    ],
  },
  {
    id: 'moreau', name: 'The Moreaus', color: '#b3262f',
    people: [
      ['Leo Moreau', 'Calm', 17], ['Clara Moreau', 'Calm', 16], ['Hugo Moreau', 'Calm', 17], ['Inès Moreau', 'Calm', 17],
      ['Bernard Moreau', 'Calm', 70], ['Sylvie Moreau', 'Calm', 38], ['Victor Lambert', 'Lively', 71], ['Julien Lambert', 'Lively', 17],
      ['Odette Lambert', 'Calm', 63], ['Camille Roux', 'Calm', 16], ['Théo Roux', 'Calm', 17], ['Margaux Roux', 'Calm', 25],
      ['Paul Moreau', 'Calm', 36], ['Lucie Moreau', 'Calm', 37],
    ],
  },
  {
    id: 'uni', name: 'University friends', color: '#2f8f5b',
    people: [
      ['Amir Haddad', 'Calm', 33], ['Nora Eklund', 'Calm', 38], ['Felix Sandberg', 'Calm', 70], ['Sofia Rahimi', 'Calm', 87],
      ['Jakob Nilsson', 'Calm', 70], ['Lina Berg', 'Calm', 70], ['Oskar Wiklund', 'Calm', 70], ['Daniel Ek', 'Lively', 70],
      ['Hanna Forsberg', 'Lively', 70], ['Mikael Strand', 'Calm', 70], ['Elin Sjöberg', 'Calm', 70], ['Viktor Lund', 'Calm', 37],
      ['Tove Åberg', 'Calm', 29], ['Isak Persson', 'Calm', 24],
    ],
  },
  {
    id: 'choir', name: 'The choir', color: '#2b6fd6',
    people: [
      ['Göran Dahl', 'Calm', 95], ['Birgitta Dahl', 'Calm', 95], ['Kjell Andersson', 'Calm', 90], ['Lena Hult', 'Calm', 92],
      ['Sten Fors', 'Calm', 88], ['Margit Fors', 'Calm', 93],
    ],
  },
  {
    id: 'neighbours', name: 'Neighbours', color: '#6ab4f5',
    people: [
      ['Agnes Falk', 'Calm', 25], ['Wilma Falk', 'Calm', 21], ['Anton Ström', 'Calm', 24], ['Malte Falk', 'Calm', 3],
    ],
  },
  {
    id: 'book_club', name: 'Book club', color: '#d6508e',
    people: [
      ['Irene Kovač', 'Calm', 20], ['Simon Brandt', 'Calm', 24], ['Josefin Lind', 'Calm', 40], ['Henrik Molin', 'Calm', 50],
    ],
  },
  {
    id: 'climbing', name: 'Climbing gym', color: '#e4742f',
    people: [
      ['Ali Yilmaz', 'Calm', 20], ['Yasmin Karimi', 'Calm', 18], ['Rolf Engström', 'Calm', 70], ['Patrik Sund', 'Lively', 45],
    ],
  },
  {
    id: 'school', name: 'School friends', color: '#13a3a8',
    people: [
      ['Hanna Olsson', 'Calm', 19], ['Lisa Olsson', 'Calm', 7, 'Child'], ['Kim Petrov', 'Calm', 2],
    ],
  },
  {
    id: 'officiant', name: 'Officiant', color: '#8e5bd6',
    people: [
      ['Gudrun Vik', 'Lively', 60],
    ],
  },
  {
    id: 'photographer', name: 'Photographer', color: '#656b78',
    people: [
      ['Mats Åkesson', 'Lively', 52],
    ],
  },
  {
    id: 'planner', name: 'Wedding planner', color: '#258c91',
    people: [
      ['Ylva Nord', 'Lively', 50],
    ],
  },
  {
    id: 'clinic', name: 'Colleagues from the clinic', color: '#d72d32',
    people: [
      ['Fredrik Hall', 'Calm', 48], ['Sara Quist', 'Calm', 70], ['Nina Blom', 'Calm', 35], ['Johan Ruud', 'Calm', 70],
      ['Emil Brink', 'Calm', 49], ['Alva Grön', 'Calm', 18], ['Wanja Lööf', 'Calm', 29], ['Ville Ranta', 'Calm', 3],
      ['Stina Kraft', 'Calm', 42], ['Kalle Ödman', 'Lively', 70], ['Tor Hedlund', 'Lively', 70], ['Dragan Ilić', 'Lively', 40],
    ],
  },
  {
    id: 'studio', name: 'Colleagues from the studio', color: '#2876bd',
    people: [
      ['Marc Dubois', 'Calm', 35], ['Chloé Martin', 'Calm', 35], ['Aurélie Petit', 'Calm', 70], ['Bastien Girard', 'Calm', 30],
      ['Rémi Fontaine', 'Calm', 35], ['Élise Garnier', 'Calm', 30], ['Zoé Laurent', 'Calm', 25], ['Nicolas Faure', 'Lively', 40],
      ['Lucas Mercier', 'Lively', 45], ['Anaïs Morel', 'Lively', 30],
    ],
  },
  {
    id: 'football', name: 'Football team', color: '#73a63a',
    people: [
      ['Robin Holmgren', 'Calm', 30], ['Frida Holmgren', 'Calm', 30], ['Dennis Lager', 'Calm', 35], ['Kasper Wahl', 'Calm', 30],
      ['Ludvig Eld', 'Lively', 40], ['Gustav Rapp', 'Lively', 80],
    ],
  },
  {
    id: 'cousins', name: 'Cousins from abroad', color: '#b98840',
    people: [
      ['Peter Novak', 'Calm', 18], ['Susanne Novak', 'Calm', 16], ['Erik Novak', 'Calm', 15], ['Lucia Novak', 'Calm', 12, 'Child'],
      ['Aleksander Novak', 'Calm', 70], ['Vera Novak', 'Lively', 50],
    ],
  },
]

const COUPLES: [string, string][] = [
  ['Tomas Lindqvist', 'Erik Lindqvist'], ['Leo Moreau', 'Clara Moreau'], ['Hugo Moreau', 'Inès Moreau'],
  ['Göran Dahl', 'Birgitta Dahl'], ['Kjell Andersson', 'Sten Fors'], ['Wilma Falk', 'Anton Ström'], ['Irene Kovač', 'Simon Brandt'],
  ['Sofia Rahimi', 'Jakob Nilsson'], ['Ali Yilmaz', 'Yasmin Karimi'], ['Wanja Lööf', 'Ville Ranta'], ['Robin Holmgren', 'Frida Holmgren'],
]

export function makeDemo(): Doc {
  const labels = [
    { id: 'l_align', name: 'Party mood', kind: 'category' as const },
    { id: 'l_age', name: 'Age', kind: 'number' as const },
    { id: 'l_child', name: 'Child', kind: 'category' as const },
  ]
  const guests: Guest[] = []
  for (const f of GROUPS)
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
  child('Ella Lindqvist', 'Jonas Lindqvist', 'father')
  child('Lisa Olsson', 'Hanna Olsson', 'parent')
  const exceptions: Exception[] = [
    // Friends across groups
    { id: 'e3', a: { t: 'guest', id: g('Felix Sandberg') }, b: { t: 'guest', id: g('Bernard Moreau') }, knows: true },
    { id: 'e4', a: { t: 'guest', id: g('Felix Sandberg') }, b: { t: 'guest', id: g('Ingrid Lindqvist') }, knows: true },
    { id: 'e5', a: { t: 'guest', id: g('Odette Lambert') }, b: { t: 'guest', id: g('Karin Lindqvist') }, knows: true },
    // Estrangements among the Lindqvists
    { id: 'e6', a: { t: 'guest', id: g('Stellan Holm') }, b: { t: 'guest', id: g('Ingrid Lindqvist') }, knows: false },
    { id: 'e7', a: { t: 'guest', id: g('Tomas Lindqvist') }, b: { t: 'guest', id: g('Bertil Holm') }, knows: false },
    // A falling-out among the university friends
    { id: 'e8', a: { t: 'guest', id: g('Daniel Ek') }, b: { t: 'guest', id: g('Lina Berg') }, knows: false },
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
    groups: GROUPS.map(({ id, name, color }) => ({ id, name, color, intra: 'know' as const })),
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
