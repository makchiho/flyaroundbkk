// What the places near the eye hold on the graphics card, in MB, page by page of kit/pool.js, and what of the rest is heaviest. For play.js, standing there:
//   js=return (await import('/NAME/tools/dev/isan/held.mjs')).held()
export function held() {
  const { scene, renderer } = window.B.E, seen = new Set(), rest = {}; // prettier-ignore
  let pages = 0, pools = 0, arrays = 0, other = 0; // prettier-ignore
  scene.traverse((o) => {
    const q = o.geometry;
    if (!q || seen.has(q)) return;
    seen.add(q);
    let card = 0, page = false; // prettier-ignore
    for (const a of [...Object.values(q.attributes), q.index])
      if (a) {
        if (a.isGLBufferAttribute) page = true;
        card += a.count * a.itemSize * (a.elementSize || a.array?.BYTES_PER_ELEMENT || 4);
        arrays += (a.array || a.data?.array)?.byteLength || 0;
      }
    if (page) (pages++, (pools += card));
    else {
      other += card;
      const n = o.name || o.parent?.name || o.material?.name || o.type;
      rest[n] = (rest[n] || 0) + card;
    }
  });
  const mb = (n) => +(n / 1e6).toFixed(1);
  return JSON.stringify({ places: mb(pools), pages, rest: mb(other), arrays: mb(arrays), textures: renderer.info.memory.textures, heap: mb(performance.memory?.usedJSHeapSize || 0), most: Object.entries(rest).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n, v]) => `${n} ${mb(v)}`) }); // prettier-ignore
}
