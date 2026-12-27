// Shapes that only show close by are built at the start and may wait for an hour. Until then their arrays lie here packed, at a third of the room,
// and are opened again when somebody comes near. What the graphics card already has is nobody's business here.
//   doze(g)     a finished shape that is not shown yet. Only for one that nobody reads or writes again after it was made
//   awake(g)    may it be drawn now? Ask well before it is to be seen: the first question opens it, which takes a moment
import * as zip from './zip.js';
const WAIT = 8000, // ms: whoever reads the shape of a new place takes its copy before that (js/play/places.js)
  LOAD = 4e6, // bytes packed at a time
  LEAST = 20000; // bytes; less is not worth it
// (rows that are written every frame never sleep; several shapes can have the same corners, so what is wanted is noted for each buffer)
const wanted = new WeakSet();
const packs = new WeakMap(); // buffer attribute -> { Kind, bytes, size } while it sleeps, { opening } while it is opened
const able = typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';
const STILL = 35044; // THREE.StaticDrawUsage
const holders = (g) =>
  new Set(
    [g.index, ...Object.values(g.attributes)]
      .map((a) => (a?.isInterleavedBufferAttribute ? a.data : a))
      .filter((b) => b && (b.usage ?? STILL) === STILL && !b.isInstancedBufferAttribute && !b.isInstancedInterleavedBuffer),
  );
// The work is done in a worker: in the page every step of it would wait for a picture to be drawn. It goes when there is nothing left to do
const REST = globalThis.matchMedia?.('(pointer:coarse)').matches ? 2500 : 20000; // ms; on phones its fifty megabytes are missed elsewhere
let worker = null,
  count = 0,
  leave = 0;
const asked = new Map(); // number of a question -> [ok, no]
function run(what, list) {
  if (typeof Worker === 'undefined') return Promise.all(list.map(({ u, wide }) => zip[what](u, wide)));
  if (!worker) {
    worker = new Worker(new URL('js/doze-worker.js', document.baseURI), { type: 'module', name: 'doze' });
    worker.onmessage = ({ data: { id, all, error } }) => {
      const [ok, no] = asked.get(id);
      asked.delete(id);
      error ? no(error) : ok(all);
    };
    worker.onerror = (e) => {
      asked.forEach(([, no]) => no(e.message));
      asked.clear();
      worker = null;
    };
  }
  clearTimeout(leave);
  leave = setTimeout(function look() {
    if (asked.size) return void (leave = setTimeout(look, REST));
    worker?.terminate();
    worker = null;
  }, REST);
  return new Promise((ok, no) => {
    asked.set(++count, [ok, no]);
    worker.postMessage({ id: count, what, list }, what === 'shut' ? list.map(({ u }) => u.buffer) : []);
  });
}
export const stat = { asked: 0, shapes: 0, buffers: 0, was: 0, is: 0, opened: 0 }; // for the tools: how many sleep, and their bytes before and after
const line = [];
let busy = false,
  off = false;
/** Pictures of a still page are taken at once: nothing sleeps there */
export const stayAwake = () => (off = true);
export function doze(g) {
  if (!able || off) return;
  if (!g.boundingSphere) g.computeBoundingSphere?.();
  stat.asked++;
  setTimeout(() => {
    line.push(g);
    if (!busy) work();
  }, WAIT);
}
async function work() {
  busy = true;
  while (line.length) {
    // a load: every answer waits for a picture to be drawn, so many go together
    const load = [];
    for (let size = 0; line.length && size < LOAD;) {
      const g = line.shift();
      stat.shapes++;
      for (const b of holders(g)) {
        const a = b.array;
        if (!a || packs.has(b) || wanted.has(b) || a.byteLength < LEAST || load.some((q) => q.b === b)) continue;
        load.push({ b, a, wide: a.BYTES_PER_ELEMENT * (b.stride || b.itemSize) });
        size += a.byteLength;
      }
    }
    if (!load.length) continue;
    let all;
    try {
      all = await run(
        'shut',
        load.map(({ a, wide }) => ({ u: new Uint8Array(a.buffer, a.byteOffset, a.byteLength).slice(), wide })),
      );
    } catch (e) {
      console.error('doze', e);
      continue; // they stay as they are
    }
    load.forEach(({ b, a, wide }, i) => {
      const bytes = all[i];
      // meanwhile it may have been wanted, or have gone to the card
      if (wanted.has(b) || b.array !== a || bytes.length > a.byteLength * 0.8) return;
      packs.set(b, { Kind: a.constructor, bytes, wide });
      stat.buffers++;
      stat.was += a.byteLength;
      stat.is += bytes.length;
      b.array = null;
    });
  }
  busy = false;
}
async function open(list) {
  for (const [, p] of list) p.opening = true;
  try {
    const all = await run(
      'open',
      list.map(([, p]) => ({ u: p.bytes, wide: p.wide })),
    );
    list.forEach(([b, p], i) => {
      b.array = new p.Kind(all[i].buffer);
      packs.delete(b);
      stat.opened++;
    });
  } catch (e) {
    for (const [, p] of list) p.opening = false; // asked again, it is tried again
    console.error('doze', e);
  }
}
export function awake(g) {
  let all = true;
  const shut = [];
  for (const b of holders(g)) {
    wanted.add(b);
    const p = packs.get(b);
    if (!p) continue;
    all = false;
    if (!p.opening) shut.push([b, p]);
  }
  if (shut.length) open(shut);
  return all;
}
