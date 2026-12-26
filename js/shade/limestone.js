// The stone of Thailand's karst: grey where the rain reaches it, with black runs of algae below every ledge, cream, ochre and rust under what
// hangs over, where dripstone grows. The same function colours the modelled rocks (js/th/karst.js) and the walls the land has of its own
// (js/shade/land.js). No derivatives in it and no pictures but tNoise, so it may be called in a branch.
//   q     metres; every pattern repeats over 960 m sideways
//   N     normal, y up
//   px    metres a dot of the picture covers
//   h     0..1 how high this point stands in the finest pattern of the caller (cracks low)
//   dry   0..1 how well what hangs over it keeps the rain off
//   leaf  0..1 where shrubs cling (out)
import { M } from '../th/kit/mats.js';
export const LIME_GLSL = `
vec4 limeN(vec2 a, vec2 b, float k, vec2 s, float px, float o) {
  float l = max(log2(px * 512. * s.x), 0.);
  return mix(textureLod(tNoise, a * s + o, l), textureLod(tNoise, b * s + o + .37, l), k);
}
vec3 limestone(vec3 q, vec3 N, float px, float h, float dry, out float leaf) {
  vec2 w = abs(N.xz);
  float k = smoothstep(.35, .65, w.x / (w.x + w.y + 1e-4)), wall = 1. - smoothstep(.45, .8, abs(N.y));
  vec2 a = q.xy, b = q.zy;
  // large patches, then runs of water: much longer than wide
  vec4 big = limeN(a, b, k, vec2(1. / 96., 1. / 80.), px, 0.), run = limeN(a, b, k, vec2(1. / 40., 1. / 420.), px, .13), thin = limeN(a, b, k, vec2(1. / 9.6, 1. / 130.), px, .41), mid = limeN(a, b, k, vec2(1. / 24., 1. / 30.), px, .7);
  float grain = mid.g * .6 + h * .4;
  // under the rain
  vec3 wet = mix(vec3(.21, .205, .19), vec3(.40, .385, .345), smoothstep(.3, .7, big.r * .55 + grain * .45));
  float black = smoothstep(.47, .66, run.r * .6 + thin.g * .28 + big.b * .16 - (h - .5) * .10);
  wet = mix(wet, vec3(.040, .041, .038), black * mix(.55, .86, wall) );
  // in the dry
  vec3 dust = mix(vec3(.50, .44, .35), vec3(.42, .23, .095), smoothstep(.40, .62, run.g * .55 + thin.r * .25 + big.g * .25));
  dust = mix(dust, vec3(.27, .105, .045), smoothstep(.58, .74, thin.b * .5 + mid.r * .5) * .7);
  dust = mix(dust, vec3(.62, .57, .48), smoothstep(.56, .70, thin.r * .6 + run.b * .4) * .75);
  dust = mix(dust, vec3(.09, .085, .075), smoothstep(.55, .72, run.b * .5 + thin.g * .5) * .6);
  float under = clamp(dry * 1.15 + (big.a - .5) * .5 - .08, 0., 1.) ;
  vec3 c = mix(wet, dust, smoothstep(.15, .75, under));
  // here and there a fresh scar high on an open wall
  c = mix(c, dust, wall * (1. - black) * smoothstep(.60, .70, big.g) * .8);
  c *= .55 + .75 * h;
  // green film where it stays damp
  c = mix(c, c * vec3(.62, .78, .42), smoothstep(.5, .75, mid.b) * (1. - dry) * .5);
  leaf = smoothstep(.50, .62, mid.r * .5 + big.b * .28 + (N.y - .30) * .62 + (.5 - h) * .14 - dry * .35 + .06);
  return c;
}
`;
/** For P.skin() of a place: what `rock` looks like there, and `sand` by the sea: wet where the waves have just been; p = 1: foam */
export const LIME_MAIN = `
  if (id == ${M.sand}) {
    float t = h + (n2.g - .5) * .35 + (n1.r - .5) * .4;
    if (vX.x > .5) {
      // foam comes and goes in rags: vE.z grows from the rock outwards
      float beat = .5 + .5 * sin(uTime * .75 + (n1.g + n1.b) * 14.), rag = ns(vL.xz * .21 + vec2(uTime * .013, -uTime * .009)).r * .55 + ns(vL.zx * .77 - uTime * .021).g * .45;
      float c = smoothstep(.40, .60, rag + .22 * beat - .34 * smoothstep(.0, 1., vE.z));
      alb = vec3(.74, .77, .76);
      holes = c * .9;
      ro = .8;
    } else {
      float wet = 1. - smoothstep(.25, .75, t);
      alb = mix(vec3(.60, .52, .40), vec3(.52, .44, .33), smoothstep(.4, .7, n2.r)) * (.86 + .28 * R.b) * (vC.rgb * .55 + .45);
      alb *= mix(1., .50, wet);
      ro = mix(.95, .34, wet * smoothstep(-.3, .1, t));
      f0 = mix(f0, .03, wet);
    }
    age = 0.;
  }
  if (abs(kind - 12.) < .5) {
    vec3 gx = dFdx(vL), gy = dFdy(vL), bw = pow(abs(N), vec3(4.));
    bw /= bw.x + bw.y + bw.z;
    // two sizes of the same relief, laid on from three sides
    vec4 fine_ = textureGrad(tRelief, vec3(vL.xy / 7.3, A.x), gx.xy / 7.3, gy.xy / 7.3) * bw.z + textureGrad(tRelief, vec3(vL.zy / 7.3 + .3, A.x), gx.zy / 7.3, gy.zy / 7.3) * bw.x + textureGrad(tRelief, vec3(vL.xz / 7.3 + .6, A.x), gx.xz / 7.3, gy.xz / 7.3) * bw.y;
    vec4 wide_ = textureGrad(tRelief, vec3(vL.xy / 31., A.x), gx.xy / 31., gy.xy / 31.) * bw.z + textureGrad(tRelief, vec3(vL.zy / 31. + .3, A.x), gx.zy / 31., gy.zy / 31.) * bw.x + textureGrad(tRelief, vec3(vL.xz / 31. + .6, A.x), gx.xz / 31., gy.xz / 31.) * bw.y;
    float hh = clamp(fine_.b * .55 + wide_.b * .6 - .08, 0., 1.), leaf, dry = vX.x;
    alb = limestone(vL, N, px, hh, dry, leaf) * vC.rgb * 3.6;
    // shrubs and moss
    leaf *= smoothstep(1.5, 5., h + (n2.r - .5) * 3.) * vX.y * 1.6;
    vec3 green = mix(vec3(.030, .055, .012), vec3(.085, .115, .028), n2.r) * (.45 + 1.1 * n4.g);
    alb = mix(alb, green, clamp(leaf, 0., 1.));
    // the tide: black with algae, a pale crust of oysters above it, wet below
    float t = h + (n2.g - .5) * .9;
    alb = mix(alb, mix(vec3(.30, .285, .25), vec3(.16, .15, .125), n4.r), smoothstep(2.1, 1.3, t) * .75);
    alb = mix(alb, vec3(.030, .032, .024) + n4.g * .02, smoothstep(.95, .45, t));
    ro = mix(.93, .5, smoothstep(.8, .2, t));
    ao *= .55 + .6 * hh;
    age = 0.;
    slope = vec2(0.);
    // the relief as bumps: slopes of the three sides
    vec2 s = (fine_.rg - .502) * 3.6 + (wide_.rg - .502) * 3.2;
    vec3 side = normalize(cross(vec3(0., 1., 0.), N) + vec3(1e-4, 0., 0.)), rise = cross(N, side);
    N = normalize(N - (side * s.x + rise * s.y) * (1. - .5 * leaf));
  }
`;
