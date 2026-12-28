// The bow that stands in the spray, as in nature: where the way from the eye makes 42 degrees with the shadow of one's own head. So it is there only
// with the sun at one's back, which before this wall is the morning, sinks as the sun climbs and moves along with whoever walks. Outside it, twice as
// far away from that point as bows are broad, the fainter second one with its colours the other way round. Only for the page.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { COMMON } from '../../glsl.js';
const VS = `
precision highp float;
varying vec3 vP;
varying vec3 vK;  // metres along the falls, share of the height, how much spray
attribute vec3 aK;
void main() {
  vP = (modelMatrix * vec4(position, 1.)).xyz;
  vK = aK;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`;
const FS =
  COMMON +
  `
precision highp float;
varying vec3 vP, vK;
uniform float uFall[3];
vec3 bow(float t) { vec3 q = (vec3(.80, .50, .22) - t) / vec3(.22, .20, .20); return exp(-q * q); }  // t 0 violet .. 1 red
void main() {
  vec3 d = vP - uCam;
  float far = length(d), mu = dot(d / far, -uSun), a = degrees(acos(clamp(mu, -1., 1.)));
  if (a > 56.) discard;
  vec3 c = bow((a - 40.2) / 2.5) * step(38., a) * step(a, 46.) + .30 * bow((54.0 - a) / 4.0) * step(47., a);
  c += vec3(.10) * smoothstep(41., 37., a) * smoothstep(10., 30., a);  // inside it the air is brighter
  // the spray drifts: thin and thick, thinner upwards
  float n = ns(vec2(vK.x * .016 - uTime * .006, vP.y * .02 - uTime * .010)).r * .6 + ns(vec2(vK.x * .05 + uTime * .012, vP.y * .045)).g * .4;
  float air = vK.z * smoothstep(1., .25, vK.y) * smoothstep(0., .06, vK.y) * (.35 + 1.1 * smoothstep(.3, .7, n)) * smoothstep(3., 14., far);
  float sun = shadow(vP, uSun) * cloudSh(vP.xz) * smoothstep(.02, .12, uSun.y);
  c *= uSunCol * sun * air * .13 * (.25 + .75 * uFall[0]);
  if (c.r + c.g + c.b < .002) discard;
  gl_FragColor = vec4(c, 0.);
}`;
/** line: [x, z, height of the spray there, how much of it 0..1] along the feet of the falls; y: the water under it; fall: see water.js of Erawan */
export function rainbow(P, line, y, fall) {
  const pos = [], own = [], ix = []; // prettier-ignore
  let run = 0;
  line.forEach(([x, z, h, k], i) => {
    if (i) run += Math.hypot(x - line[i - 1][0], z - line[i - 1][1]);
    for (let j = 0; j < 2; j++) (pos.push(x, y + j * h, z), own.push(run, j, k));
    if (i) ix.push(2 * i - 2, 2 * i, 2 * i + 1, 2 * i - 2, 2 * i + 1, 2 * i - 1);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute(
    'aK',
    new THREE.Float32BufferAttribute(own, 3),
  );
  g.setIndex(ix);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const m = new THREE.Mesh(g, E.mat(VS, FS, { uFall: { value: fall } }, { transparent: true, depthWrite: false, side: 2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); // prettier-ignore
  m.name = P.id;
  m.renderOrder = 7;
  E.scene.add(m);
  P.pose(m);
  return m;
}
