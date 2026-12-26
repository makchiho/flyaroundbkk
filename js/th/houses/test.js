// One street of each kind of house, drawn by the city's own renderer without the city. Quick to load, so most of the looking is done here:
//   node S/tools/page.js NAME out.png js/th/houses/test.html "await view({ street: 'row', x: 8, h: 1.6, yaw: 0, hour: 16 })" ...
// ?near=0 leaves the real geometry out, to see the painted houses alone.
import * as THREE from 'three';
import * as E from '../../engine.js';
import * as weather from '../../mod/weather.js';
import * as signs from '../../mod/signs.js';
import { COMMON } from '../../glsl.js';
import { runJobs, jobs } from '../../hooks.js';
import { updateProps } from '../../props.js';
import { streets } from './streets.js';
import * as near from './near.js';
const P = new URLSearchParams(location.search);
Object.assign(E.Q, { shadow: 2048, tier: 1, keen: !P.has('live'), mirror: false, jobs: 200 });
const cv = document.getElementById('c');
await E.init(cv, true);
E.resize(innerWidth, innerHeight);
const { S, GX, GY } = E;

// the cell stands far from everything that is modelled by hand
const cx = 4,
  cy = 2,
  X0 = GX + (cx + 0.5) * S,
  Z0 = -(GY + (cy + 0.5) * S),
  { D, at: north } = streets(S),
  at = Object.fromEntries(Object.entries(north).map(([k, y]) => [k, [X0, Z0 - y]]));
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
window.view = async ({ street = 'row', x = 0, z = 0, h = 1.65, yaw = 0, pitch = 0, fov = 60, hour, w, frames = 2 } = {}) => {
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
  updateProps(eye);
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
