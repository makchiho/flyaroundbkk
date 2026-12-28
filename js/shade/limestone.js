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
export { WALL } from './karst-map.js';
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
  vec3 wet = mix(vec3(.20, .198, .19), vec3(.47, .455, .42), smoothstep(.28, .68, big.r * .55 + grain * .45));
  float black = smoothstep(.41, .56, run.r * (.36 + .4 * big.b) + thin.g * .34 + mid.a * .10 + big.b * .06 - (h - .5) * .10);
  wet = mix(wet, vec3(.040, .041, .038), black * mix(.55, .86, wall) );
  // in the dry
  vec3 dust = mix(vec3(.50, .44, .35), vec3(.42, .23, .095), smoothstep(.40, .62, run.g * .55 + thin.r * .25 + big.g * .25));
  dust = mix(dust, vec3(.27, .105, .045), smoothstep(.58, .74, thin.b * .5 + mid.r * .5) * .7);
  dust = mix(dust, vec3(.62, .57, .48), smoothstep(.56, .70, thin.r * .6 + run.b * .4) * .75);
  dust = mix(dust, vec3(.09, .085, .075), smoothstep(.55, .72, run.b * .5 + thin.g * .5) * .6);
  float under = clamp(dry * 1.1 + (big.a - .5) * .5 - .24, 0., 1.);
  vec3 c = mix(wet, dust, smoothstep(.15, .75, under));
  // here and there a fresh scar high on an open wall
  c = mix(c, dust, wall * (1. - black) * smoothstep(.60, .70, big.g) * .5);
  c *= .55 + .75 * h;
  // green film where it stays damp
  c = mix(c, c * vec3(.62, .78, .42), smoothstep(.5, .75, mid.b) * (1. - dry) * .5);
  leaf = smoothstep(.50, .62, mid.r * .5 + big.b * .28 + (N.y - .30) * .62 + (.5 - h) * .14 - dry * .35 + .06);
  return c;
}
`;
/** The relief of the wall (karst-map.js) at two sizes: how the rock leans at q, in metres to a metre; rock: b height, a sky seen from there */
export const KARST_GLSL = `
uniform sampler2D tKarst;
vec4 karstAt(vec2 a, vec2 b, vec2 ax, vec2 ay, vec2 bx, vec2 by, float k, float s, float o) {
  return mix(textureGrad(tKarst, a / s + o, ax / s, ay / s), textureGrad(tKarst, b / s + o + .37, bx / s, by / s), k);
}
vec3 karstWall(vec3 q, vec3 N, vec3 gx, vec3 gy, out vec4 rock) {
  vec2 w = abs(N.xz);
  float k = smoothstep(.38, .62, w.x / (w.x + w.y + 1e-4)), wall = 1. - smoothstep(.55, .92, abs(N.y));
  // pushed about a little, so that nobody finds the same ledge twice
  vec4 far = textureLod(tNoise, q.xz / 310. + q.y / 420., 3.);
  vec3 p = q + (far.rgb - .5) * vec3(7., 26., 7.);
  vec4 a = karstAt(p.xy, p.zy, gx.xy, gy.xy, gx.zy, gy.zy, k, 40., 0.), b = karstAt(p.xy, p.zy, gx.xy, gy.xy, gx.zy, gy.zy, k, 143., .19);
  vec2 s = ((a.rg - .502) * 4.2 + (b.rg - .502) * 4.6) * wall;
  rock = vec4(0., 0., a.b * .55 + b.b * .45, mix(1., a.a * mix(1., b.a, .85), wall));
  return vec3(s.x * (1. - k), s.y, s.x * k);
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
      alb = mix(vec3(.80, .66, .46), vec3(.70, .57, .39), smoothstep(.4, .7, n2.r)) * (.86 + .28 * R.b) * (vC.rgb * .55 + .45);
      alb *= mix(1., .50, wet);
      ro = mix(.95, .34, wet * smoothstep(-.3, .1, t));
      f0 = mix(f0, .03, wet);
      // trodden and blown on top, smooth where the sea has been; at the reach of the last tide a line of weed, shells and coral
      vec4 g0 = ns(vL.xz * .31), g1 = ns(vL.xz * 1.9);
      float dry = smoothstep(.5, 1.3, t), line = (1. - smoothstep(.0, .22, abs(h - .82 - (n1.g - .5) * .5))) * smoothstep(.50, .62, g1.r * .6 + g0.g * .4), shell = smoothstep(.74, .80, g1.b) * smoothstep(.45, .6, g0.r) * (1. - smoothstep(.01, .04, px));
      float dent = ns(vL.xz * .62).g, grit = ns(vL.xz * 7.3).r;
      alb *= mix(1., (.88 + .24 * g0.b) * (.87 + .26 * smoothstep(.3, .7, dent)), dry) * (.90 + .20 * g1.g) * vec3(1.04, 1., .93) * mix(1., .72 + .56 * grit, smoothstep(.006, .002, px));
      alb = mix(alb, vec3(.10, .080, .050), line * .7);
      alb = mix(alb, vec3(.74, .70, .62), shell * .8 * (1. - wet));
      // the sunny part of a beach throws warm light into the shade beside it, or sand there looks like concrete
      glow = alb * vec3(1., .74, .46) * uSunCol * max(uSun.y, 0.) * .085;
      slope = slope * mix(.3, .8, dry) + (vec2(ns((vL.xz + vec2(.09, 0.)) * .62).g, ns((vL.xz + vec2(0., .09)) * .62).g) - ns(vL.xz * .62).g) * 2.4 * dry * smoothstep(.05, .012, px);
    }
    age = 0.;
  }
  if (abs(kind - 12.) < .5) {
    vec3 gx = dFdx(vL), gy = dFdy(vL);
    vec4 rock_;
    // the brows and flutes of the wall, and under them how much sky is left
    vec3 lean = karstWall(vL, N, gx, gy, rock_), Nr = normalize(N - lean + N * dot(lean, N));
    // the grain at arm's length
    vec3 bw = pow(abs(N), vec3(4.));
    bw /= bw.x + bw.y + bw.z;
    vec4 fine_ = textureGrad(tRelief, vec3(vL.xy / 5.3, A.x), gx.xy / 5.3, gy.xy / 5.3) * bw.z + textureGrad(tRelief, vec3(vL.zy / 5.3 + .3, A.x), gx.zy / 5.3, gy.zy / 5.3) * bw.x + textureGrad(tRelief, vec3(vL.xz / 5.3 + .6, A.x), gx.xz / 5.3, gy.xz / 5.3) * bw.y;
    vec2 s = (fine_.rg - .502) * 2.4;
    vec3 grain = vec3(s.x * bw.z, s.y * (bw.x + bw.z), s.x * bw.x) + vec3(s.x, 0., s.y) * bw.y;
    Nr = normalize(Nr - (grain - N * dot(grain, N)));
    // within a few metres: pits, edges and grit as sharp as a hand would feel them
    float touch = smoothstep(.016, .005, px), pit = .5;
    if (touch > 0.) {
      vec4 t_ = textureGrad(tRelief, vec3(vL.xy / 1.37, A.x), gx.xy / 1.37, gy.xy / 1.37) * bw.z + textureGrad(tRelief, vec3(vL.zy / 1.37 + .3, A.x), gx.zy / 1.37, gy.zy / 1.37) * bw.x + textureGrad(tRelief, vec3(vL.xz / 1.37 + .6, A.x), gx.xz / 1.37, gy.xz / 1.37) * bw.y;
      vec2 e = (t_.rg - .502) * 2.6 * touch;
      vec3 grit = vec3(e.x * bw.z, e.y * (bw.x + bw.z), e.x * bw.x) + vec3(e.x, 0., e.y) * bw.y;
      Nr = normalize(Nr - (grit - N * dot(grit, N)));
      pit = t_.b;
    }
    float hh = clamp(rock_.b * .75 + fine_.b * .25, 0., 1.), leaf, sky = rock_.a, dry = max(vX.x * .8, smoothstep(.50, .12, sky) * .75);
    alb = limestone(vL, Nr, px, hh, dry, leaf) * vC.rgb * 3.6;
    // what lies deep is dark, in the shade as well, where no light tells the relief
    float deep = smoothstep(.12, .62, fine_.b) * mix(1., .35 + 1.1 * smoothstep(.15, .7, pit), touch * .8);
    alb *= .62 + .55 * deep;
    // shrubs, ferns and grass, in clumps that catch the light
    float l3 = max(log2(px * 512. / 3.4), 0.);
    vec2 qg = mix(bw.x > bw.z ? vL.zy : vL.xy, vL.xz, step(.72, N.y));
    vec4 c0 = textureLod(tNoise, qg / 3.4, l3), c1 = textureLod(tNoise, (qg + vec2(.12, 0.)) / 3.4, l3), c2 = textureLod(tNoise, (qg + vec2(0., .12)) / 3.4, l3);
    float tuft = c0.r * .55 + c0.g * .45;
    leaf = leaf * smoothstep(1.5, 5., h + (n2.r - .5) * 3.) * vX.y * 1.6;
    leaf = smoothstep(.42, .58, leaf + (tuft - .5) * 1.1);
    vec3 green = mix(vec3(.026, .050, .010), vec3(.085, .120, .024), n2.r * .6 + c0.b * .4) * mix(.22, 1.55, smoothstep(.25, .75, tuft));
    alb = mix(alb, green, leaf);
    vec3 lump = vec3(c1.r + c1.g - c0.r - c0.g, 0., c2.r + c2.g - c0.r - c0.g) * 5.;
    Nr = normalize(mix(Nr, normalize(N * .6 + vec3(0., .5, 0.) - lump), leaf * .85));
    // the tide: black with algae, a pale crust of oysters above it, wet below
    float t = h + (n2.g - .5) * .9;
    alb = mix(alb, vec3(.045, .046, .040), smoothstep(3.3, 2.5, t) * (.35 + .5 * n2.b));
    vec4 shells = textureLod(tNoise, qg * 1.3, max(log2(px * 512. * 1.3), 0.));
    float crust = smoothstep(2.3, 1.9, t) * smoothstep(.40, .56, n2.r * .3 + c0.r * .3 + shells.r * .4);
    alb = mix(alb, mix(vec3(.17, .155, .125), vec3(.50, .47, .40), smoothstep(.38, .62, shells.g)), crust * .8);
    alb = mix(alb, vec3(.030, .032, .024) + n4.g * .02, smoothstep(.95, .45, t));
    // under water it does not shine, it is overgrown: turf, sponges and crusts in patches, darker with the depth
    float sunk = smoothstep(.05, -.5, h);
    alb = mix(alb, mix(vec3(.030, .036, .022), vec3(.15, .125, .075), smoothstep(.42, .66, n2.b * .5 + shells.r * .5)) * mix(.5, 1., smoothstep(-6., -.5, h)), sunk);
    ro = mix(mix(.93, .5, smoothstep(.8, .2, t)), .98, sunk);
    f0 = mix(f0, .002, sunk);
    ao *= mix(mix(.25, 1.08, sky) * (.6 + .5 * deep), .55 + .6 * tuft, leaf);
    age = 0.;
    slope = vec2(0.);
    N = Nr;
  }
`;
