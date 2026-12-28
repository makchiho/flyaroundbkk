// What the coarser meshes of the ground change in the picture, with the eye and the clock standing still: for the page of stage.cjs, as a view of see.sh:
//   tools/dev/ground/see.sh NAME "const {step}=await import(new URL('tools/dev/ground/step.js',document.baseURI)); await step({E:..,N:..,up:..,yaw:..,pit:..,h:..})"
// Draws it as it is, once more the same (what differs then is not the meshes: `same`), and with every square full (`full`). Says how many dots in a million differ
// by more than 8, 24 and 64 of 255, and the greatest. MARK=1 leaves the difference, four times as strong, as the picture.
import { stat } from '../../../js/land/coarse.js';
export async function step(view, name = '') {
  const { E, look } = window,
    c = E.renderer.domElement,
    g = new OffscreenCanvas(c.width, c.height).getContext('2d', { willReadFrequently: true }),
    shot = () => {
      E.frame(0, E.camera.position, 1);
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
  const now = shot(),
    again = shot();
  stat.full = true;
  shot();
  const full = shot();
  stat.full = false;
  shot();
  const back = shot();
  console.log('STEP ' + JSON.stringify({ name, same: against(now, again), full: against(now, full), back: against(now, back) }));
}
