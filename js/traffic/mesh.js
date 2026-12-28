// The modelling kit (kit.js) and the geometry it ends in: a vertex is twelve floats: position, normal, colour (aC), surface kind + 32 x part (aM),
// two free numbers for the shader (aW).
import * as THREE from 'three';
import { scrap } from '../row.js';
import { Kit, N } from './kit.js';
export { mix, ss, curve } from './kit.js';
function given() {
  scrap(this.array);
  this.array = null;
}
export class Mesh extends Kit {
  /** last: nothing more is made with this one, so that its workshop, a megabyte, can go */
  geo(last = false) {
    const g = new THREE.BufferGeometry(),
      b = new THREE.InterleavedBuffer(this.v.slice(0, this.nv * N), N);
    [
      ['position', 3, 0],
      ['normal', 3, 3],
      ['aC', 3, 6],
      ['aM', 1, 9],
      ['aW', 2, 10],
    ].forEach(([k, n, o]) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, n, o)));
    g.setIndex(
      new THREE.BufferAttribute(this.nv < 65536 ? new Uint16Array(this.i.subarray(0, this.ni)) : this.i.slice(0, this.ni), 1),
    );
    if (last) {
      // and once the graphics card has the shape, its arrays. three.js asks for the sphere when it sorts, which is after the shadows were drawn
      g.computeBoundingSphere();
      b.onUploadCallback = g.index.onUploadCallback = given;
      scrap(this.v);
      scrap(this.i);
    }
    return g;
  }
}
