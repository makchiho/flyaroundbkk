// Shapes for three.js. The kits of the places (oldtown/mk.js, arun/clay.js, pho/mesh.js) only fill lists of numbers, so that they can work in the yard as well;
// here such a list becomes a shape. b: a kit, or what its raw() gave
//   raw: { a: { name: [numbers, how many to a corner, whole numbers that mean 0..1] }, loose: names that keep a buffer of their own kind, i: corners of
//   the triangles, ball: middle and radius, tris, cut: the triangles of each of two programs, see split.js }
import * as THREE from 'three';
export function geo(b, T = THREE.BufferGeometry) {
  const r = b.raw ? b.raw() : b,
    g = new T();
  for (const [k, [list, n, norm = false]] of Object.entries(r.a))
    g.setAttribute(
      k,
      r.loose === k
        ? new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(list, n), n, 0)
        : new THREE.BufferAttribute(list, n, norm),
    );
  g.setIndex(new THREE.BufferAttribute(r.i, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...r.ball), r.ball[3]);
  if (r.cut) g.userData.cut = r.cut;
  return g;
}
