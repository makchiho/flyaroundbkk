// The gong tower: a red open tower of two floors, below it the great bronze gong of 1860, above a bell. Whoever stands before the gong can strike it.
import { bell } from '../kit/parts.js';
import { column } from '../kit/halls.js';
import { roof } from '../kit/roof.js';
import { lotus, square } from '../kit/outline.js';
const { abs, exp, hypot, sin } = Math;
const W = 4.4,
  F = 0.5,
  UP = 4.1,
  R = 1.15; // half the gong: more than two metres across
const RED = 0x86201a;
export function tower(g) {
  g.ink('wash', 0xe8dcc6, { age: 0.45, glow: 0.8 }).courses(square(W + 0.9), lotus(F, 0.12));
  g.ink('tiles', 0x9a5a44, { age: 0.4 }).flat(square(W + 0.7), F + 0.005);
  const corners = [[1, 1], [1, -1], [-1, 1], [-1, -1]], c = W / 2 - 0.3; // prettier-ignore
  for (const [a, b] of corners) g.at(a * c, F, b * c, 0, 1, (g) => column(g, 0.2, UP - F, { mat: 'stencil', colour: 0x7a1a12 }));
  g.ink('teak', 0x5a2418, { age: 0.3 }).box(0, UP - 0.1, 0, W + 0.6, 0.24, W + 0.6, { under: true });
  // brackets and the beam from which the gong hangs
  for (const z of [-1, 1]) g.ink('teak', 0x4a2016, { age: 0.3 }).box(0, UP - 0.46, z * 0.22, W - 0.4, 0.26, 0.2, { under: true });
  g.push().move(0, UP + 0.14, 0);
  for (const [a, b] of corners)
    g.at(a * (c - 0.1), 0, b * (c - 0.1), 0, 1, (g) => column(g, 0.14, 2.6, { mat: 'stencil', colour: 0x7a1a12, lotus: false }));
  if (g.fine)
    for (let i = 0; i < 4; i++)
      g.at(0, 0, 0, i * 90, 1, (g) => {
        g.ink('plain', RED, { age: 0.2 }).box(0, 0.72, W / 2 + 0.05, W + 0.2, 0.08, 0.1, { under: true });
        for (let k = 0; k <= 14; k++) g.box((k / 14 - 0.5) * W, 0, W / 2 + 0.05, 0.05, 0.72, 0.05);
        g.ink('gold', undefined, { age: 0.3 }).box(0, -0.2, W / 2 + 0.32, W + 0.64, 0.14, 0.03);
      });
  g.at(0, 2.5, 0, 0, 1, (g) => bell(g, 1.15));
  g.pop();
  const y = UP + 2.7;
  roof(g, { style: 'lanna', w: W + 2, l: W + 2.4, y, h: 1.7, laps: 1, front: 0, back: 0, field: 0x7c4632, board: 'gold', gable: 'gable', ground: 0x5a120c, chofaHeight: 1 }); // prettier-ignore
  g.ink('stencil', 0x6a1610, { age: 0.3 }).box(0, y + 0.4, 0, 2.9, 1.5, 3.2);
  roof(g, { style: 'lanna', w: 4.4, l: 5, y: y + 1.75, h: 2.4, laps: 2, front: 0, back: 0, field: 0x7c4632, board: 'gold', gable: 'gable', ground: 0x5a120c, chofaHeight: 1.1, comb: 0.4 }); // prettier-ignore
}
// the gong hangs from 0, 0, 0 by two ropes and looks towards +z
function disc(g) {
  const d = 1.55;
  g.ink('bronze', 0x8e6c34, { age: 0.35, glow: 0.9 }).push().move(0, -d, 0).tilt(90);
  g.round([[R * 0.96, -0.2], [R, -0.16], [R, 0.02], [R * 0.94, 0.07], [R * 0.6, 0.075], [R * 0.56, 0.1], [R * 0.34, 0.1], [R * 0.3, 0.12], [R * 0.24, 0.24], [R * 0.13, 0.3], [0, 0.31]], g.sides(40, 14)); // prettier-ignore
  g.pop();
  g.ink('bronze', 0x4a3a22, { age: 0.6 }).at(0, -d, 0, 180, 1, (g) => g.push().tilt(90).round([[R * 0.95, 0.19], [R * 0.9, 0.0], [0, 0.0]], g.sides(32, 12)).pop()); // prettier-ignore
  g.ink('plain', 0x8a6a3a, { age: 0.3 }).both((g) => g.tube([[0.62, -d + 0.96, -0.06, 0.03], [0.6, 0.1, 0, 0.03]], 6)); // prettier-ignore
}
/** hangs the gong in the tower at x, z and lets those who stand before it strike it */
export function gong(P, x, z) {
  let swing = 0, at = -99, now = 0; // prettier-ignore
  const y = UP - 0.35,
    M = P.moves('gong', { at: [x, y, z], far: 260 }, disc, () => {}); // prettier-ignore
  P.tick((dt, eye, time) => {
    now = time;
    const t = time - at;
    swing = t >= 0 && t < 14 ? 0.075 * exp(-t / 4) * sin(t * 2.5) : 0;
    M.o.rotation.x = -swing;
  });
  if (!P.look || typeof document === 'undefined' || !document.baseURI) return;
  Promise.all([import('../../play/index.js'), import('../../mod/sound.js')])
    .then(([{ play }, sound]) =>
      play.use('gong of ' + P.id, (me, reach) => {
        if (P.state !== 'on' || P.hidden || play.mode !== 'foot' || play.story?.run || now - at < 2.5) return null;
        const [u, v] = P.toLocal(me.x, me.z), d = hypot(u - x, v - z - 1.6); // prettier-ignore
        if (d > Math.max(2.4, reach) || abs(me.y - P.y0) > 1.6) return null;
        return {
          id: 'gong',
          d,
          say: { en: 'Strike the gong', th: 'ตีฆ้อง' },
          go() {
            at = now;
            const [X, Z] = P.toScene(x, z);
            sound.play('temple.gong', { x: X, y: P.y0 + 2.2, z: Z, gain: 2.4, pitch: 0.72 });
          },
        };
      }),
    )
    .catch((e) => console.error('gong', e.message));
}
