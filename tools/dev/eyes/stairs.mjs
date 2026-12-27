// Where can a stair of the elevated walkway stand on the pavement? For every stair of data/hero-ground.json the nearest place along the edge of the
// walkway where it stands on the pavement as a whole, touches nothing and leaves room round its foot. Prints them, and writes js/hero/stairs.js
// with --write.   node tools/dev/eyes/stairs.mjs [--write] [--plan FILE]
import '../../test/dummy/files.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { open } from '../../test/dummy/page.mjs';
const FILE = new URL('../../../js/hero/stairs.js', import.meta.url),
  text = readFileSync(FILE, 'utf8'),
  save = (list) => writeFileSync(FILE, text.slice(0, text.indexOf('export default')) + `export default ${JSON.stringify(list)};\n`),
  raw = JSON.parse(readFileSync(new URL('../../../data/hero-ground.json', import.meta.url))).stair,
  old = raw.map(([x, y, u, v]) => [[x / 20, y / 20], [(x + u) / 20, (y + v) / 20]]); // prettier-ignore
// the page is built without any: all of them stand far out at sea
save(Object.fromEntries(raw.map((_, i) => [i, [[90000 + i * 9, -90000], [90000 + i * 9, -89988]]]))); // prettier-ignore
process.on('exit', () => done || writeFileSync(FILE, text));
let done = false;
const { E, C } = await open('?still&n=1&lite&at=100.53435,13.74627,160,0,25'),
  { ready, DECK_Y } = await import('../../../js/hero/ground.js'),
  D = await ready,
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  solid = await import('../../../js/play/solid.js'),
  { play } = await import('../../../js/play/index.js'),
  { updateMods } = await import('../../../js/mods.js'),
  LONG = 12.2,
  o = [0, 0, 0],
  floor = (x, y) => solid.ground(x, -y, -0.3).y, // what lies in the street, not what stands on it
  paved = (x, y) => Math.abs(floor(x, y) - 0.15) < 0.12 && floor(x, y) > 0.08,
  free = (x, y, r, y0, y1) => (solid.push(x, -y, r, y0, y1 - y0, o), Math.hypot(o[0], o[1]) < 0.01),
  // chosen by eye, so that the north pavement of Phloen Chit has two of its own and none stand side by side; walkway-edge.mjs walks them
  SEEN = { 8: [[1149.91, 3.43], [1161.97, 5.27]], 10: [[1145.46, -25.57], [1157.51, -27.44]] }, // prettier-ignore
  taken = [],
  out = [];
for (const [n, [a, b]] of old.entries()) {
  if (SEEN[n]) {
    const [h, f] = SEEN[n];
    out.push(SEEN[n]);
    for (let t = 0; t <= 1; t += 0.08) taken.push([h[0] + (f[0] - h[0]) * t, h[1] + (f[1] - h[1]) * t]);
    console.log(n, 'chosen by eye');
    continue;
  }
  play.enter('foot', { x: a[0], z: -a[1], y: 0.2, yaw: 0, again: true });
  for (let i = 0; i < 200 && (i < 12 || E.stat.want || !E.idle() || !solid.ready(a[0], -a[1], 120)); i++) {
    updateMods(0, E.camera.position);
    E.stream(E.camera.position, C.t);
    solid.load(a[0], -a[1], 160);
    await wait(15);
  }
  const l0 = Math.hypot(b[0] - a[0], b[1] - a[1]),
    was = [(b[0] - a[0]) / l0, (b[1] - a[1]) / l0];
  // 0: stands well; else the first thing that is wrong, and how far down it was
  // soft: 1 has less room beside it, 2 no way past it either, 3 something may touch its rail
  const fault = (h, u, soft = 0) => {
    const at = (s, v) => [h[0] + u[0] * s - u[1] * v, h[1] + u[1] * s + u[0] * v];
    // no wall between the head and the foot, looking over the balustrade
    const [p, q] = [at(-0.4, 0), at(LONG + 0.6, 0)];
    if (solid.ray(p[0], DECK_Y + 1.6, -p[1], q[0], 1.7, -q[1], 0.1, true) < 1) return ['a wall', 0];
    // and the sky over it: some bridges end indoors
    for (const t of [4, 8, LONG]) {
      const [x, y] = at(t, 0);
      if (solid.ray(x, DECK_Y + 2.2, -y, x, 90, -y, 0.1, true) < 1) return ['a roof', t];
    }
    for (let s = 1.1; s <= LONG + 1.5; s += 0.15) {
      const up = Math.max(0, DECK_Y - (s / LONG) * DECK_Y),
        wide = s > LONG ? [1.5, 1.2, 1, 0.9][soft] : [1.15, 1.05, 1, 0.8][soft];
      for (const v of [-wide, -wide / 2, 0, wide / 2, wide]) {
        const [x, y] = at(s, v);
        if (up < 5.2 && !paved(x, y)) return ['in the road', s];
        if (!free(x, y, soft ? 0.08 : 0.2, 0.55, up + 2)) return ['something stands there', s];
        if (taken.some((t) => Math.hypot(t[0] - x, t[1] - y) < 1.6)) return ['another stair', s];
      }
    }
    if (soft > 1) return 0;
    // past it on one side at least, a metre wide
    const pass = [-1, 1].some((k) => {
      for (let s = 5; s <= LONG; s += 0.6) {
        const [x, y] = at(s, k * (soft ? 1.55 : 1.75));
        if (!paved(x, y) || !free(x, y, soft ? 0.3 : 0.4, 0.55, 2.2)) return false;
      }
      return true;
    });
    return pass ? 0 : ['no way past', LONG];
  };
  const here = fault(a, was),
    list = [];
  if (!here) list.push([0, a, was]);
  else
    for (const ring of D.walk.flat())
      ring.forEach((p, i) => {
        const q = ring[(i + 1) % ring.length],
          l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (l < 2.6) return;
        for (let t = 1.3; t <= l - 1.3; t += 0.25) {
          const h = [p[0] + ((q[0] - p[0]) * t) / l, p[1] + ((q[1] - p[1]) * t) / l],
            d = Math.hypot(h[0] - a[0], h[1] - a[1]);
          if (d > 34) continue;
          for (const k of [1, -1])
            for (const turn of [0, 0.1, -0.1, 0.2, -0.2, 0.3, -0.3, 0.4, -0.4]) {
              const w = Math.atan2((k * (q[0] - p[0])) / -l, (k * (q[1] - p[1])) / l) + turn,
                u = [Math.cos(w), Math.sin(w)];
              // outwards: there is a floor behind, and none before
              if (Math.abs(solid.ground(h[0] - u[0], -(h[1] - u[1]), DECK_Y - 0.6).y - DECK_Y) > 0.1) continue;
              if (solid.ground(h[0] + u[0] * 0.8, -(h[1] + u[1] * 0.8), DECK_Y - 0.6).y > 5) continue;
              list.push([d + Math.abs(turn) * 6 + 5 * (1 - (u[0] * was[0] + u[1] * was[1])), h, u]);
            }
        }
      });
  list.sort((p, q) => p[0] - q[0]);
  // near with all the room, near with less, further off
  const find = (far, soft) => list.find(([, h, u]) => Math.hypot(h[0] - a[0], h[1] - a[1]) < far && !fault(h, u, soft));
  const hit = here
    ? (find(10, 0) ?? find(10, 1) ?? find(18, 0) ?? find(18, 1) ?? find(10, 2) ?? find(10, 3) ?? find(34, 0))
    : list[0];
  if (hit) {
    const [, h, u] = hit;
    out.push([h, [h[0] + u[0] * LONG, h[1] + u[1] * LONG]].map((p) => p.map((v) => +v.toFixed(2))));
    for (let s = 0; s <= LONG; s += 1) taken.push([h[0] + u[0] * s, h[1] + u[1] * s]);
  } else {
    // no room at all: it stays if its foot touches the pavement and no wall stands in it, else it goes
    const near = [-1, 0, 1].some((v) => paved(b[0] - was[1] * v, b[1] + was[0] * v));
    out.push(here[0] !== 'a wall' && near ? [a, b] : 0);
  }
  console.log(
    n,
    here ? `${here[0]} at ${here[1].toFixed(1)} m` : 'stands well',
    '->',
    !here
      ? 'stays'
      : hit
        ? `moved ${Math.hypot(hit[1][0] - a[0], hit[1][1] - a[1]).toFixed(1)} m`
        : `nowhere to go: ${out.at(-1) ? 'stays' : 'taken away'}`,
  );
}
const plan = process.argv.indexOf('--plan');
if (plan > 0)
  writeFileSync(
    process.argv[plan + 1],
    JSON.stringify(out.map((s, i) => (s && String(s) !== String(old[i]) ? { a: s[0], b: s[1] } : null))),
  );
if (process.argv.includes('--write')) {
  save(
    Object.fromEntries(
      out
        .map((s, i) => [i, s])
        .filter(([i, s]) => !s || s.some((p, k) => Math.hypot(p[0] - old[i][k][0], p[1] - old[i][k][1]) > 0.05)),
    ),
  );
  done = true;
}
process.exit(0);
