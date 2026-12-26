// A small stage for looking at people: the engine's own sky, light and lens, a floor and a wall, nothing of the city.
//   look(x, y, z, distance, turn, tilt, fov)   the camera: what it looks at, metres and degrees
//   crowd(rows)                                rows of the old crowd (24 numbers each)
import * as THREE from 'three';
import * as E from '../../engine.js';
import { COMMON } from '../../glsl.js';
import * as people from '../../mod/people.js';
import { runJobs, jobs } from '../../hooks.js';
import { Doll } from './doll.js';
import { ACTS } from './acts.js';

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
const floorVS =
  'varying vec3 vP,vN;void main(){vP=(modelMatrix*vec4(position,1.)).xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}';
const floorFS = `varying vec3 vP,vN;
void main(){
  vec3 N=normalize(vN);
  vec2 u=abs(N.y)>.5?vP.xz:vec2(vP.x+vP.z,vP.y);
  float w=fwidth(u.x)+fwidth(u.y);
  float g=pulse(u.x/.4,.0,.02,w/.4)+pulse(u.y/.4,.0,.02,w/.4);
  vec3 c=mix(vec3(.33,.31,.28)*(.85+.3*ns(u*.7).r),vec3(.16),min(g,1.)*.7);
  gl_FragColor=vec4(lit(c,N,vP,.85,0.,.03,1.),1.);
}`;
const m = E.mat(floorVS, COMMON + floorFS, {}, {});
const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), m);
E.scene.add(floor);
const wall = new THREE.Mesh(new THREE.BoxGeometry(60, 5, 0.4), m);
wall.position.set(0, 2.5, -6);
E.scene.add(wall);
E.scene.traverse((o) => (o.frustumCulled = false));
people.init();
while (jobs.length) runJobs(200);
const T = new THREE.Vector3();
let D = 3;
const S = (window.S = {
  E,
  THREE,
  people,
  look(x, y, z, d, yaw = 0, pit = 5, fov = 30) {
    const r = Math.PI / 180,
      c = Math.cos(pit * r);
    T.set(x, y, z);
    D = Math.max(d, 1);
    E.camera.fov = fov;
    E.camera.position.set(x + Math.cos(yaw * r) * c * d, y + Math.sin(pit * r) * d, z + Math.sin(yaw * r) * c * d);
    E.camera.lookAt(T);
    E.camera.updateMatrixWorld();
  },
  step(dt) {
    people.update(dt, E.camera.position);
    S.each?.(dt);
  },
  // dolls(['wai', 'wave', ...], more): a row of them, each doing one thing
  dolls(list, more = {}, gap = 1.1) {
    (S.D || []).forEach((d) => E.scene.remove(d.mesh));
    const o = (list.length - 1) / 2;
    S.D = list.map(
      (a, i) =>
        new Doll({
          x: (i - o) * gap,
          act: a && ACTS[a] ? a : null,
          fem: i % 2,
          seed: (0.137 + i * 0.618) % 1,
          ...more,
          ...(more[a] || {}),
        }),
    );
  },
  draw(n = 6) {
    for (let i = 0; i < n; i++) {
      S.step(0);
      E.frame(0, T, D);
    }
  },
});
E.setHour(16);
S.look(0, 1, 0, 6);
S.step(0.001);
E.frame(0.001, T, D);
S.draw(2);
document.title = 'ready';
