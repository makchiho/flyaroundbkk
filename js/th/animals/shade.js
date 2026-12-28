// How animals look: one skinned body for every kind, with coats drawn along the lie of the hair, wrinkled hide, scales, feathers, wet eyes
// that shine back at night, light through thin ears, mud and rain. A kind may add a piece of GLSL of its own (K.skin), see below.
import { COMMON } from '../../glsl.js';
import { THROUGH, DEEP } from './water.js';
const f = (x) => (Number.isInteger(x) ? x + '.' : String(x));
export const WIDE = 48, // bones at most, three texels each
  TILES = 8; // shadows: so many side by side
// iA: place from uAt (metres), scale; iB: row of its bones, tile of its shadow, eyelids 0..1, seed 0..1; iC: four colours; iD: wet, mud, marks, girth
const SKIN = `
precision highp float;
precision highp sampler2D;
uniform sampler2D tBones;
attribute vec4 iA, iB, iC, iD;
attribute vec4 bon, wei, nor;
mat4 bone(float b) {
  int x = int(b + .5) * 3, y = int(iB.x + .5);
  vec4 r0 = texelFetch(tBones, ivec2(x, y), 0), r1 = texelFetch(tBones, ivec2(x + 1, y), 0), r2 = texelFetch(tBones, ivec2(x + 2, y), 0);
  return mat4(r0.x, r1.x, r2.x, 0., r0.y, r1.y, r2.y, 0., r0.z, r1.z, r2.z, 0., r0.w, r1.w, r2.w, 1.);
}
mat4 skin() {
  mat4 m = bone(bon.x) * wei.x;
  if (wei.y > 0.) m += bone(bon.y) * wei.y;
  if (wei.z > 0.) m += bone(bon.z) * wei.z;
  if (wei.w > 0.) m += bone(bon.w) * wei.w;
  return m;
}
vec3 colour(float c) { c = floor(c + .5); vec3 q = vec3(floor(c / 65536.), mod(floor(c / 256.), 256.), mod(c, 256.)) / 255.; return q * q; }
`;
const VARY = `
varying vec4 vP;   // place from uAt, share of open sky
varying vec4 vB;   // place on the body at rest, matter
varying vec3 vN;
varying vec4 vF;   // the way the hair lies, seen now; how much hair
varying vec4 vA;   // colour, how much of it is the skin's own
varying vec3 vR;   // the way the hair lies, at rest
varying vec3 vM;   // direction outwards at rest
varying vec4 vX;   // across, along, wet, mud
varying vec2 vKK;  // shares of the third and last colour, which kinds use for marks: vK, vK2
#define vK vKK.x
#define vK2 vKK.y
flat varying vec4 vS; // eyelids, seed, marks, scale
flat varying vec3 vC; // second colour, for the marks of a kind
flat varying vec3 vL; // third
`;
// K.afloat: iD.w is the height of the water's surface from uAt instead, iD.y how clear it is
export const bodyVS = (K) => `${K.afloat ? '#define AFLOAT\n' : ''}${SKIN}
attribute vec4 col, ski, flo;
attribute vec2 aux;
uniform vec3 uAt;
${VARY}
varying float vWay;
${THROUGH}
void main() {
  mat4 m = skin();
  vec3 q = position;
${
  K.calf // the horns of a young one are stubs: drawn in towards their seats (x, y, z of the right one), whatever of matter 2 lies above y
    ? `  if (iA.w < .88 && position.y > ${f(K.calf[3])} && abs(col.w * 255. - 2.) < .5) {
    vec3 o = vec3(${f(K.calf[0])}, ${f(K.calf[1])}, position.z < 0. ? ${f(-K.calf[2])} : ${f(K.calf[2])});
    q = o + (q - o) * mix(.28, 1., smoothstep(.68, .88, iA.w));
  }
`
    : ''
}#ifdef AFLOAT
  vec3 p = iA.xyz + (m * vec4(q, 1.)).xyz * iA.w;
#else
  vec3 p = iA.xyz + (m * vec4(q.xy, q.z * (1. + iD.w), 1.)).xyz * iA.w; // some are stouter than others
#endif
  vP = vec4(p, nor.w);
  vB = vec4(position, col.w * 255.);
  mat3 r = mat3(m);
  vN = r * nor.xyz;
  vF = vec4(r * flo.xyz, flo.w);
  vR = flo.xyz;
  vM = nor.xyz;
  vec3 c0 = colour(iC.x), c1 = colour(iC.y), c2 = colour(iC.z), c3 = colour(iC.w);
  vA = vec4(mix(mix(mix(mix(c0, c1, col.x), c2, col.y), c3, col.z), ski.xyz * ski.xyz, ski.w), ski.w);
  vC = c1;
  vKK = col.yz;
  vL = c3;
  vX = vec4(aux, iD.xy);
  vS = vec4(iB.zw, iD.z, iA.w);
  // measured from the eye, so that nothing trembles far from the middle of the scene
  vec3 e = p + (uAt - cameraPosition);
  vWay = 0.;
#ifdef AFLOAT
  e = through(e, iD.w + uAt.y - cameraPosition.y, vWay);
#endif
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * e, 1.);
}`;
// K.skin: may change  a (colour), rough, h (metres the skin is raised), gloss (0..1), thin (light let through); knows b (place at rest), n (outwards
// at rest), own, seed, marks, px (metres to a pixel), c1, c3 (second and last colour of the coat), nz(p, metres) noise about 0
export const bodyFS = (K) => `
uniform vec3 uAt;
${VARY}
varying float vWay;
${K.afloat ? DEEP : 'uniform vec4 uGlow, uGlowAt;'}
// noise on a body, taken on the side it faces; s: metres to a repeat, which holds 64 (g) or 128 (a) grains and 8 to 128 lumps (r)
vec4 nz3(vec3 q, vec3 n, float s, float px) {
  // from the sides it faces, one running into the next: most places need only one look
  vec3 e = pow(abs(n), vec3(8.));
  e /= e.x + e.y + e.z;
  float l = max(log2(px * 512. / s), 0.);
  vec4 c = vec4(0.);
  if (e.z > .04) c += textureLod(tNoise, q.xy / s, l) * e.z;
  if (e.y > .04) c += textureLod(tNoise, (q.xz + .37) / s, l) * e.y;
  if (e.x > .04) c += textureLod(tNoise, (q.zy + .71) / s, l) * e.x;
  return c / dot(e, step(vec3(.04), e));
}
void main() {
  vec3 P = vP.xyz + uAt, V = uAt + vP.xyz - uCam, b = vB.xyz, n = normalize(vM), N = normalize(vN);
  float d = length(V), px = d * .0009 / vS.w, m = vB.w, own = vA.w, seed = vS.y, marks = vS.z, h = 0., rough = .82, gloss = 0., thin = 0., ao = vP.w;
  V /= -d;
  if (!gl_FrontFacing${K.afloat ? '' : ' && m > 5.'}) N = -N;
  vec3 a = vA.rgb, c1 = vC, c3 = vL;
  gWet = 0.;
#define nz(p, s) (nz3(p, n, s, px) - .5)
  // the hairs that stand off carry the same marks as the coat under them
  if (m < .5 || (m > 2.5 && m < 5.)) {
    ${K.skin || ''}
  }
  if (m < .5) {
    // hair: noise drawn out along the way it lies
    float hair = clamp(vF.w * 2., 0., 1.) * (1. - own) * ${f(K.shag ?? 1)};
    if (hair > .01) {
      vec3 fl = normalize(vR + 1e-5);
      float s = ${f(0.075 * Math.sqrt(K.size))}, q = 0., t = s / 26.;
#ifdef WIN
      q = nz3(b, n, s, px).a * .5 + nz3(b + fl * t, n, s, px).a * .5;
#else
      for (int i = -2; i <= 2; i++) q += nz3(b + fl * t * float(i), n, s, px).a * .2;
#endif
      q = (q - .5) * 2.6 * smoothstep(s * .02, s * .004, px);
      // further off the single strokes are too fine to see; what is left are the tufts they lie in
      float s2 = s * 4.5, far = smoothstep(s * .006, s * .02, px) * smoothstep(s2 * .03, s2 * .008, px);
      if (far > .01) {
        float t2 = s2 / 85., w2 = 0.;
        for (int i = -2; i <= 2; i++) w2 += nz3(b + fl * t2 * float(i), n, s2, px).a * .2;
        q += (w2 - .5) * 2.8 * far;
      }
      vec4 w = nz3(b, n, s * 9., px) - .5;
      a *= 1. + hair * (q * .55 + w.r * .5 + w.g * .25);
      N = normalize(N + normalize(vF.xyz + 1e-5) * q * .35 * hair);
      rough = .92; // a coat has no surface that could mirror the sky: its sheen is the light along the hairs, below
      gloss = 0.;
    }
    // wet hide shines
    rough = mix(rough, .28, clamp(vX.x, 0., 1.) * own);
  } else if (m < 1.5) {
    // the eye: pupil, iris with its rays, dark rim, lids
    float r = length(vX.xy), pu = ${K.pupil || 'r / .56'};
    a *= .75 + .5 * smoothstep(.35, .95, r) + (nz3(b, n, ${f(K.size * 0.05)}, px).g - .5) * .7;
    a = mix(vec3(.004), a, smoothstep(.92, 1.06, pu));
    a = mix(a, ${K.white || 'vec3(.012, .009, .008)'}, smoothstep(${K.white ? '.62, .70' : '.90, 1.02'}, r));
    float lid = smoothstep(-.02, .02, vS.x * 2.3 - 1.05 - vX.y * .95 + abs(vX.x) * .1);
    // the bright layer behind the retina throws light back to where it came from
    if (${K.shine === false ? 'false' : 'true'}) a += uNight * (1. - lid) * smoothstep(1.05, .9, pu) * vec3(.55, .75, .35) * .5;
    a = mix(a, mix(vL, vC, .75) * .62, lid);
    rough = mix(.06, .8, lid);
    gloss = 1.;
  } else if (m < 2.5) {
    rough = .42;
    a *= .85 + .5 * (nz3(b * vec3(1., 3., 3.), n, ${f(K.size * 0.4)}, px).g - .5);
    ${K.horn || ''}
  } else if (m < 5.) {
    // a single hair, dark at the root
    a *= (.80 + .28 * vX.x) * (.82 + .36 * vX.y);
    h = gloss = 0.;
    rough = .92;
    thin = .25;
  } else {
    // a feather: barbs run out from the shaft at an angle
    float u = abs(vX.x), w = max(fwidth(vX.y * 46. - u * 14.), 1e-3), k = smoothstep(.9, .3, w);
    a *= 1. + k * .20 * sin((vX.y * 46. - u * 14.) * 6.283) * smoothstep(.02, .1, u);
    a = mix(a, a * 1.5 + .02, smoothstep(.07, .03, u) * .5 * k);
    ${K.feather || ''}
    rough = .7;
    thin = .55;
  }
  // relief, from how it changes between neighbouring points
  {
    vec3 X = dFdx(vP.xyz), Y = dFdy(vP.xyz), R1 = cross(Y, N), R2 = cross(N, X);
    float det = dot(X, R1), hs = h * vS.w * smoothstep(${f(0.02 * K.size)}, ${f(0.004 * K.size)}, px);
    vec3 g = sign(det) * (dFdx(hs) * R1 + dFdy(hs) * R2);
    // folds are never steeper than half a right angle, and those too fine to see make the surface duller instead of sparkling
    float steep = length(g) / max(abs(det), 1e-12), k = step(m, .5) / max(1., steep / .55);
    N = normalize(abs(det) * N - g * k);
    rough = min(1., rough + .25 * min(steep, 1.) * step(m, .5));
  }
  // mud: dries pale, clings to legs and belly, cracks
  float mud = ${K.afloat ? '0.' : 'vX.w'};
  if (mud > .001 && m < 5. && (m < .5 || m > 1.5)) {
    vec4 q = nz3(b, n, ${f(0.9 * K.size ** 0.7)}, px);
    float w = smoothstep(.12, -.05, (q.r - .5) * .9 + (q.g - .5) * .5 + b.y * ${f(1.4 / K.height)} - mud * 1.9 + .25);
    a = mix(a, vec3(.17, .125, .085) * (.8 + .5 * q.a), w * .92);
    rough = mix(rough, .9, w);
  }
  // rain or a bath: darker and glossy
  float wet = max(vX.z, uWet * ${f(K.sheds ?? 0.6)});
  if (m < .5 || m > 2.5) {
    a *= 1. - wet * .45;
    rough = mix(rough, .3, wet * .8);
    gloss = mix(gloss, 1., wet * .6);
  }
  ${K.last || ''}
  vec3 c = lit(a, N, P, rough, 0., mix(.02, .045, clamp(gloss, 0., 1.)), ao);
  ${
    K.afloat
      ? '' // no coat, or the back of every fin would shine
      : `// edges of a coat catch the light behind it
  float rim = pow(1. - max(dot(N, V), 0.), 3.) * (m < .5 ? vF.w : 0.);
  c += a * rim * ao * (uSkyCol * .5 + uSunCol * .12 * max(dot(-V, uSun) + .3, 0.));`
  }
  ${
    K.afloat
      ? ''
      : `// on the walls of a temple lit up at night the floodlights reach it too: warm, from below and from outside, strong on the stone, weak on the lawn
  float beams = uNight * uGlowAt.w * (1. - smoothstep(.75, 1., length(P.xz - uGlowAt.xz) / max(uGlowAt.w, 1.)));
  if (beams > .001) {
    vec3 q = P - uGlowAt.xyz, o = normalize(vec3(q.x, -.35 * length(q.xz) - .1, q.z));
    float h = max(q.y, 0.);
    c += a * uGlow.rgb * beams / uGlowAt.w * (.05 + 1.45 * exp(-h / (uGlow.w * .27))) * smoothstep(-.3, 1.6, q.y) * (.12 + .7 * max(dot(N, o) * .75 + .25, 0.)) * ao;
  }`
  }
  // light through ears, wings and single hairs
  if (thin > 0.) c += a * (m < .5 ? vec3(1.3, .55, .4) : vec3(1.)) * uSunCol * thin * max(dot(-N, uSun), 0.) * .5;
  ${K.afloat ? 'if (sunk(vWay, vX.w, c)) discard;' : ''}
  gl_FragColor = vec4(c, 1.);
}`;
export const body = (K) => [bodyVS(K), COMMON + bodyFS(K)];

// ---- shadows: every animal near by is drawn, seen from the sun, into a small square of its own; that square is laid on the ground ----
// iE: middle of the body from uAt, reach (half the side of its square, metres)
export const CAST_VS = `${SKIN}
attribute vec4 iE;
uniform vec3 uSunE, uSunF;
void main() {
  vec3 p = iA.xyz + (skin() * vec4(position, 1.)).xyz * iA.w - iE.xyz;
  vec2 q = vec2(dot(p, uSunE), dot(p, uSunF)) / iE.w * .94, t = vec2(mod(iB.y, ${f(TILES)}), floor(iB.y / ${f(TILES)}));
  gl_Position = iB.y < 0. ? vec4(2., 2., 2., 1.) : vec4((t + .5 + clamp(q, -.5, .5)) / ${f(TILES)} * 2. - 1., 0., 1.);
}`;
export const CAST_FS = `precision highp float; void main() { gl_FragColor = vec4(1.); }`;
// iA: middle of the body from uAt, reach; iB: height of the ground under it, its slope (x, z), tile; iC, iD: the soles: x, z from the middle, two
// to a vector; iF: how high each is off the ground; iG: half length and half width of the trunk, its height, its heading
export const SHADOW_VS = `
attribute vec4 iA, iB, iC, iD, iF, iG;
uniform vec3 uAt, uSun;
varying vec3 vP;
varying vec2 vQ;
flat varying vec4 vC, vD, vF, vG;
flat varying vec3 vT;
void main() {
  // the square of the body and what the sun throws of it
  float up = iG.z;
  vec2 far = -uSun.xz / max(uSun.y, .16) * up;
  vec2 lo = min(vec2(0.), far) - iA.w, hi = max(vec2(0.), far) + iA.w;
  vQ = mix(lo, hi, position.xy * .5 + .5);
  vP = vec3(iA.x + vQ.x, iB.x + dot(vQ, iB.yz) + .012, iA.z + vQ.y);
  vC = iC;
  vD = iD;
  vF = iF;
  vG = iG;
  vT = vec3(iB.w, iA.y - iB.x, iA.w);
  vec3 e = vP + (uAt - cameraPosition);
  // a little nearer to the eye, clear of the ground far away
  e *= 1. - min(.004 + .0004 * length(e), .05);
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * e, 1.);
}`;
export const SHADOW_FS = `${COMMON}
uniform vec3 uAt, uSunE, uSunF;
uniform sampler2D tCast;
varying vec3 vP;
varying vec2 vQ;
flat varying vec4 vC, vD, vF, vG;
flat varying vec3 vT;
float sole(vec2 s, float up) {
  float r = .10 * vG.z + .02, e = length(vQ - s);
  return .85 * exp(-e * e / (r * r) * 2.2) * smoothstep(r * 2.5, 0., up);
}
void main() {
  vec3 P = vP + uAt;
  // the body as a flat egg above the ground keeps the sky away
  vec2 q = vec2(vQ.x * vG.w - vQ.y * sqrt(1. - min(vG.w * vG.w, 1.)) * sign(vC.x + 1e4), 0.);
  float ch = cos(vG.w), sh = sin(vG.w);
  q = vec2(vQ.x * ch - vQ.y * sh, vQ.x * sh + vQ.y * ch) / (vG.xy + vG.z * .45);
  float c = .42 * exp(-dot(q, q) * 1.6);
  c = max(c, max(max(sole(vC.xy, vF.x), sole(vC.zw, vF.y)), max(sole(vD.xy, vF.z), sole(vD.zw, vF.w))));
  float sun = uSunCol.g * max(uSun.y, 0.), sky = uSkyCol.g + uNight * .25, k = 0., vis = 0.;
  if (sun > .002 && vT.x >= 0.) {
    vec3 p = vec3(vQ.x, -vT.y + (vP.y - vP.y), vQ.y);
    vec2 u = vec2(dot(p, uSunE), dot(p, uSunF)) / vT.z * .94;
    // softer the longer the way from the body to the ground
    float r = .006 + .012 * clamp(length(vQ) / vT.z, 0., 2.), a = ign() * 6.283;
    vec2 t = vec2(mod(vT.x, ${f(TILES)}), floor(vT.x / ${f(TILES)})) + .5;
    for (int i = 0; i < 6; i++) {
      float g = float(i);
      vec2 o = u + vec2(cos(a + g * 2.4), sin(a + g * 2.4)) * sqrt((g + .5) / 6.) * r * 2.;
      k += max(abs(o.x), abs(o.y)) < .485 ? textureLod(tCast, (t + o) / ${f(TILES)}, 0.).r : 0.;
    }
    k /= 6.;
    vis = shadow(P, vec3(0., 1., 0.)) * cloudSh(P.xz);
  }
  float now = sky * (1. - c) + sun * vis * (1. - k), all = sky + sun * vis;
  gl_FragColor = vec4(0., 0., 0., clamp(1. - now / max(all, 1e-4), 0., 1.));
}`;
