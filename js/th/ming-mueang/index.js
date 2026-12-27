// Wat Ming Mueang, Chiang Rai. From the open map: the outlines of both halls, the streets round them, the way in from Trirat Road, the houses at the
// back. From free photographs: which hall is which, colours, roofs, stairs, what stands before them and where the chedi rises between them.
// Worked out from the photographs or guessed: heights, the places of the chedi, the well and the small pavilions, the southern way in.
import { bench, lampPost, pot } from '../kit/parts.js';
import { hedge } from '../lanna/index.js';
import * as red from './red.js';
import * as pale from './white.js';
import { chedi, gate, guard, pillar, pinnacle, shrine, well } from './yard.js';
import { bird, deva, pedestal, white } from './ornament.js';
export { place } from './place.js';
const { sin, cos, PI } = Math;
const G = [19.4, 2.2, -2], // the white hall: x, z, turn
  STREET = 25.2;
const at = (x, z) => { const a = (G[2] * PI) / 180; return [G[0] + x * cos(a) + z * sin(a), G[1] - x * sin(a) + z * cos(a)]; }; // prettier-ignore

export function build(P) {
  P.flood(0xffc078, 1.6, 8, 3);
  ground(P);
  P.roof(0, red.RED.z, 0, 12, 22.4, 4.4, 'tile');
  P.part('red hall', { near: 200, close: 8 }, (g) => red.hall(g));
  P.part('altar of the red hall', { near: 45, close: 4 }, red.inside);
  P.roof(G[0], G[1], G[2], 10.9, 16.8, 4.8, 'tile');
  P.part('white hall', { near: 200, close: 8 }, function* (g) { g.push().move(G[0], 0, G[1]).turn(G[2]); yield* pale.hall(g); g.pop(); }); // prettier-ignore
  P.part('altar of the white hall', { near: 45, close: 4 }, (g) => g.at(G[0], 0, G[1], G[2], 1, pale.inside));
  P.part('standing Buddha', { near: 160, close: 10 }, (g) => g.at(0, 0, 16, 0, 1, shrine));
  P.part('chedi', { near: 200, close: 10 }, (g) => g.at(12.6, 0, -16.2, 0, 1, chedi));
  P.part('gate', { near: 200, close: 10 }, (g) => g.at(0, 0, STREET, 0, 1, gate));
  P.part('well', { near: 90, close: 8 }, (g) => g.at(23.5, 0, 21.4, 180, 1, well));

  // white and gold figures along the red hall, on pedestals as high as its plinth
  const F = [], Q = red.RED.w / 2 + 0.62; // prettier-ignore
  for (const s of [1, -1]) for (let i = 0; i < 6; i++) F.push([s * Q, 1.35, red.RED.z + red.RED.l / 2 - 0.5 - i * 3.3, s * 90]); // prettier-ignore
  for (const s of [1, -1]) F.push([s * 3.35, 1.35, red.RED.z + red.RED.l / 2 + 0.62, 0]);
  P.copies('devas', { near: 45, close: 9, far: 260 }, (g) => deva(g, 1.95), F); // prettier-ignore
  P.copies('pedestals', { near: 45, far: 260 }, (g) => pedestal(g, 1.35, 0.72), F.map(([x, , z, t]) => [x, 0, z, t])); // prettier-ignore
  // along the white hall smaller ones against the wall
  const W = [];
  for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const [x, z] = at(s * (pale.WHITE.w / 2 + 0.05), 4 - i * 2.6); W.push([x, 1.5, z, s * 90 + G[2], 0.82]); } // prettier-ignore
  P.copies('devas of the white hall', { near: 45, close: 9, far: 220 }, (g) => deva(g, 1.95), W);
  P.copies('pillars', { near: 40, close: 8, far: 220 }, pillar, [[2.9, 0, 14.6, 0], [-2.9, 0, 14.6, 0], [10.3, 0, 13.4, 0], [15.4, 0, 14.4, 0]]); // prettier-ignore
  P.copies('pinnacles', { near: 40, close: 8, far: 220 }, pinnacle, [
    [4.9, 0, 11.4, 0],
    [-4.9, 0, 11.4, 0],
  ]);
  P.copies('elephants', { near: 60, far: 220 }, guard, [[3.4, 0, STREET + 0.9, 90], [-3.4, 0, STREET + 0.9, -90]]); // prettier-ignore
  // birds on both ridges
  const B = [], R = red.RED.floor + red.RED.wall - 1.4 * 0.45 + 4.5; // prettier-ignore
  for (let z = -10; z < 4; z += 1.05) if (Math.abs(z + 3.6) > 2.1) B.push([0, R + 0.12, z, 0]);
  P.copies('birds', { near: 50, far: 160 }, (g) => bird(g, 0.42), B);
  wall(P);
  green(P);
  const lamps = [[-8.2, 13.2], [7.4, 23.8], [15, 23.8], [8.4, 2], [8.6, -9.5], [-10.5, 6], [-10.5, -9]]; // prettier-ignore
  P.copies('lamp posts', { near: 50, far: 260 }, (g) => lampPost(g, 3, { colour: 0x2a2620 }), lamps.map(([x, z]) => [x, 0, z])); // prettier-ignore
  for (const [x, z] of lamps) P.lamp(x, 3, z, 0.8, 0xffd29a);
  P.point({ id: 'ming-mueang', name: 'Wat Ming Mueang, Chiang Rai', local: 'วัดมิ่งเมือง', x: 0, z: 12, r: 30, kind: 'temple', about: 'Red wood and gold, white stucco and green tiles: two halls and an old chedi in the middle of the town.' }); // prettier-ignore
}
function ground(P) {
  P.part('paving', { near: 120, solid: 'floor' }, (g) => {
    const S = STREET, R = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; // prettier-ignore
    P.paving(g, R(-15.4, -21, 19.6, S), { mat: 'concrete', colour: 0xa9a296, ink: { age: 0.45 }, lift: 0.03, y: 0 });
    P.paving(g, R(19.6, -12.2, 29.2, S), { mat: 'concrete', colour: 0xa9a296, ink: { age: 0.45 }, lift: 0.03, y: 0 });
    P.paving(g, R(-7.4, -13.4, 29.2, S), { mat: 'slabs', colour: 0xa3653f, ink: { age: 0.3 }, lift: 0.045, y: 0 });
    P.paving(g, R(-7.4, 9.4, 17, S), { mat: 'slabs', colour: 0x74392d, ink: { age: 0.35 }, lift: 0.06, y: 0 });
    P.paving(g, R(-15.4, S, 29.2, 28), { mat: 'slabs', colour: 0xb4aea2, ink: { age: 0.4 }, lift: 0.05, y: 0 });
  });
}
function wall(P) {
  // white, with a row of small round-headed niches, a coping and a foot; the way in for cars is at its southern end
  P.part('wall', { near: 120, close: 8 }, (g) => {
    const run = (x0, z0, x1, z1) => {
      const l = Math.hypot(x1 - x0, z1 - z0);
      g.push().move((x0 + x1) / 2, 0, (z0 + z1) / 2).turn((Math.atan2(-(z1 - z0), x1 - x0) * 180) / PI); // prettier-ignore
      white(g, { age: 0.35 }).box(0, -0.4, 0, l, 2.1, 0.3).box(0, -0.4, 0, l, 0.65, 0.44).box(0, 1.7, 0, l, 0.12, 0.46, { under: true }).box(0, 1.82, 0, l, 0.1, 0.36); // prettier-ignore
      if (g.fine) for (let i = 0, n = Math.floor(l / 1.05); i < n; i++) for (const s of [0, 180]) g.push().turn(s).move((i - (n - 1) / 2) * 1.05, 0.95, 0.153).ink('plain', 0xa89f90, { ao: 0.6 }).plate([[-0.13, 0], [0.13, 0], [0.13, 0.28], [0.08, 0.38], [0, 0.42], [-0.08, 0.38], [-0.13, 0.28]], 0, 0).pop(); // prettier-ignore
      g.pop();
    };
    run(2, STREET, 29.2, STREET);
    run(-7.2, STREET, -2, STREET);
    run(-15.4, STREET, -12.4, STREET);
    run(29.2, STREET, 29.2, -12.2);
    run(-15.4, -21, -15.4, STREET);
    run(-15.4, -21, 19.6, -21);
    for (const x of [-7.2, -12.4]) white(g, { age: 0.3 }).push().move(x, 0, STREET).courses([[0.35, 0.35], [0.35, -0.35], [-0.35, -0.35], [-0.35, 0.35]], [[0.08, 0], [0.08, 0.3], [0, 0.4], [0, 2.3], [0.12, 2.45], [0.12, 2.6], [-0.2, 2.9]]).pop(); // prettier-ignore
  });
}
function green(P) {
  P.part('hedges and pots', { near: 50 }, (g) => {
    hedge(g, [[5.6, 7], [5.6, -11]], 0.7, 0.55, 0x4a7030, 0.2); // prettier-ignore
    g.at(13.2, 0, 5, 90, 1, (g) => bench(g, 1.7, 'marble'));
    for (const [x, z] of [[2.7, 24], [-2.7, 24], [8.2, 11], [16.2, 16.4], [22.8, 16.2]]) g.at(x, 0, z, 0, 1, (g) => pot(g, 0.75)); // prettier-ignore
  });
  for (const [k, x, z, h] of [['bodhi', 26.5, 16, 9], ['young', 27, 8, 7.5], ['young', 27.3, -3, 8], ['sugar', -13.6, -3, 9], ['coconut', -13.4, 1.5, 8], ['young', -13, -12, 8.5], ['coconut', -13.2, 8, 7], ['young', 4, -18, 7.5], ['young', -7, -18, 8]]) P.tree(k, x, z, h); // prettier-ignore
}
