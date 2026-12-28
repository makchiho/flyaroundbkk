// The underground, for whoever rides in it: while the train runs below the streets it lies DEEP metres under them (index.js: placeCar), and round it
// goes the wall of the tunnel with its lamps, which opens at the stations to a lit platform with the name on the wall. All of it is one ribbon along the
// track, laid anew as the train goes on; the corners stand at whole steps of the line, so that the wall itself stands still. One gets on and off
// from the street, there is nothing to walk about in down there.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { hooks } from '../../hooks.js';
import { shared } from './skin.js';
import { O } from '../../land/frame.js';
const { max, min, abs, floor, ceil } = Math;
export const DEEP = -16;
/** does a train of the city whose middle is at s run below the street there? */
export const below = (line, s, way) => !!line.rails && line.track(s, way)[1] < 1;
export const buried = (q) => !!q.line?.rails && q.line.lie(q.s, 1)[1] < 0;

const STEP = 2.5, // metres from ring to ring
  HALF = 46, // of a platform
  PAST = 75, // so far it goes on in the dark before and behind the train
  MOST = 160,
  // a ring, from the middle of the floor over the side of the platform and back: [across, up] in the tunnel, and in a station
  RING = [
    [0, -0.35, 0, -0.35],
    [1.5, -0.35, 1.64, -0.35],
    [2.35, 0.55, 1.64, 1],
    [2.5, 0.9, 1.66, 1.04],
    [2.7, 1.6, 5.4, 1.05],
    [2.75, 2.2, 5.6, 1.1],
    [2.4, 3.35, 5.6, 3.7],
    [1.2, 4.45, 5.2, 3.95],
    [0, 4.75, 0, 4.4],
    [-1.2, 4.45, -2.2, 4.4],
    [-2.4, 3.35, -2.7, 3.7],
    [-2.75, 2.2, -2.7, 2.2],
    [-2.35, 0.55, -2.7, 0.6],
    [-1.5, -0.35, -2.68, -0.35],
    [0, -0.35, 0, -0.35],
  ],
  N = RING.length;
const VS = `
attribute vec4 aAt; // along the line, across, up, how much station
varying vec4 vAt; varying vec3 vR;
void main() {
  vAt = aAt;
  vec4 q = modelViewMatrix * vec4(position, 1.);
  vR = q.xyz;
  gl_Position = projectionMatrix * q;
}`;
const FS = `
varying vec4 vAt; varying vec3 vR;
uniform sampler2D tNoise, tName;
uniform vec4 uTrain;  // its middle along the line, half its length, how wide the name is, the colour of the line as a hue of 0..1
uniform vec3 uTint;
float line(float x, float w, float p) { return clamp((w * .5 - abs(x)) / p + .5, 0., 1.) * min(1., w / p); }
void main() {
  float s = vAt.x, r = vAt.y, y = vAt.z;
  vec3 N = normalize(cross(dFdx(vR), dFdy(vR)));
  float ps = fwidth(s) + 1e-4, py = fwidth(y) + fwidth(r) * .5 + 1e-4, up = abs(r);
  vec4 n = texture2D(tNoise, vec2(s * .043, (y + r) * .11)), g = texture2D(tNoise, vec2(s * .31, (y - r) * .37));
  // the tunnel: rings of concrete, cables along the walls, a lamp every twelve metres
  vec3 a = vec3(.30, .29, .27) * (.62 + .5 * n.r + .22 * (g.g - .5));
  float ring = line(fract(s / 1.25 + .5) - .5, .03, ps / 1.25);
  a *= 1. - .55 * ring;
  float wall = smoothstep(2., 2.3, up);
  for (int i = 0; i < 4; i++) a *= 1. - .6 * wall * line(y - 1.02 - float(i) * .17, .07, py);
  a = mix(a, vec3(.09, .085, .08) * (.6 + .7 * g.r), step(y, -.3));
  a = mix(a, vec3(.35, .33, .31), step(y, -.3) * line(up - .7175, .08, py));
  float k = (fract(s / 12.) - .5) * 12., hang = y - 3.05;
  float d2 = k * k + hang * hang + .16;
  vec3 cool = vec3(.88, .96, 1.), warm = vec3(1., .88, .70);
  vec3 c = a * cool * (.55 / d2 + .035) * mix(.35, 1., wall);
  c += cool * 3.2 * line(k, 1.1, ps) * line(hang, .09, py) * wall;
  // light from the windows of the train runs along with it
  float by = smoothstep(uTrain.y + 1., uTrain.y - 1., abs(s - uTrain.x));
  c += a * warm * by * smoothstep(1., 1.9, y) * smoothstep(3.7, 2.7, y) * wall * .22;
  if (vAt.w > .001) {
    // a station: tiles, a band in the colour of the line with the name on it, lamps over the platform
    float back = step(5.5, r) + step(r, -2.6), deck = step(1.6, r) * step(y, 1.12) * step(1.03, y), low = step(y, 1.0);
    vec3 b = vec3(.62, .60, .56) * (.93 + .1 * n.g);
    vec2 t = vec2(s / .6, y / .3), w = vec2(ps / .6, py / .3);
    b *= 1. - .22 * back * max(line(fract(t.x) - .5, .03, w.x), line(fract(t.y) - .5, .05, w.y));
    b = mix(b, uTint, back * step(2.2, y) * step(y, 2.75));
    float bay = (fract(s / 15. + .5) - .5) * 15.;
    vec2 u = vec2(bay * (DIR) / uTrain.z + .5, (y - 2.2) / .55);
    if (r > 0. && u.x > 0. && u.x < 1. && u.y > 0. && u.y < 1.) b = mix(b, vec3(.95), textureLod(tName, u, 0.).a);
    // posters without a word, and dark doors between them
    float post = back * step(abs(abs(bay) - 5.), 1.1) * step(1.35, y) * step(y, 2.12);
    b = mix(b, mix(vec3(.75, .42, .18), vec3(.12, .38, .42), step(.5, fract(floor(s / 7.5) * .37))) * (.75 + .5 * n.b), post);
    b = mix(b, vec3(.40, .39, .38) * (.85 + .25 * g.r), deck);
    b = mix(b, vec3(.80, .58, .06), deck * line(r - 2.15, .32, py));
    b = mix(b, vec3(.13, .125, .12), low);
    float tube = (line(r - 3.3, .16, py) + line(r + 1.2, .12, py)) * step(3.8, y);
    vec3 e = b * cool * mix(.62, .16, low) * (.75 + .25 * smoothstep(4.4, 1., y)) + cool * 2.6 * tube * step(abs(fract(s / 3.) - .5), .42);
    c = mix(c, e, smoothstep(.45, .55, vAt.w));
  }
  gl_FragColor = vec4(c, 1.);
}`;
let mesh = null,
  uni = null,
  sheet = null,
  written = null;
const P = [0, 0, 0, 0, 0];
function make() {
  const g = new THREE.BufferGeometry(),
    dyn = (n) => new THREE.BufferAttribute(new Float32Array(MOST * N * n), n).setUsage(THREE.DynamicDrawUsage),
    index = [];
  g.setAttribute('position', dyn(3));
  g.setAttribute('aAt', dyn(4));
  for (let i = 0; i < MOST - 1; i++)
    for (let j = 0; j < N - 1; j++) {
      const a = i * N + j;
      index.push(a, a + 1, a + N, a + 1, a + N + 1, a + N);
    }
  g.setIndex(index);
  const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 96 });
  sheet = new THREE.CanvasTexture(c);
  sheet.generateMipmaps = false;
  sheet.minFilter = THREE.LinearFilter;
  uni = { tName: { value: sheet }, uTrain: { value: new THREE.Vector4() }, uTint: { value: new THREE.Vector3(0.02, 0.08, 0.3) }, uDir: { value: 1 } }; // prettier-ignore
  const fs = 'uniform float uDir;\n' + FS.replace('(DIR)', 'uDir');
  mesh = new THREE.Mesh(g, E.mat(VS, fs, uni, { side: THREE.DoubleSide }));
  Object.assign(mesh, { frustumCulled: false, name: 'transit under', visible: false });
  E.scene.add(mesh);
}
function write(q) {
  if (written === q) return;
  written = q;
  const c = sheet.image,
    x = c.getContext('2d'),
    font = getComputedStyle(document.body).fontFamily || 'sans-serif',
    words = [q.th, q.en].filter(Boolean).join('   ');
  x.clearRect(0, 0, c.width, c.height);
  x.fillStyle = '#fff';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  let size = 60;
  do x.font = `600 ${size}px ${font}`;
  while (x.measureText(words).width > 1000 && (size -= 4) > 20);
  x.fillText(words, 512, 50);
  sheet.needsUpdate = true;
}
/** the wall round a train of that line whose middle is at s, long metres long; null: nobody is down there */
export function dig(line, s, way, long) {
  if (!line) {
    if (mesh) mesh.visible = false;
    shared.uUnder.value = 0;
    return;
  }
  if (!mesh) make();
  const from = ceil((s - long / 2 - PAST) / STEP),
    to = min(floor((s + long / 2 + PAST) / STEP), from + MOST - 3),
    n = to - from + 1,
    A = mesh.geometry.attributes,
    pos = A.position.array,
    at = A.aAt.array,
    stops = line.stations.filter((q) => abs(q.s - s) < long / 2 + PAST + HALF),
    base = floor(s / 3000) * 3000; // so that single numbers are fine enough on the card
  line.course.at(s, P);
  const [E0, N0] = P;
  let q = null;
  for (let i = -1; i <= n; i++) {
    const end = i < 0 || i === n, // a lid at either end, in the dark
      x = (from + max(0, min(n - 1, i))) * STEP,
      stop = stops.find((p) => abs(p.s - x) < HALF),
      side = stop ? line.doors(stop, way) * way : 1,
      o = line.track(x, way)[0];
    if (stop && (!q || abs(stop.s - s) < abs(q.s - s))) q = stop;
    line.course.at(x, P);
    for (let j = 0; j < N; j++) {
      const R = RING[j],
        r = end ? 0 : stop ? R[2] : R[0],
        y = end ? 1.5 : stop ? R[3] : R[1],
        a = ((i + 1) * N + j) * 3,
        b = ((i + 1) * N + j) * 4,
        off = o - r * side; // to the left of the course
      pos[a] = P[0] - P[3] * off - E0;
      pos[a + 1] = y;
      pos[a + 2] = -(P[1] + P[2] * off - N0);
      at[b] = x - base;
      at[b + 1] = r;
      at[b + 2] = y;
      at[b + 3] = stop && !end ? 1 : 0;
    }
  }
  mesh.geometry.setDrawRange(0, (n + 1) * (N - 1) * 6);
  for (const k of ['position', 'aAt']) {
    A[k].clearUpdateRanges();
    A[k].addUpdateRange(0, (n + 2) * N * A[k].itemSize);
    A[k].needsUpdate = true;
  }
  mesh.position.set(E0 - O.x, DEEP, -N0 - O.z);
  mesh.updateMatrixWorld();
  mesh.visible = true;
  shared.uUnder.value = 1;
  uni.uTrain.value.set(s - base, long / 2, 5.9, 0);
  if (q) {
    write(q);
    uni.uDir.value = -line.doors(q, way) * way; // so that it is not read in a mirror
  }
}
// Down there it is night, whatever the hour: put out just before the picture is drawn, and lit again for everything else that asks
const DARK = { uSunCol: [0, 0, 0], uSkyCol: [0.02, 0.022, 0.026], uGndCol: [0.02, 0.02, 0.02] };
let kept = null;
function light() {
  if (!kept) return;
  // (who has been told anew meanwhile keeps that)
  for (const k in DARK) if (E.G[k].value.x === DARK[k][0] && E.G[k].value.y === DARK[k][1]) E.G[k].value.copy(kept[k]);
  if (E.G.uNight.value === 1) E.G.uNight.value = kept.night;
  kept = null;
}
hooks.draw.push(light);
hooks.under.push(() => {
  if (!mesh?.visible) return;
  light();
  kept = { night: E.G.uNight.value };
  for (const k in DARK) ((kept[k] = E.G[k].value.clone()), E.G[k].value.set(...DARK[k]));
  E.G.uNight.value = 1;
});
