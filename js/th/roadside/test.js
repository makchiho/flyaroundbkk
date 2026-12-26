// A stage for the things along the road: the engine's own sky, light and lens over a plain floor, nothing of the city.
//   S.row(['pole', 'lamp'], gap)        copies side by side along x, their fronts (+z) to the camera; returns their places
//   S.put([[kind, x, y, z, yaw, size, v, colour, gx, gz], ...])
//   S.look(x, y, z, distance, turn, tilt, fov)      turn 90: from +z
//   await S.draw()                      waits for the models, then a few frames
import * as THREE from 'three';
import * as E from '../../engine.js';
import { COMMON } from '../../glsl.js';
import { runJobs, jobs } from '../../hooks.js';
import { lookRound } from '../../sector.js';
import * as pile from './pile.js';
import * as sheet from './sheet.js';
const cv = document.querySelector('#c');
E.Q.keen = true;
E.Q.tier = 1;
await E.init(cv, true);
E.resize(innerWidth, innerHeight);
{
  // nothing hangs overhead here, but the shaders want a map of it all the same
  const d = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType),
    t = new THREE.WebGLRenderTarget(4, 4, { depthTexture: d });
  d.compareFunction = THREE.LessEqualCompare;
  d.minFilter = d.magFilter = THREE.LinearFilter;
  E.renderer.setRenderTarget(t);
  E.renderer.clear();
  E.G.tCover.value = d;
}
const floorVS = 'varying vec3 vP,vN;void main(){vP=(modelMatrix*vec4(position,1.)).xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}';
const floorFS = `varying vec3 vP,vN;
void main(){
  vec3 N=normalize(vN);
  vec2 u=vP.xz;
  float w=fwidth(u.x)+fwidth(u.y);
  float g=pulse(u.x,.0,.01,w)+pulse(u.y,.0,.01,w);
  vec3 c=mix(vec3(.30,.27,.23)*(.75+.5*ns(u*.31).r),vec3(.12),min(g,1.)*.35);
  gl_FragColor=vec4(lit(c,N,vP,.9,0.,.03,1.),1.);
}`;
const floor = new THREE.Mesh(new THREE.PlaneGeometry(800, 800).rotateX(-Math.PI / 2), E.mat(floorVS, COMMON + floorFS, {}, {}));
E.scene.add(floor);
sheet.init();
await sheet.ready();
const uSig = { value: Array.from({ length: 48 }, (_, i) => new THREE.Vector2(i % 3, 10 + i)) };
pile.init({ tInk: sheet.ink, tNames: sheet.names, uSig });
const T = new THREE.Vector3(),
  c3 = new THREE.Color();
let D = 3,
  sets = 0;
const S = (window.S = {
  E, THREE, pile, sheet, floor,
  clear() { for (let i = 0; i < sets; i++) pile.drop('t' + i); sets = 0; },
  put(list) {
    const kinds = new Uint16Array(list.length), rows = new Float32Array(list.length * pile.ROW);
    list.forEach(([k, x, y, z, yaw = 0, s = 1, v = 0, col = 0xc8321e, gx = 0, gz = 0], i) => {
      kinds[i] = pile.kind(k);
      if (kinds[i] === 65535) console.log('no such kind', k);
      c3.set(col);
      const z3 = Array.isArray(s) ? s : [s, s, s];
      rows.set([x, y, z, yaw, ...z3, v, c3.r, c3.g, c3.b, (i * 0.377) % 1, gx, gz, 0, 0], i * pile.ROW);
    });
    pile.set('t' + sets++, { kinds, rows });
  },
  row(names, gap = 2, z = 0, v = 0) {
    S.put(names.map((n, i) => [n, (i - (names.length - 1) / 2) * gap, 0, z, 0, 1, v + i]));
  },
  look(x, y, z, d, yaw = 90, pit = 5, fov = 40) {
    const r = Math.PI / 180, c = Math.cos(pit * r);
    T.set(x, y, z);
    D = Math.max(d, 1);
    E.camera.fov = fov;
    E.camera.position.set(x + Math.cos(yaw * r) * c * d, y + Math.sin(pit * r) * d, z + Math.sin(yaw * r) * c * d);
    E.camera.lookAt(T);
    E.camera.updateProjectionMatrix();
    E.camera.updateMatrixWorld();
  },
  async draw(n = 6) {
    lookRound();
    pile.update(E.camera.position);
    const t = performance.now();
    while (performance.now() - t < 20000) {
      pile.update(E.camera.position);
      await new Promise((r) => setTimeout(r, 20));
      if (pile.settled() && performance.now() - t > 60) break;
    }
    for (let i = 0; i < 3; i++) pile.update(E.camera.position);
    while (jobs.length) runJobs(200);
    for (let i = 0; i < n; i++) E.frame(i ? 0 : 0.001, T, D);
    console.log('tris', pile.stats.tris, 'copies', pile.stats.copies, 'shadow', pile.stats.shade, 'fill', pile.stats.ms.toFixed(2) + 'ms', 'rows', pile.stats.rows);
  },
}); // prettier-ignore
E.setHour(16);
S.look(0, 1, 0, 6);
E.frame(0.001, T, D);
document.title = 'ready';
