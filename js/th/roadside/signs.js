// The signs with words of their own: direction boards, names of villages and lanes, kilometre stones. Their words are painted into the few
// cells of the second sheet as one comes near, the nearest first; whoever is far away or was seen longest ago gives up its cell.
import { cells as slots } from './blocks.js';
import { paint } from './sheet.js';
import { print } from './pile.js';
const REACH = { guide: 260, strip: 120, stone: 90 }, // metres from which each kind can be read
  sets = new Map(), // key of the cell -> [{ key, row, block, x, z, say, slot }]
  held = {}; // block -> who has which cell; cell 0 stays empty, for those that wait
for (const b in REACH) held[b] = new Array(slots(b)).fill(null);
export function set(key, list) {
  sets.set(key, list);
}
export function drop(key) {
  for (const s of sets.get(key) || []) if (s.slot) held[s.block][s.slot] = null;
  sets.delete(key);
}
export function shift(dx, dz) {
  for (const l of sets.values()) for (const s of l) ((s.x += dx), (s.z += dz));
}
// the cells that belong to nobody are painted plain once
let plain = ['guide', 'strip', 'stone'];
export function update(eye, up) {
  if (plain.length) {
    const b = plain.pop();
    paint(b, 0, (p) => p.fill(b === 'stone' ? '#e9e8e2' : b === 'guide' ? '#0b6242' : '#12439b'));
    return;
  }
  let best = null,
    near = Infinity;
  for (const l of sets.values())
    for (const s of l) {
      const d = Math.hypot(s.x - eye.x, s.z - eye.z) + Math.max(0, up - 60) * 4;
      s.d = d;
      if (!s.slot && d < REACH[s.block] && d < near) [near, best] = [d, s];
    }
  if (!best) return;
  const h = held[best.block];
  let at = h.findIndex((s, i) => i && !s);
  if (at < 0) {
    at = 1;
    for (let i = 2; i < h.length; i++) if (h[i].d > h[at].d) at = i;
    if (h[at].d < near + 10) return; // all of them are nearer
    print(h[at].key, h[at].row, 0);
    h[at].slot = 0;
  }
  h[at] = best;
  best.slot = at;
  paint(best.block, at, (p, w, hh) => PAINTERS[best.block](p, w, hh, best.say));
  print(best.key, best.row, at);
}

const WHITE = '#f6f7f2';
const PAINTERS = {
  // where the roads ahead lead, a line for each
  guide(p, w, h, { rows, blue }) {
    p.fill(blue ? '#12439b' : '#0b6242').round(7, 7, w - 14, h - 14, 16, null, WHITE, 5);
    const n = rows.length,
      H = (h - 20) / n;
    rows.forEach((r, i) => {
      const y = 10 + H * (i + 0.5),
        s = Math.min(H * 0.72, 74),
        right = r.dir === 'right',
        ax = right ? w - 52 : 52,
        big = Math.min(54, H * 0.5);
      if (i) p.fill(WHITE, 14, 10 + H * i - 1.5, w - 28, 3);
      p.arrow(ax, y + (r.dir === 'up' ? 4 : 0), s, r.dir === 'up' ? 0 : right ? Math.PI / 2 : -Math.PI / 2, WHITE);
      const x0 = right ? 24 : 100,
        x1 = right ? w - 104 : w - 24,
        km = String(r.km);
      p.text(km, x1, y - (n > 1 ? 0 : 4), big, 90, { align: 'right', fill: WHITE });
      let room = x1 - x0 - 26 - big * 0.62 * km.length;
      if (r.ref) {
        const t = r.ref.slice(0, 5),
          bw = 20 + t.length * 17;
        p.round(x0, y - 21, bw, 42, 6, WHITE).text(t, x0 + bw / 2, y + 2, 30, bw - 10, { font: 700, fill: '#111' });
        room -= bw + 14;
        p.text(r.th, x0 + bw + 14, y - big * 0.32, big * 0.86, room, { align: 'left', fill: WHITE });
        p.text(r.en, x0 + bw + 14, y + big * 0.55, big * 0.56, room, { align: 'left', font: 500, fill: WHITE });
      } else {
        p.text(r.th, x0, y - big * 0.32, big * 0.86, room, { align: 'left', fill: WHITE });
        p.text(r.en, x0, y + big * 0.55, big * 0.56, room, { align: 'left', font: 500, fill: WHITE });
      }
    });
  },
  strip(p, w, h, { soi, village, gate, hall, school }) {
    const [th, en] = school
        ? ['โรงเรียน' + village[0], village[1] + ' School']
        : hall
          ? ['ศาลา' + village[0], village[1] + ' Village Hall']
          : village || [soi[1] || soi[0], soi[0] && soi[1] ? soi[0] : ''],
      [bg, fg] = gate ? ['#7d1a16', '#f5cf62'] : village && !school ? ['#0b6242', WHITE] : ['#12439b', WHITE];
    p.fill(bg).round(5, 5, w - 10, h - 10, 10, null, fg, 3);
    p.text(th, w / 2, en ? h * 0.38 : h / 2, en ? 54 : 64, w - 40, { fill: fg });
    if (en) p.text(en, w / 2, h * 0.77, 30, w - 40, { font: 500, fill: fg });
  },
  // upper half: the face to the road, or the plate with the number of the highway; lower half: the flanks
  stone(p, w, h, { km, ref, to, far, shield }) {
    const H = h / 2;
    p.fill(WHITE);
    if (shield) {
      p.round(5, 5, w - 10, H - 10, 10, null, '#111', 5);
      p.text('ทางหลวง', w / 2, 30, 22, w - 26, { font: 600, fill: '#111' }).text(
        shield,
        w / 2,
        78,
        shield.length > 3 ? 46 : 60,
        w - 22,
        { font: 700, fill: '#111' },
      );
      return;
    }
    if (ref) p.text(ref, w / 2, 30, 24, w - 40, { font: 700, fill: '#1c1d1f' }).fill('#1c1d1f', w * 0.26, 45, w * 0.48, 2.5);
    p.text(km, w / 2, 86, 58, w - 30, { font: 700, fill: '#1c1d1f' });
    p.text(to, w / 2, H + 40, 34, w - 12, { font: 600, fill: '#1c1d1f' }).text(far, w / 2, H + 92, 46, w - 16, {
      font: 700,
      fill: '#1c1d1f',
    });
  },
};
export const waiting = (eye) =>
  [...sets.values()].some((l) => l.some((s) => !s.slot && Math.hypot(s.x - eye.x, s.z - eye.z) < REACH[s.block] * 0.6));
/** How many signs carry their words now */
export const written = () => Object.values(held).reduce((n, h) => n + h.filter(Boolean).length, 0);
