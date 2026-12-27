// One mesh, two programs. Where one shader paints dozens of surfaces, the compiler of Windows needs far longer for it than for its two halves
// (Chatuchak: more than a minute against twelve seconds). own(i) says which corners belong to the second half; m paints them. Their triangles
// hang on the mesh they were made with and come and go with it. The shadow is still cast by the whole, and whoever reads o.g still finds all of it.
import * as THREE from 'three';
export function split(o, own, m) {
  const { g } = o,
    all = g.index.array,
    parts = [[], []];
  for (let i = 0; i < all.length; i += 3) parts[own(all[i]) ? 1 : 0].push(all[i], all[i + 1], all[i + 2]);
  if (!parts[1].length) return o;
  const [rest, mine] = parts.map((list) => {
    const q = g.isInstancedBufferGeometry ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry();
    for (const k in g.attributes) q.setAttribute(k, g.attributes[k]);
    q.setIndex(new THREE.BufferAttribute(new all.constructor(list), 1));
    q.boundingSphere = g.boundingSphere;
    // as many copies as the whole has at the moment
    if (g.isInstancedBufferGeometry) Object.defineProperty(q, 'instanceCount', { get: () => g.instanceCount });
    return q;
  });
  const b = new THREE.Mesh(mine, typeof m === 'function' ? m() : m);
  b.matrixAutoUpdate = false;
  b.renderOrder = o.a.renderOrder;
  o.a.geometry = rest;
  o.a.add(b);
  return o;
}
