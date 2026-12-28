// All pans lie at one height. Brine is still water that mirrors the sky, the harvest stands in cones, what is saved lies in the barn.
import { COPY } from '../kit/mats.js';
import { ARM, PANS } from './place.js';
import { fetched } from './state.js';
export { place } from './place.js';
const { sin, cos, PI, floor, hypot } = Math;
const noise = (i) => (((sin(i * 127.1 + 11.7) * 43758.5453) % 1) + 1) % 1;
const CLAY = 0x8a7a66,
  SALT = 0xf3f3ef;
export const HEAPS = [[63, ARM], [-63, ARM], [0, 148]]; // prettier-ignore
// [x0, z0, x1, z1, what is in it]
const pans = [];
for (const s of [1, -1])
  for (const c of [0, 2])
    for (let r = 0; r < 8; r += 2) {
      const [a, b] = [PANS.x[c] * s, PANS.x[c + 1] * s];
      pans.push([Math.min(a, b), PANS.z[r], Math.max(a, b), PANS.z[r + 1], (r / 2 + c / 2 + (s > 0 ? 0 : 1)) % 2 ? 'cones' : 'brine']); // prettier-ignore
    }
export function build(P) {
  const cone = (g, h, r) => {
    const n = g.close ? 26 : g.fine ? 14 : 7;
    g.ink('sand', SALT).round([[r, 0], [r * 0.93, 0.05 * h], [r * 0.56, 0.45 * h], [r * 0.22, 0.86 * h], [r * 0.08, 0.98 * h], [0, h]], n); // prettier-ignore
  };
  // the three that nobody has fetched yet, with shovels: gone once the pick-up of js/play/missions/ has been there
  HEAPS.forEach(([x, z], k) => P.moves('great heap ' + k, { at: k < 2 ? [x + (k ? -7 : 7), 0.04, z] : [x, 0.04, z + 4], far: 700 }, (g) => {
    g.push().turn([0, 40, 20][k]);
    cone(g, 1.9, 2.3);
    if (g.fine) {
      g.ink('sand', SALT);
      for (let q = 0; q < 60; q++) { const w = q * 2.4, r = 2.1 + 0.9 * noise(q); g.ball(r * cos(w), 0.02, r * sin(w), 0.05 + 0.09 * noise(q + 3), 0.04, 0.06 + 0.08 * noise(q + 8), 5); } // prettier-ignore
      for (const [a, l] of [[0.5, 10], [2.6, -12]]) g.at(1.25 * sin(a), 0.95, 1.25 * cos(a), (a * 180) / PI, 1, (g) => { g.push().tilt(-28).roll(l).ink('teak', 0xa88458).tube([[0, 0, 0, 0.02], [0, 1.25, 0, 0.018]], 6).ink('steel', 0x9aa0a4).box(0, -0.3, 0, 0.26, 0.34, 0.03).pop(); }); // prettier-ignore
    }
    g.pop();
  }, (o) => { o.scale.setScalar(fetched.until > Date.now() && fetched.heaps.has(k + 1) ? 0.001 : 1); })); // prettier-ignore
  // the wind pumps first: they turn
  const mills = [[39.1, 47], [-39.1, 91], [39.1, 123]]; // prettier-ignore
  mills.forEach(
    ([x, z], i) =>
    P.moves('sails ' + i, { at: [x, 4.3, z], far: 500 }, (g) => {
      g.ink('teak', 0x7a6450, { age: 0.6 });
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * 2 * PI,
          [c, s] = [cos(a), sin(a)];
        g.tube([[0, 0, 0.3, 0.045], [2.5 * c, 2.5 * s, 0.3, 0.025]], 5); // prettier-ignore
        // a cloth between this arm and a rope to the next
        const b = a + 0.72,
          p = (r, w, d) => [r * cos(a + w * (b - a)), r * sin(a + w * (b - a)), 0.3 + d];
        g.ink('cloth', [0xd8d0bc, 0xc9b99a, 0xe0dccc][k % 3], { age: 0.6 }).quad(p(0.75, 0, 0), p(2.4, 0, 0), p(2.3, 0.8, 0.34), p(0.8, 0.8, 0.12), { two: true }).ink('teak', 0x7a6450, { age: 0.6 }); // prettier-ignore
      }
      g.box(0, -0.13, 0.1, 0.26, 0.26, 0.6);
    }, (o, t) => { o.rotation.z = -((t * (0.9 + 0.13 * i)) % (2 * PI)); }), // prettier-ignore
  );
  P.copies('towers', { near: 120, far: 500 }, (g) => {
    g.ink('teak', 0x6a5644, { age: 0.7 });
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.beam([a * 0.9, 0, b * 0.9 - 0.2], [a * 0.12, 4.3, b * 0.12 - 0.2], 0.1); // prettier-ignore
    for (const y of [1.2, 2.6]) { const w = 0.9 - (0.78 * y) / 4.3; g.beam([-w, y, -w - 0.2], [w, y, -w - 0.2], 0.07).beam([-w, y, w - 0.2], [w, y, w - 0.2], 0.07).beam([-w, y, -w - 0.2], [-w, y, w - 0.2], 0.07).beam([w, y, -w - 0.2], [w, y, w - 0.2], 0.07); } // prettier-ignore
    // the wooden chain in its trough, that lifts the water
    g.beam([0, 0.1, 0.3], [1.9, 0.75, 0.3], 0.26).box(0, 4.2, -0.6, 0.12, 0.2, 1.1);
  }, mills.map(([x, z]) => [x, 0.1, z])); // prettier-ignore

  // ---- the ground: lane, arms, banks ----
  P.part('lane', { near: 160, far: 900, solid: 'floor', cast: false }, (g) => {
    const lane = (p) => g.flat(p, 0.045);
    g.ink('mud', 0xa8947a, { age: 0.5 });
    lane([[-3.4, -8.8], [3.4, -8.8], [3.4, 156], [-3.4, 156]]); // prettier-ignore
    for (const s of [1, -1]) lane(s > 0 ? [[3.4, 81.6], [76, 81.6], [76, 90.4], [3.4, 90.4]] : [[-76, 81.6], [-3.4, 81.6], [-3.4, 90.4], [-76, 90.4]]); // prettier-ignore
    lane([[-26, -8.8], [-3.4, -8.8], [-3.4, 12], [-26, 12]]); // prettier-ignore
    lane([[3.4, -8.8], [22, -8.8], [22, 12], [3.4, 12]]); // prettier-ignore
  });
  P.part('banks', { near: 110, far: 600, solid: false }, (g) => {
    g.ink('mud', CLAY, { age: 0.6 });
    for (const [a, b, c, d] of pans) {
      const w = 0.75;
      // slopes on both sides
      for (const [x0, z0, x1, z1] of [
        [a, b, c, b],
        [c, b, c, d],
        [c, d, a, d],
        [a, d, a, b],
      ]) {
        // prettier-ignore
        const l = hypot(x1 - x0, z1 - z0);
        g.at((x0 + x1) / 2, -0.02, (z0 + z1) / 2, z0 === z1 ? 0 : 90, 1, (g) => g.quad([-l / 2, 0, w], [l / 2, 0, w], [l / 2, 0.27, 0.2], [-l / 2, 0.27, 0.2]).quad([-l / 2, 0.27, 0.2], [l / 2, 0.27, 0.2], [l / 2, 0.27, -0.2], [-l / 2, 0.27, -0.2]).quad([l / 2, 0, -w], [-l / 2, 0, -w], [-l / 2, 0.27, -0.2], [l / 2, 0.27, -0.2])); // prettier-ignore
      }
    }
  });
  // one stands on the salt and wades in the brine
  for (const [name, solid, is] of [
    ['salt', 'floor', false],
    ['brine', false, true],
  ])
    // prettier-ignore
    P.part(name, { near: 200, far: 1500, solid, cast: false }, (g) => {
      if (is) g.ink('water', 0x6a7a80);
      else g.ink('sand', 0xe6e4dc, { age: 0.1 });
      for (const [a, b, c, d, what] of pans) if ((what === 'brine') === is) g.flat([[a, b], [c, b], [c, d], [a, d]], 0.07); // prettier-ignore
    });
  P.still(-PANS.x[3], PANS.z[0], PANS.x[3], PANS.z[7], 0.07);
  // a rim of salt where the brine dries
  P.part('crust', { near: 60, far: 220, solid: false, cast: false }, (g) => {
    g.ink('sand', SALT);
    let i = 0;
    for (const [a, b, c, d, what] of pans)
      if (what === 'brine')
        for (let k = 0; k < 26; k++) {
          const u = noise(i++) * 2 - 1, edge = noise(i++) < 0.5, x = edge ? (a + c) / 2 + (u * (c - a)) / 2.1 : noise(i) < 0.5 ? a + 1 : c - 1, z = edge ? (noise(i + 1) < 0.5 ? b + 1 : d - 1) : (b + d) / 2 + (u * (d - b)) / 2.1; // prettier-ignore
          const r = 0.5 + 0.9 * noise(i++);
          g.flat(Array.from({ length: 9 }, (_, j) => { const w = (j / 9) * 2 * PI, q = r * (0.7 + 0.5 * noise(i + j)); return [x + (edge ? 1.8 : 0.7) * q * cos(w), z + (edge ? 0.7 : 1.8) * q * sin(w)]; }), 0.078); // prettier-ignore
        }
  });

  // ---- the harvest ----
  const cones = [];
  let i = 0;
  for (const [a, b, c, d, what] of pans) if (what === 'cones') for (let x = a + 2.4; x < c - 1.6; x += 2.9) for (let z = b + 2.4; z < d - 1.6; z += 2.9) if (noise(++i) > 0.05) cones.push([x + 0.3 * (noise(i * 3) - 0.5), 0.05, z + 0.3 * (noise(i * 5) - 0.5), noise(i) * 360, 0.85 + 0.3 * noise(i * 7)]); // prettier-ignore
  P.copies('cones', { near: 40, close: 10, far: 420 }, (g) => cone(g, 0.62, 0.72), cones);
  P.copies('baskets', { near: 45, close: 9, far: 130, solid: true }, (g) => {
    g.ink('bamboo', COPY).round([[0.2, 0], [0.3, 0.2], [0.32, 0.24], [0.29, 0.22]], g.close ? 18 : 9); // prettier-ignore
    g.ink('sand', SALT).round([[0.285, 0.2], [0.15, 0.3], [0, 0.35]], 12);
  }, HEAPS.flatMap(([x, z], k) => [0, 1, 2, 3].map((q) => [x + 3.4 * cos(q + k) + (k < 2 ? (k ? -7 : 7) : 0) * 0.6, 0.05, z + 2.6 * sin(q * 1.3 + k), q * 50, 1, 0xb09868]))); // prettier-ignore

  // ---- the barn, open towards the lane, and the hut ----
  const [W, L, H] = [10, 15, 4.4];
  P.part('barn', { near: 150, close: 20, far: 900 }, (g) =>
    g.at(-14.5, 0, 1.5, 90, 1, (g) => {
      // inside it opens towards +z, that is the lane
      g.ink('concrete', 0xb8b2a4).box(0, -0.2, 0, W * 1.5, 0.27, L * 0.8);
      const [w, l] = [W * 0.72, L * 0.38];
      g.ink('teak', 0x6e5a48, { age: 0.8 });
      for (const s of [-1, 1]) g.box(s * w, 0.05, 0, 0.12, H - 1, l * 2);
      g.box(0, 0.05, -l, w * 2, H - 1, 0.12);
      for (let k = -3; k <= 3; k++) for (const s of [-1, 1]) g.box(s * (w + 0.08), 0.05, (k * l) / 3, 0.14, H - 0.9, 0.14); // prettier-ignore
      for (const x of [-w, -w * 0.33, w * 0.33, w]) g.box(x, 0.05, l, 0.2, H - 0.7, 0.2);
      g.box(0, H - 0.75, l, w * 2, 0.22, 0.16);
      g.ink('iron', 0x8a8078, { age: 0.9 });
      const e = l + 1.3, v = w + 0.9; // prettier-ignore
      g.quad([-v, H - 1.1, e], [0, H + 2.1, e], [0, H + 2.1, -e], [-v, H - 1.1, -e], { two: true }).quad([0, H + 2.1, e], [v, H - 1.1, e], [v, H - 1.1, -e], [0, H + 2.1, -e], { two: true }); // prettier-ignore
      g.ink('teak', 0x7a6450, { age: 0.8 }).tri([-w, H - 0.97, -l], [w, H - 0.97, -l], [0, H + 1.9, -l], { two: true });
      // what is saved
      g.ink('sand', SALT);
      const n = 22, m = 10; // prettier-ignore
      const at = (u, q) => { const x = (u * 2 - 1) * (w - 0.2), z = -l + 0.15 + q * (l * 1.25); return [x, 0.08 + 2.7 * (1 - q) ** 0.8 * (0.82 + 0.18 * cos(u * 9 + 1)) * (1 - 0.35 * (2 * u - 1) ** 4), z]; }; // prettier-ignore
      for (let a = 0; a < n; a++) for (let b = 0; b < m; b++) g.quad(at(a / n, (b + 1) / m), at((a + 1) / n, (b + 1) / m), at((a + 1) / n, b / m), at(a / n, b / m)); // prettier-ignore
      P.sign(g.push().move(0, H - 1.42, l + 0.12), ['ยุ้งเกลือลุงเกลือ', 'UNCLE KLUEA’S SALT'], 3.6, 0.6, {
        back: 0x24506a,
        ink: 0xf4f0e0,
        thick: 0.05,
      });
      g.pop();
    }),
  );
  P.lamp(-14.5, 3.3, 1.5, 0.9, 0xffe0b0);
  P.part('hut', { near: 60, close: 14, far: 250 }, (g) =>
    g.at(13.5, 0, 4, -90, 1, (g) => {
      g.ink('teak', 0x7a6248, { age: 0.7 }).box(0, 0.05, 0, 3.4, 0.5, 2.4, { under: true });
      for (const x of [-1.6, 1.6]) for (const z of [-1.1, 1.1]) g.box(x, 0, z, 0.1, z > 0 ? 2.7 : 2.3, 0.1); // prettier-ignore
      g.ink('thatch').quad([-2.1, 2.72, 1.7], [2.1, 2.72, 1.7], [2.1, 2.25, -1.6], [-2.1, 2.25, -1.6], { two: true });
      g.ink('bamboo').box(0, 0.55, -1.1, 3.2, 0.9, 0.05);
    }),
  );
  P.crowd(56, 74, 3, 5, { hours: [6, 17] });
  P.crowd(-20, 108, 3, 6, { hours: [6, 17] });
  for (const [x, z] of mills) P.sound('wind pump', x, 1.5, z, { r: 50 });
  P.sound('salt birds', 24, 1, 70, { r: 90 });
  P.sound('salt birds', -30, 1, 130, { r: 90 });
  P.tree('coconut', 19, -3, 9, { lean: 40 });
  P.tree('coconut', 21, 8, 7);
  P.point({ id: 'yard', name: 'The salt yard', local: 'ลานเกลือ', x: 4.5, z: 6, r: 5, kind: 'view', about: 'A pan takes about four months. A cloud takes ten minutes.' }); // prettier-ignore
}
