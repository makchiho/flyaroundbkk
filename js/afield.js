// A long list of copies that never changes (all the signs of a quarter), of which only those are handed to the card that the eye can see:
// what lies well behind it, and what is smaller than a dot, stays out. Refilled when the eye has turned or moved on, as js/props.js does.
//
//   const L = new Afield(geometry, rows, 12, ['iA', 'iB', 'iC'], (rows, i) => metres across, (rows, i) => how thick)     x, y, z of a copy are its first three numbers;
//       with a thickness it has nothing to show from behind but its edge (its yaw is the fourth number): left out there once that is thinner than a dot
//   L.update(eye)     every frame, while it is shown
// The shadows need what stands behind the eye as well: they keep a geometry of their own with all copies.
import * as THREE from 'three';
import { camera, renderer } from './engine.js';
import { stale, version, waits, within } from './sector.js';
const STEP = 12, // metres the eye may move before the list is made anew
  DOT = 0.35; // of a dot of the screen: a lit sign of half a dot is still a spark at night
let number = 0;
const size = new THREE.Vector2();
export class Afield {
  constructor(g, rows, stride, names, across, thick = null) {
    Object.assign(this, { g, rows, stride, number: number++, at: null, ver: -1 });
    this.buf = new THREE.InstancedInterleavedBuffer(new Float32Array(rows.length), stride).setUsage(THREE.DynamicDrawUsage);
    names.forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4)));
    const each = (f) => Float32Array.from({ length: rows.length / stride }, (_, i) => f(rows, i * stride));
    this.across = each(across);
    this.thick = thick && each(thick);
    g.instanceCount = 0;
  }
  update(eye) {
    const { at, rows, stride, across, thick } = this,
      moved = at ? at.distanceTo(eye) : 1e9;
    if (moved < STEP && !stale(this.ver, this.number)) return;
    if (at && waits(this.number)) return;
    this.ver = version();
    this.at = (at || new THREE.Vector3()).copy(eye);
    renderer.getDrawingBufferSize(size);
    const to = this.buf.array,
      dot = (DOT * 2) / (size.y * camera.projectionMatrix.elements[5]); // metres a dot covers one metre away
    let n = 0;
    for (let i = 0, k = 0; i < rows.length; i += stride, k++) {
      const x = rows[i] - eye.x,
        y = rows[i + 1] - eye.y,
        z = rows[i + 2] - eye.z,
        d = Math.sqrt(x * x + y * y + z * z);
      // from behind, further than one walks before the list is made anew
      if (thick && thick[k] < ((d - STEP) * dot) / DOT && x * Math.sin(rows[i + 3]) + z * Math.cos(rows[i + 3]) > STEP + 2)
        continue;
      if (across[k] < (d - STEP) * dot || !within(x, z, STEP + 2 + across[k])) continue;
      for (let j = 0; j < stride; j++) to[n + j] = rows[i + j];
      n += stride;
    }
    this.g.instanceCount = n / stride;
    this.buf.clearUpdateRanges();
    this.buf.addUpdateRange(0, n);
    this.buf.needsUpdate = true;
  }
}
