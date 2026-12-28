// Works out the pieces of the windows round the eye (js/land/windows.js): heights and water, what covers the ground, and its colours.
import * as H from './height.js';
import * as paint from './paint.js';
import { work } from './spent.js';
import { offer, points } from './hire.js';
import { woods } from './woods.js';
import { keep as tables } from './built.js';
import { keepPacks } from './mapfiles.js';
import { thrift } from './sources.js';
// On a phone this one does everything, and has little to do it in
const small = globalThis.name === 'land, all in one';
if (small) {
  Object.assign(H.keep, { most: 4, wide: 5 });
  Object.assign(paint.keep, { most: 3, idle: 3000 });
  tables.most = 2;
  thrift.phone = true;
  keepPacks(4);
}
const { WEST, SOUTH, sample, S } = H,
  DRY = -500;
// heights and water for a piece of window l
async function heights({ l, step, r: [i0, j0, w, h] }) {
  const E0 = WEST + i0 * step,
    N0 = SOUTH + j0 * step,
    E1 = E0 + w * step,
    N1 = N0 + h * step,
    a = new Float32Array(w * h * 2);
  let rough = false;
  if (l < 3) await H.need(E0, N0, E1, N1);
  else {
    await H.rough();
    const [a0, b0] = H.midOf(E0, N0),
      [a1, b1] = H.midOf(E1, N1),
      all = [];
    if (l === 3) for (let b = b0; b <= b1; b++) for (let c = a0; c <= a1; c++) all.push(H.loadMid(c, b));
    await Promise.all(all);
  }
  for (let j = 0, q = 0; j < h; j++) {
    const N = N0 + j * step;
    for (let i = 0; i < w; i++, q += 2) {
      const E = E0 + i * step;
      if (l < 3) {
        a[q] = sample(E, N, step);
        // water keeps its level a little way inland, so that its edge is where the ground comes through
        a[q + 1] = S.near ?? DRY;
      } else {
        a[q] = H.levelled(E, N, l === 3 ? H.middling(E, N) : H.distant(E, N), step);
        // out there only the sea is drawn as water; its bed is let down, so that the two are kept apart
        if (a[q] < 0.05 && H.isSea(E, N)) {
          a[q] = -30;
          a[q + 1] = 0;
        } else a[q + 1] = DRY;
      }
    }
  }
  return { a, rough };
}
const light = async ({ A, B }) => ({ came: await H.loadLight(A, B) });
const jobs = { heights, light, woods, ...paint.jobs };
let atWork = 0;
// The widest window with heights of its own reaches over four tiles, the ones close by over one or two: the others are asked for again only after a
// kilometre or more, and there are two of us. A tile is 14 MB
const IDLE = 45000;
let tidied = Date.now();
const tidy = () => {
  if (atWork || Date.now() - tidied < 5000) return;
  tidied = Date.now();
  H.tidy(IDLE);
};
setInterval(tidy, 5000); // and after every piece of work, or one that has always something to do would never get to it
// What other workers may ask of the one that holds the land alone. The ground under the eye goes first: a hired job waits until no piece of the windows
// is asked for, two seconds at the most each time, or trains would never come; and there is one hired job at a time
let line = Promise.resolve(),
  urgent = 0;
const calm = async () => {
    for (const from = Date.now(); urgent && Date.now() - from < 2000;) await new Promise((ok) => setTimeout(ok, 25));
  },
  hired = (f) => (data) => {
    const p = line.then(calm).then(async () => {
      atWork++;
      try {
        return await work(() => f(data));
      } finally {
        atWork--;
        tidy();
      }
    });
    line = p.catch(() => 0);
    return p;
  };
offer(
  {
    points: hired((list) => points(list, H, calm)),
    survey: hired(async (cell) => (await import('../th/roadside/terrain.js')).look(cell)),
  },
  small,
);
onmessage = async ({ data }) => {
  atWork++;
  urgent++;
  try {
    const o = await work(() => jobs[data.do](data));
    postMessage(
      { id: data.id, ...o },
      Object.values(o)
        .filter((v) => ArrayBuffer.isView(v))
        .map((v) => v.buffer),
    );
  } catch (e) {
    postMessage({ id: data.id, err: String(e.stack || e) });
  } finally {
    atWork--;
    urgent--;
    tidy();
  }
};
