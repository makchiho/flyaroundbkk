// The lines of bulbs on the great chedi: points of light that are never smaller than a dot of the screen, so that they can be seen from the other
// end of the town. One draw call. Only for the page; the bulbs one stands beside are models (round.js).
import * as THREE from 'three';
import * as E from '../../engine.js';
const VS = `
precision highp float;
uniform float uNight, uTime;
uniform vec2 uRes;
varying vec3 vC;
varying float vK;
void main() {
  vec4 P = modelMatrix * vec4(position, 1.);
  gl_Position = projectionMatrix * viewMatrix * P;
  float d = length((viewMatrix * P).xyz), s = uRes.y * projectionMatrix[1][1] * .5 / d; // dots to a metre
  float own = fract(sin(dot(position, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
  float core = clamp(s * .15, uRes.y / 900., 9.), px = core * 5.;
  gl_PointSize = px;
  vK = core / px;
  // many small ones far away together are as bright as they would be apart
  float dim = clamp(s * .15 / core, .16, 1.);
  vC = mix(vec3(1., .62, .26), vec3(1., .78, .46), own) * uNight * dim * mix(7., 3.2, smoothstep(2., 7., core)) * (own > .97 ? .15 : .8 + .4 * fract(own * 7.));
  vC *= smoothstep(3., 9., d) * smoothstep(5200., 2600., d);
  if (uNight < .05) gl_Position = vec4(2., 2., 2., 1.);
}`;
const FS = `
precision highp float;
varying vec3 vC;
varying float vK;
void main() {
  float r = length(gl_PointCoord * 2. - 1.);
  if (r > 1.) discard;
  float x = r / vK;
  gl_FragColor = vec4(vC * (exp(-x * x * 1.1) + .05 * (1. - r) * (1. - r)), 0.);
}`;
/** rows: [x, y, z, ...] over the zero of the place */
export function bulbs(P, rows) {
  const g = new THREE.BufferGeometry(), res = { value: new THREE.Vector2(1, 1) }, view = new THREE.Vector4(); // prettier-ignore
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(rows.flatMap(([x, y, z]) => [x, y, z])), 3));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 40, 0), 110);
  const m = new THREE.Points(g, E.mat(VS, FS, { uRes: res }, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); // prettier-ignore
  m.onBeforeRender = (r) => (r.getCurrentViewport(view), res.value.set(view.z, view.w));
  m.name = P.id;
  m.renderOrder = 6;
  E.scene.add(m);
  P.pose(m);
  return m;
}
