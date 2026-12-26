// One street of each kind of house, drawn by the city's own renderer without the city. Quick to load, so most of the looking is done here:
//   node S/tools/page.js NAME out.png js/th/houses/test.html "await view({ street: 'row', x: 8, h: 1.6, yaw: 0, hour: 16 })" ...
// ?near=0 leaves the real geometry out, to see the painted houses alone.
import * as THREE from 'three';
import * as E from '../../engine.js';
import * as weather from '../../mod/weather.js';
import * as signs from '../../mod/signs.js';
import { COMMON } from '../../glsl.js';
import { runJobs, jobs } from '../../hooks.js';
import { typify, REGION } from './rules.js';
import * as near from './near.js';
const P = new URLSearchParams(location.search);
Object.assign(E.Q, { shadow: 2048, tier: 1, keen: !P.has('live'), mirror: false, jobs: 200 });
const cv = document.getElementById('c');
await E.init(cv, true);
E.resize(innerWidth, innerHeight);
const { S, GX, GY } = E;

// ---- the streets: [kind, style, length, depth, height, region, gap] ----
const { BANGKOK: B, CENTRAL: C, NORTH: N, ISAN: I, SOUTH: Z } = REGION;
const STREETS = {
  row: { w: 7, c: 4, list: [[0, 0, 20, 12, 13, B], [0, 0, 5, 14, 10, B], [0, 0, 5, 14, 13, B], [0, 0, 5, 14, 13, B], [0, 0, 16, 11, 9, B], [0, 5, 9, 14, 14, B], [0, 0, 5, 12, 7, B], [2, 0, 14, 11, 16, B]] }, // prettier-ignore
  lane: { w: 4.5, c: 6, list: [[0, 3, 20, 10, 7, B], [0, 4, 8, 8, 4, B], [0, 6, 10, 9, 9, B], [2, 1, 22, 12, 15, B], [0, 3, 15, 10, 9.5, B], [1, 1, 11, 10, 6.5, B, 4], [2, 4, 14, 11, 8, B, 3]] }, // prettier-ignore
  old: { w: 7, c: 5, list: [[0, 1, 24, 10, 7, C], [0, 1, 12, 9, 6.6, C], [0, 2, 20, 14, 8.4, Z], [0, 2, 15, 14, 8, Z], [0, 1, 16, 9, 7.2, N]] }, // prettier-ignore
  homes: { w: 5, c: 6, list: [[1, 0, 11, 9, 4.6, C, 6], [1, 1, 12, 10, 7, C, 6], [1, 2, 10, 8, 6.6, C, 6], [1, 7, 12, 10, 7.4, B, 6], [1, 11, 12, 9, 6.5, B, 6], [1, 6, 6, 5, 3.2, B, 6]] }, // prettier-ignore
  village: { w: 5, c: 6, list: [[1, 3, 12, 8, 6, I, 9], [1, 10, 4, 3.4, 4.6, I, 4], [1, 2, 11, 9, 6.6, I, 9], [1, 0, 12, 8, 4.4, I, 9], [1, 3, 10, 7, 5.6, C, 9], [1, 4, 13, 8, 7, N, 9]] }, // prettier-ignore
  south: { w: 5, c: 6, list: [[1, 5, 11, 9, 6, Z, 8], [1, 8, 7, 6, 4.6, Z, 8], [1, 9, 9, 7, 4.6, Z, 6], [1, 9, 10, 6, 4.4, Z, 4], [1, 5, 10, 8, 5.6, Z, 8], [1, 8, 6, 6, 4.6, Z, 6]] }, // prettier-ignore
  works: { w: 8, c: 4, list: [[5, 0, 30, 18, 8, C, 8], [5, 5, 18, 14, 6.5, C, 6], [5, 2, 24, 18, 6, C, 8], [5, 3, 34, 22, 9, C, 10], [5, 1, 34, 20, 11, C, 10], [5, 4, 48, 10, 4, C, 8]] }, // prettier-ignore
  civic: { w: 8, c: 4, list: [[2, 3, 48, 10, 11, C, 12], [2, 2, 26, 14, 11, C, 10], [7, 0, 22, 11, 11, C, 14], [2, 1, 30, 12, 18, B, 8]] }, // prettier-ignore
};
// the cell stands far from everything that is modelled by hand
const cx = 4,
  cy = 2,
  X0 = GX + (cx + 0.5) * S,
  Z0 = -(GY + (cy + 0.5) * S),
  D = { n: [0, 0, 0], lanes: [], cars: [] },
  a = [],
  b = [],
  put = [];
const at = {};
Object.entries(STREETS).forEach(([name, { w, c, list }], row) => {
  const y = -520 + row * 130;
  at[name] = [X0, Z0 - y];
  D.lanes.push({ x: Float32Array.of(-260, 260), y: Float32Array.of(y, y), w, c });
  for (const side of [1, -1]) {
    let x = -30,
      i = side > 0 ? 0 : 3;
    while (x < 170) {
      const [k, st, L, W, H, reg, gap = 0] = list[i++ % list.length],
        back = k === 1 ? 6.5 : k > 4 ? 9 : k === 2 && st ? 6 : 3.1,
        yy = y + side * (w / 2 + back + W / 2),
        long = L >= W, // the longer side is the length of the box
        ang = long ? 0 : 0.5;
      a.push(Math.round(((x + L / 2) / S + 0.5) * 65535), Math.round((yy / S + 0.5) * 65535), Math.round(Math.max(L, W) * 50), Math.round(Math.min(L, W) * 50)); // prettier-ignore
      b.push(Math.round(ang * 65535), Math.round(H * 20), [0x8410, 0x9c0c, 0x6b4d, 0xa534, 0x7a27][i % 5], k);
      put.push([k, st, reg]);
      x += L + gap + 0.05;
    }
  }
});
D.a = Uint16Array.from(a);
D.b = Uint16Array.from(b);
D.n = [put.length, put.length, put.length];
typify(D, 0, 0, S);
put.forEach(([k, st, reg], i) => {
  const w = D.b[i * 4 + 3];
  D.b[i * 4 + 3] = k + 16 * st + 256 * (((w >> 8) & 15) + 16 * reg + 128);
});

// ---- the ground ----
const VS = `varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  FS =
    COMMON +
    `varying vec3 vP;uniform vec2 uMid;
void main(){
  vec2 q=vP.xz-uMid;float d=length(uCam-vP),px=d*.0012,y=-q.y,row=floor((y+520.+65.)/130.),e=abs(y+520.-row*130.);
  vec4 a=textureLod(tNoise,q*.11,WLOD(px,.11)),b=textureLod(tNoise,q*.9,WLOD(px,.9));
  bool rural=row>2.5&&row<5.5;float w=row<.5?3.5:row<1.5?2.25:row<2.5?3.5:row<5.5?2.5:4.;
  vec3 c=vec3(.060,.059,.057)*(.75+.5*a.r)*(.8+.4*b.a);
  vec3 side=rural?mix(vec3(.24,.17,.10),vec3(.10,.13,.04),smoothstep(.42,.60,a.g))*(.6+.8*b.r):vec3(.34,.33,.30)*(.7+.4*a.g)*(.85+.3*b.b);
  c=mix(c,side,smoothstep(w-px,w+px,e));
  gl_FragColor=vec4(lit(c,vec3(0.,1.,0.),vP,.9,0.,.03,1.),1.);
}`;
const g = new THREE.BufferGeometry();
g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-900, 0, 900, 900, 0, 900, 900, 0, -900, -900, 0, -900].map((v, i) => v + (i % 3 === 0 ? X0 : i % 3 === 2 ? Z0 : 0))), 3)); // prettier-ignore
g.setIndex([0, 1, 2, 0, 2, 3]);
const floor = E.add(g, E.mat(VS, FS, { uMid: { value: new THREE.Vector2(X0, Z0) } }), null, -1, 'ground');
floor.a.frustumCulled = false;

await weather.init({ still: true });
await signs.init({ still: true });
if (P.get('near') !== '0') await near.init({ still: true });
const cell = E.arrive(cx, cy, D);

const eye = new THREE.Vector3(),
  ahead = new THREE.Vector3(),
  R = Math.PI / 180;
/** street: its name; x metres along it, z off its middle (+ south); h over the ground; yaw 0 north, clockwise; pitch up; hour; w: weather */
window.view = async ({ street = 'row', x = 0, z = 0, h = 1.65, yaw = 0, pitch = 0, fov = 60, hour, w, frames = 8 } = {}) => {
  eye.set(at[street][0] + x, h, at[street][1] + z);
  const c = E.camera;
  c.fov = fov;
  c.position.copy(eye);
  ahead.set(Math.sin(yaw * R) * Math.cos(pitch * R), Math.sin(pitch * R), -Math.cos(yaw * R) * Math.cos(pitch * R));
  c.lookAt(eye.clone().add(ahead));
  if (w) weather.set(w, 0);
  if (hour !== undefined) E.setHour(hour);
  E.LOD.value.set(90000, 9000, 9000, 0);
  signs.update(1, eye);
  if (P.get('near') !== '0') await near.settle(eye);
  while (jobs.length) runJobs(100, eye);
  cell.lod(eye);
  for (let i = 0; i < frames; i++) step(i ? 0 : 0.016);
  await new Promise((r) => setTimeout(r, 0));
};
const focus = new THREE.Vector3();
window.step = (dt) => {
  focus.copy(eye).addScaledVector(ahead, 25);
  weather.update(dt, E.camera.position);
  E.frame(dt, focus, 25);
};
window.T = { E, weather, signs, near, THREE, D, cell };
document.title = 'ready';
