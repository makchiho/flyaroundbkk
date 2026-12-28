// Places known for their animals, found again on the open map with tools/dev/animals/names.py. lon, lat, r metres; one: a single troop that keeps to the spot; thick: fireflies in one tree; wild: a protected forest with large animals
import { geo } from '../../land/frame.js';
import { list } from '../list.js';
const S = (kind, lon, lat, r, more = {}) => ({ kind, lon, lat, r, ...more });
// Schools that keep to a place on a rock in the open sea: kind, how many, middle [east, north, height] in metres from the site, half length and half
// width of the round they swim, metres up and down, how thick the stream is, how much of the round it fills
// turtle: one that grazes along the wall: middle, half length and half width of its round, how deep; whaleshark: the same, further out
const RICHELIEU = [
  ['snapper', 120, [10, 4, -9], 5, 3.2, 2.6, 1.5, 1],
  ['fusilier', 150, [0, -30, -8], 20, 33, 1.5, 1.6, 0.3],
  ['barracuda', 70, [0, -46, -13], 7.5, 6.5, 7, 1.2, 1],
];
const SAIL = [
  ['barracuda', 80, [-31, 7, -12], 7.5, 6.5, 7, 1.2, 1],
  ['fusilier', 150, [0, 0, -9], 44, 37, 2, 1.8, 0.16],
  ['snapper', 100, [9, 21, -14], 5, 3.2, 2.6, 1.5, 1],
];
// a stream of fusiliers and a cloud of snappers over a garden: east, north and height of its middle
const OVER = (y) => [
  ['fusilier', 110, [0, 0, y], 13, 9, 0.9, 1.1, 0.45],
  ['snapper', 60, [3, -4, y - 0.7], 3.2, 2.4, 1, 0.8, 1],
  ['sergeant', 70, [-7, 5, y - 0.3], 4, 3, 1.1, 1, 1],
];
// the same for water of three metres
const LOW = [
  ['snapper', 50, [3, -4, -1.6], 3.2, 2.4, 0.7, 0.8, 1],
  ['sergeant', 80, [-5, 4, -1.4], 5, 3.4, 0.8, 1.1, 1],
];
// Single ones that belong to a spot: kind, lon, lat, about how high the floor is, which way it looks (degrees from the east, against the clock), what
// it does, more. When it rains they are away.
export const PETS = [
  ['cat', 100.588637, 7.197867, 1.95, -79, 'sit', { coat: 1, seed: 7411, chin: 0.45 }], // Songkhla: before the painted fish in the lane, and looks up at them
  ['cat', 100.588232, 7.198217, 2.4, 100, 'sleep', { coat: 4, seed: 7433 }], // on a bench by the lake
];
export const SITES = [
  // forests under protection
  S('park', 101.38, 14.42, 24000, { wild: true, big: true }), // Khao Yai
  S('park', 102.2, 14.25, 22000, { wild: true, big: true }), // Thap Lan, Pang Sida
  S('park', 99.3, 12.88, 26000, { wild: true, big: true }), // Kaeng Krachan
  S('park', 99.6, 12.08, 9000, { wild: true, big: true }), // Kui Buri
  S('park', 99.15, 15.6, 36000, { wild: true, big: true }), // Huai Kha Khaeng, Thung Yai
  S('park', 101.72, 13.35, 14000, { wild: true, big: true }), // Ang Rue Nai
  S('park', 101.55, 16.4, 20000, { wild: true, big: true }), // Nam Nao, Phu Khiao
  S('park', 101.8, 16.88, 9000, { wild: true, big: true }), // Phu Kradueng
  S('park', 98.49, 18.57, 13000, { wild: true }), // Doi Inthanon
  S('park', 98.9, 18.83, 6500, { wild: true }), // Doi Suthep
  S('park', 98.6, 8.93, 17000, { wild: true, big: true }), // Khao Sok
  S('park', 99.6, 6.95, 15000, { wild: true }), // Thale Ban, Khao Banthat
  S('park', 101.5, 5.8, 20000, { wild: true, big: true }), // Hala-Bala
  // elephants that roam by a river in the hills, in the care of people who do not ride them
  S('elephant', 98.86214, 19.21382, 700, { n: 7 }), // Mae Taeng, the meadow by the river: they bathe there in the evening (bath.js)
  S('elephant', 98.6286, 18.6246, 600, { n: 4 }), // Mae Wang
  S('elephant', 99.2465, 18.3583, 600, { n: 5 }), // Hang Chat
  S('elephant', 99.1467, 14.1119, 600, { n: 4 }), // on the Khwae Noi
  // wild ones on the grassland and the road
  S('elephant', 101.371, 14.4205, 900, { n: 4, wild: true }),
  S('elephant', 101.3597, 14.454, 700, { n: 3, wild: true }), // the salt lick at Nong Phak Chi
  // a mud hole by a country road (js/th/buffalo-wallow); mire: how far from its middle they lie, metres
  S('buffalo', 99.123408, 18.798855, 20, { n: 6, one: true, mire: 3.4 }),
  S('buffalo', 100.069741, 14.569551, 20, { n: 7, one: true, mire: 3.4 }), // the same in the plain of Suphan Buri; js/th/buffalo-wallow-suphan
  S('deer', 101.362, 14.452, 700, { n: 6 }),
  S('elephant', 99.62, 12.06, 1200, { n: 7, wild: true }),
  S('deer', 101.373, 14.4385, 900, { n: 7 }), // Khao Yai, by the visitors' centre
  S('deer', 101.3745, 14.448, 900, { n: 5 }),
  // macaques where people meet them
  S('macaque', 100.614, 14.80285, 45, { one: true, n: 34 }), // Phra Prang Sam Yot, Lopburi
  S('macaque', 100.61505, 14.80227, 55, { one: true, n: 16 }), // San Phra Kan
  S('macaque', 100.9042, 13.3096, 180, { one: true, n: 14 }), // Khao Sam Muk, Bang Saen
  S('macaque', 99.7979, 11.8141, 130, { one: true, n: 14 }), // Khao Chong Krachok
  S('macaque', 99.9378, 13.1088, 160, { one: true, n: 12 }), // Khao Wang, Phetchaburi
  S('macaque', 101.3701, 14.407, 160, { one: true, n: 9 }), // Khao Yai, a bend with a view
  S('macaque', 98.92497, 8.12583, 40, { one: true, n: 13 }), // Wat Tham Suea near Krabi, at the foot of the stair
  S('macaque', 98.84087, 8.00665, 45, { n: 7, one: true }), // under the cliff on the path to Phra Nang beach, Railay
  S('macaque', 98.3952, 7.897, 160, { one: true, n: 12 }), // Khao Toh Sae, Phuket
  S('monitor', 100.5418, 13.7307, 420, { n: 3 }), // Lumphini, the most famous of all
  // fireflies over the canals
  S('firefly', 99.95459, 13.42401, 40, { one: true, n: 840, thick: 60 }), // Amphawa, the trees at the lower end of the canal, where the boats turn
  S('firefly', 99.957, 13.423, 2600), // Amphawa
  S('firefly', 100.603, 13.62, 900), // Bang Krachao
  S('firefly', 98.92, 8.06, 1500),
  // a cave that lets out its bats at dusk
  S('bats', 101.361, 14.5274, 60, { up: 60, toward: 2.4 }), // Tham Khao Luk Chang, Pak Chong, on the way to Khao Yai
  S('bats', 99.7728, 13.7187, 60, { up: 45, toward: 0.4 }), // Khao Chong Phran, Ratchaburi
  // swallows by the thousand on the wires, from October to March
  S('roost', 100.5325, 13.7282, 260), // Si Lom
  S('roost', 100.1372, 15.7037, 240), // Nakhon Sawan, Sawanwithi Road
  S('roost', 101.2815, 6.5411, 260), // Yala
  // flying foxes that sleep by day in the trees of a temple
  S('foxes', 101.20185, 13.72152, 130), // Wat Pho Bang Khla
  S('foxes', 101.1657, 13.50597, 130), // Wat Luang Phrommawat, Phanat Nikhom
  // hawks, buzzards and bazas on their way from Siberia to the islands, past the hill where they are counted. Those of October pass all year here.
  // way: country metres and height of the foot of each column of warm air; the first is where they come from, the last where they go
  S('passage', 99.287281, 10.622861, 3000, {
    way: [
      [-133500, -343000, 250],
      [-134250, -344760, 190],
      [-133877, -345206, 120],
      [-134077, -346006, 170],
      [-134477, -346806, 120],
      [-134677, -347406, 100],
      [-135300, -349300, 60],
    ],
  }), // Khao Dinso
  // catfish fed from the pier of a temple
  S('catfish', 100.4889, 13.7437, 45), // Tha Tien
  S('catfish', 100.4913, 13.7006, 60),
  S('catfish', 100.4853, 13.7265, 60),
  S('catfish', 100.5003, 13.7719, 60), // Thewet
  S('catfish', 100.5781, 14.3448, 70), // Wat Phanan Choeng, Ayutthaya
  // reefs, and who comes by
  S('reef', 99.8283, 10.1174, 1100, { rich: 1 }), // Ko Tao, east and west side
  S('reef', 99.8203, 10.1023, 900, { rich: 1 }),
  S('reef', 99.8135, 10.1185, 900, { rich: 1 }), // Ko Nang Yuan
  S('reef', 97.64, 8.65, 4000, { rich: 1 }), // Similan
  S('reef', 97.88, 9.43, 4000, { rich: 1 }), // Surin
  S('reef', 98.0235, 9.3645, 150, {
    rich: 1.15,
    wall: 'soft',
    schools: RICHELIEU,
    turtle: [0, -12, 28, 18, [4, 8.5]],
    whaleshark: [0, -4, 54, 48, [2.4, 6]],
  }), // Richelieu Rock, all purple; js/th/richelieu
  S('reef', 99.99046, 9.945, 130, {
    rich: 1,
    wall: 'mixed',
    schools: SAIL,
    turtle: [-8, -32, 16, 18, [4, 8]],
    whaleshark: [-4, -16, 38, 42, [2.4, 6]],
  }), // Sail Rock; js/th/sail-rock
  S('reef', 98.77, 7.74, 3500, { rich: 0.9 }), // Phi Phi
  S('reef', 99.3, 6.53, 3500, { rich: 1 }), // Adang
  S('shoal', 97.64777, 8.66931, 60, { schools: OVER(-5) }), // Similan, off the bay below the Sail Rock
  S('shoal', 99.30129, 6.48479, 60, { schools: OVER(-2.4) }), // Lipe, off Pattaya Beach
  S('shoal', 99.81491, 10.11649, 60, { schools: OVER(-1.9) }), // Ko Nang Yuan, the Japanese gardens in the eastern bay
  // Similan, in the bay itself, and along the edge of the reef
  S('shoal', 97.64705, 8.66647, 60, { schools: LOW }),
  // Emerald Cave of Ko Muk, the little water between the tunnel and the sand; js/th/morakot
  S('shoal', 99.287326, 7.374217, 20, { schools: [['sergeant', 26, [-0.8, 0, -0.9], 2.2, 1.6, 0.6, 0.5, 1]] }),
  S('shoal', 97.64675, 8.66638, 60, {
    schools: [
      ['fusilier', 170, [0, 0, -3.6], 9, 34, 1.4, 1.8, 0.5],
      ['snapper', 90, [4, -16, -4.6], 4, 7, 1.3, 1.4, 1],
      ['sergeant', 60, [6, 12, -2.6], 5, 7, 0.9, 1.2, 1],
    ],
  }),
  S('shoal', 99.31177, 6.49324, 60, { schools: LOW }), // Lipe, before Ko Kra
  S('shoal', 98.766, 7.6785, 200, { blacktip: [-62, -110, 40, 30, [-0.45, -0.9], 5] }), // Maya Bay: young reef sharks before the beach
  // bommies: [east, north, size] from its middle: heads of coral as large as a car with everything on them
  S('garden', 99.81479, 10.11649, 45, {
    bommies: [
      [8, -9, 1.7],
      [-14, 4, 1.4],
      [22, 12, 1.5],
    ],
  }),
  S('garden', 99.31218, 6.49324, 42), // Lipe, before Ko Kra
  S('garden', 97.64712, 8.66642, 52, {
    bommies: [
      [-14, -8, 1.6],
      [-19, 14, 1.4],
      [10, 4, 1.3],
    ],
  }), // Similan, the bay below the Sail Rock
  S('reef', 99.303, 6.487, 1900, { rich: 0.8 }), // Lipe, all round
  S('reef', 98.37, 7.6, 2500, { rich: 0.8 }), // Racha
  S('reef', 102.4, 11.97, 6000, { rich: 0.7 }), // Ko Chang, Ko Rang
  S('reef', 99.98, 9.6, 9000, { rich: 0.6 }), // Samui
  S('reef', 100.02, 9.75, 7000, { rich: 0.6 }), // Phangan
  S('reef', 100.95, 12.57, 3500, { rich: 0.6 }), // Samae San
  S('whaleshark', 99.8142, 10.1802, 1, { one: true }), // Chumphon Pinnacle; those of Sail Rock and Richelieu Rock have their round (above)
  S('dolphin', 99.868, 9.262, 2600), // the pink ones off Khanom
  S('dolphin', 100.95, 13.42, 2500), // Bang Pakong in the cool months
  S('turtle', 97.65, 8.57, 2500),
  S('turtle', 99.835, 10.09, 1500),
  S('turtle', 97.88, 9.42, 3000),
  // on the sand of Ko Lipe two dogs near the fire bowl; ghost crabs of Maya Bay between the rope and the wood
  S('dog', 99.304143, 6.486432, 4, { one: true, n: 2, spot: ['sand'] }),
  S('crab', 98.766001, 7.676646, 9, { one: true, n: 12, spot: ['sand'] }),
  // every temple built by hand has its four dogs
  ...list
    .filter((p) => /^Wat |That Phanom|Pathom Chedi/.test(p.name))
    .map((p) => S('dog', p.lon, p.lat, 1, { one: true, n: 4, wat: p.id })),
].map((s) => (([s.E, s.N] = geo(s.lon, s.lat)), s));
