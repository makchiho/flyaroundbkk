// Keeps the windows round the eye filled: asks the workers for what is missing, a piece at a time, and passes the answers on to the graphics card
// and to land.at(), a few a frame.
import * as THREE from 'three';
import { home, toCountry } from './frame.js';
import { hooks } from '../hooks.js';
import { levels, changes, cover as kinds, C, N, uniforms, place } from './index.js';
import * as cover from './cover.js';
import * as height from './height.js';
import { greenness } from './rains.js';
import { clock } from '../play/online/clock.js';
let gl,
  renderer,
  tLand,
  tCover,
  hands = [],
  number = 0;
const waiting = new Map(), // number of a question -> what to do with the answer
  answers = [];
export const stat = { asked: 0, came: 0, bytes: 0 };
// A worker that gets up at its first question: a visit that begins inside Bangkok sees nothing of the land for a while
function hand(name) {
  let w = null;
  const h = {
    busy: 0,
    postMessage(m) {
      if (!w) {
        const how = location.search.replace(/^\?.*\bmade\b.*/, '?made').replace(/^\?(?!made).*/, '');
        w = new Worker(new URL('js/land/worker.js' + how, document.baseURI), { type: 'module', name });
        w.onmessage = (e) => {
          h.busy--;
          answers.push(e.data);
        };
        w.onerror = (e) => console.error('land worker', e.message);
      }
      w.postMessage(m);
    },
    // what it has unpacked goes with it, some ninety megabytes on a phone; the next question wakes a fresh one
    rest() {
      if (h.busy) return setTimeout(h.rest, 200);
      w?.terminate();
      w = null;
    },
  };
  return h;
}
const ask = (w, msg, then) => {
  const id = ++number;
  w.busy++;
  stat.asked++;
  waiting.set(id, then);
  w.postMessage({ id, ...msg });
};
// Bangkok has a ground of its own. A phone that comes back to it needs the room for the city
hooks.shift.push(() => {
  if (!home() || !hands[0] || hands[0] !== hands[1]) return;
  hands[0].rest();
  lights.clear(); // it has forgotten those as well
});
let guests = 0;
/** A question of others (js/land/forest.js), taken beside the colours, which are at it for many seconds after a jump: one at a time, up to
 * four of what stands close by (`soon`), and one more when the worker has little else to do. -> whether it was taken */
export const spare = (msg, then, soon) => {
  if (guests >= (soon ? 4 : 1) && hands[1].busy > 1) return false;
  guests++;
  ask(hands[1], msg, (o) => {
    guests--;
    then(o);
  });
  return true;
};
export function open(r, phone, lite) {
  renderer = r;
  gl = r.getContext();
  const small = phone || lite ? 1024 : 2048;
  cover.open(small);
  // the tables are made empty and written piece by piece
  const make = (t) => {
    t.source.dataReady = false;
    t.needsUpdate = true;
    t.generateMipmaps = false;
    r.initTexture(t);
    return t;
  };
  tLand = new THREE.DataTexture(null, N * 3, N * 2, THREE.RGFormat, THREE.FloatType);
  tLand.internalFormat = 'RG32F';
  make(tLand);
  tCover = new THREE.DataArrayTexture(null, small, small, 5);
  tCover.wrapS = tCover.wrapT = THREE.RepeatWrapping;
  tCover.minFilter = tCover.magFilter = THREE.LinearFilter;
  make(tCover);
  uniforms.tLand.value = tLand;
  cover.uniforms.tCover_.value = tCover;
  hands = [hand(phone ? 'land, all in one' : 'land heights'), phone ? null : hand('land colours')];
  hands[1] ??= hands[0];
}
// writes part of a piece, `wide` x `high` places in all, into a table on the card
function write(tex, kind, x, y, layer, w, h, data, [, , wide, high], sx, sy, format, type) {
  renderer.state.activeTexture(gl.TEXTURE0);
  renderer.state.bindTexture(kind, renderer.properties.get(tex).__webglTexture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  gl.pixelStorei(gl.UNPACK_ROW_LENGTH, wide);
  gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, sx);
  gl.pixelStorei(gl.UNPACK_SKIP_ROWS, sy);
  gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT, kind === gl.TEXTURE_2D ? 0 : high);
  if (kind === gl.TEXTURE_2D) gl.texSubImage2D(kind, 0, x, y, w, h, format, type, data);
  else gl.texSubImage3D(kind, 0, x, y, layer, w, h, 1, format, type, data);
  gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
  gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT, 0);
  gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
  gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
  stat.bytes += data.byteLength;
}
function takeHeights(w, q, o) {
  if (!w.got(q)) return;
  changes.ground++;
  const wide = q.r[2],
    a = o.a;
  w.parts(q.r, (c, r, ww, hh, x, y) => {
    for (let j = 0; j < hh; j++) {
      const s = ((y + j) * wide + x) * 2;
      w.a.set(a.subarray(s, s + ww * 2), ((r + j) * N + c) * 2);
    }
    // lowest and highest of the squares this has touched
    for (let v = r >> 4; v <= (r + hh - 1) >> 4; v++)
      for (let u = c >> 4; u <= (c + ww - 1) >> 4; u++) {
        let lo = 1e9,
          hi = -1e9,
          wet = 0;
        for (let j = v * 16; j < v * 16 + 16; j++)
          for (let i = u * 16; i < u * 16 + 16; i++) {
            const h = w.a[(j * N + i) * 2],
              s = w.a[(j * N + i) * 2 + 1];
            if (h < lo) lo = h;
            if (h > hi) hi = h;
            if (s > hi) hi = s;
            if (s > h - 0.3) wet |= 1;
            if (s > -400) wet |= 4; // its level is known, as far as sand and mud ask for it
            if (!(Math.abs(s) < 0.05)) wet |= 8; // not the open sea everywhere
            if (s > -400 && Math.abs(s) < 0.8) wet |= 16; // the sea, whose waves may lift it
            if (s < h + 25.1) wet |= 2; // nothing shows from 25 m down (js/shade/land-water.js)
          }
        w.low[v * 32 + u] = lo;
        w.high[v * 32 + u] = hi;
        w.wet[v * 32 + u] = wet;
      }
    write(tLand, gl.TEXTURE_2D, (w.l % 3) * N + c, Math.floor(w.l / 3) * N + r, 0, ww, hh, a, q.r, x, y, gl.RG, gl.FLOAT);
  });
  w.fresh = true;
}
function takeCover(w, q, o) {
  if (!w.got(q)) return;
  changes.cover++;
  const wide = q.r[2],
    n = cover.size;
  w.parts(q.r, (c, r, ww, hh, x, y) => {
    if (o.kinds)
      for (let j = 0; j < hh; j++) {
        const from = (y + j) * wide + x,
          to = (r + j) * n + c;
        kinds.a.set(o.kinds.subarray(from, from + ww), to);
        for (let i = 0; i < ww; i++) kinds.stage[to + i] = o.c[(from + i) * 4 + 1];
      }
    write(tCover, gl.TEXTURE_2D_ARRAY, c, r, w.l, ww, hh, o.c, q.r, x, y, gl.RGBA, gl.UNSIGNED_BYTE);
  });
  if (!o.kinds) return;
  for (const k of ['i0', 'i1', 'j0', 'j1']) kinds[k] = w[k];
  const [i, j, wide_, high] = q.r;
  for (const l of floors.values())
    for (const f of l) if (f.i1 >= i && f.i0 < i + wide_ && f.j1 >= j && f.j0 < j + high) fresh.push(f);
}
// Concrete that somebody else has cast (js/th/roadside): nothing grows through it. It is written over the finest layer as the ground under a house.
const BUILT = 26, // HOUSED in paint.js
  floors = new Map(); // id -> [{ E, N, c, s, u, v, and the places of the table it touches }]
let fresh = [];
const line = new Uint8Array(4 * 128);
for (let i = 0; i < 128; i++) line.set([BUILT, 0, 255, 0], i * 4);
/** spots: six numbers each: middle E, N, direction of its length as cos and sin, half its length and width, country metres; null: gone */
export function pave(id, spots) {
  floors.delete(id);
  fresh = fresh.filter((f) => f.id !== id);
  if (!spots) return;
  const l = [],
    T = cover.TEXELS[0];
  for (let k = 0; k < spots.length; k += 6) {
    const [E, N_, c, s, u, v] = spots.subarray(k, k + 6),
      a = Math.abs(c) * u + Math.abs(s) * v,
      b = Math.abs(s) * u + Math.abs(c) * v,
      at = (x, y) => [Math.floor((x - height.WEST) / T), Math.floor((y - height.SOUTH) / T)],
      [i0, j0] = at(E - a, N_ - b),
      [i1, j1] = at(E + a, N_ + b);
    l.push({ id, E, N: N_, c, s, u, v, i0, j0, i1, j1 });
  }
  floors.set(id, l);
  fresh.push(...l);
}
function cast(f) {
  changes.cover++;
  const w = cover.layers[0],
    n = cover.size,
    T = w.step;
  for (let j = Math.max(f.j0, w.j0); j <= Math.min(f.j1, w.j1 - 1); j++) {
    let from = 1e9,
      to = -1e9;
    for (let i = Math.max(f.i0, w.i0); i <= Math.min(f.i1, w.i1 - 1); i++) {
      const x = height.WEST + (i + 0.5) * T - f.E,
        y = height.SOUTH + (j + 0.5) * T - f.N;
      if (Math.abs(x * f.c + y * f.s) < f.u + 0.4 && Math.abs(y * f.c - x * f.s) < f.v + 0.4)
        ((from = Math.min(from, i)), (to = i));
    }
    if (to < from || to - from > 126) continue;
    w.parts([from, j, to - from + 1, 1], (c, r, ww) => {
      kinds.a.fill(BUILT, r * n + c, r * n + c + ww);
      write(tCover, gl.TEXTURE_2D_ARRAY, c, r, 0, ww, 1, line, [0, 0, ww, 1], 0, 0, gl.RGBA, gl.UNSIGNED_BYTE);
    });
  }
}
const lights = new Set();
// the surveyed heights of the tiles within twenty kilometres
function further(E, N_) {
  const [a, b] = height.tileOf(E - 19000, N_ - 19000),
    [c, d] = height.tileOf(E + 19000, N_ + 19000),
    [m, n] = height.tileOf(E, N_);
  // (the worker lets go of those a little further off: loadLight() in height.js)
  for (const k of lights) {
    const [A, B] = k.split('_');
    if (Math.max(Math.abs(A - m), Math.abs(B - n)) > 3) lights.delete(k);
  }
  for (let B = b; B <= d; B++)
    for (let A = a; A <= c; A++) {
      const k = A + '_' + B;
      if (lights.has(k)) continue;
      lights.add(k);
      const e = height.WEST + A * height.SIDE,
        n = height.SOUTH + B * height.SIDE;
      ask(hands[0], { do: 'light', A, B }, (o) => o.came && levels[3].spoil(e, n, e + height.SIDE, n + height.SIDE));
      return;
    }
}
let steady = 0;
/** Once a frame. up: metres of the eye above the ground. now: a still, which wants all there is at once */
export function stream(eye, up, dt, now) {
  height.rough();
  const [E, N_] = toCountry(eye.x, eye.z);
  C.E = E;
  C.N = N_;
  const t = performance.now();
  while (answers.length && (now || performance.now() - t < 2)) {
    const o = answers.shift(),
      f = waiting.get(o.id);
    waiting.delete(o.id);
    stat.came++;
    if (o.err) {
      console.error('land', o.err);
      f(null);
    } else f(o);
  }
  if (tCover && cover.layers[0].i1 > cover.layers[0].i0) for (const f of fresh.splice(0, now ? 1e9 : 40)) cast(f);
  for (const w of levels) w.look(E, N_);
  for (const w of cover.layers) w.look(E, N_);
  // another month: the rice nearby is worked out anew
  const date = clock.date(),
    { month } = date;
  cover.uniforms.uGreen.value = greenness(E, N_, date);
  if (month !== uniforms.uMonth.value) {
    uniforms.uMonth.value = month;
    cover.layers[0].spoil(E - 1e3, N_ - 1e3, E + 1e3, N_ + 1e3);
  }
  // what is furthest behind comes first, the wide windows before the fine ones
  const list = [];
  for (const w of levels) if (w.l > 0 || up < 700) list.push([w.inside() / (w.n * w.step * 0.5) + (4 - w.l) * 0.02, w, 0]);
  for (const w of cover.layers)
    if (w.l > 0 || up < 500) list.push([w.inside() / (w.n * w.step * 0.5) + 0.05 + (4 - w.l) * 0.03 + (w.l ? 0 : 0.1), w, 1]);
  list.sort((a, b) => a[0] - b[0]);
  for (const [, w, k] of list) {
    const h = hands[k];
    if (h.busy - (h === hands[1] ? guests : 0) >= (hands[0] === hands[1] ? 3 : 2)) continue;
    const q = w.next();
    if (!q) continue;
    if (k === 0) ask(h, { do: 'heights', l: w.l, step: w.step, r: q.r }, (o) => (o ? takeHeights(w, q, o) : w.lost(q)));
    else
      ask(h, { do: w.l ? 'tint' : 'close', step: w.step, fine: w.l < 3, month, r: q.r }, (o) =>
        o ? takeCover(w, q, o) : w.lost(q),
      );
  }
  if (levels[2].reach > 0 && hands[0].busy < 2) further(E, N_);
  // what has newly come into reach is let in by and by
  steady = 0;
  for (const w of [...levels, ...cover.layers]) {
    const r = Math.max(0, w.inside() - w.step * 2);
    w.reach = now || !dt ? r : r < w.reach ? r : Math.min(r, w.reach + r * dt * 1.6 + w.step);
    steady += w.reach < r;
  }
  place();
  cover.place();
}
/** How much of the land round a place of the scene is there, 0 to 1: its shape and its colours */
export function share(x, z) {
  const [E, N_] = toCountry(x, z),
    all = [...levels, ...cover.layers].filter((w) => w.l); // the finest reach 300 m and come by the way
  return all.reduce((s, w) => s + w.share(E, N_), 0) / Math.max(1, all.length);
}
/** Is there land to be seen round a place of the scene, and not open sea: the shape and the colours of the wide windows half out, of the finer
 *  ones a beginning. What is still missing then comes unnoticed */
export function shown(x, z) {
  const [E, N_] = toCountry(x, z);
  return [levels, cover.layers].every((L) => L.every((w) => !w.l || w.share(E, N_) >= (w.l > 1 ? 0.5 : 0.25)));
}
export const busy = () => waiting.size > 0 || answers.length > 0;
