// A bare landscape to look at light and weather with, drawn by the city's own renderer without the city: hills, a valley, a plain with
// fields and tree lines, a road, a few houses, the sea. Quick to load, so most of the looking is done here:
//   node S/tools/page.js NAME out.png js/sky/test.html "await view({ at: 'valley', hour: 6.6 })" ...
import * as THREE from 'three';
import * as E from '../engine.js';
import * as weather from '../mod/weather.js';
import * as lens from '../mod/lens.js';
import { COMMON } from '../glsl.js';
import { later, runJobs, hooks } from '../hooks.js';
import { land, KIND } from '../land/index.js';
import { O, geo } from '../land/frame.js';
import { dayOf } from './almanac.js';
import { HOUSE_DAY } from './index.js';
const P = new URLSearchParams(location.search),
  keen = !P.has('live');
Object.assign(E.Q, { shadow: 1024, tier: 1, keen, mirror: false });
const cv = document.getElementById('c');
await E.init(cv, keen);
const size = () => E.resize(innerWidth, innerHeight);
size();

// ---- the lie of the land ----
const hash = (x, y) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const noise = (x, y) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    f = x - i,
    g = y - j,
    u = f * f * f * (f * (f * 6 - 15) + 10),
    w = g * g * g * (g * (g * 6 - 15) + 10);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - w) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * w;
};
const ridge = (x, y) => {
  let s = 0,
    a = 0.55,
    p = 1;
  for (let i = 0; i < 6; i++) {
    const n = 1 - Math.abs(noise(x * p + i * 17.3, y * p + i * 9.1) * 2 - 1);
    s += a * n * n;
    a *= 0.48;
    p *= 2.05;
  }
  return s;
};
const ss = (a, b, x) => ((x = Math.max(0, Math.min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x));
let kind = 'plain';
const LANDS = {
  plain: () => 2,
  // a basin at 310 m, a wall of mountains to the west to 1700 m, lower ranges east and north
  valley(x, z) {
    const m = ss(-4000, -15000, x) + 0.75 * ss(12000, 26000, x) + 0.6 * ss(-22000, -40000, z);
    return 312 + noise(x / 900, z / 900) * 5 + Math.min(m, 1) * (90 + 1500 * ridge(x / 9000, z / 9000));
  },
  // from high up: ranges all round, floors at 400 to 600 m
  range: (x, z) => 380 + 2150 * ridge(x / 13000 + 3.1, z / 13000 + 1.7) * (0.55 + 0.45 * noise(x / 30000, z / 30000)),
  // a coast: land to the east, and limestone towers in the water
  sea(x, z) {
    let h = ss(900, 1500, x + 500 * noise(z / 1500, 3)) * (4 + 180 * ridge(x / 5000, z / 5000) * ss(1500, 5000, x)) - 6;
    for (let i = 0; i < 14; i++) {
      const a = hash(i, 1) * 5000 - 5500,
        b = hash(i, 2) * 9000 - 5500,
        r = 60 + 160 * hash(i, 3),
        d = Math.hypot(x - a, z - b) / r;
      if (d < 1.3) h = Math.max(h, (1 - d ** 5) * (90 + 170 * hash(i, 4)) * (0.8 + 0.4 * noise(x / 40, z / 40)) - 4);
    }
    return h;
  },
};
land.at = (x, z) => LANDS[kind](x, z);
land.kind = () => KIND.paddy;

const VS = `attribute float aK;varying vec3 vP,vN;varying float vK;void main(){vP=position;vN=normal;vK=aK;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
const FS =
  COMMON +
  `varying vec3 vP,vN;varying float vK;
void main(){
  vec3 N=normalize(vN);float d=length(uCam-vP),px=d*.0012;
  vec4 a=textureLod(tNoise,vP.xz*.0011,WLOD(px,.0011)),b=textureLod(tNoise,vP.xz*.021,WLOD(px,.021));
  float rough=.9;vec3 c;
  if(vK<.5){ // forest on the slopes
    c=mix(vec3(.020,.042,.014),vec3(.050,.075,.022),a.r)*(.55+.9*b.g);
    c=mix(c,vec3(.13,.10,.065),smoothstep(.62,.35,N.y)*.8);
  }else if(vK<1.5){ // fields: squares of different green and straw, dark lines of trees between them
    vec2 q=vP.xz/vec2(140.,90.);q.x+=floor(q.y)*.37;vec2 i=floor(q),f=fract(q);
    float h=h21(i);c=mix(vec3(.055,.095,.022),vec3(.17,.145,.055),smoothstep(.35,.8,h))*(.75+.5*b.r);
    float e=min(min(f.x,1.-f.x)*140.,min(f.y,1.-f.y)*90.),w=max(px,.5);
    c=mix(c,vec3(.018,.032,.012),(1.-smoothstep(3.-w,3.+w,e))*step(.35,h21(i+7.))*.9);
  }else if(vK<2.5){ // asphalt
    c=vec3(.055,.054,.052)*(.85+.3*b.b);rough=.8;
    float x=abs(vP.x)-0.,w=max(px*.7,.02);
    float y=fract(vP.z/12.);
    c=mix(c,vec3(.55),(1.-smoothstep(.07-w,.07+w,x))*step(.5,y)*step(px,2.));
    c=mix(c,vec3(.5),(1.-smoothstep(.07-w,.07+w,abs(x-3.3)))*step(px,2.));
  }else if(vK<3.5){c=vec3(.38,.33,.24);} // sand and walls
  else if(vK<4.5){ // water
    vec3 V=(uCam-vP)/d;vec4 r=textureLod(tNoise,vP.xz*.043+uTime*.01,WLOD(px,.043)),r2=textureLod(tNoise,vP.zx*.17-uTime*.02,WLOD(px,.17));
    vec3 n=normalize(vec3((r.r-.5)*.10+(r2.r-.5)*.10,1.,(r.g-.5)*.10+(r2.g-.5)*.10));
    vec3 R=reflect(-V,n);R.y=abs(R.y);float F=.02+.98*pow(1.-max(dot(n,V),0.),5.);
    vec3 H=normalize(V+uSun);float s=pow(max(dot(n,H),0.),900.)*60.;
    c=vec3(.006,.045,.050)*(uSkyCol+uSunCol*max(uSun.y,0.)*.6);
    gl_FragColor=vec4(mix(c,envMap(normalize(R),.18),F)+uSunCol*s*F*shadow(vP,N),1.);return;
  }else if(vK<5.5){c=vec3(.42,.40,.37);rough=.7;}
  else c=vec3(.030,.055,.016)*(.6+.8*b.g);
  gl_FragColor=vec4(lit(c,N,vP,rough,0.,.03,1.),1.);
}`;
const all = [];
function mesh(pos, nor, k, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(k), 1));
  g.setIndex(idx);
  const m = E.mat(VS, FS, {}, { side: 2 }),
    d = E.mat(VS, 'void main(){gl_FragColor=vec4(1.);}', {}, { side: 2 });
  const o = E.add(g, m, d, 0, 'test');
  o.a.frustumCulled = o.b.frustumCulled = false;
  all.push(o);
}
function build(k) {
  all.splice(0).forEach(E.kill);
  kind = k;
  const f = LANDS[k];
  // rings of ground, wider and wider apart
  const pos = [],
    nor = [],
    kk = [],
    idx = [],
    A = 260,
    R = 230;
  for (let i = 0; i <= R; i++) {
    const r = i === 0 ? 0 : 3 * Math.pow(60000 / 3, i / R);
    for (let j = 0; j < A; j++) {
      const a = (j / A) * Math.PI * 2,
        x = cx + Math.sin(a) * r,
        z = cz - Math.cos(a) * r,
        e = Math.max(2, r * 0.012),
        h = f(x, z),
        hx = f(x + e, z) - f(x - e, z),
        hz = f(x, z + e) - f(x, z - e),
        l = Math.hypot(hx, 2 * e, hz);
      const wet = k === 'sea' && h < -1;
      pos.push(x, wet ? -1.5 : h, z);
      if (wet) nor.push(0, 1, 0);
      else nor.push(-hx / l, (2 * e) / l, -hz / l);
      const slope = (2 * e) / l;
      kk.push(wet ? 4 : k === 'sea' && h < 3 ? 3 : slope > 0.985 ? 1 : 0);
    }
  }
  for (let i = 0; i < R; i++)
    for (let j = 0; j < A; j++) {
      const a = i * A + j,
        b = i * A + ((j + 1) % A);
      idx.push(a, a + A, b, b, a + A, b + A);
    }
  mesh(pos, nor, kk, idx);
  // a road north, houses and trees beside it
  const p2 = [],
    n2 = [],
    k2 = [],
    i2 = [];
  const box = (x, y, z, w, h, d, q) => {
    for (const [nx, ny, nz] of [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 0, 1],
      [0, 0, -1],
      [0, 1, 0],
    ]) {
      const b = p2.length / 3,
        u = ny ? [1, 0, 0] : [-nz, 0, nx],
        w1 = ny ? [0, 0, -1] : [0, 1, 0];
      for (const [s, t] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        const px = nx + u[0] * s + w1[0] * t,
          py = ny + u[1] * s + w1[1] * t,
          pz = nz + u[2] * s + w1[2] * t;
        p2.push(x + (px * w) / 2, y + ((py + 1) * h) / 2, z + (pz * d) / 2);
        n2.push(nx, ny, nz);
        k2.push(q);
      }
      i2.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
  };
  if (k === 'plain' || k === 'valley') {
    for (let i = 0; i < 260; i++) {
      const z0 = 60 - i * 12,
        z1 = z0 - 12,
        b = p2.length / 3;
      for (const [x, z] of [
        [-3.6, z0],
        [3.6, z0],
        [3.6, z1],
        [-3.6, z1],
      ])
        (p2.push(x, f(x, z) + 0.12 + i * 0.002, z), n2.push(0, 1, 0), k2.push(2));
      i2.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    for (let i = 0; i < 26; i++) {
      const s = i & 1 ? 1 : -1,
        x = s * (14 + 12 * hash(i, 5)),
        z = -30 - i * 46 - 20 * hash(i, 6);
      box(x, f(x, z) - 0.5, z, 8, 5 + 4 * hash(i, 7), 11, 5);
    }
    box(-17, f(-17, -14) - 0.5, -14, 0.4, 5, 14, 5); // a wall with a roof over the pavement
    box(-14.5, f(-17, -14) + 3.4, -14, 6, 0.25, 14, 5);
  }
  if (k !== 'sea')
    for (let i = 0; i < 700; i++) {
      const s = hash(i, 9) < 0.5 ? -1 : 1,
        x = s * (9 + 400 * hash(i, 10) ** 2),
        z = 40 - 1800 * hash(i, 11) ** 1.5,
        h = 5 + 9 * hash(i, 12),
        y = f(x, z);
      box(x, y, z, 0.35, h * 0.5, 0.35, 3);
      // a crown of loose leaves: small quads round a ball
      for (let j = 0; j < 46; j++) {
        const a = hash(i * 97 + j, 13) * 6.283,
          e = Math.acos(1 - 2 * hash(i * 97 + j, 14)),
          r = h * 0.34 * hash(i * 97 + j, 15) ** 0.33,
          q = h * 0.07 * (0.7 + 0.8 * hash(j, i)),
          X = x + Math.cos(a) * Math.sin(e) * r,
          Y = y + h * 0.68 + Math.cos(e) * r * 0.8,
          Z = z + Math.sin(a) * Math.sin(e) * r,
          b = p2.length / 3,
          t = hash(j, i + 3) * 6.283;
        for (const [u, w] of [
          [-q, -q],
          [q, -q],
          [q, q],
          [-q, q],
        ])
          (p2.push(X + u * Math.cos(t), Y + w * 0.8 + u * 0.3, Z + u * Math.sin(t)),
            n2.push(Math.cos(a) * Math.sin(e) * 0.7, 0.5 + Math.cos(e) * 0.5, Math.sin(a) * Math.sin(e) * 0.7),
            k2.push(6));
        i2.push(b, b + 1, b + 2, b, b + 2, b + 3);
      }
    }
  if (p2.length) mesh(p2, n2, k2, i2);
  E.shadowsDirty();
}

// ---- looking at it ----
let cx = 0,
  cz = 0,
  shown = '';
const eye = new THREE.Vector3(),
  ahead = new THREE.Vector3(),
  R = Math.PI / 180;
/** at: the landscape; x, z and h (metres over the ground) or y; yaw (degrees, 0 north, clockwise), pitch (up), fov, hour, w (weather), then
 *  whatever weather.live() takes: lon, lat, day */
window.view = async ({
  at = 'plain',
  x = 0,
  z = 0,
  h = 1.7,
  y,
  yaw = 0,
  pitch = 0,
  fov = 60,
  hour,
  w,
  frames = 8,
  ...o
} = {}) => {
  if (shown !== at + x + ',' + z) {
    cx = x;
    cz = z;
    build(at);
    shown = at + x + ',' + z;
  }
  eye.set(x, y ?? land.at(x, z) + h, z);
  const c = E.camera;
  c.fov = fov;
  c.position.copy(eye);
  ahead.set(Math.sin(yaw * R) * Math.cos(pitch * R), Math.sin(pitch * R), -Math.cos(yaw * R) * Math.cos(pitch * R));
  c.lookAt(eye.clone().add(ahead));
  if (w) weather.set(w, 0);
  // the rest: a real place and day, and what the weather is to be whatever the climate says
  const { lon, lat, day, storms, ...f } = o;
  const [Ex, Nx] = lon ? geo(lon, lat) : [0, 0];
  O.x = Ex;
  O.z = -Nx;
  E.setDay(day ? dayOf(...day) : HOUSE_DAY);
  if (hour !== undefined) E.setHour(hour);
  for (const k in weather.force) delete weather.force[k];
  if (storms)
    f.storms = storms.map((q, i) => {
      const s = {
        east: 0,
        north: 20000,
        r: 5000,
        top: 12000,
        grown: 1,
        rain: 1,
        anvil: 1,
        bolts: 0,
        lean: [0.3, 0.1],
        id: 0.37 * (i + 1),
        k: [i, 1, 1],
        ...q,
      };
      return { ...s, E: Ex + x + s.east, N: Nx - z + s.north, dist: Math.hypot(s.east, s.north) };
    });
  Object.assign(weather.force, f);
  if (w === 'live') weather.set(w, 0);
  for (let i = 0; i < 4; i++) runJobs(50, c.position);
  for (let i = 0; i < frames; i++) step(i ? 0 : 0.016);
  await new Promise((r) => setTimeout(r, 0));
};
const focus = new THREE.Vector3();
window.step = (dt) => {
  focus.copy(eye).addScaledVector(ahead, 45);
  weather.update(dt, E.camera.position);
  E.frame(dt, focus, 45);
};
window.T = { E, weather, lens, THREE, land, hooks };
await weather.init({ still: keen });
await lens.init();
document.title = 'ready';
