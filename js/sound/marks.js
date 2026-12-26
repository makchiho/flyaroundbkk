// What the places of Bangkok give to hear that are made by hand but have no rows.sounds of their own (js/lm/, js/hero/): the same kinds as in
// standing.js, in country metres. [kind, E, N, r, { h: metres above the ground, gain, every, days: only on these (0 = Sunday) }]
const line = (kind, r, o, ...pts) => pts.map(([e, n]) => [kind, e, n, r, o]);
export const MARKS = [
  // Yaowarat: supper on both sides of the road, all the way
  ...line(
    'night market',
    46,
    { gain: 0.75 },
    [-1978, -668],
    [-2040, -616],
    [-2110, -546],
    [-2196, -497],
    [-2292, -464],
    [-2374, -406],
    [-2466, -364],
    [-2532, -284],
  ),
  ...line('kitchen', 34, { gain: 0.8 }, [-2076, -590], [-2244, -470], [-2420, -396]),
  ['market', -2172, -330, 60, { gain: 0.8 }], // the lane of the old market
  ['market', -2616, -188, 60, { gain: 0.8 }], // Sampheng
  ['bells', -2150, -200, 40, {}],
  // markets
  ...line('market', 90, { days: [0, 6] }, [2102, 6132], [2010, 6210], [2190, 6050], [2060, 6040]),
  ['market', 1790, 5881, 70, {}],
  ['market', 1060, 700, 80, {}], // Pratunam
  ['market', 3120, -2430, 110, {}], // Khlong Toei
  ['market', -3718, -360, 80, {}], // flowers, day and night
  ['night market', -3718, -360, 80, { gain: 0.6 }],
  ['night market', -3579, 1566, 90, { gain: 1.1 }], // Khao San
  ['night market', 206, -1719, 70, {}], // Patpong
  ['night market', 4407, 2535, 100, {}],
  ['night market', -2957, -4460, 110, { gain: 0.7 }],
  ['market', -1946, 1675, 50, { gain: 0.7 }],
  ['market', -4457, 155, 45, { gain: 0.7 }],
  // squares full of people
  ...line('crowd', 60, {}, [210, 20], [-95, -20], [880, 200], [460, 220]),
  ['crowd', 1049, -21, 30, { gain: 0.8 }], // the shrine at the crossing
  ['bells', 1049, -21, 26, { gain: 0.6 }],
  // temples
  ['bells', -4519, -122, 70, { h: 14 }],
  ['pigeons', -4490, -100, 40, {}],
  ['bells', -4120, 180, 80, { h: 6 }],
  ['birds', -4100, 150, 60, { h: 6 }],
  ['chant', -4085, 215, 50, { gain: 0.7 }],
  ['bells', -4135, 735, 90, { h: 8 }],
  ['bell', -2602, 1013, 60, { h: 22, every: 16 }], // everybody who climbs the Golden Mount strikes the bells on the way
  ['bells', -2602, 1013, 60, { h: 40 }],
  ['birds', -2560, 985, 50, { h: 10 }],
];
