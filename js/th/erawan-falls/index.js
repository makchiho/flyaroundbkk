// The Erawan falls in the national park of the same name, Kanchanaburi. Places of the seven steps, the brook, the trail and its bridges after the open map;
// heights after Copernicus; names, the lime in the water and the legend after Wikipedia. The shapes of the single falls are worked out, not surveyed.
import { M } from '../kit/mats.js';
import { shed, stall } from '../kit/houses.js';
import { dice } from '../kit/ruins.js';
import { bench } from '../kit/parts.js';
import { jetty } from '../kit/town.js';
import { place } from './place.js';
import { STEPS, out, outlet, shore } from './steps.js';
import { GREY, LIME, boulder, brook, falling, feeder, fern, ferny, pool, rock } from './rock.js';
export { place };
const { sin, cos, PI, hypot, atan2, max, round } = Math;
const NAMES = [
  ['Hlai Keun Lung', 'ไหลคืนรัง', { en: 'The first step, a few minutes from the last road. The lime in the water settles on everything that lies in it, on roots and fallen leaves, and so the brook builds its own dams.', th: 'ชั้นแรก เดินไม่กี่นาทีจากปลายถนน หินปูนในน้ำเกาะทุกสิ่งที่แช่อยู่ ทั้งรากไม้และใบไม้ร่วง ลำธารจึงสร้างทำนบของตัวเองขึ้นมา' }],
  ['Wang Matcha', 'วังมัจฉา', { en: 'The palace of the fish: soro brook carp, dark and as long as an arm, live in this pool behind the curtain and nibble at the feet of whoever sits still.', th: 'วังของปลา ปลาพลวงตัวสีเข้มยาวเท่าแขนอาศัยอยู่ในแอ่งหลังม่านน้ำ และมาตอดเท้าของผู้ที่นั่งนิ่ง ๆ' }],
  ['Pha Nam Tok', 'ผาน้ำตก', { en: 'Here the brook comes down over a cliff, in one broad fall with thin ones beside it.', th: 'ลำธารตกจากหน้าผาเป็นสายยาวสายใหญ่ มีสายเล็ก ๆ อยู่ข้าง ๆ' }],
  ['Ok Nang Phi Suea', 'อกนางผีเสื้อ', { en: 'The boulders are round and smooth from the lime, and a thin skin of water runs over them: people slide down into the pool.', th: 'ก้อนหินกลมเกลี้ยงด้วยคราบหินปูน มีน้ำไหลบาง ๆ อาบอยู่ ผู้คนลื่นไถลลงไปในแอ่งน้ำ' }],
  ['Buea Mai Long', 'เบื่อไม่ลง', { en: 'A stair of shallow pools. The name means as much as: one never tires of it.', th: 'แอ่งน้ำตื้น ๆ ซ้อนกันเป็นขั้นบันได สมชื่อว่ามาเท่าไรก็ไม่เบื่อ' }],
  ['Dong Phruek Sa', 'ดงพฤกษา', { en: 'The thicket: the forest closes over the water here.', th: 'ดงไม้ทึบ ป่าโอบล้อมเหนือสายน้ำตรงนี้' }],
  ['Phu Pha Erawan', 'ภูผาเอราวัณ', { en: 'The highest wall. In the rock people saw the three heads of Erawan, the white elephant that carries Indra, and named the falls after it.', th: 'ผาที่สูงที่สุด ผู้คนมองเห็นเศียรทั้งสามของช้างเอราวัณ พาหนะของพระอินทร์ ในหน้าผา จึงตั้งชื่อน้ำตกตามนั้น' }],
]; // prettier-ignore
// the brook on its way from the outlet of one level to the terrace over the next, and from the lowest on towards the river
// prettier-ignore
const WAY = [
  [[-122, 79.6], [-155, 92], [-188.4, 106.3], [-214.9, 130.3], [-231.4, 160]],
  [[-39.3, 37.5], [-56, 50]],
  [[20, -80], [14, -40]],
  [[72, -480], [56.1, -365.2], [40, -240], [31, -160]],
  [[47.7, -705.8], [70, -650]],
  [],
];
const first = (level) => STEPS.find((q) => q.level === level),
  last = (level) => STEPS.findLast((q) => q.level === level),
  source = (q) => [out(q, 0, outlet(q) + 5.5)],
  end = (q) => [out(q, 0, -19), out(q, 0, -13.5)];
const BROOK = WAY.map((way, i) => [...source(first(i + 2)), ...way, ...end(last(i + 1))]);
BROOK.push([...source(first(1)), [-274, 267], [-271, 304], [-286, 327], [-399, 362]]); // prettier-ignore
// prettier-ignore
const TRAIL = [
  [[-240, 202.5], [-223.8, 199.7], [-181.6, 185.1], [-155.9, 183.7], [-112.1, 193], [-100.6, 182.6], [-99.9, 164.6], [-107.6, 134.1], [-115.7, 122.5], [-106.4, 119.4], [-74, 97], [-60.4, 85.6], [-51, 71.5], [-46.6, 60.5], [-43.5, 46.8]],
  [[-47.3, 30.9], [-42.8, 12.9], [-32, 11], [-23, 9]],
  [[-42.8, 12.9], [-47.2, 2.5], [-58.5, 2.7], [-73.9, 5.9], [-96.6, -10.2], [-103.7, -19.8], [-107.9, -33.5], [-103.7, -48.3], [-95.8, -50], [-74.9, -39.3], [-65, -36.3], [-56.8, -28.3], [-27.8, -34.9], [-21.8, -46.4], [-22.5, -61.8], [-18.9, -77.7], [-6.3, -95], [-3.3, -109.5], [2, -128], [18.5, -167.9], [30.1, -185.6]],
  [[42.9, -192.8], [62.4, -201.5], [64, -217.4], [73, -235.6], [123.7, -279.4], [137.1, -293.7], [150.1, -327.8], [165.3, -359.8], [169.4, -375.7], [168.5, -392.4], [158.3, -409.8], [145.1, -424.5], [132.7, -456.2], [122.8, -468.7], [116, -501.2], [104, -524], [101, -545]],
  [[56, -549], [48.3, -576.4], [36, -604.7], [16.5, -635.1], [15, -659.3], [-1.1, -670.6], [-7.8, -691.9], [13.8, -735.5], [15.4, -746.1], [1.2, -787.6], [1.9, -803.3], [16.2, -811], [30.7, -823.4], [51, -806.5], [68, -802], [72, -791]],
  [[30.7, -823.4], [33.9, -838.2], [48.5, -851.8], [61.3, -843.5], [67.5, -860.5], [100, -858], [124, -843]],
  // short ways down to the water
  [[-240, 202.5], [-246, 219], [-256, 227]],
  [[-86, 105.5], [-97, 95], [-103, 84]],
  [[-3.3, -109.5], [6, -106.5]],
];
// where the trail crosses the water: both ends
const BRIDGES = [[[-43.5, 46.8], [-47.3, 30.9]], [[30.1, -185.6], [42.9, -192.8]], [[101, -545], [56, -549]]]; // prettier-ignore
export function build(P) {
  // Falling water and foam, drawn in the ink 'marble': skeins that run down, thinner towards the sides. p: how much water; q = 1: foam that lies on a pool
  P.skin({
    glsl: `
float skein(vec2 p, float lod) { vec4 a = textureLod(tNoise, p * .11, lod), b = textureLod(tNoise, p * vec2(.31, .27) + .37, lod); return a.r * .45 + b.g * .35 + b.a * .2; }`,
    main: `
  if (id == ${M.marble}) {
    float lod = clamp(log2(px * 60.), 0., 6.), t = uTime, a;
    if (vX.y < .5) {
      a = skein(vec2(vW.x * 2.3 + .25 * sin(vW.y * .8 + seed * 9.), vW.y * .34 + t * 1.15), lod) * .6 + skein(vec2(vW.x * .8 + seed * 5., vW.y * .16 + t * .62), lod) * .4;
    } else {
      vec2 w = vL.xz;
      a = skein(w * 1.3 + vec2(sin(t * .5 + w.y), cos(t * .4 + w.x)) * .10, lod) * .5 + skein(w * 3.1 - t * vec2(.11, .07), lod) * .5;
    }
    float room = smoothstep(.28, .72, a), open = vX.x - room;
    if (open < mix(0., (ign() - .5) * .3, smoothstep(.01, .06, px))) discard;
    float thick = smoothstep(0., .45, open);
    alb = mix(vec3(.42, .62, .60), vec3(.90, .95, .94), thick);
    ro = .38;
    slope = (vec2(a) - .5) * .5;
    ao = 1.;
  }`,
  });
  // ---- the seven steps ----
  for (let level = 1; level <= 7; level++) {
    const own = STEPS.filter((q) => q.level === level),
      each = (f) => (g) => own.forEach((q) => g.at(q.at[0], q.y, q.at[1], q.turn, 1, (g) => f(g, q)));
    P.part('rock ' + level, { near: 170, close: 22 }, each(rock));
    P.part('water ' + level, { near: 170, close: 22 }, each((g, q) => { pool(g, q); falling(g, q); brook(g, q); feeder(g, q); })); // prettier-ignore
    for (const q of own) {
      const L = Array.from({ length: 12 }, (_, i) => out(q, ...shore(q, i / 12))), xs = L.map((p) => p[0]), zs = L.map((p) => p[1]); // prettier-ignore
      P.still(Math.min(...xs), Math.min(...zs), max(...xs), max(...zs), q.y);
    }
    const q = own.at(-1), [x, z] = out(q, 0, q.drop > 5 ? 2 : 1); // prettier-ignore
    P.sound('water', x, q.y + 1, z, { r: 45 + q.drop * 2 });
  }
  // the brook between them over its bed of lime
  P.part('brook', { near: 400, solid: false }, (g) => {
    for (const line of BROOK) {
      // the bed begins a little below the water, so that no edge of it lies across the outlet
      const [[x, z], [u, v]] = line, k = 4 / hypot(u - x, v - z); // prettier-ignore
      P.path(g, [[x + (u - x) * k, z + (v - z) * k], ...line.slice(1)], 5.2, { mat: 'rock', colour: LIME, ink: { q: 0.35, age: 0.5 }, lift: 0.12, step: 2, smooth: 4 }); // prettier-ignore
      P.path(g, line, 3.2, { mat: 'water', colour: 0x4fa598, lift: 0.22, step: 2, smooth: 4 });
    }
  });
  // ---- the trail: trodden earth, steps of logs where it is steep, footbridges ----
  P.part('trail', { near: 260, solid: false }, (g) => {
    for (const line of TRAIL) {
      P.path(g, line, 1.7, { mat: 'mud', colour: 0x8a6e50, lift: 0.09, step: 2.5, smooth: 3 });
      if (g.fine) logs(P, g, line);
    }
  });
  P.part('bridges', { near: 160, close: 20 }, (g) => {
    for (const [a, b] of BRIDGES) jetty(g, [a, b], max(P.ground(...a), P.ground(...b)) + 0.35, 1.7, { down: 2.6, rail: 1, every: 2.4, colour: 0x7a6248, age: 0.75 }); // prettier-ignore
  });
  // ---- where one arrives: the hut of the park with a map, and the last place to eat ----
  P.part('hut', { near: 120, close: 18 }, (g) => {
    const [x, z] = [-176, 197], y = P.ground(x, z); // prettier-ignore
    g.at(x, y, z, 168, 1, (g) => {
      g.ink('concrete', 0xa8a294, { age: 0.5 }).box(0, -0.6, 0, 9, 0.85, 7);
      g.at(0, 0.25, 0, 90, 1, (g) => shed(g, 6.4, 8.4, { h: 2.9, colour: 0x4c5a3c, posts: 2.8 }));
      g.ink('teak', 0x7a5a3a, { age: 0.5 }).box(0, 0.25, -2.4, 7, 2.4, 0.12).box(0, 0.25, -0.9, 3.4, 1, 0.5);
      P.sign(g.move(0, 1.55, -2.3), ['น้ำตกเอราวัณ', 'ERAWAN FALLS  1 - 7'], 3.4, 0.9, { back: 0x4a3420, ink: 0xf0dca8 });
    });
    for (const [x, z, a] of [[-150, 176, 10], [-158, 176, 0], [-120, 186, -20]]) g.at(x, P.ground(x, z), z, a, 1, (g) => bench(g, 1.8, 'teak', 0x7a5a3a)); // prettier-ignore
    [[-166, 178, 10, 'fruit', 0x3a6a3a], [-141, 179, -8, 'food', 0xb8542a]].forEach(([x, z, a, goods, colour], i) => g.at(x, P.ground(x, z), z, a, 1, (g) => stall(g, 2.2, { goods, colour, seed: i, cover: 'awning' }))); // prettier-ignore
  });
  for (const [x, z] of [[-176, 199], [-153, 178]]) P.lamp(x, P.ground(x, z) + 2.6, z, 0.5, 0xffe0b0); // prettier-ignore
  // a board of wood at each step says which it is
  P.part('boards', { near: 90 }, (g) => {
    for (let level = 1; level <= 7; level++) {
      const q = STEPS.find((q) => q.level === level), s = SIDE[level - 1]; // prettier-ignore
      g.at(...spot(q, s * (q.pool[0] + 2.4), outlet(q) - 1, 0.35), q.turn + s * 20, 1, (g) => {
        g.ink('bark', 0x6a5440, { age: 0.6 }).both((g) => g.box(0.75, -0.5, 0, 0.13, 2.1, 0.13));
        g.ink('teak', 0x6a4a2c, { age: 0.5, q: 1 }).box(0, 0.75, 0, 1.9, 0.85, 0.07);
        P.sign(g.move(0, 0.78, 0.045), [`ชั้นที่ ${level}  ${NAMES[level - 1][1]}`, `LEVEL ${level}`], 1.75, 0.76, { back: 0x5a3c22, ink: 0xf4e2b0 }); // prettier-ignore
      });
    }
  });
  // ---- carp in the clear pools: they circle slowly, the same for everyone ----
  const shoals = STEPS.filter((q) => [1, 2, 3, 4].includes(q.level)).flatMap((q, s) => Array.from({ length: q.level === 2 ? 16 : 7 }, (_, i) => ({ q, s, i }))); // prettier-ignore
  const swim = ({ q, s, i }, t) => {
    const a = i * 2.4 + s, w = (i & 1 ? 1 : -1) * (0.05 + 0.02 * (i % 4)), k = a + w * t + 0.5 * sin(t * 0.11 + i), R = 0.35 + 0.42 * ((i * 0.618) % 1); // prettier-ignore
    const at = (k) => out(q, sin(k) * q.pool[0] * R, q.pool[2] + 1 + cos(k) * (q.pool[1] - 1.5) * R);
    const [x, z] = at(k), [u, v] = at(k + 0.05 * Math.sign(w)); // prettier-ignore
    return [x, q.y + 0.006, z, (atan2(u - x, v - z) * 180) / PI + 9 * sin(t * 3 + i * 2), 0.8 + 0.5 * ((i * 0.37) % 1)];
  };
  const fish = P.copies('carp', { near: 22, far: 70 }, carp, shoals.map((f) => swim(f, 0))); // prettier-ignore
  let turn = 0;
  P.tick((dt, eye, time) => {
    // only those of the pool one stands at are moved
    for (let n = 0; n < shoals.length; n++) {
      const f = shoals[(turn = (turn + 1) % shoals.length)];
      if (hypot(eye.x - f.q.at[0], eye.z - f.q.at[1]) < 45) fish.set(turn, swim(f, time));
    }
  });
  // ---- the forest at the water: figs, bamboo, and tall trees that shade the pools; the rest of it is the land's own ----
  STEPS.forEach((q, n) => {
    const r = dice(n + 31), KIND = ['fig', 'bamboo', 'angsana', 'bamboo', 'rain', 'tamarind']; // prettier-ignore
    const W = q.w * 0.5 + 5, L = outlet(q); // prettier-ignore
    for (let i = 0; i < 8; i++) {
      const s = i & 1 ? 1 : -1, kind = KIND[(r() * 6) | 0], z = -9 + ((L + 13) * (i >> 1)) / 3 + r() * 3, [x, w] = out(q, s * (W + r() * 6), z); // prettier-ignore
      if (near(x, w, TRAIL, 2.2) || STEPS.some((o) => o !== q && inside(o, x, w))) continue;
      P.tree(kind, x, w, (kind === 'bamboo' ? 10 : 15) + r() * (kind === 'bamboo' ? 4 : 9));
    }
  });
  P.part('stones', { near: 90 }, (g) => {
    // blocks of old rock along the banks
    if (!g.fine) return;
    STEPS.forEach((q, n) => {
      const r = dice(n + 7);
      for (let i = 0; i < 7; i++) {
        const s = i & 1 ? 1 : -1, z = 2 + r() * outlet(q), R = 0.35 + r() ** 2 * 1.1; // prettier-ignore
        const [x, y, w] = spot(q, s * (q.pool[0] * 1.18 + 1 + r() * 2.5), z, 0.3 + R * 0.2);
        g.at(x, y, w, 0, 1, (g) => boulder(g, 0, 0, 0, R, i + n * 3, i % 3 ? GREY : LIME));
      }
    });
  });
  const ferns = STEPS.flatMap((q, n) => ferny(q).map(([x, y, z, size], i) => [...spot(q, x, z, y), i * 77 + n, size, i % 3 ? 0x4c7a30 : 0x3d6a2c])); // prettier-ignore
  P.copies('fern', { near: 24, far: 130 }, fern, ferns);
  // ---- people: some bathe, some sit on the rim, some walk up ----
  for (const level of [1, 2, 3, 4, 5, 7]) {
    const q = STEPS.find((q) => q.level === level), s = SIDE[level - 1], [x, , z] = spot(q, s * (q.pool[0] + 2), outlet(q) - 3.5, 0); // prettier-ignore
    P.crowd(x, z, level < 4 ? 5 : 3, 1.7, { y: q.y + 0.35, turn: q.turn + 180 });
    P.seat([0.17, 0.2, 0.24].slice(0, level < 5 ? 3 : 2).map((k) => { const [x, z] = shore(q, s > 0 ? k : 1 - k, 1.09); return [...spot(q, x, z, 0.3), q.turn + (s > 0 ? -90 : 90)]; })); // prettier-ignore
  }
  for (const line of TRAIL.slice(0, 5)) P.walk(line, { width: 1.1, perMetre: 0.025 });
  P.crowd(-172, 190, 5, 3);
  P.crowd(-146, 181, 3, 2);
  for (const [x, z, y] of [[-150, 100, 0], [-40, -20, 12], [30, -210, 25], [90, -480, 60], [40, -800, 110]]) P.sound('birds', x, y + 8, z, { r: 110 }); // prettier-ignore
  // ---- to find ----
  NAMES.forEach(([name, local, about], i) => {
    const q = STEPS.find((q) => q.level === i + 1), [x, y, z] = spot(q, SIDE[i] * (q.pool[0] + 2), outlet(q) - 3, 0.35); // prettier-ignore
    P.point({ id: 'level-' + (i + 1), name: `${i + 1}  ${name}`, local, x, y, z, r: 6, kind: 'view', about });
  });
}
// on which bank the trail comes to each step: 1 right, -1 left when one looks downstream from the fall
const SIDE = [1, 1, -1, -1, -1, -1, -1];
const spot = (q, x, z, y) => {
  const [X, Z] = out(q, x, z);
  return [X, q.y + y, Z];
};
// logs across the trail where it is steep
function logs(P, g, line) {
  g.ink('bark', 0x6a5440, { age: 0.7 });
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], l = hypot(b[0] - a[0], b[1] - a[1]), rise = Math.abs(P.ground(...a) - P.ground(...b)); // prettier-ignore
    if (rise / l < 0.12) continue;
    const n = round(l / 1.1), turn = (atan2(b[0] - a[0], b[1] - a[1]) * 180) / PI; // prettier-ignore
    for (let k = 0; k < n; k++) {
      const x = a[0] + ((b[0] - a[0]) * (k + 0.5)) / n, z = a[1] + ((b[1] - a[1]) * (k + 0.5)) / n; // prettier-ignore
      g.at(x, P.ground(x, z), z, turn, 1, (g) => (g.close ? g.tube([[-0.85, 0.08, 0, 0.1], [0.85, 0.1, 0, 0.09]], 6) : g.box(0, -0.05, 0, 1.7, 0.2, 0.17))); // prettier-ignore
    }
  }
}
// is a point within d metres of one of the lines?
const near = (x, z, lines, d) =>
  lines.some((L) =>
    L.some((b, i) => {
      if (!i) return false;
      const a = L[i - 1], u = b[0] - a[0], v = b[1] - a[1], t = max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v))); // prettier-ignore
      return hypot(x - a[0] - u * t, z - a[1] - v * t) < d;
    }),
  );
// does a point lie in the pool or the fall of a step?
const inside = (q, x, z) => {
  const c = cos((q.turn * PI) / 180), s = sin((q.turn * PI) / 180), u = x - q.at[0], v = z - q.at[1], X = u * c - v * s, Z = u * s + v * c; // prettier-ignore
  return Math.abs(X) < q.w * 0.5 + 3 && Z > -6 && Z < outlet(q) + 2;
};
/** a carp seen from above, half a metre long: only its back shows, so it lies on the water like a shadow */
function carp(g) {
  g.solid(false).ink('plain', 0x2c3a30);
  const L = [[0, 0.27], [0.045, 0.2], [0.06, 0.08], [0.042, -0.08], [0.014, -0.2], [0.05, -0.29], [0, -0.25], [-0.05, -0.29], [-0.014, -0.2], [-0.042, -0.08], [-0.06, 0.08], [-0.045, 0.2]]; // prettier-ignore
  g.flat(L, 0, { E: false });
  if (g.fine) for (const s of [1, -1]) g.tri([s * 0.05, 0, 0.1], [s * 0.11, 0, 0.03], [s * 0.05, 0, 0.05], { E: false });
}
