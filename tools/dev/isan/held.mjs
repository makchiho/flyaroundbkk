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

// thousands of triangles of each part that lie on the card just now, the heaviest first: name, how many, at which level, how far it is drawn finer
export async function parts() {
  const { standing } = await import('../../../js/th/index.js'), all = {}, pools = new Set(), names = {}; // prettier-ignore
  for (const o of standing.values()) {
    pools.add(o.pool);
    for (const p of o.parts) names[p.k] = p.name;
  }
  for (const p of pools)
    for (const g of p.pages ?? [])
      for (const e of [...g.near, ...g.far]) {
        const k = (e.set?.name ?? names[e.k] ?? e.k) + (g.far.includes(e) ? ' far' : ' ' + (e.level ?? ''));
        all[k] = (all[k] || 0) + (e.count || 0) / 3e3;
      }
  return JSON.stringify(Object.entries(all).sort((a, b) => b[1] - a[1]).slice(0, 24).map(([n, v]) => n + ' ' + v.toFixed(1))); // prettier-ignore
}
