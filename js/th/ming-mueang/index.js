// Wat Ming Mueang, Chiang Rai. From the open map: the outlines of both halls, the streets round them, the way in from Trirat Road, the houses at the
// back. From free photographs: which hall is which, colours, roofs, stairs, what stands before them and where the chedi rises between them.
// Worked out from the photographs or guessed: heights, the places of the chedi, the well and the small pavilions, the southern way in.
import { bench, lampPost, pot } from '../kit/parts.js';
import { hedge, incense, lanternStrings } from '../lanna/index.js';
import * as red from './red.js';
import * as pale from './white.js';
import { chedi, gate, guard, pillar, pinnacle, shrine, well } from './yard.js';
import { kuti, sala } from './behind.js';
import { bird, deva, pedestal, white } from './ornament.js';
export { place } from './place.js';
const { sin, cos, PI } = Math;
const G = [19.4, 2.2, -2], // the white hall: x, z, turn
  STREET = 25.2;
const at = (x, z) => { const a = (G[2] * PI) / 180; return [G[0] + x * cos(a) + z * sin(a), G[1] - x * sin(a) + z * cos(a)]; }; // prettier-ignore

export function build(P) {
  P.flood(0xffb870, 0.5, 9, 2);
  ground(P);
  P.roof(0, red.RED.z, 0, 12, 22.4, 4.4, 'tile');
  P.part('red hall', { near: 120, close: 5 }, (g) => red.hall(g));
  P.part('altar of the red hall', { near: 45, close: 4 }, red.inside);
  P.roof(G[0], G[1], G[2], 10.9, 16.8, 4.8, 'tile');
  P.part('white hall', { near: 120, close: 5 }, function* (g) { g.push().move(G[0], 0, G[1]).turn(G[2]); yield* pale.hall(g); g.pop(); }); // prettier-ignore
  P.part('altar of the white hall', { near: 45, close: 4 }, (g) => g.at(G[0], 0, G[1], G[2], 1, pale.inside));
  P.part('standing Buddha', { near: 160, close: 10 }, (g) => g.at(0, 0, 16, 0, 1, shrine));
  P.part('chedi', { near: 120, close: 5 }, (g) => g.at(12.6, 0, -16.2, 0, 1, chedi));
  P.part('gate', { near: 200, close: 10 }, (g) => g.at(0, 0, STREET, 0, 1, gate));
  P.part('well', { near: 90, close: 8 }, (g) => g.at(23.5, 0, 21.4, 180, 1, well));

  P.roof(27.3, -22.6, 0, 13.6, 20.4, 6.2, 'tile');
  P.part("monks' house", { near: 90 }, (g) => g.at(27.3, 0, -22.6, 0, 1, kuti));
  P.part('small hall behind', { near: 90 }, (g) => g.at(14.9, 0, -26.8, 0, 1, sala));

  // white and gold figures along the red hall, on pedestals as high as its plinth
  const F = [], Q = red.RED.w / 2 + 0.62; // prettier-ignore
  for (const s of [1, -1]) for (let i = 0; i < 6; i++) F.push([s * Q, 1.35, red.RED.z + red.RED.l / 2 - 0.5 - i * 3.3, s * 90]); // prettier-ignore
  for (const s of [1, -1]) F.push([s * 3.35, 1.35, red.RED.z + red.RED.l / 2 + 0.62, 0]);
  P.copies('devas', { near: 30, close: 5, far: 260 }, (g) => deva(g, 1.95), F); // prettier-ignore
  P.copies('pedestals', { near: 45, far: 260, solid: true }, (g) => pedestal(g, 1.35, 0.72), F.map(([x, , z, t]) => [x, 0, z, t])); // prettier-ignore
  // along the white hall smaller ones against the wall
  const W = [];
  for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const [x, z] = at(s * (pale.WHITE.w / 2 + 0.05), 4 - i * 2.6); W.push([x, 1.5, z, s * 90 + G[2], 0.82]); } // prettier-ignore
  P.copies('devas of the white hall', { near: 26, close: 5, far: 220 }, (g) => deva(g, 1.95), W);
  P.copies('pillars', { near: 40, close: 8, far: 220 }, pillar, [[2.9, 0, 14.6, 0], [-2.9, 0, 14.6, 0], [16.2, 0, 13.8, 0], [22.6, 0, 13.8, 0]]); // prettier-ignore
  P.copies('pinnacles', { near: 40, close: 5, far: 220, solid: true }, pinnacle, [
    [4.9, 0, 11.4, 0],
    [-4.9, 0, 11.4, 0],
  ]);
  P.copies('elephants', { near: 60, far: 220, solid: true }, guard, [[3.4, 0, STREET + 0.9, 90], [-3.4, 0, STREET + 0.9, -90]]); // prettier-ignore
  // birds on both ridges
  const B = [], R = red.RED.floor + red.RED.wall - 1.4 * 0.45 + 4.5; // prettier-ignore
  for (let z = -10; z < 4; z += 1.05) if (Math.abs(z + 3.6) > 2.1) B.push([0, R + 0.12, z, 0]);
  P.copies('birds', { near: 50, far: 160 }, (g) => bird(g, 0.42), B);
  wall(P);
  green(P);
  const lamps = [[-8.2, 13.2], [7.4, 23.8], [15, 23.8], [7.2, 5.5], [7.2, -9.5], [-10.5, 6], [-10.5, -9]]; // prettier-ignore
  P.copies('lamp posts', { near: 50, far: 260 }, (g) => lampPost(g, 3, { colour: 0x2a2620 }), lamps.map(([x, z]) => [x, 0, z])); // prettier-ignore
  for (const [x, z] of lamps) P.lamp(x, 3, z, 0.2, 0xffd29a);
  // lamps under the eaves of both porches, one before each altar, small ones at the foot of the Buddha and of the chedi
  for (const [x, y, z, s] of [[2.6, 4.1, 7, 0.24], [-2.6, 4.1, 7, 0.24], [0, 4.2, -8.6, 0.8], [G[0], 4.6, -2.6, 0.8], [G[0], 4.6, 7.4, 0.34], [0, 1.5, 18.3, 0.24], [9.8, 0.8, -12.6, 0.14], [15.4, 0.8, -12.6, 0.14], [0, 2.3, STREET, 0.16]]) P.lamp(x, y, z, s, 0xffbe78, { spark: false }); // prettier-ignore
  P.part('strings', { near: 60 }, lanternStrings(P, 'paper lanterns', [[[6.2, 4.6, 8.8], [G[0] - 5, 4.9, 8.6]], [[6.2, 4.4, 1], [G[0] - 5.2, 4.6, 1]], [[6.2, 4.4, -7], [G[0] - 5, 4.6, -4]]], { every: 0.95, sag: 0.45, d: 0.36 })); // prettier-ignore
  P.crowd(0, 20.6, 4, 1.5, { turn: 180 });
  P.crowd(10.5, 17, 5, 2.6);
  P.crowd(19.2, 15.8, 3, 1.3, { turn: 180 });
  P.crowd(0, -5.4, 4, 1.5, { y: 1.55, turn: 180, hall: true });
  P.crowd(G[0], 1.7, 3, 1.1, { y: 1.5, turn: 180, hall: true });
  P.crowd(12, -10.6, 3, 1.4, { turn: 180 });
  P.walk(
    [
      [0.3, 31],
      [0.3, 22.5],
      [4.4, 18.6],
      [9.6, 12],
      [9.8, -4],
      [8.2, -14],
    ],
    { width: 1.4, perMetre: 0.11 },
  );
  P.walk(
    [
      [-9.8, 27],
      [-9.8, 12],
      [-9.6, -13],
      [0, -15.6],
      [8, -13],
      [9.6, 4],
    ],
    { width: 1.4, perMetre: 0.08 },
  );
  P.sound('birds', 26, 7, 10, { r: 40 });
  P.sound('chant', 0, 3, -8, { r: 26 });
  P.point({ id: 'ming-mueang', name: 'Wat Ming Mueang, Chiang Rai', local: 'วัดมิ่งเมือง', x: 0, z: 12, r: 30, kind: 'temple', about: 'Red wood and gold, white stucco and green tiles: two halls and an old chedi in the middle of the town.' }); // prettier-ignore
}
function ground(P) {
  P.part('paving', { near: 120, solid: 'floor' }, (g) => {
    const S = STREET, R = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; // prettier-ignore
    P.paving(g, R(-15.4, -21, 19.6, S), { mat: 'concrete', colour: 0xa9a296, ink: { age: 0.45 }, lift: 0.03, y: 0 });
    P.paving(g, R(19.6, -12.2, 29.2, S), { mat: 'concrete', colour: 0xa9a296, ink: { age: 0.45 }, lift: 0.03, y: 0 });
    P.paving(g, R(-7.4, -13.4, 29.2, S), { mat: 'slabs', colour: 0xa3653f, ink: { age: 0.3 }, lift: 0.045, y: 0 });
    P.paving(g, R(-7.4, 9.4, 17, S), { mat: 'slabs', colour: 0x74392d, ink: { age: 0.35 }, lift: 0.06, y: 0 });
    P.paving(g, R(19.6, -34, 35, -12.2), { mat: 'concrete', colour: 0xa9a296, ink: { age: 0.45 }, lift: 0.03, y: 0 });
    P.paving(g, R(-15.4, S, 29.2, 28), { mat: 'slabs', colour: 0xb4aea2, ink: { age: 0.4 }, lift: 0.05, y: 0 });
  });
}
function wall(P) {
  // white, with a row of small round-headed niches, a coping and a foot; the way in for cars is at its southern end
  P.part('wall', { near: 120, close: 8 }, (g) => {
    const run = (x0, z0, x1, z1) => {
      const l = Math.hypot(x1 - x0, z1 - z0);
      g.push().move((x0 + x1) / 2, 0, (z0 + z1) / 2).turn((Math.atan2(-(z1 - z0), x1 - x0) * 180) / PI); // prettier-ignore
      white(g, { age: 0.22 }).box(0, -0.4, 0, l, 2.1, 0.3).box(0, -0.4, 0, l, 0.65, 0.44).box(0, 1.7, 0, l, 0.12, 0.46, { under: true }).box(0, 1.82, 0, l, 0.1, 0.36); // prettier-ignore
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
    g.at(0, 0, 19, 0, 0.8, incense);
    for (const [x, z] of [[2.7, 24], [-2.7, 24], [8.2, 11], [16.2, 16.4], [22.8, 16.2]]) g.at(x, 0, z, 0, 1, (g) => pot(g, 0.75)); // prettier-ignore
  });
  for (const [k, x, z, h] of [['bodhi', 26.5, 16, 9], ['young', 27, 8, 7.5], ['young', 27.3, -3, 8], ['sugar', -13.6, -3, 9], ['coconut', -13.4, 1.5, 8], ['young', -13, -12, 8.5], ['coconut', -13.2, 8, 7], ['young', 4, -18, 7.5], ['young', -7, -18, 8]]) P.tree(k, x, z, h); // prettier-ignore
}
