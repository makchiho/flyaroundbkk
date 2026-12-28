// Kinds of surface that skin.js knows, and the colours things are painted in. Numbers only: loads in Node.
export const K = {
  paint: 0, ribs: 1, gear: 2, dark: 3, wood: 4, seat: 5, curtain: 6, lamp: 7, floor: 8, text: 9, concrete: 10, paving: 11, tiles: 12, plaster: 13,
  boards: 14, slats: 15, mesh: 16, steel: 17, sheet: 18, net: 19, neon: 20, ballast: 21, ties: 22, rail: 23, earth: 24, tarmac: 25, comb: 26, hull: 27, runway: 28, wheel: 30, blade: 31, prop: 32, rotor: 33, leaf: 34, flap: 35, leg: 36, who: 37, pane: 40, wake: 41, glow: 42, slide: 43, gone: 50,
}; // prettier-ignore
// Four colours to a livery: round the windows, below them, the line between, the ends. The country's own purple, red and cream, but
// nobody's trademark.
export const LIVERIES = {
  purple: [0xe6dfd0, 0x4d2c66, 0xc99a34, 0x43265a],
  cream: [0xe8dfc6, 0x8c1f2b, 0xc99a34, 0x8c1f2b], // cream above, wine red below
  red: [0xe4dcc8, 0xa3242e, 0x2c2a2c, 0x8c1c28],
  steel: [0xc7cbce, 0x274b9c, 0xe2b23a, 0xb9bdc0],
  green: [0xe6dcc0, 0x2e5b46, 0xc99a34, 0x24493a],
  yellow: [0xe0a72c, 0x23407c, 0xf0ead8, 0x23407c],
  grey: [0xd9dcdd, 0xa3242e, 0x24364f, 0x9d2430],
  rust: [0x5d3a2a, 0x3b2a22, 0xd9d2c0, 0x3b2a22],
  sky: [0xf2f3f1, 0x1f8a9a, 0xf0b23c, 0x17606c], // boats and planes
  coral: [0xf4f2ec, 0xd9573a, 0x2a3f66, 0xd9573a],
  jade: [0xf2f4f0, 0x2f7d5b, 0xe7c14c, 0x1f5a41],
  night: [0xf3f3f5, 0x2c2f66, 0xb8407a, 0x2c2f66],
  // the trains of the city: white, a band under the windows; some carry one colour all over their lower half
  metro: [0xdfe2e0, 0x23407c, 0xb3262e, 0xd3d7d6],
  metroSea: [0xdfe2e0, 0x3f9a9c, 0xd8cf6a, 0x1d6f79],
  metroSun: [0xdfe2e0, 0xe0a03a, 0xf3ead0, 0xc65d22],
  metroLeaf: [0xdfe2e0, 0xa9bf5a, 0xf0ecd8, 0x2f7046],
  tube: [0xd9dcde, 0x2b3c78, 0x9aa3ad, 0xcdd1d4],
  tubeViolet: [0xdcdcdf, 0x6a3d84, 0xb9a7c8, 0xd0d0d5],
  flyer: [0xe2e3e2, 0xa8323a, 0x33415f, 0xd6d8d8],
  bee: [0xe9e9e4, 0xd9a521, 0x3a3d40, 0xe2c15a],
  rose: [0xeae7e8, 0xc9608a, 0x3f3a40, 0xdf9db8],
  // the cooled buses of the city, as js/traffic/sim.js paints them
  busBlue: [0x245fb8, 0x24448c, 0xd5d2cf, 0x24448c],
  busSun: [0xd88524, 0xd8d8d5, 0xd5d2cf, 0xd8d8d5],
  busLeaf: [0xd5d2cf, 0x247851, 0xd5d2cf, 0x247851],
  busSea: [0x1f58a5, 0x1f58a5, 0xd5d2cf, 0x1f58a5],
}; // prettier-ignore
export const livery = Object.fromEntries(Object.keys(LIVERIES).map((k, i) => [k, i]));
