// Packs and opens the arrays of shapes that sleep, see js/doze.js. { id, what: 'shut' or 'open', list: [{ u: bytes, wide }] }
// -> { id, all: [bytes] } or { id, error }
import * as zip from './zip.js';
onmessage = async ({ data: { id, what, list } }) => {
  try {
    const all = [];
    for (const { u, wide } of list) all.push(await zip[what](u, wide));
    postMessage(
      { id, all },
      all.map((u) => u.buffer),
    );
  } catch (e) {
    postMessage({ id, error: String(e) });
  }
};
