// Wat Si Chum, Sukhothai. The mondop (24 m square), the viharn before it and the small viharn north of it stand on their outlines in the open map;
// 15 m of height, 11.3 m from knee to knee and the stair inside the south wall after Wikipedia. The shape of the slit is worked out by eye.
import { dice } from '../kit/ruins.js';
import { lotus, square } from '../kit/outline.js';
import { candle, flow, incense, marigold } from '../kit/halls.js';
import { bench, jar } from '../kit/parts.js';
import { stall } from '../kit/houses.js';
import { base, brick, image, nicheTower, pillar, rubble, ruinWall, stucco } from '../sukhothai-mahathat/forms.js';
import { bikes } from '../sukhothai-mahathat/bikes.js';
import { place } from './place.js';
export { place };
const W = 24.4,
  T = 3.05,
  H = 14.9,
  FLOOR = 0.75; // the cube: width, thickness of its walls, height, and its floor over the lawn
const SLIT = { w: 2.7, h: 10.8 };
export function build(P) {
  P.flood(0xffbe72, 1.2, 18);
  P.part('ground', { solid: false, near: 110 }, (g) => {
    P.paving(g, [[-46, -42], [50, -42], [50, 92], [-46, 92]], { mat: 'lawn', colour: 0x56682e, ink: { p: 0.25 }, lift: 0.03 }); // prettier-ignore
    const way = (line, w) => P.path(g, line, w, { mat: 'laterite', colour: 0x9a7258, ink: { age: 0.45 }, lift: 0.055, step: 10 });
    way([[2, 92], [1.6, 60], [1.4, 34]], 3.4); // prettier-ignore
    way([[-2, -15.9], [-1.3, -38], [-41, -39]], 2); // prettier-ignore
    way([[-14.6, 40], [-15.4, 12], [-15.2, -15.6], [15.4, -15.6]], 2); // prettier-ignore
    way([[-41, -39], [-34, -10], [-16, 38], [1.5, 42]], 2.4); // prettier-ignore
  });

  // ---- the cube: four walls three metres thick, moulded at the foot, broken along the top, a pointed slit from the floor almost to the top ----
  P.part('mondop', { near: 420, close: 0 }, function* (g) {
    base(g, W + 3.4, W + 2.6, FLOOR, { steps: 2, plaster: 0.25, grass: 0.5, floor: ['bricks', 0x806454, { age: 0.85 }] });
    g.push().move(0, FLOOR, 0);
    const o = { colour: 0x776152, plaster: 0.56, grass: 0.18, bite: 0.95, foot: false },
      side = W / 2 - T / 2;
    // left of the slit, a dark door opens to the stair within the wall
    wallWithSlit(g, H);
    g.at(0, 0, -side, 180, 1, (g) => ruinWall(g, W, H, T, { ...o, seed: 14, low: 0.93 }));
    yield;
    for (const k of [1, -1]) g.at(k * side, 0, 0, k * 90, 1, (g) => ruinWall(g, W - 2 * T + 0.1, H, T, { ...o, seed: 20 + k, low: 0.92 })); // prettier-ignore
    yield;
    // the foot swells out in mouldings, and a cornice runs under the broken edge; both stop at the slit
    const a = W / 2, s = SLIT.w / 2 + 0.75, round = [[-s, 0, a], [-a, 0, a], [-a, 0, -a], [a, 0, -a], [a, 0, a], [s, 0, a]]; // prettier-ignore
    brick(g, 0.5, 0.35, { age: 0.75 });
    g.sweep([[0, 5.4], [0.2, 2.2], [0.34, 2.1], [0.34, 1.8], [0.24, 1.7], [0.3, 1.2], [0.5, 1.05], [0.5, 0.78], [0.72, 0.7], [0.72, 0]], round); // prettier-ignore
    g.sweep([[0, 12.7], [0.16, 12.6], [0.2, 12.35], [0.1, 12.3], [0, 12.2]], [[-a, 0, a], [-a, 0, -a], [a, 0, -a], [a, 0, a]], { closed: true }); // prettier-ignore
    // jambs beside the slit
    g.both((g) =>
      g.box(s + 0.1, 0, a + 0.2, 0.75, 6.4, 1.05, { top: [0.9, 0.5] }).box(s + 0.12, 0, a + 0.3, 0.95, 1, 1.2, { top: 0.92 }),
    );
    if (g.fine) {
      g.ink('plain', 0x1c1612, { age: 0.6 }).quad([-SLIT.w / 2 + 0.012, 0.05, a - 1.1], [-SLIT.w / 2 + 0.012, 0.05, a - 1.9], [-SLIT.w / 2 + 0.012, 1.85, a - 1.9], [-SLIT.w / 2 + 0.012, 1.85, a - 1.1], { ao: 0.3 }); // prettier-ignore
      // inside, the walls draw in towards the top: once they carried a roof
      const b = W / 2 - T;
      brick(g, 0.55, 0.1, { age: 0.85 }).sweep([[0, H * 0.9], [0.34, H * 0.89], [0.34, H * 0.8], [0, H * 0.72]], [[SLIT.w, 0, b], [b, 0, b], [b, 0, -b], [-b, 0, -b], [-b, 0, b], [-SLIT.w, 0, b]]); // prettier-ignore
    }
    g.pop();
  });
  P.part('steps', { near: 130 }, (g) => stairs(P, g, 0, W / 2 + 1.2, 3.4, FLOOR));

  // ---- Phra Achana ----
  const Z = -2.6, SEAT = 1.35, h = 11.5; // prettier-ignore
  P.part('Phra Achana', { near: 420, close: 40 }, function* (g) {
    g.push().move(0, FLOOR, Z);
    brick(g, 0.85, 0.05, { age: 0.6 }).push().move(0, 0, 0.7).courses(square(13, 9.2), lotus(SEAT, 0.3, { band: 2 }).map(([a, b, c]) => [a - 0.3, b, c ?? 1])).pop(); // prettier-ignore
    yield;
    g.move(0, SEAT, 0);
    image(g, h, { pose: 'earth', colour: 0xb9ae9a, age: 0.55, skin: stucco(0xbdb29d, 0.55) });
    yield;
    if (g.fine) {
      // leaf by leaf the fingers of the right hand have turned to gold
      g.size(h).size(-1, 1, 1).move(0.34, 0.22, 0.186).tilt(-14).turn(180).size(-0.92, 0.92, 0.92).ink('gold', undefined, { age: 0.3 }).solid(false); // prettier-ignore
      for (let i = 0; i < 4; i++) {
        const x = -0.033 + i * 0.022,
          l = [0.085, 0.098, 0.096, 0.082][i];
        g.tube([[x * 0.92, -0.118, 0.004, 0.0132], [x, -0.115 - l * 0.5, 0.006, 0.0124], [x * 1.05, -0.115 - l, 0.018, 0.005]], 6); // prettier-ignore
      }
      g.solid(true);
    }
    g.pop();
  });
  // an altar of a plain table at its foot
  P.part('offerings', { near: 60, solid: false }, (g) => {
    g.push().move(0, FLOOR, 5.1);
    g.ink('teak', 0x5a3a24).box(0, 0.3, 0, 2.2, 0.06, 0.7).both((g) => g.box(0.98, 0, 0, 0.08, 0.3, 0.6)); // prettier-ignore
    g.at(0, 0.36, 0, 0, 1, (g) => incense(g, 0.2));
    // marigolds in small white vases, a few heads in each; a candle at either side of the bowl
    for (const x of [-0.8, -0.45, 0.45, 0.8]) g.at(x, 0.36, 0, x * 400, 1, (g) => {
      g.ink('glaze', 0xe8e4d8).round([...flow([[0.05, 0], [0.06, 0.01], [0.09, 0.05], [0.1, 0.1], [0.08, 0.16], [0.05, 0.2], [0.05, 0.215], [0.07, 0.24]]), [0.063, 0.241], [0.04, 0.21]], 16, { least: g.close ? 26 : 8, full: true }); // prettier-ignore
      for (const [a, b, c, r, q] of [[0.01, 0.33, 0, 0.056, 0xf0a014], [0.07, 0.29, 0.03, 0.048, 0xf6c21c], [-0.06, 0.285, 0.04, 0.05, 0xe88a10], [-0.01, 0.28, -0.07, 0.05, 0xf6c21c]]) {
        g.ink('plain', 0x5a7d3c).tube([[a * 0.3, 0.2, c * 0.3, 0.005], [a, b - r * 0.4, c, 0.006]], 4); // prettier-ignore
        marigold(g, a, b, c, r, q);
      }
    }); // prettier-ignore
    g.both((g) => g.at(0.3, 0.36, 0.1, 0, 1, (g) => candle(g, 0.22)));
    g.ink('carpet', undefined, { age: 0.6 }).box(0, 0, 1.6, 2.6, 0.03, 1.4);
    g.pop();
  });
  P.lamp(0, 1.6, 5, 0.5, 0xffc070, { spark: false });
  for (const s of [-1, 1]) P.lamp(s * 7.6, 1.2, 4, 0.4, 0xffb25e, { spark: false });

  // ---- the viharn before the slit: a floor and the feet of its columns ----
  P.part('viharn', { near: 170 }, (g) => {
    g.at(1.4, 0, 26.2, 0, 1, (g) => base(g, 12.6, 20.4, 0.7, { steps: 2, mat: 'laterite', plaster: 0, grass: 0.4, floor: ['bricks', 0x9a725a, { age: 0.85 }] })); // prettier-ignore
    stairs(P, g, 1.4, 36.2, 4, 0.7);
    for (const s of [-1, 1]) stairs(P, g, 1.4 + s * 3.6, 16.2, 2, 0.7, 180);
    brick(g, 0.3, 0.4).box(1.4, 0.7, 18.7, 4, 0.7, 1.9);
  });
  const tall = [], low = [], r = dice(5); // prettier-ignore
  for (let i = 0; i < 6; i++)
    for (const s of [-1, 1]) {
      (r() < 0.55 ? tall : low).push([1.4 + s * 2.5, 0.7, 19 + i * 3, r() * 360, [1, 0.75 + 0.35 * r(), 1]]);
      low.push([1.4 + s * 5, 0.7, 19 + i * 3, r() * 360, [0.9, 0.35 + 0.8 * r(), 0.9]]);
    }
  P.copies('column', { near: 34, far: 500, solid: true }, (g) => pillar(g, 0.42, 3.6, { seed: 4 }), tall);
  P.copies('stump', { near: 34, far: 400, solid: true }, (g) => pillar(g, 0.42, 1.5, { seed: 7 }), low);

  // ---- north of the cube: the small viharn with its image, and a little mondop with another ----
  P.part('small viharn', { near: 170, close: 24 }, function* (g) {
    g.push().move(17.4, 0, -3.8);
    base(g, 5.9, 12.2, 0.7, { steps: 2, plaster: 0.2, grass: 0.5, floor: ['bricks', 0x866a58, { age: 0.85 }] });
    g.move(0, 0.7, 0);
    for (const k of [1, -1]) g.at(k * 2.2, 0, -1, k * 90, 1, (g) => ruinWall(g, 9, 2.6, 0.7, { seed: 30 + k, low: 0.2, plaster: 0.4, bite: 1 })); // prettier-ignore
    g.at(0, 0, -5.3, 180, 1, (g) => ruinWall(g, 4.6, 3.8, 0.7, { seed: 33, low: 0.6, plaster: 0.45 }));
    yield;
    brick(g, 0.6, 0.2).push().move(0, 0, -3.5).courses(square(2.9, 2.1), lotus(0.8, 0.1, { band: 0 }).map(([a, b, c]) => [a - 0.1, b, c ?? 1])).pop(); // prettier-ignore
    g.at(0, 0.8, -3.7, 0, 1, (g) => image(g, 2.1, { pose: 'earth', age: 0.5 }));
    g.pop();
    stairs(P, g, 17.4, 2.2, 1.8, 0.7);
    yield;
    g.at(24.6, 0, -4.6, 0, 1, (g) => (base(g, 6, 6, 0.6, { steps: 2, plaster: 0.2 }), g.at(0, 0.6, 0, 0, 1, (g) => nicheTower(g, 7.6, { p: 0.45, broken: true })))); // prettier-ignore
  });

  // ---- a low wall round the court, open where the paths come in ----
  P.part('court wall', { near: 110, close: 0 }, (g) => {
    const line = [[-30, 44, -30, -22], [-30, -22, -5, -22], [2.4, -22, 34, -22], [34, -22, 34, 44], [34, 44, 6, 44], [-3, 44, -30, 44]]; // prettier-ignore
    line.forEach(([ax, az, bx, bz], k) => {
      const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 11)), turn = (Math.atan2(-(bz - az), bx - ax) * 180) / Math.PI; // prettier-ignore
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        g.at(ax + (bx - ax) * t, 0, az + (bz - az) * t, turn, 1, (g) =>
          g.fine
            ? ruinWall(g, l / n + 0.05, 0.75, 0.7, { seed: k * 13 + i, low: 0.3, plaster: 0.05, grass: 0.7, bite: 1.5 })
            : brick(g, 0.1, 0.6).box(0, 0, 0, l / n, 0.55, 0.7),
        );
      }
    });
  });
  P.part('about', { near: 90 }, (g) => {
    for (const [x, z, r, n, s] of [[-17, -11, 1.5, 12, 1], [12.5, 18, 1.8, 14, 2], [-9, 30, 1.6, 12, 3], [27, 6, 2, 12, 4]]) g.at(x, 0, z, 0, 1, (g) => rubble(g, r, n, { seed: s, size: 0.24 })); // prettier-ignore
    for (const [x, z, a] of [[-18, 24, 90], [-18, 6, 90], [8, 50, 200], [-24, -26, 0]]) g.at(x, 0, z, a, 1, (g) => bench(g, 1.7, 'granite')); // prettier-ignore
    for (const x of [-2.2, 5.4]) g.at(x, 0, 45, 0, 1, (g) => jar(g, 0.8));
    g.at(7.4, 0, 52, 14, 1, (g) => {
      brick(g, 0.2, 0.3).box(0, 0, 0, 2.9, 0.8, 0.55);
      P.sign(g.move(0, 0.85, 0), ['วัดศรีชุม', 'WAT SI CHUM'], 2.4, 0.72, { back: 0x5a3a28, ink: 0xf2e4c4 });
    });
  });
  // by the south gate they sell clay fish and cold drinks
  P.part('stalls', { near: 80 }, (g) => {
    for (const [x, c, k] of [[-40, 0x2f6a8a, 'food'], [-36.4, 0x8a3a2a, 'cloth'], [-32.8, 0x3a6a3a, 'fruit']]) g.at(x, 0, -31, 0, 1, (g) => stall(g, 2, { colour: c, goods: k })); // prettier-ignore
  });
  bikes(P, Array.from({ length: 7 }, (_, i) => [-4.4 - i * 0.64, 0, 49.5, 180 + (i % 3) * 4, 1]), 0x2f6a45); // prettier-ignore
  // prettier-ignore
  const spots = [[-5, 14.6, 180], [5, 14.6, 180], [-14.6, 6, 90], [-14.6, -6, 90], [14, 6, -90], [-6, -14.6, 0], [6, -14.6, 0], [-3.6, 5.4, 180, FLOOR], [3.6, 5.4, 180, FLOOR], [-3.6, 34, 160, 0.7], [6.4, 34, 200, 0.7]];
  P.copies('floodlight', { near: 30, far: 80 }, (g) => g.ink('metal', 0x2a2c2e).box(0, 0, 0, 0.3, 0.12, 0.2).box(0, 0.12, 0, 0.34, 0.26, 0.16).ink('lamp', 0xffd090).box(0, 0.15, 0.09, 0.28, 0.2, 0.02), spots.map(([x, z, t, y = 0]) => [x, y, z, t])); // prettier-ignore
  for (const [x, z] of [[-14, 0], [14, 9], [0, -15], [1.4, 24], [1.4, 38], [17.4, 0], [-15, 32], [2, 70], [-36, -29]]) P.lamp(x, 1, z, 0.35, 0xffb25e, { spark: false }); // prettier-ignore

  // ---- old mangoes and the wood round about ----
  // prettier-ignore
  for (const [kind, x, z, h, wide] of [
    ['mango', 30.2, 19.5, 17, 6], ['mango', -23, 34, 14, 5], ['mango', -24, 8, 12, 4.5], ['mango', 24, 38, 13, 5], ['rain', -38, 22, 18, 7], ['tamarind', 42, 2, 16], ['tamarind', -20, -30, 15], ['rain', 24, -34, 18, 7], ['mango', 44, 34, 13, 5],
    ['tamarind', 12, 62, 15], ['mango', -12, 62, 13, 5], ['rain', 20, 78, 18, 7], ['tamarind', -14, 82, 15], ['mango', -40, 48, 14, 5], ['royal', 41, 56, 15], ['royal', 45, 61, 17], ['bamboo', 46, -20, 11], ['bamboo', 40, -36, 12], ['mango', 46, 78, 13, 5], ['tamarind', -34, 70, 14], ['fig', 38, 22, 13],
  ]) P.tree(kind, x, z, h, wide ? { wide } : {});
  // ---- visitors ----
  P.crowd(0, 7.6, 4, 1.6, { y: FLOOR, turn: 180 });
  P.crowd(-1.9, 25, 3, 1, { y: 0.7, turn: 170 }); // beside the line of sight, not in it
  P.crowd(-34, -27, 4, 3);
  P.walk([[2, 90], [1.6, 60], [1.4, 45], [-14.6, 40], [-15.4, 12], [-15.2, -15.6], [-1.6, -16], [-1.3, -38], [-41, -39]], { width: 1.4, perMetre: 0.04 }); // prettier-ignore
  P.sound('birds', 28, 8, 20, { r: 80 });
  P.sound('birds', -26, 8, -24, { r: 80 });
  // ---- to look at ----
  P.point({ id: 'slit', name: 'The face in the slit', local: 'ช่องประตูมณฑป', x: 1.4, z: 31, y: 0.7, r: 5, kind: 'view', about: { en: 'The wall is parted only as far as a door is wide, but almost to its top: from the old hall you see the face, and nothing else, looking out.', th: 'ผนังเปิดเป็นช่องกว้างเพียงประตู แต่สูงเกือบถึงยอด เมื่อมองจากวิหารเก่าจะเห็นเพียงพระพักตร์ที่ทอดพระเนตรออกมา' } }); // prettier-ignore
  P.point({ id: 'achana', name: 'Phra Achana', local: 'พระอจนะ', x: 0, z: 7.6, y: FLOOR, r: 4, kind: 'shrine', about: { en: 'Eleven metres from knee to knee and fifteen high. Those who come lay gold leaf on the fingers of the right hand, until they shine.', th: 'หน้าตักกว้างสิบเอ็ดเมตร สูงสิบห้าเมตร ผู้มาสักการะปิดทองที่นิ้วพระหัตถ์ขวาจนเหลืองอร่าม' } }); // prettier-ignore
  P.point({ id: 'stair', name: 'The stair in the wall', local: 'อุโมงค์ในผนัง', x: -3.4, z: 14.2, r: 3, kind: 'view', about: { en: 'Within the south wall a narrow stair climbs to the top. More than fifty slates engraved with stories of the former lives of the Buddha line its ceiling; it is closed today.', th: 'ในผนังด้านใต้มีบันไดแคบ ๆ ขึ้นไปถึงยอด เพดานกรุแผ่นหินชนวนสลักภาพชาดกกว่าห้าสิบแผ่น ปัจจุบันปิดไม่ให้ขึ้น' } }); // prettier-ignore
}
/** the wall to the east, with its pointed slit closed by corbels, broken along the top */
function wallWithSlit(g, h) {
  const r = dice(71), a = SLIT.w / 2, s = SLIT.h * 0.62, L = [], n = 21; // prettier-ignore
  for (let i = 0; i <= n; i++) {
    const x = W / 2 - (W * i) / n,
      y = Math.round((h * (0.955 + 0.045 * r())) / 0.13) * 0.13;
    if (L.length) L.push([x, L[L.length - 1][1]]);
    if (i < n) L.push([x, y]);
  }
  // up one side of the slit in steps that come nearer, down the other
  const up = [[-a, 0], [-a, s]]; // prettier-ignore
  for (let i = 1; i <= 8; i++) up.push([-a * (1 - i / 9) ** 0.75, s + ((SLIT.h - s) * (i - 0.9)) / 8], [-a * (1 - i / 9) ** 0.75, s + ((SLIT.h - s) * i) / 8]); // prettier-ignore
  const slit = [...up, ...up.map(([x, y]) => [-x, y]).reverse()];
  g.ink('brick', 0x776152, { p: 0.54, q: 0.2, age: 0.8, glow: 0.95 }).plate([[-W / 2, 0], ...slit, [W / 2, 0], ...L], W / 2 - T / 2, T); // prettier-ignore
}
const stairs = (P, g, x, z, w, y, turn = 0) => P.steps(g, { x, z, turn, w, y, mat: 'brick', colour: 0x835f4d, cheekMat: 'brick', cheeks: 0.4, ink: { p: 0.1, q: 0.4, age: 0.75 } }); // prettier-ignore
