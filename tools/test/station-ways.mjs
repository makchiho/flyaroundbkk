// The five stations made by hand round Siam (js/rail/station.js): from every edge of every platform one can walk down to the street, and from the
// street up to every edge, with the step, the width and the height of the player (js/play/walk.js), through everything that is solid in the whole page.
//   node tools/test/station-ways.mjs [part of a name]
import './dummy/files.mjs';
import { open } from './dummy/page.mjs';
const t0 = Date.now(),
  sec = () => ((Date.now() - t0) / 1000).toFixed(0) + ' s',
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  B = await open('?still&n=1&lite&at=100.53435,13.74627,160,0,25'),
  { E, C, ll } = B,
  solid = await import('../../js/play/solid.js'),
  { play } = await import('../../js/play/index.js'),
  { updateMods } = await import('../../js/mods.js'),
  { stops } = await import('../../js/rail/viaduct.js'),
  { edges } = await import('../../js/rail/station.js'),
  bad = [],
  only = process.argv[2] ?? '';
const CELL = 0.25,
  FINE = 3,
  UP = 0.46, // as in walk.js: the highest step, the deepest one that is not a fall, half the width, the height
  DOWN = 0.55,
  R = 0.28,
  TALL = 1.72,
  LONG = 130, // so far from the middle of a station, along the track and across it
  WIDE = 34,
  AWAY = 24; // the street begins where nothing of the station stands any more
console.log(`page after ${sec()}`);
for (const S of stops.filter((q) => (q.id + ' ' + (q.en ?? '')).toLowerCase().includes(only.toLowerCase()))) {
  // stand there until the houses and the street are in
  const [mx, mz] = [S.x, -S.y];
  play.enter('foot', { x: mx, z: mz, y: 0, yaw: 0, again: true });
  for (let i = 0; i < 150 && (i < 12 || E.stat.want || !E.idle() || !solid.ready(mx, mz, 60)); i++) {
    updateMods(0, E.camera.position);
    E.stream(E.camera.position, C.t);
    solid.load(mx, mz, 150);
    await wait(20);
  }
  const at = (u, v) => {
      const p = S.F(u, v, 0);
      return [p[0], -p[1]];
    },
    nodes = [], // { i, j, y, to: [], from: [] }
    known = new Map(),
    out = [0, 0, 0],
    foot = (x, z, y) => solid.ground(x, z, y + UP - 1.2).y,
    free = (x, z, y) => {
      solid.push(x, z, R - 0.03, y + UP, TALL - UP, out);
      return Math.hypot(out[0], out[1]) < 0.06;
    };
  // one place on one floor is known only once, whoever comes there first
  const node = (i, j, y) => {
    const k = i * 100000 + j,
      l = known.get(k) ?? known.set(k, []).get(k);
    let n = l.find((q) => Math.abs(q.y - y) < 0.3);
    if (!n) {
      const [x, z] = at(i * CELL, j * CELL);
      n = { i, j, y, x, z, to: [], from: [], ok: free(x, z, y) };
      l.push(n);
      if (n.ok) nodes.push(n);
    }
    return n;
  };
  const start = (u, v, y, most = 0.3) => {
    for (let r = 0; r < 9; r++)
      for (let a = -r; a <= r; a++)
        for (let b = -r; b <= r; b++) {
          if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
          const i = Math.round(u / CELL) + a,
            j = Math.round(v / CELL) + b,
            g = foot(...at(i * CELL, j * CELL), y);
          if (Math.abs(g - y) > most) continue;
          const n = node(i, j, g);
          if (n.ok) return n;
        }
    return null;
  };
  // both ends and the middle of every edge; at its height, or it would be a ledge beside the track
  const want = edges
    .filter((q) => q.S === S)
    .flatMap((q) =>
      [-0.8, 0, 0.8].map((k) => {
        const u = k * (S.half - 6),
          tell = `${S.id}, platform at ${q.h.toFixed(1)} m, ${q.v > 0 ? 'left' : 'right'} edge, ${k ? (k < 0 ? 'near end' : 'far end') : 'middle'}`;
        const n = [-1.6, 1.6].map((o) => start(u, q.v + o, q.h, 0.1)).find(Boolean);
        if (!n) bad.push(tell + ': nowhere to stand');
        return { tell, n };
      }),
    )
    .filter((q) => q.n);
  const street = [-1, 1].flatMap((o) => [-60, 0, 60].map((u) => start(u, o * (AWAY + 3), 0.1))).filter(Boolean);
  if (!street.length) bad.push(S.id + ': no street');
  // everywhere one can come from any of these places
  for (let n = 0; n < nodes.length; n++) {
    const c = nodes[n];
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const i = c.i + a,
        j = c.j + b;
      if (Math.abs(i * CELL) > LONG || Math.abs(j * CELL) > WIDE) continue;
      // in steps as small as the player's own: a stair may begin just between two squares
      const [x, z] = at(i * CELL, j * CELL);
      let y = c.y;
      for (let k = 1; k <= FINE && y !== null; k++) {
        const g = foot(c.x + ((x - c.x) * k) / FINE, c.z + ((z - c.z) * k) / FINE, y);
        y = g > y + UP || g < y - DOWN ? null : g;
      }
      if (y === null) continue;
      const q = node(i, j, y);
      if (!q.ok) continue;
      c.to.push(q);
      q.from.push(c);
    }
  }
  const spread = (from, way) => {
    const been = new Set(from),
      list = [...from];
    for (let n = 0; n < list.length; n++) for (const q of list[n][way]) if (!been.has(q)) (been.add(q), list.push(q));
    return been;
  };
  const up = spread(street, 'to'),
    down = spread(street, 'from');
  for (const { tell, n } of want) {
    if (!down.has(n)) bad.push(tell + ': no way down to the street');
    if (!up.has(n)) bad.push(tell + ': no way up from the street');
  }
  console.log(
    `${S.id}: ${want.length} places on the platforms, ${street.length} in the street, ${nodes.length} squares, after ${sec()}`,
  );
}
if (bad.length) {
  console.log(bad.join('\n'));
  process.exit(1);
}
console.log('all well');
process.exit(0);
