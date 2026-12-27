// What a driver sees in the mirrors: the street behind, drawn small and seldom. Only from the seat, never on the weakest machines, and only what is
// near. The shaders look it up by direction (REAR in place of the made-up street of js/traffic/shade.js), so one picture serves all mirrors.
import * as THREE from 'three';
import { camera, scene, renderer, posed, rt, Q } from '../engine.js';
import { hooks } from '../hooks.js';
export const rear = {
  tRear: { value: null },
  uRearVP: { value: new THREE.Matrix4() },
  uRear: { value: 0 }, // 1 when there is a picture
};
const FAR = 260, // metres; what is further off is haze
  WIDE = 0.4, // half its width and height as slopes
  HIGH = 0.17,
  cam = new THREE.PerspectiveCamera(),
  turn = new THREE.Matrix4(),
  X = new THREE.Vector3(),
  Y = new THREE.Vector3(),
  Z = new THREE.Vector3();
let target = null,
  own = null, // the group of the vehicle one sits in
  at = null, // and its matrix
  drawn = false,
  beat = 0;
cam.name = 'rear';
/** Each frame from js/play/drive.js: the group whose seat you are in and where it is, or null */
export function sit(group, matrix) {
  own = Q.tier > 0 ? group : null;
  at = matrix;
  if (!own) ((rear.uRear.value = 0), (beat = 0));
}
const hidden = [],
  // too small, too high up or too far off for a mirror the size of a hand
  SMALL = /^(temples|tank|acu|sea|far |prop (ac|tank|shed|deck))/;
function useless(o, e) {
  if (SMALL.test(o.name)) return true;
  const b = o.geometry?.boundingSphere;
  if (!b || o.isInstancedMesh || !o.name.startsWith('cell')) return false;
  const m = o.matrixWorld.elements,
    away = Math.hypot(b.center.x + m[12] - e.x, b.center.z + m[14] - e.z) - b.radius;
  return away > FAR;
}
const hide = (o) => ((o.visible = false), hidden.push(o));
hooks.draw.push(() => {
  // the first picture of all has no shadows yet that a shader could look at
  if (!drawn) return void (drawn = true);
  if (!own) return;
  if (rear.uRear.value && beat++ % (Q.tier > 1 ? 2 : 4)) return;
  target ??= rt(384, 162, { depthBuffer: true, samples: 4 });
  // from the eye of the driver, along the vehicle and backwards
  at.extractBasis(X, Y, Z);
  X.normalize();
  Y.normalize();
  turn.makeBasis(Z.crossVectors(Y, X).normalize(), Y, X);
  cam.matrixAutoUpdate = cam.matrixWorldAutoUpdate = false;
  cam.matrixWorld.copy(turn).setPosition(camera.position);
  cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  const near = 1.2;
  cam.projectionMatrix.makePerspective(-WIDE * near, WIDE * near, HIGH * near, -HIGH * near, near, 2000);
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  rear.uRearVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  hidden.length = 0;
  posed(cam, false);
  for (const o of scene.children)
    if (!o.visible) continue;
    else if (o === own || useless(o, camera.position)) hide(o);
    else for (const q of o.children) if (q.visible && useless(q, camera.position)) hide(q);
  rear.uRear.value = 0;
  rear.tRear.value = null; // nothing may look at the picture while it is being drawn
  renderer.setRenderTarget(target);
  renderer.setClearColor(0, 0);
  renderer.clear();
  renderer.render(scene, cam);
  for (const o of hidden) o.visible = true;
  rear.tRear.value = target.texture;
  rear.uRear.value = 1;
});
/** puts the picture into the source of a shader that has behind() of js/traffic/shade.js */
export const REAR = (s) =>
  s.replace(
    'vec3 behind(vec3 q, vec3 P, float h) {',
    `uniform sampler2D tRear;
uniform mat4 uRearVP;
uniform float uRear;
vec3 behind(vec3 q, vec3 P, float h) {
  if (uRear > .5) {
    vec3 R = world(q);
    vec4 p = uRearVP * vec4(R, 0.);
    vec4 t = textureLod(tRear, clamp(p.xy / p.w * .5 + .5, .003, .997), 0.);
    return t.rgb + (1. - clamp(t.a, 0., 1.)) * envMap(normalize(vec3(R.x, max(R.y, .02), R.z)), .08);
  }`,
  );
