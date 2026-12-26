// Gives the airports of js/th/transit/data/air.json their heights and their timetable. After pipeline/country/transit_air.py:
//   nice -n 10 node pipeline/country/transit_air.mjs           again whenever th/land has more tiles
// h: [metres above the sea in the middle, slope, bend] along the main runway, by the km, or null where th/land has no tile yet; slots: one [stand, kind, how many landings later it
// leaves] for each landing of a round, or null. Planes are put in one after the other, each at a stand and for a time that keep it clear of
// all that are there already.
import { readFile, writeFile } from 'node:fs/promises';
import { setRoot } from '../../js/land/files.js';
import { Field, PLANES } from '../../js/th/transit/air.js';
const top = new URL('../../', import.meta.url),
  file = new URL('js/th/transit/data/air.json', top),
  D = JSON.parse(await readFile(file, 'utf8'));
setRoot(new URL('th/land/', top).href);
globalThis.fetch = async (u) => {
  const b = await readFile(new URL(u)).catch(() => null);
  return new Response(b, { status: b ? 200 : 404 });
};
const H = await import('../../js/land/height.js');
const STEP = 3, // seconds between two looks
  AIR = 6; // metres between wing tips at least
async function heights(d) {
  const f = new Field(d),
    r = f.runs[0],
    P = [];
  if (H.old(f.E, f.N)) return [0, 0, 0];
  await H.need?.(f.box[0] - 200, f.box[1] - 200, f.box[2] + 200, f.box[3] + 200).catch(() => 0);
  let sure = true;
  for (let i = 0; i <= 40; i++) {
    const s = (i / 40) * r.len,
      E = r.a[0] + r.ux * s,
      N = r.a[1] + r.uy * s,
      u = ((E - f.E) * r.ux + (N - f.N) * r.uy) / 1000;
    // (H.ready also says yes where no tile will ever come and only the coarse land of far away is known)
    sure &&= H.old(E, N) || !!H.tile(...H.tileOf(E, N));
    // the ends count for more: there a runway that lies too deep or too high shows
    P.push([u, H.at(E, N), i < 3 || i > 37 ? 12 : 1]);
  }
  // least squares through 1, u, u2
  const A = [0, 1, 2].map((i) => [0, 1, 2].map((j) => P.reduce((t, [u, , w]) => t + w * u ** (i + j), 0))),
    b = [0, 1, 2].map((i) => P.reduce((t, [u, h, w]) => t + w * h * u ** i, 0));
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++)
      if (j !== i) {
        const k = A[j][i] / A[i][i];
        for (let q = 0; q < 3; q++) A[j][q] -= k * A[i][q];
        b[j] -= k * b[i];
      }
  const h = b.map((v, i) => v / A[i][i]);
  // no runway is steeper than one in eighty
  h[1] = Math.max(-12, Math.min(12, h[1]));
  h[2] = Math.max(-3, Math.min(3, h[2]));
  if (!sure) return null; // not surveyed yet: the page asks the land itself
  return h.map((v) => +v.toFixed(3));
}
function turns(d) {
  const M = d.stands.length;
  if (!M || !d.beat) return [];
  const beat = d.beat * 60;
  // rounds long enough for everybody to come, stay and go
  let best = [];
  for (const n of new Set([M, M + 1, M + 2])) {
    if (n * beat < 1500 && n < 4) continue;
    const f = new Field({ ...d, slots: Array(n).fill(null) }),
      round = n * beat,
      cells = Math.round(round / STEP),
      there = Array.from({ length: cells }, () => []), // who is on the ground at that moment: [E, N, half]
      slots = [],
      used = new Set();
    for (let k = 0; k < n; k++) {
      const kinds = [d.who[k % d.who.length], ...new Set([...d.who].reverse())];
      let done = null;
      for (const kind of kinds) {
        const P = PLANES[kind];
        for (let j = 0; j < M && !done; j++) {
          const i = (k * 7 + j) % M;
          if (used.has(i)) continue;
          const W = f.ways(i, kind),
            least = Math.ceil((W.comes.total + W.out + 60 * (kind === 'w' ? 35 : 22)) / beat - 0.5),
            sooner = Math.ceil((W.comes.total + W.out + 60 * 4) / beat - 0.5);
          for (let b = Math.max(least, 0); b <= least + 5 && !done; b++) {
            const beats = (b + 0.5) * beat + 90 > round ? b - (least - sooner) : b;
            if (beats < sooner || (beats + 0.5) * beat + 75 > round) continue;
            f.slots[k] = [i, kind, beats];
            f.most = undefined;
            const mine = [];
            let free = true;
            for (let x = 0; x < (beats + 0.5) * beat + 60 && free; x += STEP) {
              const w = f.where(k, k * beat + x);
              if (!w || w.h > 25) continue;
              const c = Math.round((k * beat + x) / STEP) % cells;
              for (const q of there[c]) if (Math.hypot(q[0] - w.E, q[1] - w.N) < q[2] + P.half + AIR) free = false;
              mine.push([c, [w.E, w.N, P.half]]);
            }
            if (free) {
              for (const [c, q] of mine) there[c].push(q);
              done = [i, kind, beats];
              used.add(i);
            }
          }
        }
        if (done) break;
      }
      f.slots[k] = done;
      slots.push(done);
    }
    if (slots.filter(Boolean).length > best.filter(Boolean).length) best = slots;
  }
  return best;
}
for (const d of D) {
  d.h = await heights(d);
  d.slots = turns(d);
  console.log(d.id, d.en.padEnd(20), 'stands', d.stands.length, 'slots', d.slots.length, 'flights', d.slots.filter(Boolean).length, 'height', d.h ? d.h.join(' ') : 'not surveyed yet'); // prettier-ignore
}
await writeFile(file, JSON.stringify(D));
