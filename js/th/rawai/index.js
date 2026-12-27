// Rawai: a shore of boats. The long pier, long-tails at their ropes, a walk under casuarinas, fish on ice, petrol from bottles.
import { boat, jetty } from '../kit/town.js';
import { stall } from '../kit/houses.js';
import { umbrella } from '../patong/things.js';
import { scooter } from '../patong/grime.js';
import { COPY } from '../kit/mats.js';
import { any, hut, petrol, counter } from '../kata/coast.js';
import { market, FROM, TO } from './market.js';
import { morning } from './morning.js';
export { place } from './place.js';
const { sin, cos, PI, floor, hypot, atan2, max, min, round } = Math;
// the waterline of the map from west to east
const SHORE = [[-385, -18], [-350, -40], [-300, -72], [-250, -98], [-200, -122], [-150, -148], [-100, -180], [-50, -203], [0, -224], [50, -242], [100, -266]]; // prettier-ignore
const LONG = SHORE.slice(1).reduce((s, p, i) => s + hypot(p[0] - SHORE[i][0], p[1] - SHORE[i][1]), 0);
/** s metres along the shore, o metres out to sea (less than 0: on land) -> x, z, the turn that looks out to sea */
function at(s, o = 0) {
  let i = 1, q = s; // prettier-ignore
  for (; i < SHORE.length - 1; i++) { const l = hypot(SHORE[i][0] - SHORE[i - 1][0], SHORE[i][1] - SHORE[i - 1][1]); if (q < l) break; q -= l; } // prettier-ignore
  const [a, b] = [SHORE[i - 1], SHORE[i]], l = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; // prettier-ignore
  return { x: a[0] + d[0] * q - d[1] * o, z: a[1] + d[1] * q + d[0] * o, turn: (atan2(-d[1], d[0]) * 180) / PI, d };
}
const PIER = [[6, -226], [113, 52], [127, 89]], DECK = 3.1; // prettier-ignore
const COATS = [0xc8402c, 0x2a7ab0, 0xe0a030, 0x3a9a5a, 0xd8d4c8, 0x7a3a8a, 0x2a9a9a];
/** a table with crushed ice under an awning: fish, prawns, squid, shells */
function fish(g, s) {
  const w = 3.2;
  g.ink('steel', 0xb8bcc0, { age: 0.2 }).box(0, 0.62, 0, w, 0.16, 1.1, { under: true }).both((g) => g.box(w / 2 - 0.1, 0, 0.45, 0.06, 0.62, 0.06).box(w / 2 - 0.1, 0, -0.45, 0.06, 0.62, 0.06)); // prettier-ignore
  g.ink('plain', 0xe6f0f4, { glow: 0.7 }).flat([[-w / 2 + 0.05, -0.5], [w / 2 - 0.05, -0.5], [w / 2 - 0.05, 0.5], [-w / 2 + 0.05, 0.5]], 0.79); // prettier-ignore
  g.solid(false);
  for (let i = 0; i < (g.fine ? 14 : 7); i++) {
    const k = g.fine ? 14 : 7, x = ((i + 0.5) / k - 0.5) * (w - 0.3), kind = floor((i / k) * 4 + s) % 4; // prettier-ignore
    if (kind === 0) g.ink('glaze', [0x9aa8b0, 0xc8685a, 0x7a90a0][i % 3]).ball(x, 0.84, 0.05, 0.08, 0.055, 0.34, 7).quad([x - 0.02, 0.84, -0.26], [x + 0.02, 0.84, -0.26], [x + 0.1, 0.86, -0.42], [x - 0.1, 0.86, -0.42]); // prettier-ignore
    else for (const z of [-0.3, 0, 0.3]) g.ink('glaze', kind === 1 ? 0xe89a78 : kind === 2 ? 0xe8dce0 : 0x5a5048).ball(x, 0.82, z, 0.09, 0.045, 0.12, 6); // prettier-ignore
  }
  g.solid(true).ink('steel', 0xb0b0ac).both((g) => g.box(w / 2 + 0.1, 0, 0.8, 0.05, 2.35, 0.05).box(w / 2 + 0.1, 0, -0.9, 0.05, 2.6, 0.05)); // prettier-ignore
  const a = w / 2 + 0.3, Q = [[-a, 2.3, 1.2], [a, 2.3, 1.2], [a, 2.65, -1.1], [-a, 2.65, -1.1]]; // prettier-ignore
  g.ink('cloth', COATS[(s * 3 + 1) % 7], { p: 0.1, glow: 0.4 }).quad(...Q).quad(Q[3], Q[2], Q[1], Q[0]).quad([-a, 2.05, 1.21], [a, 2.05, 1.21], Q[1], Q[0]); // prettier-ignore
  g.ink('lamp', 0xfff0d0, { glow: 0.5 }).ball(-0.8, 2.05, 0.1, 0.07, 0.08, 0.07, 7).ball(0.8, 2.05, 0.1, 0.07, 0.08, 0.07, 7);
}
export function build(P) {
  const y = P.ground;
  // ---- the pier: concrete on piles, rails of white and blue, a roof at its head, stairs to the boats ----
  const ang = (atan2(PIER[1][0] - PIER[0][0], PIER[1][1] - PIER[0][1]) * 180) / PI, L = hypot(PIER[2][0] - PIER[0][0], PIER[2][1] - PIER[0][1]); // prettier-ignore
  const on = (s, e) => { const a = (ang * PI) / 180; return [PIER[0][0] + sin(a) * s + cos(a) * e, DECK, PIER[0][1] + cos(a) * s - sin(a) * e]; }; // prettier-ignore
  const N = 4;
  for (let k = 0; k < N; k++)
    P.part('pier ' + (k + 1), { near: 150, close: 16 }, (g) => {
      const a = (L * k) / N, l = L / N, n = round(l / 6); // prettier-ignore
      g.at(...on(a, 0), ang, 1, (g) => {
        g.ink('concrete', 0xb4aea2, { age: 0.7 }).box(0, -0.4, l / 2, 4.6, 0.4, l, { under: true });
        // kerb and rails leave the two roofs open, where one steps aside to the benches and the stairs
        const gaps = [[L - 50.5, L - 41.5], [L - 9.5, L]].map((q) => q.map((v) => v - a)), open = (z) => gaps.some(([p, q]) => z > p - 0.05 && z < q + 0.05); // prettier-ignore
        const runs = []; // prettier-ignore
        for (let z = 0, i = 0; z < l - 0.1; i++) { const q = gaps[i], e = q ? min(l, q[0]) : l; if (e > z + 0.1) runs.push([(z + e) / 2, e - z]); z = q && q[1] > 0 && q[0] < l ? q[1] : q && q[1] <= 0 ? z : l; } // prettier-ignore
        g.ink('concrete', 0xa8a296, { age: 0.8 });
        for (const [m, n] of runs) g.both((g) => g.box(2.2, 0, m, 0.2, 0.2, n, { no: 'y' }));
        for (let i = 0; i < n; i++) {
          const z = ((i + 0.5) * l) / n;
          g.ink('concrete', 0x9a948a, { age: 0.95 }).box(0, -0.85, z, 5, 0.45, 0.5, { under: true }).both((g) => g.box(1.8, -8, z, 0.42, 7.2, 0.42, { no: 'yY' })); // prettier-ignore
          if (!open(z)) g.ink('paint', 0xf0eee6, { age: 0.5 }).both((g) => g.box(2.2, 0.2, z, 0.16, 0.85, 0.16));
          if (g.fine) g.both((g) => { for (let j = 1; j < 4; j++) if (!open(z + (j * l) / n / 4)) g.box(2.2, 0.2, z + (j * l) / n / 4, 0.07, 0.75, 0.07, { no: 'yY' }); }); // prettier-ignore
        }
        for (const [m, n] of runs) g.ink('paint', 0x2a6a9a, { age: 0.6 }).both((g) => g.box(2.2, 0.98, m, 0.14, 0.09, n, { under: true }).box(2.2, 0.55, m, 0.07, 0.07, n, { under: true })); // prettier-ignore
        for (let z = 14; z < l; z += 27.7) g.ink('steel', 0x4a5a60).box(-2.2, 1.05, z, 0.1, 3.2, 0.1).beam([-2.2, 4.2, z], [-1.2, 4.35, z], 0.07).ink('lamp', 0xffe8c0, { glow: 0.7 }).box(-1.1, 4.22, z, 0.42, 0.09, 0.16, { under: true }); // prettier-ignore
      });
    });
  for (let k = 0; k < N; k++) for (let z = 14; z < L / N; z += 27.7) { const [a, b, c] = on((L * k) / N + z, -1.1); P.lamp(a, b + 4.2, c, 0.6, 0xffe0b0); } // prettier-ignore
  P.part('head of the pier', { near: 170, close: 16 }, (g) => {
    for (const [s, w] of [
      [L - 46, 9],
      [L - 5, 10],
    ])
      // prettier-ignore
      g.at(...on(s, 0), ang, 1, (g) => {
        g.ink('concrete', 0xb4aea2, { age: 0.7 }).box(0, -0.42, 0, w, 0.42, 9, { under: true });
        for (const x of [-w / 2 + 0.5, w / 2 - 0.5]) for (const z of [-4, 0, 4]) g.ink('concrete', 0x9a948a, { age: 0.95 }).box(x, -8, z, 0.45, 7.6, 0.45, { no: 'yY' }).ink('paint', 0xf0eee6, { age: 0.4 }).box(x, 0, z, 0.26, 3.1, 0.26, { no: 'yY' }); // prettier-ignore
        // a roof of red tiles in four slopes
        const a = w / 2 + 0.7, b = 5.2, E = [[-a, 3, b], [a, 3, b], [a, 3, -b], [-a, 3, -b]], R = [[0, 5.3, 1.4], [0, 5.3, -1.4]]; // prettier-ignore
        g.ink('tile', 0xa8442c, { age: 0.5 }).tri(E[0], E[1], R[0]).quad(E[1], E[2], R[1], R[0]).tri(E[2], E[3], R[1]).quad(E[3], E[0], R[0], R[1]); // prettier-ignore
        g.ink('teak', 0x8a6a48, { glow: 0.4 }).quad(E[3], E[2], E[1], E[0]).ink('paint', 0xf0eee6).box(0, 2.86, b, w + 1.4, 0.16, 0.1, { under: true }).box(0, 2.86, -b, w + 1.4, 0.16, 0.1, { under: true }).both((g) => g.box(a, 2.86, 0, 0.1, 0.16, 2 * b, { under: true })); // prettier-ignore
        g.ink('teak', 0x9a7450).both((g) => g.box(w / 2 - 1, 0.42, 0, 0.45, 0.07, 5, { under: true }).box(w / 2 - 1, 0, 1.8, 0.4, 0.42, 0.1).box(w / 2 - 1, 0, -1.8, 0.4, 0.42, 0.1)); // prettier-ignore
        // rails along the edges, but for the head of the stairs; across the end of the pier as well
        const rail = (x, z, lx, lz) => g.ink('paint', 0x2a6a9a, { age: 0.6 }).box(x, 0.98, z, lx, 0.09, lz, { under: true }).box(x, 0.55, z, lx * (lx > lz ? 1 : 0.5), 0.07, lz * (lz > lx ? 1 : 0.5), { under: true }); // prettier-ignore
        const last = s > L - 20;
        g.both((g) => (rail(w / 2 - 0.12, 1.9, 0.14, 5.1), rail((w / 2 + 2.2) / 2, 4.4, w / 2 - 2.2, 0.14), rail((w / 2 + 2.2) / 2, -4.4, w / 2 - 2.2, 0.14)));
        if (last) rail(0, 4.4, 4.4, 0.14);
        g.ink('paint', 0xf0eee6, { age: 0.5 }).both((g) => { for (const [x, z] of [[w / 2 - 0.12, -0.6], [w / 2 - 0.12, 2], [w / 2 - 0.12, 4.4], [2.2, 4.4], [2.2, -4.4], [w / 2 - 0.12, -4.4]]) g.box(x, 0, z, 0.14, 1.02, 0.14); }); // prettier-ignore
        // stairs down to the water on both sides
        g.both((g) => { for (let i = 0; i < 9; i++) g.ink('concrete', 0xa8a296, { age: 0.9 }).box(w / 2 + 0.75, -0.3 - i * 0.3, -3.6 + i * 0.34, 1.5, 0.3, 0.4, { under: true }); g.ink('paint', 0x2a6a9a).beam([w / 2 + 1.45, 0.9, -3.7], [w / 2 + 1.45, -1.8, -0.8], 0.07); }); // prettier-ignore
      });
  });
  for (const s of [L - 46, L - 5]) { const [a, b, c] = on(s, 0); P.lamp(a, b + 2.7, c, 0.8, 0xffd8a0); } // prettier-ignore
  P.walk([on(4, -0.8), on(L * 0.35, -0.6), on(L * 0.7, -0.8), on(L - 8, -0.4)], { width: 1.6, perMetre: 0.07 });
  P.seat([[L - 6.4, 1], [L - 5.2, 1], [L - 3.6, 1], [L - 5.6, -1], [L - 47, 1], [L - 45.6, 1], [L - 46.4, -1]].map(([s, e]) => [...on(s, e * (s > L - 20 ? 4 : 3.5)).map((v, i) => (i === 1 ? DECK + 0.49 : v)), ang + (e > 0 ? -90 : 90)])); // prettier-ignore
  // men with rods at the rail
  for (const [s, e] of [[96, 1], [121, 1], [150, -1], [203, 1], [231, -1], [262, 1]]) { const q = on(s, e * 1.75); P.crowd(q[0], q[2], 1, 0.1, { y: DECK, turn: ang + 90 * e }); } // prettier-ignore
  // from the land up to the deck: broad steps between low walls
  P.part('steps to the pier', { near: 150 }, (g) => {
    const foot = on(-9, 0), low = y(foot[0], foot[2]), n = max(2, round((DECK - low) / 0.15)); // prettier-ignore
    g.at(foot[0], low, foot[2], ang, 1, (g) => {
      for (let i = 0; i < n; i++) { const h = ((i + 1) * (DECK - low)) / n, z = 9 - (n - i) * 0.42; g.ink('concrete', 0xb4aea2, { age: 0.7 }).box(0, -1.5, (z + 9.1) / 2, 4.4, h + 1.5, 9.1 - z, { under: false }); } // prettier-ignore
      const z = 9 - n * 0.42;
      g.ink('paint', 0xf0eee6, { age: 0.5 }).both((g) => g.box(2.35, -1.5, (z + 9) / 2, 0.3, DECK - low + 2.3, 9 - z + 0.3)).ink('paint', 0x2a6a9a, { age: 0.5 }).both((g) => g.box(2.35, DECK - low + 0.8, (z + 9) / 2, 0.4, 0.1, 9 - z + 0.4)); // prettier-ignore
      // a name over the way in
      g.ink('paint', 0x2a6a9a, { age: 0.4 }).both((g) => g.box(2.35, -1, z, 0.34, DECK - low + 4.6, 0.34)).box(0, DECK - low + 3, z, 5.1, 0.9, 0.24, { under: true }); // prettier-ignore
      g.at(0, DECK - low + 3.1, z - 0.13, 180, 1, (g) =>
        P.sign(g, ['ท่าเรือราไวย์ · RAWAI PIER'], 4.4, 0.7, { back: 0x2a6a9a, ink: 0xfff6e0, night: 1 }),
      );
    });
  });
  P.part('rods', { near: 60, solid: false, cast: false }, (g) => {
    for (const [s, e] of [[96, 1], [121, 1], [150, -1], [203, 1], [231, -1], [262, 1]]) g.at(...on(s + 0.4, e * 2.1), ang + 90 * e, 1, (g) => g.ink('teak', 0x2a2a2c).tube([[0, 0.9, 0, 0.018], [0, 2.4, 2.4, 0.009]], 4).ink('plain', 0xd8e0e4).beam([0, 2.4, 2.4], [0, -3, 3.4], 0.008).ink('plain', 0x3a7ab8).round([[0.12, -0.9], [0.14, -0.6]], 8)); // prettier-ignore
  });
  // ---- long-tails: five companies at their ropes, bows to the land; each company rides the swell in its own time ----
  const fleets = [[52, 6], [128, 6], [196, 7], [268, 6], [345, 6]]; // prettier-ignore
  fleets.forEach(([s, n], k) => {
    const c = at(s + n * 2.6, 26);
    P.moves('long-tails ' + (k + 1), { at: [c.x, 0, c.z], far: 620, cast: k > 1 }, (g) => {
      for (let i = 0; i < n; i++) { const q = at(s + i * 5.2, 20 + 13 * any(k * 9 + i, 1)); g.at(q.x - c.x, 0, q.z - c.z, q.turn + 180 + 26 * (any(k * 7 + i, 2) - 0.5), 1, (g) => boat(g, 9 + 2.4 * any(k + i, 3), { colour: COATS[(i * 3 + k) % 7] })); } // prettier-ignore
    }, (o, t) => {
      o.position.y = 0.04 + 0.07 * sin(t * 0.8 + k * 1.7);
      o.rotation.set(0.0035 * sin(t * 0.7 + k), 0, 0.0035 * sin(t * 0.9 + k * 2));
    });
  }); // prettier-ignore
  // ---- the shore ----
  const edge = Array.from({ length: 13 }, (_, i) => at(12 + (i * (LONG - 80)) / 12, -9)).map((q) => [q.x, q.z]);
  P.part('walk under the trees', { near: 220, solid: false, cast: false }, (g) => {
    P.path(g, edge, 3.2, { mat: 'bricks', colour: 0xb08a70, edge: 0.14, smooth: 2 });
  });
  P.walk(edge, { width: 2.4, perMetre: 0.16 });
  const things = [];
  for (let s = 18, i = 0; s < LONG - 70; s += 15.5, i++) things.push({ s, i, kind: ['fish', 'fish', 'fruit', 'petrol', 'fish', 'tickets', 'fish', 'food', 'hut', 'scooters'][i % 10], ...at(s, -13.5) }); // prettier-ignore
  // by the pier the road runs close to the water: nothing there
  for (let i = things.length; i--;) if (things[i].x > -92) things.splice(i, 1);
  // where the seafood market stands
  for (let i = things.length; i--;) if (things[i].s > FROM - 6 && things[i].s < TO + 6) things.splice(i, 1);
  const bikes = [];
  for (const q of things) if (q.kind === 'scooters' || q.kind === 'tickets') for (let i = 0; i < 9; i++) { const p = at(q.s + 3.4 + i * 0.86, -15.5); bikes.push([p.x, y(p.x, p.z) + 0.02, p.z, p.turn + 14 + 5 * any(i, q.i), 1, COATS[(i * 5 + q.i) % 7]]); } // prettier-ignore
  P.copies('scooters', { near: 70, close: 13, far: 420 }, (g) => (g.far ? g.ink('plain', COPY).box(0, 0.25, -0.15, 0.24, 0.6, 1.4, { no: 'y' }) : scooter(g, COPY)), bikes); // prettier-ignore
  for (let k = 0; k < 3; k++)
    P.part('stands ' + (k + 1), { near: 110, close: 13 }, function* (g) {
      for (const q of things) {
        if (floor((q.s / (LONG - 60)) * 3) !== k) continue;
        const face = q.turn;
        g.at(q.x, y(q.x, q.z), q.z, face, 1, (g) => {
          if (q.kind === 'fish') for (const e of [-2, 2]) g.at(e, 0, 0, 0, 1, (g) => fish(g, q.i + (e > 0)));
          if (q.kind === 'fruit' || q.kind === 'food') stall(g, 2.6, { goods: q.kind, cover: 'parasol', colour: COATS[q.i % 7], seed: q.i }); // prettier-ignore
          if (q.kind === 'petrol') (petrol(g, P), g.at(0, 0, -0.4, 0, 1, (g) => umbrella(g, 2.6, [0xc8302a, 0xf0ece0])));
          if (q.kind === 'hut') g.at(0, 0, -1, 0, 1, (g) => hut(g, P, q.i));
          if (q.kind === 'tickets') counter(g, P, ['เรือไปเกาะ · เช่าเหมาลำ', 'BOATS TO THE ISLANDS'], 0x2a6ab0, 3);
          if (q.kind === 'scooters') counter(g, P, ['มอเตอร์ไซค์ให้เช่า', 'SCOOTERS FOR HIRE'], 0x3a8a5a);
        });
        yield;
      }
      // benches that look at the boats, and one boat on the sand to be painted
      for (let s = 26 + k * 118; s < 26 + (k + 1) * 118 && s < LONG - 80; s += 23.7) { if (s > FROM - 2 && s < TO + 2) continue; const q = at(s, -5.8); g.at(q.x, y(q.x, q.z), q.z, q.turn, 1, (g) => g.ink('concrete', 0xb8b0a2, { age: 0.6 }).both((g) => g.box(0.7, 0, 0, 0.14, 0.42, 0.44)).box(0, 0.42, 0, 1.9, 0.09, 0.5, { under: true })); } // prettier-ignore
      const q = at([90, 184, 326][k], -1.5);
      g.push().move(q.x, y(q.x, q.z) + 0.25, q.z).turn(q.turn + 74).roll(5); // prettier-ignore
      boat(g, 9, { colour: COATS[k + 2], ribbons: false });
      g.pop();
    });
  // people buy, wait, look
  for (const q of things) {
    const a = (q.turn * PI) / 180, x = q.x + 1.9 * sin(a), z = q.z + 1.9 * cos(a); // prettier-ignore
    if (q.kind !== 'hut' && q.kind !== 'petrol') P.crowd(x, z, q.kind === 'fish' ? 3 : 2, 1.6, { turn: q.turn + 180 });
    P.lamp(q.x, y(q.x, q.z) + 2.1, q.z, 0.5, 0xffe4b4, { r: 6 });
    // who sells stands behind
    if (q.kind !== 'hut') for (const e of q.kind === 'fish' ? [-2, 2] : [0]) P.crowd(q.x - 1.1 * sin(a) + e * cos(a), q.z - 1.1 * cos(a) - e * sin(a), 1, 0.2, { turn: q.turn }); // prettier-ignore
  }
  market(P, at);
  morning(P, at);
  P.seat(Array.from({ length: 11 }, (_, i) => { const s = 26 + floor(i * 1.35) * 23.7 + (i % 2 ? 0.4 : -0.4), q = at(min(s, LONG - 82), -5.8); return [q.x, y(q.x, q.z) + 0.51, q.z, q.turn]; }).filter(([x, , z]) => { const m = at((FROM + TO) / 2, -5.8); return hypot(x - m.x, z - m.z) > (TO - FROM) / 2 + 2; })); // prettier-ignore
  // casuarinas: tall and thin over the walk
  for (let s = 10, i = 0; s < LONG - 60; s += 9 + 5 * any(i, 31), i++) {
    if (s > FROM - 3 && s < TO + 3) continue; // the tables and the roof of the market
    const q = at(s, i % 3 ? -6.8 - 0.8 * any(i, 32) : -17 - 2 * any(i, 33));
    if (
      q.x > -8 ||
      things.some((t) => hypot(t.x - q.x, t.z - q.z) < 3.4) ||
      bikes.some((b) => hypot(b[0] - q.x, b[2] - q.z) < 1.6)
    )
      continue;
    P.tree(i % 5 === 3 ? 'coconut' : 'tamarind', q.x, q.z, 10 + 5 * any(i, 34), { turn: i * 71, wide: 3 });
  }
  for (const s of [60, 170, 280]) { const q = at(s, 4); P.sound('water', q.x, 0.4, q.z, { r: 60, gain: 0.5 }); } // prettier-ignore
}
