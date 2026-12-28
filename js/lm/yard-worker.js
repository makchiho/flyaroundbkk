// Builds shapes off the page: { id, shop, what, a } -> { id, o } or { id, fault }, one after the other. See yard.js.
const SHOPS = {
  bridges: () => import('./bridges/yard.js'),
  palace: () => import('./palace/yard.js'),
  lumphini: () => import('./lumphini/yard.js'),
  oldtown: () => import('./oldtown/yard.js'),
  pho: () => import('./pho/yard.js'),
  arun: () => import('./arun/yard.js'),
  aphiwat: () => import('./aphiwat/shapes.js'),
  chatuchak: () => import('./chatuchak/shapes.js'),
};
// the memory of the lists is handed over, not copied
function buffers(o, all = new Set()) {
  if (ArrayBuffer.isView(o)) all.add(o.buffer);
  else if (globalThis.ImageBitmap && o instanceof ImageBitmap) all.add(o);
  else if (o && typeof o === 'object') for (const v of Object.values(o)) buffers(v, all);
  return all;
}
let line = Promise.resolve();
onmessage = ({ data: { id, shop, what, a } }) => {
  line = line.then(async () => {
    try {
      const o = (await SHOPS[shop]())[what](...a);
      postMessage({ id, o }, [...buffers(o)]);
    } catch (e) {
      postMessage({ id, fault: e.stack || String(e) });
    }
  });
};
