// Doi Suthep: the ground after the pads against stair, terrace, court and lift: node tools/dev/chiangmai/stair.mjs
// Below the stair everywhere (negative numbers) and near 0 in the court is right.
import { H, site, pads, placeOf } from './land.mjs';
const place = await placeOf('doi-suthep');
const s = site(place);
pads.use([place]);
await H.need(s.E - 1500, s.N - 1500, s.E + 1500, s.N + 1500);
const raw = (e, n) => H.even(e, n),
  y0 = raw(s.E, s.N);
const G = (x, z) => {
  const [e, n] = s.toCountry(x, z);
  return pads.level(e, n, H.at(e, n), raw, () => true) - y0;
};
const a = (145.7 * Math.PI) / 180,
  F = -36.4,
  T = -1.8;
let bad = 0;
const r = 34.6 / 306;
for (let d = 0; d <= 98; d += 2) {
  let k = 0,
    D = 0,
    y = F;
  for (let i = 0; i < 306 && D < d; i++) {
    D += 0.285;
    y += r;
    if ((i + 1) % 51 === 0 && i < 305) D += 2.2;
  }
  const o = [-3.6, 0, 3.6].map(
    (q) => G(68.7 - Math.sin(a) * d + Math.cos(a) * q, -129.1 - Math.cos(a) * d - Math.sin(a) * q) - y,
  );
  if (Math.max(...o) > -0.05 || d % 14 === 0)
    console.log('d', d, 'stair', y.toFixed(1), 'ground over it', o.map((v) => v.toFixed(2)).join(' '));
}
for (let z = -176; z <= -148; z += 3) {
  console.log('road flight z', z, 'ground', G(45, z).toFixed(1), G(41.5, z).toFixed(1));
}
console.log(
  'court',
  [
    [-19, -23],
    [0, 0],
    [19, 23],
    [19, -22],
  ]
    .map((p) => G(...p).toFixed(2))
    .join(' '),
  'terrace',
  [
    [-24, 0],
    [24, 0],
    [-40, 40],
    [28, 10],
    [0, 33],
    [-34, -50],
    [0, -38],
    [34, -36],
    [-25, -30],
    [-42, 0],
  ]
    .map((p) => p + ':' + G(...p).toFixed(2))
    .join(' '),
);
console.log(
  'beyond the walls',
  [
    [36, 0],
    [42, 0],
    [0, 48],
    [-20, 50],
    [-56, 40],
    [-36, 72],
    [44, -40],
    [-48, -5],
    [-46, -30],
    [-24, -50],
  ]
    .map((p) => p + ':' + G(...p).toFixed(1))
    .join(' '),
);
console.log(
  'lift',
  [0, 0.2, 0.4, 0.6, 0.8, 1]
    .map((t) => {
      const x = -13 - 21.4 * t,
        z = -161 + 90 * t;
      return G(x, z).toFixed(1) + '/' + (-43.6 + 41.6 * t).toFixed(1);
    })
    .join(' '),
  'foot',
  [
    [60, -140],
    [80, -150],
    [50, -145],
  ]
    .map((p) => G(...p).toFixed(2))
    .join(' '),
);
