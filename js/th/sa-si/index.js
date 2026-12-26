// Wat Sa Si on its islands in the lake Traphang Trakuan, Sukhothai. Islands, pond, bridges, terrace, viharn, side chedi and ubosot on their
// outlines in the open map; that the main chedi is a bell of the kind of Ceylon after Wikipedia. Its height (21 m) is worked out from its terrace.
import { dice } from '../kit/ruins.js';
import { lotus, square } from '../kit/outline.js';
import { bench, sema } from '../kit/parts.js';
import { jetty } from '../kit/town.js';
import {
  base,
  bellChedi,
  bicycle,
  brick,
  image,
  lotusPatch,
  lotusRows,
  nicheTower,
  pillar,
  rubble,
  ruinWall,
} from '../sukhothai-mahathat/forms.js';
import { mist, morning } from '../sukhothai-mahathat/mist.js';
import { place } from './place.js';
export { place };
const { sin, cos, PI, hypot } = Math;
const [LAKE, ISLAND, ISLET, POOL] = place.pads.map((p) => p.poly);
const WATER = -0.7;
const FLOOR = ['bricks', 0x866a58, { age: 0.85 }];
const COURT = { z: 0, w: 34.4, l: 34.8, h: 0.55 },
  HALL = { x: 0.5, z: 29.6, w: 19.6, l: 25.4, h: 0.95 },
  UBOSOT = { x: 1.4, z: 87.1, w: 13.7, l: 13.2, h: 0.9 };
export function build(P) {
  P.flood(0xffbd74, 1.1, 22);
  // ---- lake, islands, paths ----
  P.part('water', { solid: false, near: 260 }, (g) => {
    P.basin(g, LAKE, WATER, { rim: 0, colour: 0x24352a, still: 0.88 });
    edge(g, LAKE, -1);
    edge(g, ISLAND, 1);
    edge(g, ISLET, 1);
    edge(g, POOL, -1);
    const lawn = { mat: 'lawn', colour: 0x5a6b30, ink: { p: 0.2 }, lift: 0.03 };
    P.paving(g, ISLAND, { ...lawn, holes: [POOL] });
    P.paving(g, ISLET, lawn);
    const way = (line, w = 2) =>
      P.path(g, line, w, { mat: 'laterite', colour: 0x9a7258, ink: { age: 0.45 }, lift: 0.055, step: 12 });
    way([[-44, 2.8], [-36.5, 2.8]], 2.4); // prettier-ignore
    way([[-36.5, 2.8], [-40, -23.7], [-43.1, -49.2], [-44.2, -81], [-44, -131.7], [50.4, -134.1], [47.6, -67.1], [43.5, -18.8], [42.5, 18], [39.7, 48.4], [1.8, 50], [-30.4, 49.9], [-36.5, 2.8]], 2.2); // prettier-ignore
    way([[43.5, -18.8], [-40, -23.7]], 2); // prettier-ignore
    way([[1.8, 50], [1.9, 55.3]], 2); // prettier-ignore
    way([[2.1, 70.4], [2.1, 76.4], [11.6, 76.4], [11.6, 96.3], [-8.5, 96.2], [-8.5, 76.3], [2.1, 76.4]], 1.8); // prettier-ignore
    way([[-84.8, 2.8], [-91.2, 2.9]], 3); // prettier-ignore
  });
  P.skin(morning);
  P.part('mist', { solid: false, near: 260, cast: false }, (g) => g.fine && mist(g, LAKE, WATER));
  // the footbridge from the south bank, and the short one to the islet
  P.part('bridges', { near: 140 }, (g) => {
    jetty(g, [[-86, 2.8], [-64.5, 2.8], [-43, 2.8]], 0.3, 2.5, { down: 2.4, rail: 0.95, every: 2.7, colour: 0x8f7a60 }); // prettier-ignore
    jetty(g, [[1.9, 54.6], [2.1, 72]], 0.3, 2, { down: 2.4, rail: 0.95, every: 2.7, colour: 0x8f7a60 }); // prettier-ignore
  });

  // ---- the chedi of Ceylon in its court ----
  P.part('chedi', { near: 380, close: 34 }, function* (g) {
    g.at(0, 0, COURT.z, 0, 1, (g) => base(g, COURT.w, COURT.l, COURT.h, { steps: 2, mat: 'laterite', plaster: 0, grass: 0.5, floor: ['lawn', 0x6a6a3c, { p: 0.45 }] })); // prettier-ignore
    g.push().move(0, COURT.h, 0);
    brick(g, 0.35, 0.45).courses(square(17), [[0.4, 0], [0.4, 0.35], [0, 0.4], [0, 1.1], [0.2, 1.2], [0.2, 1.4]], { lid: false }); // prettier-ignore
    brick(g, 0.3, 0.7).flat(square(17.4), 1.4);
    yield;
    g.at(0, 1.4, 0, 0, 1, (g) => bellChedi(g, 21, { p: 0.74, q: 0.2, plinth: 2 }));
    g.pop();
  });
  P.part('side chedi', { near: 300, close: 30 }, function* (g) {
    g.push().move(-25, 0, 1.4);
    base(g, 15.4, 14.4, 0.7, { steps: 2, plaster: 0.15, grass: 0.55, floor: FLOOR });
    yield;
    // four niches with images, and a bell over them: here Srivijaya of the south met the bell of Ceylon
    g.move(0, 0.7, 0);
    brick(g, 0.35, 0.4).courses(square(8.6), lotus(1.1, 0.2));
    g.at(0, 1.1, 0, 0, 1, (g) => nicheTower(g, 11.6, { p: 0.62, figure: true }));
    g.pop();
  });
  // small ones along three sides of the court
  const small = [[-13.6, -13.4], [-6.8, -14.2, 0.85], [0, -14.4], [6.8, -14.2, 0.85], [13.6, -13.4], [14, -4.6, 0.8], [14, 4.6, 0.8], [13.6, 13.2], [-13.6, 13.2]]; // prettier-ignore
  P.copies('small bell', { near: 46, far: 900, solid: true }, (g) => bellChedi(g, 5.2, { p: 0.45, q: 0.4 }), small.map(([x, z, k = 1], i) => [x, COURT.h, z, i * 90, k])); // prettier-ignore

  // ---- the viharn, its columns, its image ----
  P.part('viharn', { near: 260, close: 28 }, function* (g) {
    const { x, z, w, l, h } = HALL;
    g.at(x, 0, z, 0, 1, (g) => base(g, w, l, h, { steps: 2, mat: 'laterite', plaster: 0, grass: 0.4, floor: FLOOR }));
    for (const s of [-1, 1]) stairs(P, g, x + s * 5.2, z + l / 2 - 0.3, 2.6, h);
    for (const s of [-1, 1]) stairs(P, g, x + s * (w / 2 - 0.3), z - 6, 2, h, s * 90);
    g.push().move(x, h, z - 9.6);
    throne(g, 5.4, 4, 1.7);
    yield;
    g.at(0, 1.7, -0.1, 0, 1, (g) => image(g, 4.2, { pose: 'earth', age: 0.3, colour: 0xd8cdb6 }));
    g.pop();
  });
  const tall = [], low = [], r = dice(23); // prettier-ignore
  for (let i = 0; i < 6; i++)
    for (const s of [-1, 1]) {
      const z = HALL.z - 7.4 + i * 3.7;
      (r() < 0.85 ? tall : low).push([HALL.x + s * 3.3, HALL.h, z, r() * 360, [1, 0.84 + 0.16 * r(), 1]]);
      (r() < 0.6 ? tall : low).push([HALL.x + s * 6.8, HALL.h, z, r() * 360, [0.92, 0.6 + 0.16 * r(), 0.92]]);
    }
  // ---- the ordination hall, alone on its islet between boundary stones ----
  P.part('ubosot', { near: 240, close: 24 }, (g) => {
    const { x, z, w, l, h } = UBOSOT;
    g.push().move(x, 0, z);
    base(g, w, l, 0.5, { steps: 1, mat: 'laterite', plaster: 0, grass: 0.5, floor: ['lawn', 0x6a6a3c, { p: 0.4 }] });
    g.at(0, 0.5, 0, 0, 1, (g) => base(g, 9, 11, h, { steps: 3, plaster: 0.25, grass: 0.4, floor: FLOOR }));
    g.at(0, 0.5 + h, -3.6, 0, 1, (g) => (throne(g, 3, 2.2, 0.9), g.at(0, 0.9, -0.1, 0, 1, (g) => image(g, 1.9, { pose: 'meditation', age: 0.5 })))); // prettier-ignore
    g.pop();
    stairs(P, g, x, z + 5, 2.2, 0.5 + h);
  });
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) (i === 2 && s > 0 ? low : tall).push([UBOSOT.x + s * 2.7, 0.5 + UBOSOT.h, UBOSOT.z - 2.8 + i * 2.5, r() * 360, [0.78, 0.5 + 0.22 * r(), 0.78]]); // prettier-ignore
  P.copies('column', { near: 34, far: 900, solid: true }, (g) => pillar(g, 0.42, 5.4, { seed: 6 }), tall);
  P.copies('stump', { near: 34, far: 700, solid: true }, (g) => pillar(g, 0.42, 1.8, { seed: 9 }), low);
  P.copies('boundary stone', { near: 40, far: 220, solid: true }, (g) => sema(g, 1.15), Array.from({ length: 8 }, (_, i) => { const a = (i * PI) / 4, k = i & 1 ? 1.32 : 1; return [UBOSOT.x + sin(a) * 6.2 * k, 0.5, UBOSOT.z + cos(a) * 6 * k, i * 45]; }).filter((_, i) => i !== 0)); // prettier-ignore

  // ---- the walking Buddha, dark bronze, on the lawn where the bridge comes ashore ----
  P.part('walking Buddha', { near: 200, close: 24 }, (g) => {
    g.push().move(-24.7, 0, 13.4);
    base(g, 3.6, 3.6, 0.45, { steps: 2, plaster: 0.3, grass: 0.4, floor: FLOOR });
    g.move(0, 0.45, 0);
    brick(g, 0.85, 0.1).courses(square(1.7), lotus(1.05, 0.12, { band: 1 }).map(([a, b, c]) => [a - 0.12, b, c ?? 1])); // prettier-ignore
    const dark = (g, what) =>
      g.ink('bronze', what === 'eye' ? 0x5a5446 : what === 'pupil' ? 0x14120e : 0x4a4436, { age: 0.5, glow: 0.85 });
    g.at(0, 1.05, 0, 0, 1, (g) => image(g, 2.9, { pose: 'walking', skin: dark, eyes: true }));
    g.pop();
  });

  // ---- what lies and stands about ----
  P.part('about', { near: 90 }, (g) => {
    for (const [x, z, a, l, h, s] of [[-17, 23, 90, 9, 0.8, 1], [19.5, -13, 90, 8, 0.7, 2], [-12, -19.4, 0, 10, 0.6, 3], [-30, 14, 0, 6, 0.6, 4]]) g.at(x, 0, z, a, 1, (g) => ruinWall(g, l, h, 0.7, { seed: s, low: 0.3, plaster: 0.05, grass: 0.7 })); // prettier-ignore
    g.solid(false);
    for (const [x, z, r, n, s] of [[-13, 24, 1.4, 12, 1], [15, 22, 1.6, 12, 2], [21, 4, 1.8, 12, 3]]) g.at(x, 0, z, 0, 1, (g) => rubble(g, r, n, { seed: s, size: 0.24 })); // prettier-ignore
    g.solid(true);
    for (const [x, z, a] of [[-41.6, 26, -101], [-39.4, 38, -101], [30, 52.4, 0], [14, 52.6, 0], [44.8, 8, 94], [-45.6, -8, -99], [17.6, 88, 90]]) g.at(x, 0, z, a, 1, (g) => bench(g, 1.7, 'granite')); // prettier-ignore
    g.at(-90.5, 0, 9.4, 90, 1, (g) => {
      brick(g, 0.2, 0.3).box(0, 0, 0, 2.7, 0.8, 0.55);
      P.sign(g.move(0, 0.85, 0), ['วัดสระศรี', 'WAT SA SI'], 2.3, 0.72, { back: 0x5a3a28, ink: 0xf2e4c4 });
    });
  });
  P.copies('bicycle', { near: 24, far: 90 }, (g) => bicycle(g, 0x8a3a2a), Array.from({ length: 6 }, (_, i) => [-90.4, 0, -3 - i * 0.65, 90 + (i % 3) * 5, 1])); // prettier-ignore
  const spots = [[-10.5, 10.5, 135, COURT.h], [10.5, 10.5, -135, COURT.h], [-10.5, -10.5, 45, COURT.h], [10.5, -10.5, -45, COURT.h], [-25, 11.4, 180], [-36, 1.4, 90], [-2.6, 25.6, 180, HALL.h], [3.6, 25.6, 180, HALL.h], [-24.7, 17.4, 180], [-6.6, 96, 160], [9.6, 96, 200]]; // prettier-ignore
  P.copies('floodlight', { near: 30, far: 80 }, (g) => g.ink('metal', 0x2a2c2e).box(0, 0, 0, 0.3, 0.12, 0.2).box(0, 0.12, 0, 0.34, 0.26, 0.16).ink('lamp', 0xffd090).box(0, 0.15, 0.09, 0.28, 0.2, 0.02), spots.map(([x, z, t, y = 0]) => [x, y, z, t])); // prettier-ignore
  for (const [x, z] of [[0, 14.8], [0.5, 27], [0.5, 38], [-24.7, 17], [-38, 3], [-60, 2.8], [-82, 2.8], [2, 52], [2, 74], [1.4, 96], [15, 0], [0, -20], [-25, 10], [38, 46]]) P.lamp(x, 1.1, z, 0.35, 0xffb25e, { spark: false }); // prettier-ignore

  // ---- lotus along the banks; little boats of banana leaf with a candle, as they are set on this water in the twelfth month ----
  const lily = [
    ...lotusRows(P, POOL, WATER, { seed: 3, every: 2.6, keep: (x, z) => (z < -95 ? 0.5 : x > 20 ? 0.45 : 0.05) }),
    ...lotusRows(P, [[48, 56], [108, 60], [108, 128], [30, 128], [26, 70]], WATER, { seed: 4, every: 2.6, keep: (x, z) => 0.4 * (sin(x / 9) * cos(z / 11) > 0.35) }), // prettier-ignore
    ...lotusRows(P, [[-100, -20], [-78, 44], [-58, 30], [-60, -60], [-92, -96]], WATER, { seed: 6, every: 2.6, keep: (x, z) => 0.55 * (sin(x / 7) * cos(z / 9) > 0.4) }), // prettier-ignore
  ];
  P.copies('lotus', { near: 24, far: 150 }, (g) => lotusPatch(g, 4), lily.filter((_, i) => i % 3)); // prettier-ignore
  P.copies('white lotus', { near: 24, far: 150 }, (g) => lotusPatch(g, 9, 0xf4e6ea), lily.filter((_, i) => !(i % 3))); // prettier-ignore
  const float = (i, t) => {
    const a = i * 2.4, R = 2 + 1.25 * (i % 11), k = t / 40 + i; // prettier-ignore
    return [
      -24 - 3 * (i % 5) + R * 0.6 * cos(a) + 0.5 * sin(k),
      WATER + 0.02,
      72 + R * sin(a) + 0.5 * cos(k * 0.8),
      (t * 2 + i * 70) % 360,
      1,
    ];
  };
  const boats = P.copies(
    'krathong',
    { near: 40, far: 200 },
    krathong,
    Array.from({ length: 34 }, (_, i) => float(i, 0)),
  );
  let turn = 0;
  P.tick((dt, eye, time) => {
    // they drift slowly: a few at each picture is enough
    if (hypot(eye.x + 28, eye.z - 72) > 130) return;
    for (let n = 0; n < 3; n++) boats.set((turn = (turn + 1) % 34), float(turn, time));
  });

  // ---- trees ----
  // prettier-ignore
  for (const [kind, x, z, h, wide] of [
    ['rain', -30, 32, 15, 6], ['rain', 34, -6, 17, 7], ['tamarind', 33, 34, 13], ['fig', 26, -24, 14], ['tamarind', -26, -20, 12], ['royal', -34, 50, 15], ['royal', 40, 53, 16], ['royal', 44, 47, 13], ['frangipani', -20, 46, 5], ['frangipani', 16, 47, 5],
    ['frangipani', 20.5, 14, 5], ['rain', 48, -60, 17, 7], ['rain', 50, -100, 18, 7], ['rain', -50, -112, 17, 7], ['tamarind', -50, -70, 14], ['rain', 10, -146, 18, 7], ['royal', -34, -148, 15], ['royal', 36, -146, 16], ['tamarind', 55, -30, 13],
    ['frangipani', -12, 103, 4.5], ['frangipani', 17, 103, 5], ['royal', 18.5, 74, 12], ['rain', -106, -24, 17, 7], ['rain', -104, 26, 18, 7], ['tamarind', -98, 38, 13], ['royal', -96, 16, 15], ['royal', -98, -10, 14],
  ]) P.tree(kind, x, z, h, wide ? { wide } : {});
  // ---- visitors ----
  P.crowd(0.5, 34, 4, 4, { y: HALL.h, turn: 180 });
  P.crowd(-26, 18, 3, 1.6, { turn: 180 });
  P.crowd(2, 94, 3, 2, { turn: 180 });
  P.crowd(-90, 0, 4, 3);
  P.walk([[-95, 2.9], [-86, 2.8], [-43, 2.8], [-36.5, 2.8], [-30.4, 49.9], [1.8, 50], [39.7, 48.4], [42.5, 18], [43.5, -18.8], [-40, -23.7], [-36.5, 2.8]], { width: 1.4, perMetre: 0.04 }); // prettier-ignore
  P.sound('birds', 34, 9, 0, { r: 90 });
  P.sound('water', -50, WATER, 30, { r: 60 });
  // ---- to look at ----
  P.point({ id: 'walking', name: 'The walking Buddha', local: 'พระพุทธรูปปางลีลา', x: -24.7, z: 18, r: 4, kind: 'shrine', about: { en: 'One heel lifted, one arm swinging, the other hand raised to bless: the sculptors of Sukhothai were the first to make the Buddha walk in the round.', th: 'ยกส้นพระบาทข้างหนึ่ง แกว่งพระกรข้างหนึ่ง อีกพระหัตถ์ยกขึ้นประทานพร ช่างสุโขทัยเป็นพวกแรกที่สร้างพระพุทธรูปลีลาแบบลอยตัว' } }); // prettier-ignore
  P.point({ id: 'bell', name: 'The bell chedi', local: 'เจดีย์ทรงลังกา', x: 0.5, z: 38, y: HALL.h, r: 5, kind: 'view', about: { en: 'A bell as it was built in Ceylon, whence the monks of Sukhothai had their teaching, behind the image and the columns of the viharn.', th: 'เจดีย์ทรงระฆังแบบลังกา ดินแดนที่คณะสงฆ์สุโขทัยรับคำสอนมา ตั้งอยู่หลังพระประธานและแนวเสาวิหาร' } }); // prettier-ignore
  P.point({ id: 'islet', name: 'The hall in the water', local: 'พระอุโบสถกลางน้ำ', x: 2, z: 75, r: 4, kind: 'view', about: { en: 'Monks are ordained within boundary stones, and the purest boundary is water: so this hall has an island to itself.', th: 'การอุปสมบททำกันภายในเขตใบเสมา และเขตที่บริสุทธิ์ที่สุดคือน้ำ พระอุโบสถหลังนี้จึงมีเกาะเป็นของตัวเอง' } }); // prettier-ignore
}
// an edge of laterite blocks between land and water. out: 1 where the water lies outside the ring, -1 where it lies within
const edge = (g, plan, out) => {
  g.ink('laterite', 0x84604c, { age: 0.8, glow: 0.8 });
  g.sweep(out > 0 ? [[0.45, -1.4], [0.24, -0.3], [0.24, -0.06], [0.2, 0.03], [0, 0.03]] : [[0.25, 0.03], [0, 0.03], [-0.04, -0.06], [-0.04, -0.3], [-0.25, -1.4]], plan.map(([x, z]) => [x, 0, z]), { closed: true, E: false }); // prettier-ignore
};
const stairs = (P, g, x, z, w, y, turn = 0) => P.steps(g, { x, z, turn, w, y, mat: 'brick', colour: 0x835f4d, cheekMat: 'brick', cheeks: 0.4, ink: { p: 0.1, q: 0.4, age: 0.75 } }); // prettier-ignore
const throne = (g, w, d, h) => (brick(g, 0.6, 0.25), g.courses(square(w, d), lotus(h, h * 0.13, { band: 2 }).map(([a, b, c]) => [a - h * 0.13, b, c ?? 1]))); // prettier-ignore
/** a krathong: a slice of banana stem in folded leaves, flowers, three sticks of incense and a candle; 24 cm across */
function krathong(g) {
  g.solid(false).ink('plain', 0x3f7a34).round([[0.1, -0.03], [0.13, 0.03], [0, 0.04]], 10); // prettier-ignore
  if (!g.fine) return g.ink('lamp', 0xffc060).ball(0, 0.12, 0, 0.03, 0.05, 0.03, 4);
  g.ring(12, (g) => g.tri([0.045, 0, 0.115], [0, 0.12, 0.15], [-0.045, 0, 0.115], { E: false }).tri([-0.045, 0, 0.115], [0, 0.12, 0.15], [0.045, 0, 0.115], { E: false })); // prettier-ignore
  g.ink('petal', 0xf0a030, { p: 1 }).ring(5, (g) => g.ball(0, 0.06, 0.07, 0.03, 0.025, 0.03, 5));
  g.ink('plain', 0xf6ecd0).round([[0.012, 0.04], [0.012, 0.14], [0, 0.145]], 5); // prettier-ignore
  return g.ink('lamp', 0xffc060).ball(0, 0.165, 0, 0.012, 0.024, 0.012, 5).solid(true);
}
