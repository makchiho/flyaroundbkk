// The map in squares, as pictures ready to be laid down: asks the drawing worker for those that are missing and shows what there is of
// the coarser ones meanwhile. Shared by the small map and the large one.
export const SIZE = 256; // pixels of the screen
const s = Math.min(2, Math.max(1, Math.ceil((globalThis.devicePixelRatio || 1) - 0.25))),
  have = new Map(), // 'level/i/j' -> { b: picture or null while it is on its way, t: when it was last used }
  asked = new Map();
let worker = null,
  local = null,
  id = 0,
  MOST = 180;
export const level = (k) => Math.max(-1, Math.min(12, Math.round(Math.log2(k)))); // the whole power of two nearest to so many metres a pixel
const start = () => {
  if (worker || local) return;
  if (typeof OffscreenCanvas === 'undefined' || !OffscreenCanvas.prototype.transferToImageBitmap) {
    local = import('./ink-worker.js'); // older browsers draw it here
    return;
  }
  worker = new Worker(new URL('js/play/hud/ink-worker.js', document.baseURI), { type: 'module', name: 'map' });
  worker.onerror = (e) => console.error('map', e.message);
  worker.onmessage = ({ data }) => {
    const key = asked.get(data.id);
    if (!data.more) asked.delete(data.id);
    if (data.err) {
      if (data.err !== 'dropped') console.warn('map', data.err);
      if (data.err === 'dropped') have.delete(key);
      return;
    }
    if (data.b) arrived(key, data.b);
  };
};
function arrived(key, b) {
  have.get(key)?.b?.close?.(); // the same square without its hills
  have.set(key, { b, t: performance.now() });
  fresh.n++;
}
/** How many squares are still on their way */
export const awaited = () => asked.size;
export const fresh = { n: 0 }; // counts up whenever a square has arrived
function ask(key, z, i, j) {
  start();
  have.set(key, { b: null, t: performance.now() });
  const k = 2 ** z,
    m = { id: ++id, E: i * SIZE * k, N: (j + 1) * SIZE * k, k, size: SIZE, s };
  if (worker) {
    asked.set(m.id, key);
    worker.postMessage(m);
  } else
    local
      .then((L) =>
        L.square(
          m,
          (n) => Object.assign(document.createElement('canvas'), { width: n, height: n }),
          (c) => c && arrived(key, c),
        ),
      ) // prettier-ignore
      .catch((e) => console.warn('map', e));
}
const tidy = () => {
  if (have.size <= MOST) return;
  const old = [...have].filter(([, v]) => v.b).sort((a, b) => a[1].t - b[1].t); // prettier-ignore
  for (const [k, v] of old.slice(0, have.size - MOST)) (v.b.close?.(), have.delete(k));
};
/** Lays the squares that cover a box onto g, whose axes are metres east and metres SOUTH; k: metres a pixel. -> whether all were there */
export function lay(g, E0, N0, E1, N1, k, ahead = 0) {
  const z = level(k),
    now = performance.now(),
    side = SIZE * 2 ** z;
  let whole = true;
  for (let j = Math.floor(N0 / side) - ahead; j <= Math.floor(N1 / side) + ahead; j++)
    for (let i = Math.floor(E0 / side) - ahead; i <= Math.floor(E1 / side) + ahead; i++) {
      const key = `${z}/${i}/${j}`,
        v = have.get(key),
        seen = i * side < E1 && (i + 1) * side > E0 && j * side < N1 && (j + 1) * side > N0;
      if (!v) ask(key, z, i, j);
      if (v) v.t = now;
      if (!seen) continue;
      const E = i * side,
        N = (j + 1) * side;
      if (v?.b) {
        g.drawImage(v.b, E, -N, side * 1.002, side * 1.002);
        continue;
      }
      whole = false;
      // a coarser one in its place, cut to fit; or the finer ones, when the map has just drawn back
      let any = false;
      for (let up = 1; up < 5 && !any; up++) {
        const p = have.get(`${z + up}/${i >> up}/${j >> up}`);
        if (!p?.b) continue;
        const n = 1 << up,
          w = p.b.width / n;
        g.drawImage(p.b, (i & (n - 1)) * w, (n - 1 - (j & (n - 1))) * w, w, w, E, -N, side * 1.002, side * 1.002);
        any = true;
      }
      for (let down = 1; down < 3 && !any; down++) {
        const n = 1 << down,
          w = side / n;
        for (let a = 0; a < n * n; a++) {
          const x = a % n,
            y = Math.floor(a / n),
            p = have.get(`${z - down}/${i * n + x}/${j * n + y}`);
          if (p?.b) (g.drawImage(p.b, E + x * w, -(j * side + (y + 1) * w), w * 1.002, w * 1.002), (any = true));
        }
      }
      // nothing at all: one large square first (the newest question is answered first), it serves until the others come
      if (!any && z < 11) {
        const far = `${z + 2}/${i >> 2}/${j >> 2}`;
        if (!have.has(far)) ask(far, z + 2, i >> 2, j >> 2);
      }
    }
  tidy();
  return whole;
}
