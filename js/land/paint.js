// What covers the ground and what colour it has, in pieces for the windows of js/land/cover.js. Runs in the worker.
//
// Close by the satellite's picture is far too coarse (a dot is ten metres), so the outlines come from rules: every field has one colour, the
// one the picture shows in its middle, and a bund round it; edges between woods, fields and sand wander instead of going in steps.
import { shaper } from '../th/pads.js';
import * as files from './sources.js';
import * as H from './height.js';
import { field } from './fields.js';
import { soil } from '../th/pads.js';
import { built, NEAR, YARD, VERGE, TRACK, ROAD } from './built.js';
import { rice } from './rice.js';
import { hash, noise, clamp, smooth, mix } from './noise.js';
const { WEST, SOUTH } = H;

// ---- pictures ----
// { e, top, size: metres to a dot, w, h, d: rgba from the north down }
const unpack = (p, e, n, side) => {
  if (!p) return null;
  let d = p.data;
  const w = p.width,
    h = p.height;
  if (!d) {
    const g = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true });
    g.drawImage(p, 0, 0);
    d = g.getImageData(0, 0, w, h).data;
    p.close?.();
  }
  const size = side / w;
  return { e, top: n + size * h, size, w, h, d };
};
// A few at a time stay unpacked, each sixteen megabytes and the whole country 28, and only while they are being asked for: js/land/files.js keeps the
// packed ones, so that unpacking again takes a tenth of a second
const IDLE = 6000;
class Shelf {
  constructor(most, get) {
    Object.assign(this, { most, get, m: new Map(), used: new Map() });
  }
  async take(a, b) {
    const k = a + '_' + b;
    let p = this.m.get(k);
    this.m.delete(k);
    p ??= this.get(a, b).catch(() => null);
    this.m.set(k, p);
    this.used.set(k, Date.now());
    this.watch ??= setInterval(() => this.tidy(), 2000);
    while (this.m.size > this.most) this.m.delete(this.m.keys().next().value);
    return p;
  }
  tidy() {
    was = null; // the last one looked at
    for (const k of [...this.m.keys()]) if (Date.now() - this.used.get(k) > IDLE) this.m.delete(k);
    for (const k of [...this.used.keys()]) if (!this.m.has(k)) this.used.delete(k);
    if (!this.m.size) this.watch = clearInterval(this.watch);
  }
}
const near = new Shelf(4, async (A, B) => unpack(await files.picture(A, B), WEST + A * 20000, SOUTH + B * 20000, 20000)),
  mid = new Shelf(4, async (a, b) => unpack(await files.midPicture(a, b), WEST + a * 80000, SOUTH + b * 80000, 80000)),
  far = new Shelf(1, async () => {
    const p = await files.farPicture();
    return p && unpack(p.p, p.e, p.n, p.step * p.p.width);
  }),
  farOne = () => far.take(0, 0);
const rgb = [0, 0, 0];
function look(p, E, N) {
  const x = clamp((E - p.e) / p.size - 0.5, 0, p.w - 1.001),
    y = clamp((p.top - N) / p.size - 0.5, 0, p.h - 1.001),
    i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    v = y - j,
    q = (j * p.w + i) * 4,
    r = q + p.w * 4,
    d = p.d;
  for (let c = 0; c < 3; c++)
    rgb[c] = (d[q + c] * (1 - u) + d[q + 4 + c] * u) * (1 - v) + (d[r + c] * (1 - u) + d[r + 4 + c] * u) * v;
  return rgb;
}
// the pictures a box needs, best first: tiles of 20 km, squares of 80 km, the whole country
async function shown(E0, N0, E1, N1, fine) {
  const P = [],
    [a0, b0] = H.midOf(E0, N0),
    [a1, b1] = H.midOf(E1, N1);
  if (fine) {
    const [c0, d0] = H.tileOf(E0, N0),
      [c1, d1] = H.tileOf(E1, N1);
    for (let d = d0; d <= d1; d++) for (let c = c0; c <= c1; c++) P.push(near.take(c, d));
  }
  const n = await Promise.all(P);
  if (!fine || n.some((p) => !p)) {
    const M = [];
    for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) M.push(mid.take(a, b));
    n.push(...(await Promise.all(M)));
  }
  n.push(await farOne());
  return n.filter(Boolean);
}
// rivers and lakes among the coloured layers; the sea is KIND.water
export const FRESH = 24,
  PAVED = 25, // under a road and
  HOUSED = 26; // under a house nothing grows
let was = null;
const BLANK = { e: 0, top: 0, size: 1, w: 2, h: 2, d: new Uint8Array(16).fill(96) };
const seen = (P, E, N) => {
  if (!P.length) return look(BLANK, 0, 0);
  const on = (p) => E >= p.e && E < p.e + p.w * p.size && N < p.top && N >= p.top - p.h * p.size;
  if (!was || was.of !== P || !on(was.p)) was = { of: P, p: P.find(on) || P[P.length - 1] };
  return look(was.p, E, N);
};

// ---- what covers a place ----
// a strip the map counts as water and that lies dry: what the shore beside it is, sand before all else
function ashore(E, N) {
  let k = 3;
  for (const d of [9, 20])
    for (let i = 0; i < 8; i++) {
      const q = H.kind(E + d * Math.cos(i * 0.7854), N + d * Math.sin(i * 0.7854));
      if (q === 8) return 8;
      if (k === 3 && (q === 13 || q === 17 || q === 11 || q === 10)) k = q;
    }
  return k;
}
// a bank of sand on a river as low as the sea: in the delta that is silt, and overgrown
function silty(E, N) {
  const s = H.shoreAt(E, N);
  if (s < -60 || s > 0) return false;
  const x = H.shoreAt(E + 4, N) - H.shoreAt(E - 4, N),
    y = H.shoreAt(E, N + 4) - H.shoreAt(E, N - 4),
    l = Math.hypot(x, y) || 1,
    a = E + (x / l) * (12 - s),
    b = N + (y / l) * (12 - s),
    w = H.water(a, b);
  return w !== null && Math.abs(w) < 0.3 && H.waterKind(a, b) > 1;
}
// Where a hill comes down into the open sea the waves have washed its foot bare: rock, 8 to 22 m wide, and no lawn down to the water. By the
// ground as it is, not by the survey, which has a table of tree tops there
function foot(E, N) {
  const d = -H.shoreAt(E, N);
  if (d < -6 || d > 22 || d > 15 + 14 * noise(E / 40, N / 40, 57) || soil(E, N)) return false;
  const x = H.shoreAt(E + 4, N) - H.shoreAt(E - 4, N),
    y = H.shoreAt(E, N + 4) - H.shoreAt(E, N - 4),
    l = Math.hypot(x, y);
  if (l < 4) return false;
  const u = x / l,
    v = y / l,
    w = H.water(E + u * (d + 12), N + v * (d + 12));
  if (w === null || Math.abs(w) > 0.3 || H.waterKind(E + u * (d + 12), N + v * (d + 12)) > 1) return false;
  return H.at(E - u * 14, N - v * 14) > 1 + 0.3 * (d + 14);
}
function covered(E, N) {
  // neither woods nor fields end in squares
  const w = noise(E / 13, N / 13, 81) * 5 + noise(E / 5, N / 5, 83) * 2,
    v = noise(E / 13, N / 13, 82) * 5 + noise(E / 5, N / 5, 84) * 2;
  let k = H.kind(E + w, N + v);
  if (k === 9 || H.kind(E, N) === 9) k = H.water(E, N) !== null || H.old(E, N) ? 9 : k === 9 ? ashore(E, N) : k;
  // (the strip of sand the map has at such a foot stays in coves)
  if ((k <= 3 || k === 7 || (k === 8 && noise(E / 70, N / 70, 58) > -0.15)) && foot(E, N)) k = 13;
  if (k === 8 && !soil(E, N) && silty(E, N)) k = noise(E / 19, N / 19, 88) > 0.25 ? 7 : 3;
  return k;
}
// How far a field has come, 0 to 1, as its colour in the picture tells: ploughed .1, under water .25, young .4, full .6, gold .8, stubble .95
function stage(r, g, b, seed) {
  const l = r + g + b + 1,
    green = (2 * g - r - b) / l,
    warm = (r - b) / l,
    light = l / 765;
  if (light < 0.2 && green < 0.06) return 0.2 + 0.1 * seed; // dark and wet
  if (green > 0.1) return 0.45 + 0.25 * clamp((green - 0.1) * 4) + 0.06 * (seed - 0.5);
  if (green > 0.045) return seed < 0.35 ? 0.32 + 0.1 * seed : warm > 0.13 ? 0.78 : 0.5;
  if (warm > 0.16) return seed < 0.4 ? 0.8 : seed < 0.8 ? 0.95 : 0.1;
  return seed < 0.25 ? 0.25 : seed < 0.42 ? 0.1 : seed < 0.55 ? 0.36 : 0.95;
}
const memo = new Map();
function farmed(P, f) {
  let q = memo.get(f.id);
  if (!q) {
    if (memo.size > 6000) memo.clear();
    const c = seen(P, f.e, f.n);
    q = { r: c[0], g: c[1], b: c[2], stage: 0 };
    q.stage = stage(q.r, q.g, q.b, f.seed);
    memo.set(f.id, q);
  }
  return q;
}
const isField = (k) => k === 5 || k === 4;
const isGrove = (k) => k === 12 || k === 14 || k === 15 || k === 16;

// how much of the country's custom of sweeping there is: Isan and the north, not the south
const swept = (E, N) => Math.max(smooth(110000, 190000, E - 0.15 * N), smooth(170000, 290000, N)) - 0.3;

// layer 0, 1.22 m: kind, stage of the field or a number of its own, metres to its edge * 32, direction of its rows
// reeds and tall grass at the foot of a river's bank, in stretches: people keep the rest open
function reeds(E, N) {
  const s = H.shoreAt(E, N);
  if (s < -7 || s > 0 || noise(E / 27, N / 27, 87) < 0.02 + 0.05 * -s || soil(E, N)) return false;
  const x = H.shoreAt(E + 4, N) - H.shoreAt(E - 4, N),
    y = H.shoreAt(E, N + 4) - H.shoreAt(E, N - 4),
    l = Math.hypot(x, y) || 1;
  return H.waterKind(E + (x / l) * (10 - s), N + (y / l) * (10 - s)) > 1; // not by the sea
}
async function close({ step, month, r: [i0, j0, w, h] }) {
  const E0 = WEST + i0 * step,
    N0 = SOUTH + j0 * step;
  await H.need(E0, N0, E0 + w * step, N0 + h * step);
  const P = await shown(E0 - 300, N0 - 300, E0 + w * step + 300, N0 + h * step + 300, true),
    on = await built(E0, N0, E0 + w * step, N0 + h * step),
    c = new Uint8Array(w * h * 4),
    kinds = new Uint8Array(w * h);
  await H.need(E0, N0, E0 + w * step, N0 + h * step); // others have asked for other tiles meanwhile
  for (let j = 0, q = 0; j < h; j++) {
    const N = N0 + (j + 0.5) * step;
    for (let i = 0; i < w; i++, q += 4) {
      const E = E0 + (i + 0.5) * step,
        o = on ? on(E, N) : 0;
      let k = covered(E, N);
      if (o >= TRACK && k !== 9) k = o === TRACK ? 7 : o === ROAD ? PAVED : HOUSED;
      else if ((o === YARD && k !== 9) || (o === NEAR && (k === 1 || k === 2 || k === 3) && H.slope(E, N) < 0.3)) k = 6;
      else if (o === VERGE && (isField(k) || k === 1)) k = 3;
      else if (!o && k !== 9 && k !== 10 && k !== 11 && reeds(E, N)) k = 10;
      c[q] = kinds[q >> 2] = k;
      if (isField(k) || isGrove(k)) {
        const f = field(E, N);
        const s = isField(k) ? farmed(P, f).stage : f.seed;
        c[q + 1] = (k === 5 ? rice(s, f.seed, month) : s) * 255;
        c[q + 2] = Math.min(255, f.edge * 32);
        c[q + 3] = ((((f.turn / Math.PI) % 1) + 1) % 1) * 255;
      } else if (k === 9) {
        c[q + 1] = H.waterKind(E, N) * 40;
        c[q + 2] = 255;
      } else {
        c[q + 1] = hash(Math.floor(E / 40), Math.floor(N / 40), 85) * 255;
        // a yard is swept every morning, most of all on the plateau and in the north: 1 bare earth, 0 rough grass
        if (o && k === 6)
          c[q + 3] = 255 * smooth(-0.45, 0.25, noise(E / 31, N / 31, 86) + 0.3 * swept(E, N) + (o === NEAR ? -0.4 : 0.4)); // by the walls it is trodden everywhere
        c[q + 2] = soil(E, N) ? 128 : 255; // 128: a court somebody keeps, no winding footpaths across it
      }
    }
  }
  return { c, kinds };
}
// the coloured layers; the kind of ground stands in the alpha
async function tint({ step, fine, r: [i0, j0, w, h] }) {
  const E0 = WEST + i0 * step,
    N0 = SOUTH + j0 * step,
    E1 = E0 + w * step,
    N1 = N0 + h * step,
    c = new Uint8Array(w * h * 4),
    sharp = step < 5;
  if (fine) await H.need(E0, N0, E1, N1);
  const P = await shown(E0, N0, E1, N1, fine);
  if (fine) await H.need(E0, N0, E1, N1);
  for (let j = 0, q = 0; j < h; j++) {
    const N = N0 + (j + 0.5) * step;
    for (let i = 0; i < w; i++, q += 4) {
      const E = E0 + (i + 0.5) * step,
        k = sharp ? covered(E, N) : fine ? H.kind(E, N) : H.farKind(E, N);
      let o = null,
        l = 1;
      if (sharp && isField(k)) {
        const f = field(E, N);
        o = farmed(P, f);
        l = mix(0.8, 1, smooth(0.4, 2.2, f.edge));
      }
      const own = fine ? shaper(E, N) : null, // a place that shapes its ground knows its colour too
        p = own && own.rock.part(own.x, own.z) > 0.4 ? own.rock.tint(own.x, own.z) : seen(P, E, N),
        m = o ? 0.8 : 0;
      c[q] = (p[0] + ((o?.r ?? 0) - p[0]) * m) * l;
      c[q + 1] = (p[1] + ((o?.g ?? 0) - p[1]) * m) * l;
      c[q + 2] = (p[2] + ((o?.b ?? 0) - p[2]) * m) * l;
      c[q + 3] = k === 9 && fine && H.waterKind(E, N) > 1 ? FRESH : k;
    }
  }
  return { c };
}
export const jobs = { close, tint };
