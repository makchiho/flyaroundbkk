// The sheet of signs: two columns of 32 lines. Names of the places in plain letters, the numbers of the sections, and invented stalls.
import * as THREE from 'three';
import { inStrips } from '../../strips.js';
import { NAMES } from './names.js';
const F = "Kanit, Loma, 'Noto Sans Thai', 'Leelawadee UI', Thonburi, sans-serif";
function* paintAll(c, W, H) {
  for (let i = 0; i < NAMES.length; i++) {
    const [th, en, bg, fg, a] = NAMES[i],
      w = H * a; // drawn in true proportion, squeezed into its line
    c.setTransform(W / w, 0, 0, 1, i >= 32 ? W : 0, (i % 32) * H);
    c.fillStyle = bg;
    c.fillRect(0, 0, w, H);
    c.fillStyle = fg;
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    const put = (t, x, s, room, wgt) => {
      c.font = `${wgt} ${s}px ${F}`;
      const k = Math.min(1, room / c.measureText(t).width);
      c.save();
      c.translate(x, H * 0.54);
      c.scale(k, 1);
      c.fillText(t, 0, 0);
      c.restore();
    };
    if (th) {
      put(th, w * 0.27, H * 0.62, w * 0.46, 600);
      put(en, w * 0.74, H * 0.5, w * 0.44, 500);
    } else put(en, w / 2, H * 0.7, w * 0.9, 600);
    if (i % 3 === 2) yield;
  }
}
export function* sheet(slot, aniso = 8) {
  const W = 1024,
    H = 64,
    cv = Object.assign(document.createElement('canvas'), { width: W * 2, height: H * 32 }),
    it = paintAll(cv.getContext('2d'), W, H);
  while (!it.next().done) yield;
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = aniso;
  inStrips(t, () => (slot.value = t));
}
