// The Erawan falls in the national park of the same name, Kanchanaburi. Places of the seven steps, the brook, the trail and its bridges after the open map;
// heights after Copernicus; names, the lime in the water and the legend after Wikipedia. The shapes of the single falls are worked out, not surveyed.
import { shed, stall } from '../kit/houses.js';
import { dice } from '../kit/ruins.js';
import { bench } from '../kit/parts.js';
import { place } from './place.js';
import { STEPS, out, outlet, shore } from './steps.js';
import { BRIDGES, BROOK, TRAIL } from './ways.js';
import { SHOAL, skin } from './water.js';
import { footbridge } from './bridge.js';
import { cascade } from './brook.js';
import {
  GREY,
  LIME,
  boulder,
  brook,
  creeper,
  falling,
  feeder,
  fern,
  ferny,
  hanging,
  pool,
  rock,
  stream,
  strikes,
} from './rock.js';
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
export function build(P) {
  // its water, the lime and the fish are drawn by a shader of their own: water.js
  const swarm = new Float32Array(SHOAL * 4);
  P.skin(skin(swarm));
  // the air before the higher falls is damp, and early in the day it glows a little against the sun
  for (const q of STEPS) if (q.drop > 3) P.damp(...spot(q, 0, outlet(q) * 0.55, 4), q.pool[0] * 1.3, 6, { k: 0.35 });
  // spray at the feet of the falls, and the damp in which the sun stands
  P.here((P) => {
    const spray = STEPS.flatMap((q) => { const c = cos((q.turn * PI) / 180), s = sin((q.turn * PI) / 180); return strikes(q).map(([x, z, k]) => [...spot(q, x, z, 0), k, s, c]); }), // prettier-ignore
      damp = STEPS.filter((q) => q.drop > 3).flatMap((q) => [-0.7, 0, 0.7].flatMap((x) => [0.35, 0.95].map((z) => [...spot(q, x * q.pool[0], outlet(q) * z, 0), 0.8]))); // prettier-ignore
    import('./mist.js').then((m) => P.state !== 'gone' && !P.rough && m.mist(P, spray, damp)).catch((e) => console.error('mist', e.message)); // prettier-ignore
  });
  // ---- the seven steps ----
  for (let level = 1; level <= 7; level++) {
    const own = STEPS.filter((q) => q.level === level),
      each = (f) => (g) => own.forEach((q) => g.at(q.at[0], q.y, q.at[1], q.turn, 1, (g) => f(g, q)));
    P.part('rock ' + level, { near: 170, close: 22 }, each(rock));
    P.part('water ' + level, { near: 170, close: 22, cast: false }, each((g, q) => { pool(g, q); falling(g, q); if (!g.fine) brook(g, q); feeder(g, q); })); // prettier-ignore
    for (const q of own) {
      const L = Array.from({ length: 12 }, (_, i) => out(q, ...shore(q, i / 12))), xs = L.map((p) => p[0]), zs = L.map((p) => p[1]); // prettier-ignore
      P.still(Math.min(...xs), Math.min(...zs), max(...xs), max(...zs), q.y);
    }
    const q = own.at(-1), [x, z] = out(q, 0, q.drop > 5 ? 2 : 1); // prettier-ignore
    P.sound('waterfall', x, q.y + 1, z, { r: 45 + q.drop * 2 });
  }
  // the brook between them over its bed of lime
  BROOK.forEach((line, i) => {
    const q = STEPS.find((q) => q.level === [2, 3, 4, 5, 6, 7, 0, 1][i]), // out of whose pool it comes; none: out of the mountain
      to = i < 7 && (i < 6 ? STEPS.findLast((q) => q.level === i + 1) : STEPS.at(-1)), // over whose lip it goes
      low = to ? to.y + to.drop + 0.21 : undefined, // a finger over the water of feeder(), so that the two do not flicker
      from = q ? [q.y - 0.012, [out(q, 0, outlet(q) - 1.4)]] : [undefined, undefined];
    P.part('brook ' + (i + 1), { near: 170, solid: false }, (g) => {
      if (g.fine) return cascade(P, g, line, ...from, low);
      g.ink('water', 0x4fa598);
      stream(P, g, line, 1.6, 0.16, 0.3);
    });
    P.part('banks ' + (i + 1), { near: 170 }, (g) => {
      if (g.fine) return cascade(P, g, line, ...from, low, true);
      // the bed begins a little below the water, so that no edge of it lies across the outlet
      const [[x, z], [u, v]] = line, k = 4 / hypot(u - x, v - z); // prettier-ignore
      g.ink('rock', LIME, { q: 0.35, age: 0.5 });
      stream(P, g, [[x + (u - x) * k, z + (v - z) * k], ...line.slice(1)], 2.4, 0.06, 0.9);
    });
  });
  // ---- the trail: trodden earth, steps of logs where it is steep, footbridges ----
  // a part each, so that only the stretch one walks on is drawn with every log
  TRAIL.forEach((line, i) =>
    P.part('trail ' + (i + 1), { near: P.small ? 150 : 260, solid: false }, (g) => {
      P.path(g, line, 1.7, { mat: 'mud', colour: 0x8a6e50, lift: 0.05, step: 1 });
      if (g.fine) logs(P, g, line);
    }),
  );
  P.part('bridges', { near: 160, close: 20 }, (g) => {
    for (const b of BRIDGES) footbridge(P, g, b);
  });
  // ---- where one arrives: the hut of the park with a map, and the last place to eat ----
  P.roof(-176, 197, 168 + 90, 6.4, 8.4, P.ground(-176, 197) + 3.1);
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
  // ---- carp in the clear pools: they circle slowly, the same for everyone. The water draws them, for they swim in it ----
  const homes = STEPS.filter((q) => q.level < 5);
  P.tick((dt, eye, time) => {
    let q = null, best = 60; // prettier-ignore
    for (const o of homes) {
      const [x, z] = out(o, 0, o.pool[2]), d = hypot(eye.x - x, eye.z - z, (eye.y - o.y) * 2); // prettier-ignore
      if (d < best) [q, best] = [o, d];
    }
    if (!q) return;
    const many = q.level === 2 ? SHOAL : 10;
    for (let i = 0; i < SHOAL; i++) {
      const w = (i & 1 ? 1 : -1) * (0.05 + 0.02 * (i % 4)), k = i * 2.4 + ((w * time) % (2 * PI)) + 0.5 * sin((time % 6283) * 0.11 + i), R = 0.3 + 0.42 * ((i * 0.618) % 1); // prettier-ignore
      const at = (k) => out(q, sin(k) * q.pool[0] * R, q.pool[2] + 1 + cos(k) * (q.pool[1] - 1.5) * R), [x, z] = at(k), [u, v] = at(k + 0.05 * Math.sign(w)); // prettier-ignore
      swarm.set(i < many ? [x, z, atan2(u - x, v - z), 0.12 + 0.3 * ((i * 0.37) % 1)] : [1e4, 1e4, 0, 0], i * 4);
    }
  });
  // ---- the forest at the water: figs, bamboo, and tall trees that shade the pools; the rest of it is the land's own ----
  STEPS.forEach((q, n) => {
    const r = dice(n + 31), KIND = ['fig', 'angsana', 'rain', 'fig', 'tamarind', 'angsana']; // prettier-ignore
    const W = q.w * 0.5 + 5, L = outlet(q); // prettier-ignore
    for (let i = 0; i < 8; i++) {
      const s = i & 1 ? 1 : -1, kind = KIND[(r() * 6) | 0], z = -9 + ((L + 13) * (i >> 1)) / 3 + r() * 3, [x, w] = out(q, s * (W + r() * 6), z); // prettier-ignore
      if (hypot(x - place.arrive.x, w - place.arrive.z) < 16) continue; // no bough before the first look
      if (near(x, w, TRAIL, 2.2) || STEPS.some((o) => o !== q && inside(o, x, w))) continue;
      P.tree(kind, x, w, (kind === 'bamboo' ? 10 : 15) + r() * (kind === 'bamboo' ? 4 : 9));
    }
  });
  // blocks of old rock along the banks, a part for each level: whoever stands at one does not need the others
  for (let level = 1; level <= 7; level++)
    P.part('stones ' + level, { near: 90, close: 18 }, (g) => {
      if (!g.fine) return;
      STEPS.forEach((q, n) => {
        if (q.level !== level) return;
        const r = dice(n + 7);
        for (let i = 0; i < 7; i++) {
          const s = i & 1 ? 1 : -1, z = 2 + r() * outlet(q), R = 0.35 + r() ** 2 * 1.1; // prettier-ignore
          const [x, y, w] = spot(q, s * (q.pool[0] * 1.18 + 1 + r() * 2.5), z, 0.3 + R * 0.2);
          g.at(x, y, w, 0, 1, (g) => boulder(g, 0, 0, 0, R, i + n * 3, i % 3 ? GREY : LIME));
        }
      });
    });
  P.part('seats of stone', { near: 60 }, (g) => {
    for (const level of [1, 2, 3, 4, 5, 7]) {
      const q = STEPS.find((q) => q.level === level);
      rests(q, SIDE[level - 1], level).forEach(([x, z, turn], i) => {
        g.ink('rock', i & 1 ? GREY : LIME, { q: 0.45, age: 0.6 });
        g.at(...spot(q, x, z, 0), q.turn + turn, 1, (g) => g.at(0, 0, -0.2, 0, 1, (g) => g.round([[0.5, -0.5], [0.52, 0.1], [0.48, REST - 0.08], [0.4, REST - 0.005], [0, REST]], 9, { sx: 1, sz: 0.62 }))); // prettier-ignore
      });
    }
  });
  const ferns = STEPS.flatMap((q, n) => ferny(q).map(([x, y, z, size], i) => [...spot(q, x, z, y), i * 77 + n, size, i % 3 ? 0x4c7a30 : 0x3d6a2c])); // prettier-ignore
  P.copies('fern', { near: 24, far: 130, cast: false }, fern, ferns);
  const hung = STEPS.flatMap((q, n) => hanging(q).map(([x, y, z, l], i) => [...spot(q, x, z, y), q.turn + ((i * 37 + n) % 40) - 20, [1.5, l, 1.5]])); // prettier-ignore
  P.copies('creeper', { near: 26, far: 150, cast: false }, creeper, hung);
  // ---- people: some bathe, some sit on the rim, some walk up ----
  for (const level of [1, 2, 3, 4, 5, 7]) {
    const q = STEPS.find((q) => q.level === level), s = SIDE[level - 1], [x, , z] = spot(q, s * (q.pool[0] + 2), outlet(q) - 3.5, 0); // prettier-ignore
    P.crowd(x, z, level < 4 ? 5 : 3, 1.7, { y: q.y + 0.35, turn: q.turn + 180 });
    P.seat(rests(q, s, level).map(([x, z, turn]) => [...spot(q, x, z, REST), q.turn + turn])); // prettier-ignore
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
// where bathers sit: on flat stones at the very edge, their feet in the water. REST: height of the stone over it -> [x, z, which way they look]
const REST = 0.36;
const rests = (q, s, level) => [0.17, 0.2, 0.24].slice(0, level < 5 ? 3 : 2).map((k) => { const at = (r) => shore(q, s > 0 ? k : 1 - k, r), [x, z] = at(1.015), [u, w] = at(0.8); return [x, z, (atan2(u - x, w - z) * 180) / PI]; }); // prettier-ignore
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
