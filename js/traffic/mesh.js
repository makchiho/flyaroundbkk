// The modelling kit for the vehicles (clay.js), and what it makes of itself for three.js.
import * as THREE from 'three';
import { Mesh as Clay } from './clay.js';
export { mix, ss, curve } from './clay.js';
const N = 12;
export class Mesh extends Clay {
  geo() {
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
    return g;
  }
}
