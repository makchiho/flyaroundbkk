// Mirror glass in plaster: thin lines of cut mirror along the edges of walls, splinters between the scrolls of the carving, here and there a
// tile of the roof. Close by one sees the pieces, each set a trifle askew; from afar each throws the sun at somebody else, and so the whole
// hall glitters as one walks past. For P.skin() of kit/place.js, which says what is at hand in `main`.
import { M } from '../kit/mats.js';
export const GLITTER = `
uniform float uSplinter;  // how strongly they answer the sun
// Splinters laid in squares s metres wide on the surface w: how much one of them throws the sun into the eye. a, b: the ways along and up it
float splint(vec2 w, float s, vec3 N, vec3 a, vec3 b, vec3 H, float seed) {
  vec2 c = floor(w / s), f = fract(w / s) - .5, r = h22(mod(c, 719.) + seed * 7.), k = (r - .5) * 2.;
  k += .010 * sin(uTime * (.5 + r) + r.yx * 40.);  // the air trembles, and so does the light
  float d = dot(normalize(N + (a * k.x + b * k.y) * .42), H);
  return smoothstep(.9970, .9996, d) * smoothstep(.85, .2, dot(f, f) * 4.);
}
// all sizes together: a splinter is never drawn smaller than some four pixels: smaller ones the antialiasing takes for noise
vec3 sparkle(vec2 w, vec3 N, vec3 a, vec3 b, vec3 P, float px) {
  // one way out and one look at the shadow: with three and two the compiler of Windows takes twice as long
  vec3 H = normalize(normalize(uCam - P) + uSun), c = vec3(0.);
  if (uSun.y >= -.02 && uSunCol.r + uSunCol.b >= 1e-3 && dot(N, H) >= .55 && dot(N, uSun) >= -.1) {
    float l = max(0., log2(max(px, 1e-4) * 4.4 / .03)), k = floor(l), q = .03 * exp2(k);
    float g = mix(splint(w, q, N, a, b, H, k), splint(w, q * 2., N, a, b, H, k + 1.), l - k);
    if (g >= .002) {
      float sh = shadow(P, N);
      c = mix(uSunCol, vec3(dot(uSunCol, vec3(.33))), .45) * g * uSplinter * (.4 + .6 * sh) * sh;
    }
  }
  return c;
}
`;
/** main: what is mirror on lace (frost), plaster (wash) and tiles (scale). lines: false: no strips along the edges of walls */
export const mirrors = ({ lines = true, scroll = 3.6 } = {}) => `
  float frost = float(id == ${M.frost}), wash = float(id == ${M.wash}), scale = float(id == ${M.scale}), bits = 0., fade = smoothstep(.05, .012, px);
  // over the small scrolls a creeper as large as a man, the same to the left and right of the middle
  float side = vW.x < 0. ? -1. : 1.;
  vec4 B2 = texture(tRelief, vec3(vec2(abs(vW.x) + .4, vW.y) / ${scroll.toFixed(2)}, A.x));
  float large = frost * (wide > 90. ? smoothstep(.0, .05, vX.x) : smoothstep(.9, 1.8, min(wide, hi))), stem = smoothstep(.35, .6, B2.a);
  vec2 cell = vW / .05, chip = h22(mod(floor(cell), 733.) + 3.);
  vec2 inside = smoothstep(vec2(.5), vec2(.42), abs(fract(cell) - .5));
  float cut = inside.x * inside.y;
  if (frost > .5) {
    alb = vC.rgb * (.70 + .26 * R.b); // white, with a little room above it for what glitters
    me = 0.; ro = .55;
    float ground = smoothstep(.34, .08, m) * (1. - stem * large);
    bits = ground * mix(.42, step(.56, chip.x) * cut, fade);
    slope *= mix(1., .35, stem * large);
    slope += (B2.rg - .502) * vec2(side, 1.) * 3.2 * large;
    ao *= mix(1., mix(.62, 1.08, stem) * (.75 + .4 * B2.b), large);
    float rim = smoothstep(.0, .3, B2.a) * smoothstep(.8, .45, B2.a) * large; // each stem is lined with mirror
    bits = max(bits, rim * mix(.7, cut, fade));
  }
  if (wash > .5) alb *= .95;
  if (scale > .5) alb *= .84;
  if (wash > .5 && ${lines ? '1' : '0'} == 1) {
    float e = min(vE.z, vE.w), s = min(min(vE.x, vE.y), e), k = step(.45, min(hi, wide)) * step(e, 9.);
    float strip = band(e, .13, fwidth(e) + 1e-4) - band(e, .08, fwidth(e) + 1e-4);
    bits = strip * k * mix(.85, cut, fade) * (1. - vG.y);
  }
  if (scale > .5) {
    float row = floor(uv.y * 10.), t = h21(vec2(floor(uv.x * 8. + mod(row, 2.) * .5), row) + 11.);
    bits = mix(.10, step(.86, t) * (1. - m), smoothstep(.12, .03, px)) * step(.5, min(vC.r, vC.b) * 2.);
  }
  if (bits > .002) {
    alb = mix(alb, vec3(.80, .86, .93), bits);
    me = mix(me, .96, bits);
    ro = mix(ro, .07, bits);
    slope += (chip - .5) * .55 * bits * fade;
  }
  {
    mat3 way = mat3(modelMatrix);
    vec3 ta = normalize(way * T + 1e-6), tb = normalize(way * K + 1e-6);
    // the finest splinters lie everywhere in the lace, too small to be seen but for their light
    glow += sparkle(vW, normalize(way * N), ta, tb, vP, px) * max(bits, frost * .55) * ao;
  }`;
export const glitter = (o) => ({ glsl: GLITTER, main: mirrors(o), uniforms: () => ({ uSplinter: { value: o?.sun ?? 60 } }) });
