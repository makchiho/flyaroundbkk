// The photographed grounds (js/shade/land-soil.js) on the graphics card, and the colour of the earth in this part of the country.
import * as THREE from 'three';
import { grab } from '../data.js';
import { noise, smooth, mix } from './noise.js';
export const soil = {
  tSoil: { value: null },
  uEarth: { value: new THREE.Vector3(0.2, 0.13, 0.075) },
  uSand: { value: new THREE.Vector3(0.52, 0.44, 0.32) },
};
const LAYERS = 16;
export async function loadSoil(renderer, phone) {
  const r = await grab(phone ? 'th/soils.webp' : 'th/soil.webp');
  if (!r.ok) throw new Error('soil ' + r.status);
  // unpacked once: cut straight from the file it would be unpacked anew for each of the sixteen
  const b = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }),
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
    const p = await createImageBitmap(b, 0, i * n, n, n, io);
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
/** country metres */
export function earthAt(E, N) {
  const isan = smooth(110000, 190000, E - 0.15 * N),
    north = smooth(170000, 290000, N) * (1 - isan),
    south = smooth(-160000, -260000, N),
    sandy = isan * smooth(-0.3, 0.5, noise(E / 21000, N / 21000, 91)),
    c = [0, 1, 2].map((i) => mix(mix(mix(CLAY[i], BROWN[i], north), mix(RED[i], PALE[i], sandy), isan), SOUTH[i], south));
  soil.uEarth.value.set(...c);
  // white coral sand on the islands of the south, yellow round the head of the Gulf, brown on the banks of rivers inland
  const inland = smooth(-20000, 90000, N),
    white = smooth(-240000, -420000, N);
  soil.uSand.value.set(
    ...[0, 1, 2].map((i) => mix(mix([0.5, 0.4, 0.27][i], [0.43, 0.33, 0.22][i], inland), [0.55, 0.455, 0.335][i], white)),
  );
}
