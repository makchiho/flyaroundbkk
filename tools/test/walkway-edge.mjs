// The elevated walkway from Pathum Wan to Ratchaprasong (js/mod/skywalk.js): nobody may walk off its edge into the street. Every half metre of the edge
// is tried with the step and the width of the player, in the whole page.
//   node tools/test/walkway-edge.mjs            fails where one falls off
//   node tools/test/walkway-edge.mjs --write    writes the balustrades that are missing in the map to js/hero/edges.js
import './dummy/files.mjs';
import { writeFileSync, readFileSync } from 'node:fs';
import { open } from './dummy/page.mjs';
const WRITE = process.argv.includes('--write'),
  FILE = new URL('../../js/hero/edges.js', import.meta.url),
  old = readFileSync(FILE, 'utf8');
const row = (list) => `export default ${JSON.stringify(list)};\n`,
  HEAD = old.slice(0, old.indexOf('export default'));
// begin without them, or those that are there already would not be found again
if (WRITE) writeFileSync(FILE, HEAD + row([]));
const B = await open('?still&n=1&lite&at=100.53435,13.74627,160,0,25'),
  { E, C } = B,
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  solid = await import('../../js/play/solid.js'),
  { play } = await import('../../js/play/index.js'),
  { updateMods } = await import('../../js/mods.js'),
  { ready, DECK_Y } = await import('../../js/hero/ground.js'),
  D = await ready;
const KNOWN = [[-149.3, 171.4], [141.8, -176.4]]; // prettier-ignore
const UP = 0.46,
  DOWN = 0.55,
  R = 0.28,
  TALL = 1.72,
  rings = D.walk.flat().map((ring) => {
    const out = [];
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        m = Math.max(1, Math.round(l / 0.5));
      if (l < 0.02) return;
      for (let k = 0; k < m; k++) {
        const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
          p = at((k + 0.5) / m);
        out.push({
          from: at(k / m),
          to: at((k + 1) / m),
          l: l / m,
          x: p[0],
          z: -p[1],
          nx: -(b[1] - a[1]) / l,
          nz: -(b[0] - a[0]) / l,
        });
      }
    });
    return out;
  });
// from 0.7 m inside to 1.3 m outside, on either side: true if the floor goes away under the feet
const falls = (p) => {
  const o = [0, 0, 0];
  return [1, -1].some((s) => {
    const at = (d) => [p.x + p.nx * s * d, p.z + p.nz * s * d],
      floor = (d) => solid.ground(...at(d), DECK_Y + UP - 1.2).y;
    if (Math.abs(floor(-0.7) - DECK_Y) > 0.35 || Math.abs(floor(-0.4) - DECK_Y) > 0.35) return false;
    for (let d = -0.7, y = DECK_Y; d <= 1.3; d += 0.1) {
      const g = solid.ground(...at(d), y + UP - 1.2).y;
      solid.push(...at(d), R, y + UP, TALL - UP, o);
      if (Math.hypot(o[0], o[1]) > 0.12) return false;
      if (g < y - DOWN) return true;
      y = g;
    }
    return false;
  });
};
const cells = new Map();
for (const p of rings.flat()) {
  const k = Math.round(p.x / 80) + ',' + Math.round(p.z / 80);
  (cells.get(k) ?? cells.set(k, []).get(k)).push(p);
}
const stand = async (x, z) => {
  play.enter('foot', { x, z, y: DECK_Y, yaw: 0, again: true });
  for (let i = 0; i < 200 && (i < 12 || E.stat.want || !E.idle() || !solid.ready(x, z, 120)); i++) {
    updateMods(0, E.camera.position);
    E.stream(E.camera.position, C.t);
    solid.load(x, z, 160);
    await wait(15);
  }
};
for (const L of cells.values()) {
  await stand(L[0].x, L[0].z);
  for (const p of L) p.open = falls(p);
}
// down every stair, from the walkway to the pavement: in the middle, or beside it where somebody happens to stand
const stairs = [];
for (const [a, b] of WRITE ? [] : D.stair) {
  // these end in the front of a building, in the map too: known
  if (KNOWN.some(([kx, kz]) => Math.hypot(kx - a[0], kz + a[1]) < 1)) continue;
  await stand(a[0], -a[1]);
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    ux = (b[0] - a[0]) / l,
    uy = (b[1] - a[1]) / l,
    o = [0, 0, 0];
  const lane = (v) => {
    let y = DECK_Y,
      slit = 0; // between the walkway and the first step there may be one, narrower than a foot is long
    for (let s = -0.8; s < l; s += 0.1) {
      const x = a[0] + ux * s - uy * v,
        z = -(a[1] + uy * s + ux * v),
        g = solid.ground(x, z, y + UP - 1.2).y;
      if (g < y - UP && slit++ < 2) continue;
      solid.push(x, z, R, y + UP, TALL - UP, o);
      if (g < y - DOWN) return `floor from ${y.toFixed(1)} to ${g.toFixed(1)}, ${s.toFixed(1)} m from its head`;
      if (Math.hypot(o[0], o[1]) > 0.2) return `something in the way, ${s.toFixed(1)} m from its head`;
      y = g;
      slit = 0;
    }
    return '';
  };
  // whoever drives or stands at its foot is gone a few seconds later
  let why = [''];
  for (let k = 0; k < 6; k++) {
    why = [0, 0.5, -0.5].map(lane);
    if (why.some((t) => !t)) break;
    for (let i = 0; i < 60; i++)
      (updateMods(1 / 20, E.camera.position), C.update(1 / 20), B.Tr.update(1 / 20, E.camera.position));
  }
  if (why.every((t) => t)) stairs.push(`stair at x ${a[0].toFixed(1)}, z ${(-a[1]).toFixed(1)}: ${why[0]}`);
}
const all = rings.flat(),
  sum = (L) => L.reduce((a, p) => a + p.l, 0);
console.log(`${sum(all).toFixed(0)} m of edge, ${sum(all.filter((p) => p.open)).toFixed(0)} m of it open`);
if (WRITE) {
  // the head of a stair stays free
  const head = (p) => D.stair.some(([[x, y]]) => Math.hypot(x - p.x, y + p.z) < 1.35),
    list = [];
  for (const ring of rings) {
    const n = ring.length,
      on = ring.map((p) => p.open && !head(p));
    // a pillar beside the edge is no balustrade: short pieces between two open ones belong to them
    for (let i = 0; i < n; i++) {
      if (!on[i] || on[(i + 1) % n]) continue;
      let k = 1;
      while (k < 5 && !on[(i + k) % n] && !head(ring[(i + k) % n])) k++;
      if (on[(i + k) % n]) for (let j = 1; j < k; j++) on[(i + j) % n] = true;
    }
    const first = on.indexOf(false),
      piece = (l) => {
        const pts = [l[0].from, ...l.map((p) => p.to)].map((q) => q.map((v) => +v.toFixed(2)));
        // only the corners
        list.push(
          pts.filter((q, i) => {
            const [a, b] = [pts[i - 1], pts[i + 1]];
            return !a || !b || Math.abs((q[0] - a[0]) * (b[1] - a[1]) - (q[1] - a[1]) * (b[0] - a[0])) > 0.02;
          }),
        );
      };
    let l = [];
    for (let i = 0; i < n; i++) {
      const j = (first + 1 + i) % n;
      if (on[j]) l.push(ring[j]);
      else if (l.length) (piece(l), (l = []));
    }
    if (l.length) piece(l);
  }
  writeFileSync(FILE, HEAD + row(list));
  console.log(`${list.length} balustrades written`);
  process.exit(0);
}
// beside the head of a stair a slit may stay, too narrow for a body; `falls` tries the middle of it only
const beside = (p) => D.stair.some(([[x, y]]) => Math.hypot(x - p.x, y + p.z) < 1.4),
  left = all.filter((p) => p.open && !beside(p));
for (const p of left.slice(0, 40)) console.log(`one falls off at x ${p.x.toFixed(1)}, z ${p.z.toFixed(1)}`);
for (const t of stairs) console.log(t);
if (left.length || stairs.length) process.exit(1);
console.log(`all well, ${D.stair.length - KNOWN.length} stairs walked down`);
process.exit(0);
