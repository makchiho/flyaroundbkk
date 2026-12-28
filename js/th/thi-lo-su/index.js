// Thi Lo Su in the wildlife sanctuary of Umphang, Tak: the largest waterfall of Thailand, deep in the forest. The three groups, the forest of bamboo on the
// way and the meaning of the name after Wikipedia; the shelter and the place of the view after the open map; heights after Copernicus.
import { shed } from '../kit/houses.js';
import { dice } from '../kit/ruins.js';
import { bench } from '../kit/parts.js';
import { SHOAL, skin } from '../erawan-falls/water.js';
import { cascade } from '../erawan-falls/brook.js';
import { GREY, LIME, boulder, brook, creeper, falling, feeder, fern, ferny, hanging, pool, rock, stream, strikes } from '../erawan-falls/rock.js'; // prettier-ignore
import { place } from './place.js';
import { BROOK, DECK, STEPS, TRAIL, out, outlet, shore, step } from './steps.js';
import { bush, green, highBush } from './green.js';
export { place };
const { sin, cos, PI, hypot, atan2, max, min, round } = Math;
const spot = (q, x, z, y) => { const [X, Z] = out(q, x, z); return [X, q.y + y, Z]; }; // prettier-ignore
export function build(P) {
  // the water is Erawan's (js/th/erawan-falls/water.js), with a season
  const swarm = new Float32Array(SHOAL * 4), fall = [0.8, 1, 1]; // prettier-ignore
  P.skin(skin(swarm, fall));
  P.here((P) => {
    // (only where water falls all the year round)
    const spray = STEPS.flatMap((q) => { const c = cos((q.turn * PI) / 180), s = sin((q.turn * PI) / 180); return strikes({ ...q, veils: q.veils.filter((_, i) => q.seeds[i] < 0.5) }).filter((_, i) => i % (P.small ? 6 : 3) === 1).map(([x, z, k]) => [...spot(q, x, z + 1, 0), min(1, k * (0.55 + q.drop / 60)), s, c]); }); // prettier-ignore
    const go = (from) =>
      from.then((f) => P.state !== 'gone' && !P.rough && f).catch((e) => console.error('thi-lo-su', e.message));
    go(import('../erawan-falls/mist.js')).then((m) => m && m.mist(P, spray, [], 5, 380));
    go(import('./rainbow.js')).then((m) => m && m.rainbow(P, BOW, -13, fall));
    import('./season.js').then((m) => (P.season = m)).catch(() => 0);
  });
  // ---- soro brook carp circle in the terrace, the same for everyone ----
  const home = step('terrace');
  P.tick((dt, eye, time) => {
    P.season?.follow(place, fall);
    if (hypot(eye.x - home.at[0], eye.z - home.at[1] - 14) > 70) return;
    for (let i = 0; i < SHOAL; i++) {
      const w = (i & 1 ? 1 : -1) * (0.05 + 0.02 * (i % 4)), k = i * 2.4 + ((w * time) % (2 * PI)), R = 0.3 + 0.42 * ((i * 0.618) % 1); // prettier-ignore
      const at = (k) => out(home, sin(k) * 20 * R + 9, home.pool[2] + 3 + cos(k) * 9 * R), [x, z] = at(k), [u, v] = at(k + 0.05 * Math.sign(w)); // prettier-ignore
      swarm.set([x, z, atan2(u - x, v - z), 0.12 + 0.3 * ((i * 0.37) % 1)], i * 4);
    }
  });
  // ---- the steps, a part each ----
  for (const q of STEPS) {
    const on = (f) => (g) => g.at(q.at[0], q.y, q.at[1], q.turn, 1, (g) => f(g, q)), near = P.small ? 130 : 230; // prettier-ignore
    P.part('rock ' + q.id, { near, close: 26 }, on(rock));
    P.part('water ' + q.id, { near, close: 26, cast: false }, on((g, q) => { pool(g, q); falling(g, q); if (!g.fine) brook(g, q); feeder(g, q); })); // prettier-ignore
    const L = Array.from({ length: 12 }, (_, i) => out(q, ...shore(q, i / 12))), xs = L.map((p) => p[0]), zs = L.map((p) => p[1]); // prettier-ignore
    P.still(min(...xs), min(...zs), max(...xs), max(...zs), q.y);
  }
  for (const [id, r] of [['middle-2', 260], ['left-3', 200], ['left-1', 120], ['right-2', 150], ['terrace', 60]]) { const q = step(id), [x, z] = out(q, 0, 3); P.sound('waterfall', x, q.y + 2, z, { r }); } // prettier-ignore
  BROOK.forEach(([line, from, to], i) => {
    const a = step(from), b = to && step(to), top = [a.y - 0.012, [out(a, 0, outlet(a) - 1.4)]], low = b ? b.y + b.drop + 0.02 : undefined; // prettier-ignore
    P.part('brook ' + i, { near: 120, solid: false }, (g) => { if (g.fine) return cascade(P, g, line, ...top, low); g.ink('water', 0x4fa598); stream(P, g, line, 1.8, 0.16, 0.3); }); // prettier-ignore
    P.part('banks ' + i, { near: 120 }, (g) => { if (g.fine) return cascade(P, g, line, ...top, low, true); }); // prettier-ignore
  });
  // ---- what grows on the wall and round the pools ----
  const few = P.small ? 2 : 1;
  const all = (f) => STEPS.flatMap((q, n) => f(q, n).filter((_, i) => i % few === 0).map((r, i) => [q, n, r, i])); // prettier-ignore
  const wild = all((q, n) => green(q, n * 13)), hung = ([q, n, [x, y, z, s], i]) => [...spot(q, x, z, y), q.turn + ((i * 47 + n) % 50) - 25, [s * 2.1, s * 1.5, s * 1.5]], high = ([q, , [x, y, z]]) => { const [a, , b] = spot(q, x, z, y); return P.small && min(...TRAIL.map((L) => way(L, a, b))) > 45; }; // prettier-ignore
  P.copies('bush', { near: 34, close: 9, far: 700, cast: false }, bush, wild.filter((r) => !high(r)).map(hung)); // prettier-ignore
  if (P.small) P.copies('bush on high', { near: 20, close: 9, far: 700, cast: false }, highBush, wild.filter(high).map(hung)); // prettier-ignore
  const taken = (x, z, d) => TRAIL.some((L) => way(L, x, z) < d) || BROOK.some(([L]) => way(L, x, z) < d + 1.5) || hypot(x - DECK.x, z - DECK.z) < 11 || STEPS.some((q) => inside(q, x, z)); // prettier-ignore
  // undergrowth on the banks before the falls, where the forest stands open
  const banks = [], rnd = dice(5), BANK = [[20, 34, 74, 66], [76, 54, 146, 78], [-52, 40, -36, 100], [44, -10, 68, 26], [8, 98, 40, 112]]; // prettier-ignore
  for (const [x0, z0, x1, z1] of BANK) for (let i = ((x1 - x0) * (z1 - z0)) / (15 * few); i > 0; i--) { const x = x0 + (x1 - x0) * rnd(), z = z0 + (z1 - z0) * rnd(), s = 0.8 + 1.5 * rnd() ** 2; if (!taken(x, z, 1.6 + s * 0.5)) banks.push([x, P.ground(x, z) + s * 0.25, z, rnd() * 360, [s * 1.3, s, s * 1.2]]); } // prettier-ignore
  // the near shore of the lagoon: blocks at the water's edge with green between them
  RIM.forEach(([x, z, R], i) =>
    banks.push([x + 1.1, P.ground(x + 1.1, z + 1) - 0.1, z + 1, i * 67, [R * 1.5, R * 1.1, R * 1.4]]),
  );
  P.copies('undergrowth', { near: 26, close: 9, far: 260, cast: false }, bush, banks);
  P.copies('fern', { near: 22, far: 110, cast: false }, fern, all(ferny).map(([q, n, [x, y, z, s], i]) => [...spot(q, x, z, y), i * 77 + n, s * 1.3, i % 3 ? 0x4c7a30 : 0x3d6a2c])); // prettier-ignore
  P.copies('creeper', { near: 22, far: 190, cast: false }, creeper, all(hanging).filter((_, i) => i % 2 === 0).map(([q, n, [x, y, z, l], i]) => [...spot(q, x, z, y), q.turn + ((i * 37 + n) % 40) - 20, [2.6, l * 2.2, 2]])); // prettier-ignore
  STEPS.forEach((q, n) => {
    if (!q.group) return;
    const r = dice(n + 31), W = q.w * 0.8, KIND = ['jungle1', 'fig', 'jungle2', 'yang', 'jungle1', 'bamboo']; // prettier-ignore
    // at both ends of a step, and in a row on the hill over the uppermost
    for (let i = 0; i < 10; i++) {
      const s = i & 1 ? 1 : -1, [x, z] = out(q, s * (W + 1 + r() * 9), -12 + 22 * r()), kind = KIND[(r() * 6) | 0], h = 9 + r() * 10; // prettier-ignore
      if (!taken(x, z, 2.5)) P.tree(kind, x, z, h);
    }
    if (q.fed === 'stream' && /left-5|middle-2|right-2/.test(q.id)) for (let i = 0; i < 26; i++) { const [x, z] = out(q, (i / 25 - 0.5) * 2 * W + r() * 4, -13.5 - r() * 14); P.tree(KIND[(r() * 5) | 0], x, z, 13 + r() * 12); } // prettier-ignore
  });
  for (const [k, x, z, h] of [['jungle1', 52, 2, 13], ['fig', 62, -8, 12], ['jungle2', 66, 8, 15], ['bamboo', 58, 14, 10], ['yang', 72, -4, 18]]) P.tree(k, x, z, h); // prettier-ignore
  // the bamboo of the way
  { const r = dice(77); for (const L of TRAIL) for (let i = 2; i + 3 < L.length; i++) for (let k = 0; k < 5; k++) { const t = r(), s = r() < 0.5 ? -1 : 1, [a, b] = [L[i], L[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), d = 4 + r() * 7, x = a[0] + (b[0] - a[0]) * t + (s * d * (b[1] - a[1])) / l, z = a[1] + (b[1] - a[1]) * t - (s * d * (b[0] - a[0])) / l; if (z > 120 && !taken(x, z, 3)) P.tree('bamboo', x, z, 9 + r() * 5); } } // prettier-ignore
  // blocks that came down
  P.part('stones', { near: 110, close: P.small ? 0 : 20 }, (g) => {
    if (!g.fine) return;
    RIM.forEach(([x, z, R], i) => g.at(x, 0.12, z, i * 71, 1, (g) => boulder(g, 0, 0, 0, R, i + 40, i % 3 ? LIME : GREY)));
    STEPS.forEach((q, n) => {
      if (q.y > 25) return;
      const r = dice(n + 7);
      for (let i = 0; i < 9 / few; i++) {
        const s = i & 1 ? 1 : -1, z = 2 + r() * outlet(q), R = 0.5 + r() ** 2 * 1.9, p = spot(q, s * (q.pool[0] * 1.12 + 1 + r() * 3), z, 0.2 + R * 0.2); // prettier-ignore
        if (hypot(p[0] - DECK.x, p[2] - DECK.z) > 7)
          g.at(...p, 0, 1, (g) => boulder(g, 0, 0, 0, R, i + n * 3, i % 3 ? GREY : LIME));
      }
    });
  });
  // ---- the way: trodden earth, logs where it is steep, a handrail of poles on the side of the water ----
  P.part('trail', { near: 200, solid: false }, (g) => {
    for (const L of TRAIL) {
      P.path(g, L.map(([x, z]) => [x, z]), 1.8, { mat: 'mud', colour: 0x7a5c42, lift: 0.05, step: 1 }); // prettier-ignore
      if (g.fine) logs(P, g, L);
    }
  });
  P.part('handrail', { near: P.small ? 60 : 90, close: P.small ? 0 : 14 }, (g) => {
    if (!g.fine) return;
    rail(P, g, TRAIL[0].slice(3), 1.25);
    rail(P, g, TRAIL[1].slice(1, 4), 1.25);
  });
  // ---- the platform before the falls ----
  P.part('platform', { near: 120, close: 18, solid: true }, (g) =>
    g.at(DECK.x, DECK.y, DECK.z, DECK.turn, 1, (g) => platform(g, P)),
  );
  // ---- the shelter on the way ----
  P.roof(-262, 440, 40, 4.4, 5.4, P.ground(-262, 440) + 2.7);
  P.part('shelter', { near: 110, close: 16 }, (g) => {
    g.at(-262, P.ground(-262, 440), 440, 40, 1, (g) => {
      shed(g, 4.4, 5.4, { h: 2.5, colour: 0x4c5a3c, posts: 2.7 });
      g.at(0, 0, -1.6, 0, 1, (g) => bench(g, 2.4, 'teak', 0x7a5a3a));
    });
    board(P, g, -254, 431.5, -30, ['น้ำตกทีลอซู', 'THI LO SU'], 2.2);
  });
  P.part('boards', { near: 80 }, (g) => {
    board(P, g, -153, 374.4, -20, ['ป่าไผ่', 'BAMBOO FOREST'], 1.5);
    board(P, g, 6.6, 206, 70, ['ระวังลื่น', 'SLIPPERY WHEN WET'], 1.5);
    board(P, g, 48.6, 88.4, 30, ['จุดชมวิว ทีลอซู', 'VIEW OF THI LO SU'], 1.7);
  });
  // ---- people ----
  P.crowd(...under(DECK, 1.6, 0.2), 5, 1.4, { y: DECK.y, turn: 180 + DECK.turn, snap: { share: 0.4 } });
  P.crowd(-259, 437, 4, 2);
  P.walk(TRAIL[0].map(([x, z]) => [x, z]), { width: 0.9, perMetre: 0.03 }); // prettier-ignore
  P.crowd(24.6, 74, 3, 0.9, { turn: 240 });
  for (const [x, z, y] of [[-200, 390, 8], [-20, 260, 0], [70, 120, 14], [-120, 60, 40]]) P.sound('birds', x, y, z, { r: 90 }); // prettier-ignore
  // ---- to find ----
  P.point({ id: 'view', name: 'Before the wall', local: 'หน้าผาน้ำตก', x: DECK.x, z: DECK.z, y: DECK.y, r: 6, kind: 'view', about: { en: 'The wall looks east. Come in the morning: with the sun at your back a rainbow stands in the spray.', th: 'หน้าผาหันไปทางทิศตะวันออก มาตอนเช้า เมื่อดวงอาทิตย์อยู่ข้างหลัง จะเห็นรุ้งในละอองน้ำ' } }); // prettier-ignore
  P.point({ id: 'water', name: 'The terrace', local: 'แอ่งน้ำ', x: 24, z: 74, y: -6.5, r: 5, kind: 'view', about: { en: 'The brook comes from the upper valley through a gap in the ridge. In Karen the name of the falls means black waterfall.', th: 'ลำห้วยไหลจากหุบเขาด้านบนผ่านช่องเขา ชื่อทีลอซูในภาษากะเหรี่ยงแปลว่าน้ำตกดำ' } }); // prettier-ignore
  P.point({ id: 'forest', name: 'The forest of bamboo', local: 'ป่าไผ่', x: -152, z: 378, r: 7, kind: 'view', about: { en: 'The last part of the way from the station of the rangers, one and a half kilometres through bamboo.', th: 'ช่วงท้ายของทางเดิน 1.5 กิโลเมตรจากที่ทำการเขตฯ ผ่านป่าไผ่' } }); // prettier-ignore
}
// blocks along the near shore of the lagoon: x, z, how large
const RIM = [[17.5, 40.6, 0.8], [20.4, 39.2, 1.2], [23.2, 38.6, 0.7], [26, 37.4, 1.1], [28.9, 35.8, 1.5], [31.2, 36.6, 1], [33.4, 34.4, 1.3], [35.2, 31.4, 0.9], [36, 28.2, 1.4], [35.6, 24.6, 0.8]]; // prettier-ignore
// where spray stands before the wall, for the bow: x, z, how high, how much
const BOW = [[-118, 16, 30, 0], [-92, 24, 44, 0.8], [-62, 34, 50, 1], [-24, 36, 56, 1], [14, 34, 60, 1], [44, 40, 52, 0.95], [72, 58, 46, 0.9], [100, 64, 40, 0.8], [132, 56, 34, 0]]; // prettier-ignore
const under = ({ x, z, turn }, a, b) => { const s = sin((turn * PI) / 180), c = cos((turn * PI) / 180); return [x + a * c + b * s, z - a * s + b * c]; }; // prettier-ignore
// metres from a point to a line
const way = (L, x, z) => min(...L.slice(1).map((b, i) => { const a = L[i], u = b[0] - a[0], v = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v))); return hypot(x - a[0] - u * t, z - a[1] - v * t); })); // prettier-ignore
const inside = (q, x, z) => { const c = cos((q.turn * PI) / 180), s = sin((q.turn * PI) / 180), u = x - q.at[0], v = z - q.at[1], X = u * c - v * s, Z = u * s + v * c; return Math.abs(X) < q.w * 0.62 + 2 && Z > -13 && Z < outlet(q) + 2; }; // prettier-ignore
function board(P, g, x, z, turn, words, w) {
  g.at(x, P.ground(x, z), z, turn, 1, (g) => {
    g.ink('bark', 0x6a5440, { age: 0.6 }).both((g) => g.box(w * 0.38, -0.5, 0, 0.12, 2, 0.12));
    g.ink('teak', 0x6a4a2c, { age: 0.5, q: 1 }).box(0, 0.85, 0, w + 0.15, w * 0.42 + 0.1, 0.07);
    P.sign(g.move(0, 0.9 + 0.0, 0.045), words, w, w * 0.42, { back: 0x5a3c22, ink: 0xf4e2b0 }); // prettier-ignore
  });
}
// a floor of boards on posts, a rail on three sides, open to the way
function platform(g, P) {
  const { w, d } = DECK, n = g.close ? round(w / 0.17) : 1; // prettier-ignore
  g.ink('teak', 0x7a6248, { age: 0.75, q: 1 });
  for (let i = 0; i < n; i++) g.box(((i + 0.5) / n - 0.5) * w, -0.06, 0, w / n - (n > 1 ? 0.012 : 0), 0.06, d, { under: true });
  g.ink('teak', 0x5e4a36, { age: 0.75 });
  for (const z of [-d / 2 + 0.3, 0, d / 2 - 0.3]) g.box(0, -0.26, z, w, 0.2, 0.14, { under: true });
  for (const x of [-w / 2 + 0.2, 0, w / 2 - 0.2]) for (const z of [-d / 2 + 0.2, d / 2 - 0.2]) g.box(x, -4, z, 0.18, 3.76, 0.18); // prettier-ignore
  const line = [[-w / 2 + 0.06, d / 2 - 0.1], [-w / 2 + 0.06, -d / 2 + 0.06], [w / 2 - 0.06, -d / 2 + 0.06], [w / 2 - 0.06, d / 2 - 0.1]]; // prettier-ignore
  for (let i = 0; i < 3; i++) {
    const [[x, z], [u, v]] = [line[i], line[i + 1]], m = round(hypot(u - x, v - z) / 1.6); // prettier-ignore
    g.ink('bark', 0x7a6248, { age: 0.6 });
    for (const h of [1.02, 0.55]) g.tube([[x, h, z, 0.05], [u, h, v, 0.045]], g.close ? 7 : 4); // prettier-ignore
    for (let k = i ? 0 : 0; k <= m; k++) g.tube([[x + ((u - x) * k) / m, -0.1, z + ((v - z) * k) / m, 0.06], [x + ((u - x) * k) / m, 1.12, z + ((v - z) * k) / m, 0.055]], g.close ? 7 : 4, { caps: true }); // prettier-ignore
  }
  g.at(w / 2 - 1.5, 0, d / 2 - 0.7, 0, 1, (g) => bench(g, 1.9, 'teak', 0x7a5a3a));
}
// poles along the way, side metres beside its middle: posts that lean a little, two rails that sag
function rail(P, g, L, side) {
  const Q = [];
  for (let i = 0; i + 1 < L.length; i++) {
    const [a, b] = [L[i], L[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), n = round(l / 2.3), u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l; // prettier-ignore
    for (let k = i ? 1 : 0; k <= n; k++) { const x = a[0] + u * ((l * k) / n) + v * side, z = a[1] + v * ((l * k) / n) - u * side; Q.push([x, P.ground(x, z), z]); } // prettier-ignore
  }
  g.ink('bark', 0x7d6a4e, { age: 0.65 });
  const k = g.close ? 7 : 4;
  Q.forEach(([x, y, z], i) => {
    g.tube([[x, y - 0.4, z, 0.06], [x + 0.03 * sin(i * 2.1), y + 1.03, z + 0.03 * cos(i * 1.7), 0.05]], k, { caps: true }); // prettier-ignore
    const o = Q[i + 1];
    if (o) for (const h of [0.95, 0.5]) g.tube([[x, y + h, z, 0.045], [(x + o[0]) / 2, (y + o[1]) / 2 + h - 0.03, (z + o[2]) / 2, 0.042], [o[0], o[1] + h, o[2], 0.04]], k); // prettier-ignore
  });
}
// logs across the way where it is steep
function logs(P, g, L) {
  g.ink('bark', 0x6a5440, { age: 0.7 });
  for (let i = 1; i < L.length; i++) {
    const [a, b] = [L[i - 1], L[i]], l = hypot(b[0] - a[0], b[1] - a[1]), rise = Math.abs(b[2] - a[2]); // prettier-ignore
    if (rise / l < 0.12) continue;
    const n = round(l / 1.0), turn = (atan2(b[0] - a[0], b[1] - a[1]) * 180) / PI; // prettier-ignore
    for (let k = 0; k < n; k++) {
      const x = a[0] + ((b[0] - a[0]) * (k + 0.5)) / n, z = a[1] + ((b[1] - a[1]) * (k + 0.5)) / n; // prettier-ignore
      g.at(x, P.ground(x, z), z, turn, 1, (g) => (g.close ? g.tube([[-0.9, 0.08, 0, 0.1], [0.9, 0.1, 0, 0.09]], 6) : g.box(0, -0.05, 0, 1.8, 0.2, 0.17))); // prettier-ignore
    }
  }
}
