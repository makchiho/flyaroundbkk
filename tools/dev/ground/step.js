// What the coarser meshes of the ground change in the picture, with the eye and the clock standing still: for the page of stage.cjs, as a view of see.sh:
//   tools/dev/ground/see.sh NAME "const {step}=await import(new URL('tools/dev/ground/step.js',document.baseURI)); await step({E:..,N:..,up:..,yaw:..,pit:..,h:..})"
// Draws it as it is, once more the same (`same`: must be 0), with every square full (`full`; `more`: triangles that adds; `cast`, `all`:
// those of the hills in the three shadow maps, as it is and full), and with the eye 2 cm higher (`eye`:
// must not be 0; `light`: the mean green, no black picture). How many dots in a million differ by more than 8, 24 and 64 of 255, the greatest, and where.
import { stat } from '../../../js/land/coarse.js';
import { stat as shown } from '../../../js/land/show.js';
import { G, Q } from '../../../js/engine.js';
import { shadowsDirty } from '../../../js/shadows.js';
export async function step(view, name = '') {
  const { E, look } = window,
    c = E.renderer.domElement,
    g = new OffscreenCanvas(c.width, c.height).getContext('2d', { willReadFrequently: true }),
    // from an empty memory, sixteen pictures that begin with the same shift: what is drawn is then the same to the dot, but for the meshes
    shot = () => {
      Q.blind = true;
      E.frame(0, E.camera.position, 1);
      Q.blind = false;
      shadowsDirty(); // else the maps stay as they were drawn before
      G.uFrame.value = 0;
      for (let i = 0; i < 16; i++) E.frame(0, E.camera.position, 1);
      g.drawImage(c, 0, 0);
      return g.getImageData(0, 0, c.width, c.height).data;
    },
    against = (a, b) => {
      const n = [0, 0, 0];
      let most = 0,
        at = 0;
      for (let i = 0; i < a.length; i += 4) {
        const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]));
        if (d > most) [most, at] = [d, i / 4];
        for (const [k, v] of [8, 24, 64].entries()) n[k] += d > v;
      }
      return [...n.map((v) => Math.round((v * 4e6) / a.length)), most, `${at % c.width},${Math.floor(at / c.width)}`];
    };
  await look({ n: 3, ...view });
  // the page's own clock stands, too: leaves, birds and waves go by it
  const T = performance.now(),
    D = Date.now(),
    own = Date.now,
    chance = Math.random;
  performance.now = () => T;
  Date.now = () => D;
  Math.random = () => 0.5;
  const now = shot(),
    tris = E.stat.tris,
    cast = [...shown.cast],
    same = against(now, shot());
  stat.full = true;
  const full = against(now, shot()),
    more = E.stat.tris - tris,
    all = [...shown.cast];
  stat.full = false;
  // the counter-proof: an eye two centimetres higher must be seen
  E.camera.position.y += 0.02;
  E.camera.updateMatrixWorld();
  const eye = against(now, shot());
  E.camera.position.y -= 0.02;
  E.camera.updateMatrixWorld();
  let light = 0;
  for (let i = 0; i < now.length; i += 4) light += now[i + 1];
  delete performance.now;
  Date.now = own;
  Math.random = chance;
  console.log('STEP ' + JSON.stringify({ name, same, full, more, cast, all, eye, light: Math.round((light * 4) / now.length) }));
}
