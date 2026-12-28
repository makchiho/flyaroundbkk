// Which mesh paints this dot? (await import('…/tools/dev/sky/pick.js')).pick(B, x, y, n): x, y from 0 to 1 from the top left; the first n surfaces, one
// behind the other. Halves of the scene are hidden until one mesh is left. For two walls that fight for the same place.
const half = (h) =>
  (h & 0x8000 ? -1 : 1) * (h & 0x7c00 ? 2 ** (((h >> 10) & 31) - 25) * (1024 + (h & 1023)) : (h & 1023) * 2 ** -24);
export function pick(B, x, y, n = 3) {
  const { E, C } = B,
    out = [],
    gone = [];
  // the dot with its depth, straight from the scene's own picture, without lens and smoothing
  const T = E.dbg.T.main,
    px = [Math.floor(x * T.width), Math.floor((1 - y) * T.height)],
    look = () => {
      E.renderer.setRenderTarget(T);
      E.renderer.setClearColor(0, 1);
      E.renderer.clear();
      E.renderer.render(E.scene, E.camera);
      const a = new Uint16Array(4); // half floats
      E.renderer.readRenderTargetPixels(T, px[0], px[1], 1, 1, a);
      return [...a].map(half);
    },
    same = (a, b) => a.every((q, i) => Math.abs(q - b[i]) < 1e-3 + Math.abs(b[i]) * 0.02);
  for (let k = 0; k < n; k++) {
    let L = [];
    E.scene.traverseVisible((o) => (o.isMesh || o.isPoints || o.isLine) && L.push(o));
    const base = look(),
      off = (l, v) => l.forEach((o) => (o.visible = v));
    while (L.length > 1) {
      const a = L.slice(0, L.length >> 1),
        b = L.slice(L.length >> 1);
      off(a, false);
      const s = same(look(), base);
      off(a, true);
      L = s ? b : a;
    }
    const o = L[0];
    off([o], false);
    const after = look();
    out.push({ name: o.name || o.type, mat: o.material.name || o.material.type, order: o.renderOrder, side: o.material.side, polygonOffset: o.material.polygonOffset, parent: o.parent?.name, colour: base.map((q) => +q.toFixed(3)), behind: after.map((q) => +q.toFixed(3)), changes: !same(after, base), user: Object.keys(o).filter((q) => !/^(is|_)/.test(q)).slice(-6).join(' ') }); // prettier-ignore
    gone.push(o);
  }
  gone.forEach((o) => (o.visible = true));
  return out;
}
