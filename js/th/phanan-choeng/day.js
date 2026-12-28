// A day at Wat Phanan Choeng: the robe that is drawn up over the great image, families before it, bread for the fish and the stall that sells it.
// Nobody climbs on the image: two cords from the roof draw the cloth up, and those below hold its other end over their heads.
import { spread, table } from '../market/stalls.js';
import { WATER, FEED } from './quay.js';
const { sin, cos, PI, max, min, atan2, hypot, floor } = Math;
const within = (h, [a, b]) => h >= a && h < b;
const ease = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; // prettier-ignore
const OPEN = [7, 18.5];
// ---- the robe ----
// It covers the chest from the lap to the left shoulder and leaves the right one bare. 0 is the lap at the middle of the body; CHEST: how far the chest stands
// out at a height over the lap, measured at the model of the image
const CHEST = [[0, 1.72], [0.8, 1.8], [1.6, 1.87], [2.4, 1.95], [3.2, 1.99], [4, 1.97], [4.8, 1.8], [5.4, 1.62]], RISE = 0.32, HALF = 2.35; // prettier-ignore
const top = (x) => 3.85 + 0.52 * x; // the upper hem
const chest = (x, y) => {
  const i = max(1, min(CHEST.length - 1, CHEST.findIndex(([q]) => q >= y))), [[a, p], [b, q]] = [CHEST[i - 1], CHEST[i]]; // prettier-ignore
  return p + (q - p) * min(1, max(0, (y - a) / (b - a))) + 0.13 + 0.12 * ease(0.2, 1.2, x) - 0.07 * x * x;
};
function robe(g) {
  g.ink('cloth', 0xd9801c, { age: 0.1, glow: 0.12 });
  g.sheet((u, v) => {
    // gathered at the lap, as wide as the chest further up
    const s = max(0, (v - RISE) / (1 - RISE)), x = (u - 0.5) * 2 * HALF * (0.58 + 0.42 * ease(0, 0.5, s)), k = min(1, v / RISE), y = top(x) * s; // prettier-ignore
    const fold = 0.05 * sin(x * 7 + s * 3) * (1 - 0.5 * s) + 0.03 * sin(x * 17 + s * 8);
    // first over the lap, where the long cloth begins that runs out over the heads, then up the chest
    if (v < RISE) return [x, 0.12 * sin(k * PI) + fold, 4.5 + (chest(x, 0) - 4.5) * k];
    return [x, y, chest(x, y) + fold];
  }, 24, 26, { thick: 0.03 }); // prettier-ignore
}
/** how far it is up at the time t, 0 to 1: every ten minutes a new one, drawn up in three quarters of a minute */
export const up = (t) => {
  const q = t % 600;
  let s = 0;
  // hand over hand: a pull, a rest
  for (let i = 0; i < 9; i++) s += ease(i * 5, i * 5 + 3.2, q) / 9;
  return 0.03 + 0.97 * s * (1 - ease(520, 545, q));
};
export function drape(P, inBig, F, IMAGE, turn) {
  // before it goes up it lies folded in the lap
  const low = (t) => 0.75 * (1 - ease(0.03, 0.3, up(t))), y0 = F + 1.6 + 4.4, HIGH = F + 20.4; // prettier-ignore
  P.moves('robe', { at: inBig(0, y0, IMAGE), far: 90, cast: false }, (g) => g.at(0, 0, 0, turn, 1, robe), (o, t) => {
    o.scale.set(1, up(t), 1);
    o.position.y = y0 - low(t);
  }); // prettier-ignore
  for (const x of [-HALF + 0.08, HALF - 0.08])
    P.moves(`cord ${x > 0 ? 'left' : 'right'}`, { at: inBig(x, HIGH, IMAGE + chest(x, top(x)) + 0.03), far: 60, cast: false }, (g) => g.ink('cloth', 0xe8dcc0, { age: 0.3 }).tube([[0, 0, 0, 0.02], [0, -1, 0, 0.02]], 5, { caps: false }), (o, t) => {
      o.scale.set(1, HIGH - y0 + low(t) - top(x) * up(t), 1);
    }); // prettier-ignore
}
// ---- bread for the fish ----
const RAIL = 52.6, HANDS = [[17.4, 0], [19.6, 1], [22.3, 2], [24.2, 3], [27.1, 4]], STALL = [31.5, 48.3], EACH = 3; // prettier-ignore
/** piece i of the bread at the time t: out of a hand in a bow, then afloat until a fish has it */
export const crumb = (i, t) => {
  const [x, s] = HANDS[floor(i / EACH)], T = 5.4 + 0.7 * s, k = i % EACH, q = (t + s * 2.3 + 0.12 * k) % T, n = floor((t + s * 2.3 + 0.12 * k) / T), r = (a) => { const v = sin(n * 12.99 + i * 78.2 + a * 37.7) * 43758.5; return v - floor(v); }; // prettier-ignore
  const to = [FEED[0] + (x - FEED[0]) * 0.6 + (r(1) - 0.5) * 3, FEED[1] - 0.6 + (r(2) - 0.5) * 3], u = min(1, q / 1.15), gone = 1.5 + 1.6 * r(3); // prettier-ignore
  if (q > gone) return [x, -60, RAIL, 0, 0.01];
  return [x + (to[0] - x) * u, 1.25 + (WATER + 0.03 - 1.25) * u * u + 2.2 * u * (1 - u), RAIL + (to[1] - RAIL) * u, 300 * u * (1 + r(4)) + i * 50, 0.8 + 0.5 * r(5)];
};
function stall(P, g) {
  table(g, 1.9, 0.85, 0.74, { skirt: 0xc8483a });
  if (g.level) {
    // loaves in bags, side by side in a tray, and feed in bowls
    const n = g.fine ? 7 : 4;
    for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) g.ink('plain', [0xe9c98c, 0xdcb06a, 0xf0dcae][(i + k) % 3], { age: 0.05 }).at(((i + 0.5) / n - 0.5) * 1.1 - 0.32, 0.74, 0.2 - 0.32 * k, i * 7 - 15, 1, (g) => g.box(0, 0, 0, 0.13, 0.12, 0.26, { top: [0.8, 0.8], under: true })); // prettier-ignore
    g.at(0.62, 0.74, 0, 0, 1, (g) => spread(g, 'snacks', 0.6, 0.76, 3, { R: 0.15 }));
  }
  for (const s of [-1, 1]) for (const z of [-0.5, 0.55]) g.ink('steel', 0xb8bcbc, { age: 0.3 }).box(s * 1.05, 0, z, 0.04, z > 0 ? 2.1 : 2.4, 0.04); // prettier-ignore
  g.ink('cloth', 0xd8a83a, { age: 0.25 }).sheet((u, v) => [(u - 0.5) * 2.4, 2.42 - 0.36 * v - 0.05 * sin(u * PI) * (1 - v), -0.65 + 1.5 * v], 6, 3, { thick: 0.02 }); // prettier-ignore
  g.at(0, 1.72, 0.6, 0, 1, (g) => P.sign(g, ['อาหารปลา', 'BREAD FOR THE FISH · 20.-'], 1.9, 0.34, { ink: 0xfff6d8, back: 0x9a2a20, night: 0.4 }));
}
export function bread(P) {
  const y = P.ground(...STALL);
  P.part('bread stall', { near: 60, close: 12 }, (g) => g.at(STALL[0], y, STALL[1], 0, 1, (g) => stall(P, g)));
  const n = HANDS.length * EACH, set = P.copies('bread', { near: 24, far: 50, cast: false }, (g) => g.ink('plain', 0xf2dcae).box(0, -0.03, 0, 0.1, 0.06, 0.08, { under: true }), Array.from({ length: n }, () => [0, -60, 0])); // prettier-ignore
  P.tick((dt, eye, time, h) => {
    if (hypot(eye.x - FEED[0], eye.z - RAIL) > 55) return;
    const on = within(h, OPEN);
    for (let i = 0; i < n; i++) set.set(i, on ? crumb(i, time % 86400) : [0, -60, 0, 0, 0.01]);
  });
}
// ---- people ----
/** everybody who does something: [x, y, z, turn, what folk.put takes]. turn: 0 looks to +z, 90 to +x */
export function people(inBig, F) {
  const L = []; // prettier-ignore
  // at the rail: parents who throw, children beside them, whoever leans and looks down
  for (const [x] of HANDS) L.push([x, 0.05, 52.2, 0, { act: 'offer' }]);
  for (const x of [18.5, 23.3, 26.2]) L.push([x, 0.05, 52.3, 0, { role: 'school' }]);
  for (const x of [14.6, 29.4]) L.push([x, 0.05, 52.15, 0, { act: 'lean' }]);
  L.push([STALL[0], null, STALL[1] - 0.85, 0, { role: 'market', goods: [{ th: 'ขนมปังให้ปลา', en: 'Bread for the fish', baht: 20 }] }]);
  L.push([STALL[0] - 0.4, null, STALL[1] + 1.15, 180, {}], [STALL[0] + 0.35, null, STALL[1] + 1.2, 180, { role: 'school' }]);
  // at the burners, palms together, round the smoke
  for (const [x, z, a, n] of [[-29, -4.7, 40, 5], [-46, 37.4, -70, 5]]) for (let i = 0; i < n; i++) { const w = ((a + i * 58) * PI) / 180, c = i === 2; L.push([x + 1.5 * sin(w), null, z + 1.5 * cos(w), (w * 180) / PI + 180, c ? { role: 'school' } : { act: 'wai', indoors: true }]); } // prettier-ignore
  // under the long cloth: they hold it up or stand with their palms together, a family at each side
  for (const [x, z, o] of [[-1.5, 5.2, {}], [1.6, 5.4, {}], [-0.5, 4.3, { role: 'school' }], [0.6, 4.4, {}], [-2.6, 3.4, {}], [2.6, 3.5, { role: 'school' }]]) { const p = inBig(x, F, z + 2.9); L.push([...p, 90, { act: o.role ? undefined : 'wai', indoors: true, ...o }]); } // prettier-ignore
  return L;
}
export function lives(P, inBig, F) {
  const list = people(inBig, F);
  P.here((P) => {
    if (!globalThis.document?.body) return; // nobody lives in a test without a page
    let folk = null, there = []; // prettier-ignore
    const leave = () => { for (const p of there) p?.remove(); there = []; }; // prettier-ignore
    import('../folk/index.js').then((m) => m.folk.up.then(() => (folk = m.folk))).catch((e) => console.error('people of the temple', e.message));
    const watch = setInterval(() => {
      if (P.state !== 'gone') return;
      clearInterval(watch);
      leave();
    }, 1000);
    P.tick((dt, eye, time, h) => {
      const on = within(h, OPEN);
      if (!folk || on === there.length > 0) return;
      if (!on) return leave();
      there = list.map(([x, y, z, turn, o], i) => {
        const f = (turn * PI) / 180, E = P.site.toCountry(x, z), N = P.site.toCountry(x + sin(f), z + cos(f)); // prettier-ignore
        return folk.put({ id: `${P.id} day ${i}`, y: P.y0 + (y ?? P.ground(x, z)), ...o, E: E[0], N: E[1], yaw: atan2(N[0] - E[0], N[1] - E[1]) }); // prettier-ignore
      });
    });
  });
}
