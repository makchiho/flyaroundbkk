// The photographed grounds (js/shade/land-soil.js) on the graphics card, and the colour of the earth in this part of the country.
import * as THREE from 'three';
import { blob, again } from '../data.js';
import { noise, smooth, mix } from './noise.js';
import { list } from '../th/list.js';
import { site } from '../th/site.js';
export const soil = {
  tSoil: { value: null },
  uEarth: { value: new THREE.Vector3(0.2, 0.13, 0.075) },
  uSand: { value: new THREE.Vector3(0.52, 0.44, 0.32) },
  uStone: { value: new THREE.Vector3(0.4, 0.37, 0.32) },
  uStoneOwn: { value: new THREE.Vector3(0.4, 0.37, 0.32) }, // of a place that names its own (`rock` in place.js)
  uStoneAt: { value: new THREE.Vector4(0, 0, 0, 0) }, // its middle in the scene, how far its rock goes, 1: there is one
};
const LAYERS = 16;
export const loadSoil = (renderer, phone) => again(() => load(renderer, phone));
async function load(renderer, phone) {
  // unpacked once: cut straight from the file it would be unpacked anew for each of the sixteen
  const b = await createImageBitmap(await blob(phone ? 'th/soils.webp' : 'th/soil.webp'), {
      premultiplyAlpha: 'none',
      colorSpaceConversion: 'none',
    }),
    n = phone ? 256 : 512,
    io = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' },
    t = new THREE.DataArrayTexture(null, n, n, LAYERS),
    gl = renderer.getContext();
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = phone ? 2 : 8;
  t.generateMipmaps = true; // asks for room for them
  t.source.dataReady = false;
  t.needsUpdate = true;
  renderer.initTexture(t);
  for (let i = 0; i < LAYERS; i++) {
    const p = await createImageBitmap(b, 0, i * n, n, n, io).catch((e) => {
      b.close();
      t.dispose();
      throw e;
    });
    renderer.state.activeTexture(gl.TEXTURE0);
    renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY, renderer.properties.get(t).__webglTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, n, n, 1, gl.RGBA, gl.UNSIGNED_BYTE, p);
    if (i === LAYERS - 1) gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    p.close();
  }
  b.close();
  soil.tSoil.value = t;
}
// Grey clay round the Gulf, red laterite and pale sand on the Isan plateau, red-brown hills in the north and west, yellow-red in the south
const CLAY = [0.17, 0.128, 0.086],
  RED = [0.3, 0.128, 0.055],
  PALE = [0.36, 0.25, 0.15],
  BROWN = [0.235, 0.125, 0.065],
  SOUTH = [0.32, 0.175, 0.08];
// Rock: limestone almost everywhere, sandstone on the plateau, granite on some islands and on the west coast of Phuket
const LIME = [0.4, 0.37, 0.32],
  SANDSTONE = [0.4, 0.31, 0.2],
  GRANITE = [0.38, 0.315, 0.245];
const box = (E, N, w, s, e, n, soft) =>
  smooth(w - soft, w, E) * smooth(e + soft, e, E) * smooth(s - soft, s, N) * smooth(n + soft, n, N);
export const graniteAt = (E, N) =>
  Math.max(
    box(E, N, -78000, -495000, -40000, -395000, 8000), // Samui, Pha Ngan, Tao; the Ang Thong islands west of them are limestone
    box(E, N, -325000, -590000, -300000, -552000, 15000), // Similan
    box(E, N, -260000, -680000, -238000, -590000, 14000), // Phuket; the bay of Phang Nga is limestone
    box(E, N, 96000, -140000, 109000, -125000, 4000), // Samet
  );
let own = null;
/** the rock of a place that names it: rock: { tint: 0xae9c7e, r: 400 } in place.js */
export function stoneAt(E, N, O) {
  own ??= list.filter((p) => p.rock).map((p) => ({ ...p.rock, ...site(p), c: new THREE.Color(p.rock.tint) }));
  let best = null,
    least = 20000;
  for (const p of own) {
    const d = Math.hypot(p.E - E, p.N - N) - p.r;
    if (d < least) [best, least] = [p, d];
  }
  if (best) {
    soil.uStoneOwn.value.set(best.c.r, best.c.g, best.c.b);
    soil.uStoneAt.value.set(best.E - O.x, -best.N - O.z, best.r, 1);
  } else soil.uStoneAt.value.w = 0;
}
/** country metres */
export function earthAt(E, N) {
  const isan = smooth(110000, 190000, E - 0.15 * N),
    north = smooth(170000, 290000, N) * (1 - isan),
    south = smooth(-160000, -260000, N),
    sandy = isan * smooth(-0.3, 0.5, noise(E / 21000, N / 21000, 91)),
    c = [0, 1, 2].map((i) => mix(mix(mix(CLAY[i], BROWN[i], north), mix(RED[i], PALE[i], sandy), isan), SOUTH[i], south));
  soil.uEarth.value.set(...c);
  const g = graniteAt(E, N);
  soil.uStone.value.set(...[0, 1, 2].map((i) => mix(mix(LIME[i], SANDSTONE[i], isan), GRANITE[i], g)));
  // white coral sand on the islands of the south, yellow round the head of the Gulf, brown on the banks of rivers inland
  const inland = smooth(-20000, 90000, N),
    white = Math.max(smooth(-240000, -420000, N), 1.25 * box(E, N, 96000, -140000, 109000, -125000, 4000)); // and the glassy white one of Samet
  soil.uSand.value.set(
    ...[0, 1, 2].map((i) => mix(mix([0.5, 0.4, 0.27][i], [0.43, 0.33, 0.22][i], inland), [0.55, 0.455, 0.335][i], white)),
  );
}
