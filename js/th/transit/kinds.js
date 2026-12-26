// Kinds of surface that skin.js knows, and the colours things are painted in. Numbers only: loads in Node.
export const K = {
  paint: 0, ribs: 1, gear: 2, dark: 3, wood: 4, seat: 5, curtain: 6, lamp: 7, floor: 8, text: 9, concrete: 10, paving: 11, tiles: 12, plaster: 13,
  boards: 14, slats: 15, mesh: 16, steel: 17, sheet: 18, net: 19, neon: 20, ballast: 21, ties: 22, rail: 23, earth: 24, tarmac: 25, hull: 27, runway: 28, wheel: 30, blade: 31, prop: 32, rotor: 33, leaf: 34, flap: 35, leg: 36, pane: 40, wake: 41, glow: 42, gone: 50,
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
}; // prettier-ignore
export const livery = Object.fromEntries(Object.keys(LIVERIES).map((k, i) => [k, i]));
