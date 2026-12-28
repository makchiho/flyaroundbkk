// How old brick, stucco and mown grass look in the plain of the old capital. The kit's own ruin is one red all over; here every brick was
// fired a little differently, rain has blackened what lies open to it, the sun has bleached the rest, and salt creeps up from the ground.
// Runs in the shader of the places just before the light: P.skin(SKIN) as the first thing in build(). What is at hand there: kit/shade.js.
import { KIND, LAYERS, M } from '../kit/mats.js';
const BEAMS = 32,
  WAYS = 48;
const glsl = /* glsl */ `
uniform vec4 uBeam[${BEAMS}]; // floodlights: where they stand, strength
uniform vec4 uAim[${BEAMS}];  // where they point, square of the metres at which half of the light is left
uniform float uBeams;
uniform vec4 uWay[${WAYS}];  // walks: from x, z to x, z
uniform float uHalf[${WAYS}]; // half their width
uniform float uWays;
// metres to the edge of the nearest walk, less than 0 on it
float verge(vec2 p) {
  float d = 1e3;
  for (int i = 0; i < ${WAYS}; i++) {
    if (float(i) >= uWays) break;
    vec2 a = p - uWay[i].xy, b = uWay[i].zw - uWay[i].xy;
    d = min(d, length(a - b * clamp(dot(a, b) / dot(b, b), 0., 1.)) - uHalf[i]);
  }
  return d;
}
vec3 ramp3(vec3 a, vec3 b, vec3 c, float t) { return t < .5 ? mix(a, b, t * 2.) : mix(b, c, t * 2. - 1.); }
`;
const main = /* glsl */ `
  // chance laid out along the masonry itself (its courses, its floors), not on the slant as the kit has it
  vec2 lay = id == ${M.lawn} || id == ${M.bricks} ? vL.xz : vW + seed * vec2(37., 53.);
  n1 = textureLod(tNoise, lay * .043, WLOD(px, .043));
  n2 = textureLod(tNoise, lay.yx * .27 + .31, WLOD(px, .27));
  n4 = textureLod(tNoise, lay * 2.1, WLOD(px, 2.1));
  vec4 n5 = textureLod(tNoise, lay.yx * 9.7, WLOD(px, 9.7));
  if (abs(kind - ${KIND.ruin}.) < .5) {
    // too small to be told apart, bricks of different fire run together into dashes along the course: from there on they are more alike
    tone *= 1. - .72 * smoothstep(.007, .028, px);
    float share = vX.x, green = vX.y, flat_ = smoothstep(.45, .85, up);
    float far = smoothstep(.02, .12, px); // a brick is 32 by 6 cm: from there on only the mean of them
    // ---- the brick itself: burnt, red, orange, buff. What tells one from the next is in the relief's own light and dark
    float fire = clamp(.47 + tone * .95 + (n1.g - .5) * .75 + (n2.b - .5) * .45, 0., 1.);
    vec3 b = ramp3(vec3(.135, .058, .036), vec3(.335, .132, .062), vec3(.52, .285, .155), fire);
    b *= mix(vec3(1.), clamp(vC.rgb / vec3(.366, .111, .047), .55, 1.7), .55); // the ink still says which way a wall leans
    float grain = 1. + tone * .38;
    b *= grain;
    // lime mortar, eaten back and full of dust
    vec3 lime = mix(vec3(.33, .255, .175), vec3(.17, .125, .085), n2.g);
    b = mix(b, lime, gap * (.80 - .35 * far));
    // ---- sun: open faces fade towards a dry pink grey, in clouds a few metres wide
    float bleach = smoothstep(.40, .78, n1.b * .55 + n2.r * .35 + (n4.g - .5) * .25 + .06) * (.35 + .4 * age);
    b = mix(b, vec3(dot(b, vec3(.4, .4, .2))) * vec3(1.55, 1.22, .98) + vec3(.045, .036, .026), bleach * .62);
    // ---- stucco that still holds: cream under grey, thick enough to throw a shadow at its edge
    float t = n1.r * .62 + n2.g * .30 + (n4.r - .5) * .12 + .04, k = share * 1.15 - .08, w = max(fwidth(t), .005 + .030 * far);
    float pl = clamp((k - t) / w + .5, 0., 1.), rim = clamp((k + .022 - t) / w + .5, 0., 1.) - pl, lip = pl - clamp((k - .014 - t) / w + .5, 0., 1.);
    vec3 cream = ramp3(vec3(.30, .262, .205), vec3(.50, .435, .335), vec3(.64, .575, .455), clamp(.30 + (n2.b - .4) * 1.3 + (n4.b - .5) * .35, 0., 1.));
    float crack = smoothstep(.030, .0, abs(n4.g - .5 + (n2.r - .5) * .4)) * (1. - far);
    cream *= 1. - .42 * crack * smoothstep(.45, .6, n1.g);
    cream *= .80 + .40 * n5.r;
    cream = mix(cream, vec3(.33, .20, .125), smoothstep(.60, .74, n4.r * .5 + n5.b * .3 + n2.r * .25) * .45); // the brick shows through where it is thin
    // it does not end like cut paper: before the edge it is worn thin and the red comes through, past it a wash of lime is left in the pores of the brick
    float thin = (1. - smoothstep(.0, .085, k - t)) * (.35 + .65 * smoothstep(.36, .62, n4.g * .6 + n5.b * .4)), wash = smoothstep(-.13, .0, k - t) * smoothstep(-.02, .12, share) * smoothstep(.30, .66, n4.b * .55 + n5.g * .25 + n2.r * .20);
    b = mix(b, cream * .80, wash * .50 * (1. - gap * .5));
    cream = mix(cream, b * .55 + vec3(.115, .078, .052), thin * .50);
    b = mix(b, cream, pl);
    b *= 1. - .55 * rim * (1. - .5 * far);
    b = mix(b, vec3(.66, .59, .47), lip * .5);
    // ---- rain: black crusts on all that lies flat, tongues of it running down from every ledge
    float sky = smoothstep(.25, .85, ao), led = exp(-max(vE.w, 0.) * 1.15);
    float tongue = smoothstep(.44, .82, n3.g * .80 + n1.r * .22 + led * .22 - .05 + (n4.r - .5) * .10) * wall * sky * D.y * 2.2 * age;
    b = mix(b, b * .22 + vec3(.020, .019, .016), clamp(tongue * (.52 + .30 * pl), 0., .86));
    float crust = smoothstep(.40, .68, n2.r * .55 + n1.g * .45 + n4.r * .18 - .10) * flat_ * age;
    b = mix(b, b * .30 + vec3(.030, .029, .024), clamp(crust * .9, 0., .82));
    // lichen: pale round spots, on stucco and brick alike, only where one stands close
    float dot_ = smoothstep(.66, .71, n4.b * .6 + n5.g * .4 + (n2.g - .5) * .30) * (1. - far) * sky;
    b = mix(b, vec3(.42, .42, .33), dot_ * .32);
    // ---- damp from below: dark, then a line of salt, moss in the lowest courses
    float hh = h + (n2.g - .5) * 1.1, damp = smoothstep(1.0, .05, hh) * wall * step(-1., h), salt = smoothstep(.55, .95, hh) * smoothstep(1.55, 1.0, hh) * wall * step(0., h);
    b *= 1. - .50 * damp;
    b = mix(b, vec3(.46, .40, .32), salt * smoothstep(.50, .72, n2.r * .7 + n4.g * .3) * .42);
    float moss = green * (damp * smoothstep(.42, .62, n2.b * .7 + n4.r * .3) + .85 * flat_ * smoothstep(.50, .66, n2.b * .5 + n1.b * .3 + n4.g * .22)) + green * wall * .8 * smoothstep(.68, .76, n2.b * .5 + n4.g * .40 + gap * .12 + led * .06);
    vec3 plant = ramp3(vec3(.045, .062, .016), vec3(.105, .125, .030), vec3(.23, .205, .075), clamp(n4.r * 1.1 + (n1.g - .5) * .8, 0., 1.));
    b = mix(b, plant * (.75 + .5 * R.b), clamp(moss, 0., .92));
    // earth and dead grass lie in every hollow of a floor
    b = mix(b, vec3(.235, .165, .095) * (.7 + .6 * n4.b), flat_ * smoothstep(.46, .62, n1.b * .5 + n2.g * .5) * .55 * (1. - pl));
    alb = b;
    ro = mix(.93, .86, pl);
    slope = mix((R.rg - .502) * 4. * A.w, (n4.rg - .5) * .22 + (n5.rg - .5) * .30 * (1. - far), pl) * (1. - .6 * clamp(moss, 0., 1.)) + (n2.rg - .5) * .10;
    // the corners between the steps of a tower are open to the sky: half dark, not black, and unevenly so; what is darker than that is a room and stays one
    ao += .46 * smoothstep(.10, .42, ao) * (1. - ao) * (.75 + .5 * n1.r);
    // joints lie deep and no two bricks are alike: in the shade nothing but this tells it from cast stone
    ao *= (1. - .30 * rim) * (1. - .42 * gap * (1. - pl) * (1. - far));
    alb *= 1. + tone * .30 * (1. - pl) * (1. - .6 * far);
  }
  if (id == ${M.lawn}) {
    // the kit's blades are as long and thick as worms from close by: two finer layers of them, lying across each other
    const mat2 t1 = mat2(.80, .60, -.60, .80), t2 = mat2(-.42, .91, -.91, -.42);
    const vec2 k1 = vec2(1.9, 3.9), k2 = vec2(2.3, 4.7);
    vec4 g1 = textureGrad(tRelief, vec3(t1 * uv * k1, ${LAYERS.indexOf('grass')}.), t1 * ux * k1, t1 * uy * k1), g2 = textureGrad(tRelief, vec3(t2 * uv * k2 + .37, ${LAYERS.indexOf('grass')}.), t2 * ux * k2, t2 * uy * k2);
    slope = ((g1.rg - .502) * k1 * t1 + (g2.rg - .502) * k2 * t2) * .62 * A.w;
    tone = (g1.b + g2.b - 1.) * B.w * 1.2;
    // grass that is mown by hand once a month: tufts of three kinds, straw in it, earth where feet go
    float far = smoothstep(.01, .10, px);
    float dry = clamp(vX.x * 1.1 + (n1.g - .5) * 1.5 + (n2.r - .5) * .9, 0., 1.);
    vec3 g = ramp3(vec3(.060, .088, .020), vec3(.118, .142, .036), vec3(.265, .225, .100), clamp(dry * .9 + (n4.g - .5) * .5 + tone * .35 * (1. - far), 0., 1.));
    g = mix(g, vec3(.050, .092, .026), smoothstep(.60, .74, n2.b * .7 + n4.r * .3) * .6); // clover and other weeds
    float bare = smoothstep(.66, .80, n1.b * .60 + n2.g * .40 + (n4.b - .5) * .30 + vX.x * .06);
    g = mix(g, vec3(.250, .170, .098) * (.75 + .5 * n4.r), bare * .8);
    g *= .74 + .52 * n1.r;
    // beside the walks: straw first, then trodden earth, in a ragged line
    float edge = verge(vL.xz) + (n2.g - .5) * 1.1 + (n4.r - .5) * .45, straw = smoothstep(1.7, .3, edge + (n1.r - .5) * 2.4), trod = smoothstep(.48, .10, edge + (n1.g - .5) * 1.3);
    g = mix(g, g * vec3(1.75, 1.32, 1.15) + vec3(.030, .020, .008), straw * .75);
    g = mix(g, vec3(.245, .168, .098) * (.62 + .76 * n4.b), trod * .92);
    bare = max(bare, trod);
    // single blades: light and dark strokes, only from near
    g *= 1. + ((n5.r - .5) * 1.1 + (n4.g - .5) * .6) * (1. - far) * (1. - bare * .6);
    alb = g * (1. + tone * .55 * (1. - far));
    slope *= mix(1.25, .5, bare);
    ro = .97;
  }
  if (id == ${M.bricks}) {
    // walks of old brick: every stone another red, dust and sand in the joints and along the middle
    alb = ramp3(vec3(.17, .082, .055), vec3(.30, .142, .085), vec3(.42, .262, .165), clamp(.45 + tone * .9 + (n2.b - .5) * .5, 0., 1.)) * (1. + tone * .25);
    alb = mix(alb, vec3(.29, .215, .140), gap * .75);
    alb = mix(alb, vec3(.34, .255, .165) * (.8 + .4 * n4.r), smoothstep(.45, .68, n1.g * .5 + n2.r * .5) * .55);
    alb = mix(alb, vec3(.055, .062, .026), smoothstep(.60, .72, n2.g * .6 + n1.b * .4 + gap * .1) * .55);
    // the outer stones sink into earth and grass
    float edge = verge(vL.xz) + (n2.g - .5) * .50 + (n4.r - .5) * .34, sunk = smoothstep(-.20, .02, edge + gap * .12) * step(edge, 1.) * step(verge(vL.xz), .1);
    alb = mix(alb, mix(vec3(.225, .152, .088), vec3(.105, .120, .034), smoothstep(.45, .6, n4.g * .5 + n2.b * .5)) * (.66 + .7 * n5.r), sunk * .94);
    slope *= 1. - .7 * sunk;
    ro = .92;
  }
  if (id == ${M.laterite}) {
    // iron-red earth stone, nearly black where rain has stood on it for eight hundred years, its holes as chance made them
    float pit = smoothstep(.57, .70, n4.g * .55 + n5.r * .45) * (1. - smoothstep(.004, .04, px));
    vec3 c = mix(alb, vec3(dot(alb, vec3(.33))) * vec3(1.35, .95, .72), .45) * (.70 + .55 * n4.b);
    c = mix(c, vec3(.062, .052, .042) * (.7 + .6 * n4.r), smoothstep(.40, .66, n2.r * .55 + n1.g * .35 + n4.g * .15 + up * .08) * .72 * age);
    c = mix(c, vec3(.30, .28, .22), smoothstep(.64, .72, n4.r * .5 + n5.g * .5) * .30);
    c = mix(c, vec3(.075, .095, .026), smoothstep(.60, .74, n2.b * .6 + n4.g * .3 + up * .10 + .1 * exp(-max(h, 0.) * 2.)) * .55);
    alb = c * (1. - .5 * pit);
    slope = slope * .45 + (n5.rg - .5) * .35 + (n4.rg - .5) * .25;
  }
  if (id == ${M.stucco}) {
    // flowers of stucco after centuries of rain: half gone, grey in every hollow
    slope *= .55;
    alb *= (.72 + .5 * n4.g) * mix(1., .55, smoothstep(.42, .68, n2.r * .6 + n1.g * .4) * age);
  }
  if (id == ${M.concrete}) {
    // one piece of stone, worn by hands and rain: grain, pits, lichen, dark where water runs
    float far = smoothstep(.004, .05, px);
    vec3 c = vC.rgb * (.78 + .44 * n4.g) * (.88 + .24 * n5.r);
    c = mix(c, vec3(dot(c, vec3(.33))) * vec3(1.12, 1., .84), .35 * n2.r);
    c *= 1. - .30 * smoothstep(.62, .78, n5.g * .6 + n4.b * .4) * (1. - far); // pits
    c = mix(c, vec3(.40, .39, .31), smoothstep(.60, .68, n4.r * .55 + n5.b * .35 + (n2.g - .5) * .4) * .40);
    c = mix(c, c * .34 + vec3(.012, .012, .010), smoothstep(.52, .74, n2.b * .6 + n1.g * .3 + n4.r * .2) * age * .75);
    c = mix(c, vec3(.075, .090, .028), smoothstep(.62, .74, n2.g * .6 + n4.g * .35 + up * .06) * .5 * age);
    alb = c;
    ro = .90;
    slope = (n4.rg - .5) * .20 + (n5.rg - .5) * .28 * (1. - far);
  }
  if (id == ${M.bark}) {
    // roots of a fig: smooth pale grey skin in long folds, scraped to buff where they are thick, damp and green below
    vec2 q = vW * vec2(2.3, .30) + seed * vec2(7., 3.);
    vec4 a1 = textureLod(tNoise, q, WLOD(px, 2.3)), a2 = textureLod(tNoise, q * vec2(4.3, 3.1), WLOD(px, 9.9)), a3 = textureLod(tNoise, vW * vec2(1.1, 6.5) + .3, WLOD(px, 6.5));
    float fold = a1.g * .55 + a2.r * .45;
    vec3 c = ramp3(vec3(.120, .096, .068), vec3(.340, .285, .215), vec3(.560, .490, .390), clamp(fold * 1.5 - .28 + (n2.b - .5) * .35, 0., 1.));
    c *= .93 + .14 * a3.g;
    c = mix(c, vec3(.42, .43, .36), smoothstep(.60, .70, n2.r * .55 + n4.g * .45) * .35);
    c = mix(c, vec3(.085, .105, .032), smoothstep(.56, .74, n2.g * .55 + n4.b * .3 + .28 * exp(-max(h, 0.) * 1.6)) * .55);
    c = mix(c, vec3(.20, .135, .078), smoothstep(.16, .0, h + (n4.r - .5) * .12) * .7);
    c *= mix(vec3(1.), vec3(.30, .28, .26), smoothstep(2.9, 5.6, h + (a1.g - .5) * 2.2)); // up into the crown it takes the dark bark of the engine's boughs
    alb = c;
    ro = .86;
    slope = (a1.rg - .5) * vec2(.75, .10) + (a2.rg - .5) * vec2(.55, .10);
  }
  if (id == ${M.sand}) {
    // foam behind a boat, which lies at 0, 0 with its bow to +z: two arms that open, and the churned streak of the screw; rags that stay where they are on the river
    float b = -vL.z - 4., s = abs(vL.x), arm = s - .7 - .29 * b;
    vec4 f1 = textureLod(tNoise, vP.xz * .16, WLOD(px, .16)), f2 = textureLod(tNoise, vP.zx * .55 + .2, WLOD(px, .55));
    float rag = f1.g * .5 + f2.r * .5, d = .92 * exp(-arm * arm * 3.2 / (1. + b * .10)) * smoothstep(52., 4., b) * (.6 + .4 * sin(b * 1.3 - s * 2.)) + 1.25 * exp(-s * s * 4. / (1. + b * .16)) * exp(-max(b, 0.) / 24.);
    if (d < .16 + .85 * rag) discard;
    alb = vec3(.60, .60, .56);
    ro = .6;
    slope = (f2.rg - .5) * .8;
  }
  if (abs(kind - ${KIND.room}.) < .5 && vX.x > .01) {
    // an open doorway: behind it lies a chamber. p: its width / 4 m, q: its height / 8 m. Where does the look through the door end?
    float hw = vX.x * 2., hh = vX.y * 8., deep_ = 1.1 + hw * 1.6;
    vec3 d = transpose(mat3(modelMatrix)) * (vP - uCam), t = normalize(T);
    d = normalize(vec3(dot(d, t), d.y, max(-dot(d, N), .02)));
    vec3 o = vec3(vW, 0.), far3 = vec3((sign(d.x) * hw - o.x) / (abs(d.x) < 1e-4 ? 1e-4 : d.x), ((d.y > 0. ? hh : 0.) - o.y) / (abs(d.y) < 1e-4 ? 1e-4 : d.y), deep_ / d.z);
    float go = min(far3.x, min(far3.y, far3.z));
    vec3 e = o + d * max(go, 0.);
    bool side = go == far3.x, flat_ = go == far3.y;
    vec2 w = side ? e.zy : flat_ ? e.xz : e.xy;
    vec4 b = textureLod(tRelief, vec3(w / vec2(1.28, 1.04), ${LAYERS.indexOf('brick')}.), clamp(log2(px * 420.), 0., 8.)), k = textureLod(tNoise, w * .31 + seed, 2.);
    vec3 c = mix(vec3(.30, .135, .075), vec3(.20, .16, .12), b.a) * (.7 + .8 * b.b) * (.7 + .7 * k.g);
    if (flat_ && d.y < 0.) c = vec3(.27, .20, .13) * (.6 + .8 * k.r); // dust on the floor
    if (flat_ && d.y > 0.) c *= .35;
    // daylight comes in low and does not get far
    alb = c * (.62 * exp(-e.z * 1.25) + .035) * (side ? 1. : 1.15);
    ao = 1.;
    slope = vec2(0.);
    ro = 1.;
    kind = -1.;
  }
  if (dusk > .001 && vX.z > .01) { // what moves is drawn round its own zero and would stand in the middle of the beams: lit(0) keeps it dark
    // floodlights on the ground: bright at the foot, grazing over every ledge, spent before they reach the tip
    vec3 nn = normalize(N - (T * slope.x + K * slope.y) * im), e = vec3(0.);
    for (int i = 0; i < ${BEAMS}; i++) {
      if (float(i) >= uBeams) break;
      vec3 l = uBeam[i].xyz - vL;
      float d2 = dot(l, l);
      l *= inversesqrt(d2 + 1e-4);
      e += uBeam[i].w * smoothstep(.10, .85, dot(-l, uAim[i].xyz)) * max(dot(nn, l) * .9 + .1, 0.) / (1. + d2 / uAim[i].w);
    }
    // gold is no paint: it gives back little of such light; and under a roof the beams do not get far
    vec3 f = alb * (1. - me * .75) * (1. - .92 * deep) * e * uFlood.rgb * dusk * mix(1., ao, .75);
    // pale plaster close to a lamp keeps its shape: the brighter, the less is added; dark brick hardly changes
    f *= min(1., vX.z / .035); // glow below 0.035: the beams graze it only (pale images before a wall that is lit)
    glow += f / (1. + 1.6 * max(f.r, max(f.g, f.b)));
  }
`;
/** the look of a place of ruins. rows: its floodlights [x, y, z, turn (as in copies: it shines towards its -z), strength = 1, metres = 9 it carries, tilt = 38 degrees up]; ways: its walks of
 *  brick [[[x, z], ...], width], from which earth spreads into the lawn */
export function skin(rows = [], ways = []) {
  if (rows.length > BEAMS) throw new Error('more than ' + BEAMS + ' floodlights');
  const beam = new Float32Array(BEAMS * 4), aim = new Float32Array(BEAMS * 4); // prettier-ignore
  rows.forEach(([x, y, z, turn = 0, s = 1, r = 9, up = 38], i) => {
    const a = (turn * Math.PI) / 180, u = (up * Math.PI) / 180; // prettier-ignore
    beam.set([x, y + 0.3, z, s * 1.35], i * 4);
    aim.set([-Math.sin(a) * Math.cos(u), Math.sin(u), -Math.cos(a) * Math.cos(u), r * r], i * 4);
  });
  const S = ways.flatMap(([L, w]) => L.slice(1).map((b, i) => [...L[i], ...b, w / 2]));
  if (S.length > WAYS) throw new Error('more than ' + WAYS + ' pieces of walk');
  const way = new Float32Array(WAYS * 4), wide = new Float32Array(WAYS); // prettier-ignore
  S.forEach((q, i) => (way.set(q.slice(0, 4), i * 4), (wide[i] = q[4])));
  return { glsl, main, uniforms: { uBeam: { value: beam }, uAim: { value: aim }, uBeams: { value: rows.length }, uWay: { value: way }, uHalf: { value: wide }, uWays: { value: S.length } } }; // prettier-ignore
}
/** their housings, for P.copies */
export const housings = (rows) => rows.map((r) => r.slice(0, 4));
