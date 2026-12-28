// Afternoon on the open sand of Karon, where a visitor arrives: kites in the wind, a sandcastle, football until the sun is down.
// The kites stand down the wind of the weather, the one that moves the palms (js/shade/wind.js): higher when it freshens, restless when it is
// gusty, and whoever holds the string turns with it. Wind and swing follow from day and clock: the same for all who look.
import { country, guests } from '../andaman-life.js';
const { sin, cos, PI } = Math;
const HOURS = [14.5, 18.4];
// who holds it: x, z; the string: metres, degrees above the ground in a good breeze, degrees off the wind; the kind of kite and its colours
const KITES = [
  [106, 622, 33, 34, -4, 'star', 0xd8382c, 0xf4e6b0],
  [96, 610, 40, 40, 5, 'snake', 0xf08a24, 0x3aa66a],
  [92, 638, 26, 40, -7, 'gem', 0x2f7fc8, 0xf6d04a],
  [88, 598, 40, 44, 3, 'gem', 0xe0447c, 0xf4f0e4],
];
const HAND = 1.12; // how high a hand holds the string
/** paper seen from both sides: corners round a middle that stands a little forward */
const paper = (g, M, C) => { for (let i = 0; i < C.length; i++) { const a = C[i], b = C[(i + 1) % C.length]; g.tri(M, a, b).tri(M, b, a); } }; // prettier-ignore
const KINDS = {
  // the star kite of the central plain: five points, the lower two short
  star(g, a, b) {
    const at = (w, r) => [r * sin(w), r * cos(w), 0], L = [0, 1.25, 2.45, -2.45, -1.25]; // prettier-ignore
    g.ink('cloth', a, { q: 0.4 });
    paper(g, [0, 0, 0.1], L.flatMap((w, i) => { const n = i === 4 ? 2 * PI : L[i + 1] < w ? L[i + 1] + 2 * PI : L[i + 1]; return [at(w, i === 0 ? 1.25 : 1.1), at((w + n) / 2, 0.42)]; })); // prettier-ignore
    g.ink('cloth', b, { q: 0.4 });
    paper(
      g,
      [0, 0, 0.125],
      [0.3, 1.56, 2.8, 4.1, 5.3].map((w) => at(w, 0.24)),
    );
    g.ink('bark', 0xc8a868).beam([0, -0.5, 0.06], [0, 1.25, 0.03], 0.02, 0.02).beam([-1.04, 0.35, 0.03], [1.04, 0.35, 0.03], 0.02, 0.02); // prettier-ignore
  },
  // the small one with a tail
  gem(g, a, b) {
    g.ink('cloth', a, { q: 0.4 });
    paper(g, [0, 0.12, 0.1], [[0, 0.85, 0], [0.72, 0.15, 0], [0, -0.75, 0], [-0.72, 0.15, 0]]); // prettier-ignore
    g.ink('cloth', b, { q: 0.4 });
    for (const s of [-1, 1]) paper(g, [0.5 * s, 0.13, 0.05], [[0.74 * s, 0.17, 0], [0.42 * s, 0.4, 0.02], [0.42 * s, -0.12, 0.02]]); // prettier-ignore
    let p = [0, -0.72, 0];
    for (let i = 1; i < 9; i++) { const q = [0.16 * sin(i * 1.5), -0.72 - i * 0.36, -0.05 * i]; tape(g, p, q, i % 2 ? 0.05 : 0.09); p = q; } // prettier-ignore
  },
  // a long one: a round head and a body that ripples
  snake(g, a, b) {
    g.ink('cloth', a, { q: 0.4 });
    paper(g, [0, 0, 0.12], Array.from({ length: 10 }, (_, i) => [0.62 * sin((i * PI) / 5), 0.62 * cos((i * PI) / 5), 0])); // prettier-ignore
    let p = [0, -0.5, 0];
    for (let i = 1; i < 15; i++) {
      const q = [0.34 * sin(i * 0.75), -0.5 - i * 0.42, -0.16 * i];
      g.ink('cloth', i % 2 ? b : a, { q: 0.4 });
      tape(g, p, q, 0.42 * (1 - i / 16) + 0.05);
      p = q;
    }
  },
};
const tape = (g, p, q, w) => {
  const A = [p[0] - w, p[1], p[2]], B = [p[0] + w, p[1], p[2]], C = [q[0] + w, q[1], q[2]], D = [q[0] - w, q[1], q[2]]; // prettier-ignore
  g.quad(D, C, B, A).quad(A, B, C, D);
};
export function kites(P) {
  let hour = 0, G = null, W = null, blow = 145, lift = 1, wild = 1; // prettier-ignore
  P.here?.(() => {
    if (typeof document === 'undefined' || !document.baseURI) return; // a test without a page
    import('./acts.js');
    import('../../engine.js').then((E) => (G = E.G));
    import('../../shade/wind.js').then((m) => (W = m.wind));
  });
  // in the rain nobody is out here: then it is no hour at all
  const dry = (h) => (G?.uRain.value > 0.12 ? -1 : h);
  P.tick((dt, eye, time, h) => {
    hour = dry(h);
    if (!W) return;
    // which way it blows here, as a turn of this place; how strongly, metres a second
    const { x: e, y: s } = W.uWind.value, v = Math.hypot(e, s), [X, Z] = P.toScene(0, 0), [x, z] = P.toLocal(X + e, Z + s); // prettier-ignore
    if (v > 0.2) blow = (Math.atan2(x, z) * 180) / PI;
    lift = 0.6 + 0.4 * Math.min(1, v / 4);
    wild = 0.5 + 1.2 * W.uGust.value;
  });
  const Q = Object.create(P, { tick: { value: (f) => P.tick((dt, eye, time, h) => f(dt, eye, time, dry(h))) } });
  const y = P.ground;
  KITES.forEach(([x, z, long, up, off, kind, a, b], i) => {
    const h = y(x, z) + HAND;
    // the hand is the middle of the thing: the string runs from it along +z and hangs through a little
    P.moves('kite ' + (i + 1), { at: [x, h, z], far: 420, cast: false }, (g) => {
      g.solid(false).ink('cloth', 0xe8e4d8, { q: 0.3 });
      const at = (k) => [0, -0.05 * long * 4 * k * (1 - k) * 0.5, 0.25 + (long - 0.25) * k]; // prettier-ignore
      for (let k = 0; k < 8; k++) g.beam(at(k / 8), at((k + 1) / 8), 0.008, 0.008);
      // it leans on the wind: its face looks down the string, a little aside: along the beach it is not seen edge-on
      g.push().move(0, 0, long).turn(222).tilt(-up * 0.4).size(2.5);
      KINDS[kind](g, a, b);
      g.pop();
    }, (o, t) => {
      const on = hour >= HOURS[0] && hour < HOURS[1], q = t % 3600, s = i * 1.9; // prettier-ignore
      // gusts: slow swings to the side, a quicker nod
      const side = wild * (0.13 * sin((q * 2 * PI) / 24 + s) + 0.05 * sin((q * 2 * PI) / 7.5 + s * 2)), nod = wild * (0.05 * sin((q * 2 * PI) / 14.4 + s) + 0.018 * sin((q * 2 * PI) / 3.6 + s)); // prettier-ignore
      o.position.set(x, on ? h : -60, z);
      o.rotation.set(-(up * lift * PI) / 180 - nod, ((blow + off) * PI) / 180 + side, 0.9 * side, 'YXZ');
    }); // prettier-ignore
  });
  P.part('sandcastle', { near: 45, close: 9 }, (g) => {
    const [x, z] = CASTLE; // prettier-ignore
    g.at(x, y(x, z), z, 20, 1, (g) => {
      g.ink('sand', 0xb89c6c, { p: 0.6 });
      // the heap, four towers of a bucket each, a keep
      g.sheet((u, v) => { const a = -u * 2 * PI, r = [0.86, 0.66, 0.56, 0][Math.round(v * 3)]; return [r * cos(a), [-0.05, 0.13, 0.16, 0.17][Math.round(v * 3)], r * sin(a)]; }, 16, 3, { wrap: true }); // prettier-ignore
      const tower = (a, b, r, t) => g.at(a, 0.14, b, 0, 1, (g) => { g.round([[r, 0], [r * 0.8, t], [0, t]], 12); for (let k = 0; k < 5; k++) g.box(r * 0.66 * cos(k * 1.257), t, r * 0.66 * sin(k * 1.257), r * 0.34, r * 0.26, r * 0.34); }); // prettier-ignore
      for (const [a, b] of [[-0.36, -0.36], [0.36, -0.36], [0.36, 0.36], [-0.36, 0.36]]) tower(a, b, 0.11, 0.2); // prettier-ignore
      tower(0, 0, 0.17, 0.36);
      for (const s of [-1, 1]) g.box(0, 0.14, 0.36 * s, 0.56, 0.11, 0.08).box(0.36 * s, 0.14, 0, 0.08, 0.11, 0.56);
      g.ink('bark', 0x8a7050).box(0, 0.6, 0, 0.012, 0.26, 0.012).ink('cloth', 0xd8382c).box(0.075, 0.78, 0, 0.14, 0.08, 0.006); // prettier-ignore
      // a bucket and a spade
      g.solid(false);
      g.ink('paint', 0x2f7fc8, { q: 0.5 })
        .push()
        .move(1.15, 0, 0.35)
        .round(
          [
            [0.085, 0],
            [0.12, 0.2],
            [0.1, 0.2],
            [0.08, 0.04],
            [0, 0.04],
          ],
          12,
        )
        .pop();
      g.ink('paint', 0xf0c030, { q: 0.5 }).beam([1.05, 0.02, -0.2], [1.36, 0.04, -0.32], 0.025, 0.02).box(1.42, 0.01, -0.345, 0.14, 0.02, 0.1); // prettier-ignore
    });
  });
  const BARE = { foot: 'bare', gear: 0 };
  // they stand behind their hands, with the wind in the back, and step round when it turns
  const stand = ([x, z, , , off]) => { const a = ((blow + off) * PI) / 180, X = x - 0.32 * sin(a), Z = z - 0.32 * cos(a); return country(P, X, y(X, Z), Z, blow + off); }; // prettier-ignore
  let held = [], faced = 0; // prettier-ignore
  guests(Q, [101, 640], HOURS, (folk, say) => {
    held = KITES.map((k, i) => say({ id: 'kite ' + i, ...stand(k), role: 'beach', act: 'kite', wear: BARE }));
    faced = blow;
    const [x, z] = CASTLE; // prettier-ignore
    for (const [i, a] of [70, 200].entries()) say({ id: 'castle ' + i, ...country(P, x + 1.25 * sin((a * PI) / 180), y(x, z), z + 1.25 * cos((a * PI) / 180), a + 180), role: 'beach', act: 'build', wear: BARE }); // prettier-ignore
  }, () => {
    if (Math.abs(((((blow - faced) % 360) + 540) % 360) - 180) < 3) return;
    faced = blow;
    KITES.forEach((k, i) => { const q = stand(k); held[i]?.move?.(q.E, q.N, q.y, q.yaw); }); // prettier-ignore
  }); // prettier-ignore
  // football on the dry sand above the kites: the scene comes with the gestures of the beach
  guests(Q, [116, 638], [15.5, 18.5], (folk, say, keep) => {
    let game = null, gone = false; // prettier-ignore
    keep({ remove: () => ((gone = true), game?.remove()) });
    import('../beach/acts.js').then(() => gone || (game = folk.scene('sandball', { ...country(P, 118, y(118, 640), 640, 3), key: 'karon football' })), () => {}); // prettier-ignore
  });
}
const CASTLE = [103.6, 666.5];
