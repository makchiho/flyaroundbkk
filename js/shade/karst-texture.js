// The wall of js/shade/karst-map.js on the graphics card, one for the whole page, worked out in a worker the first time somebody asks for it:
//   uniforms: { tKarst: karst(small) }      and KARST_GLSL of js/shade/limestone.js in the shader. Until it is there the wall is flat
import * as THREE from 'three';
let shared = null;
export function karst(small = false) {
  if (shared) return shared;
  const flat = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
  flat.needsUpdate = true;
  shared = { value: flat };
  if (typeof Worker === 'undefined') return shared;
  const n = small ? 512 : 1024,
    w = new Worker(new URL('./karst-worker.js', import.meta.url), { type: 'module' });
  shared.done = new Promise((ok) => {
    w.onmessage = ({ data }) => {
      const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.magFilter = THREE.LinearFilter;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.generateMipmaps = true;
      t.anisotropy = small ? 2 : 8;
      t.needsUpdate = true;
      // the picture stays on the card only
      t.onUpdate = () => (t.image.data = null);
      shared.value = t;
      flat.dispose();
      w.terminate();
      ok(true);
    };
    w.onerror = (e) => (console.error('karst', e.message), ok(false));
    w.postMessage(n);
  });
  return shared;
}
