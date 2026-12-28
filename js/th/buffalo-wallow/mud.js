// The trodden mud round a wallow, for Place.skin(): all in metres of the place, so nothing fans out from the pond. How wet it is comes from the height
// over the water (h: g.base() has to be the water), p runs from 0 at the water to 1 where it ends, q 1: it ends in rags (clods have 0 and keep whole).
const glsl = `
// one layer of prints: a cloven hoof in some of the cells, each turned its own way. x: how deep, y: the ridge it pushed up
vec2 hooves(vec2 q, float cell, float many) {
  vec2 c = floor(q / cell), f = q - (c + .5) * cell, r = h22(mod(c, 509.));
  if (h21(mod(c + 71., 509.)) > many) return vec2(0.);
  f += (r - .5) * cell * .42;
  float a = r.x * 6.283, s = sin(a), k = cos(a), w = .046 + .018 * r.y, old = h21(mod(c + 133., 509.));
  f = vec2(f.x * k - f.y * s, f.x * s + f.y * k);
  // two toes that spread to the front, the heel shallower; the older a print, the more it has run together again
  float side = abs(f.x), e = length(vec2(side - w * .3 - max(f.y, 0.) * .16, f.y) / vec2(w * .72, w * 1.25));
  float toe = smoothstep(1.05, .55 - .3 * old, e) * mix(smoothstep(-.001, .012, side - w * .07 - max(f.y, 0.) * .2), 1., .75 * old) * (.6 + .4 * smoothstep(-w, w * .6, f.y));
  return vec2(toe, smoothstep(1.7, 1.15, e) * smoothstep(.75, 1.1, e)) * (1. - .72 * old);
}
vec3 mudlie(vec2 q, float t) {
  float s = .6, k = .8;
  vec2 many = vec2(.9, .7) * clamp(1.25 - 1.15 * t + 1.6 * (ns(q * .37 + .6).r - .5), 0., 1.), a = hooves(q + .05 * sin(q.yx * 3.1), .23, many.x), b = hooves(mat2(k, s, -s, k) * q + 3.7 + .06 * sin(q.yx * 2.3), .29, many.y);
  vec4 n = ns(q * .9), m = ns(q.yx * 3.1 + .4);
  return vec3(-.024 * max(a.x, b.x) + .010 * max(a.y, b.y) + .035 * (n.r - .5) + .016 * (m.g - .5), max(a.x, b.x), n.b);
}
`;
const main = `
  if (id == MUD_ID) {
    vec2 q = vL.xz;
    float t = vX.x, rim = step(.5, vX.y), near = smoothstep(.03, .008, px);
    vec4 b0 = ns(q * .17), b1 = ns(q * .61 + .3), b2 = ns(q * 2.3 + .7), b3 = ns(q * 7.1);
    vec3 L = mudlie(q, t), Lx = mudlie(q + vec2(.012, 0.), t), Lz = mudlie(q + vec2(0., .012), t);
    // wet as far as they carry it, longest in the prints
    float wet = 1. - smoothstep(.04, .46, h + (b1.r - .5) * .34 + (b0.g - .5) * .2 - L.y * .10 * near);
    vec3 dry = mix(vec3(.185, .137, .078), vec3(.255, .192, .113), b0.r * .6 + b2.g * .4), dark = mix(vec3(.060, .039, .022), vec3(.098, .066, .038), b1.b * .6 + b2.r * .4);
    alb = mix(dry, dark, smoothstep(.05, .75, wet)) * (1. + (.7 * (b3.r - .5) + .8 * (ns(q * 23.).g - .5)) * near);
    alb *= 1. - .28 * L.y * near;
    // drying it splits, first in small plates
    float skin = smoothstep(.15, .4, wet) * smoothstep(.85, .55, wet);
    // water stands in the deepest prints near the pond
    float pud = smoothstep(.62, .9, L.y * .55 + wet * .5) * step(.62, wet) * near;
    ro = mix(mix(.95, .50 + .3 * b2.b, wet), .06, pud);
    alb *= 1. - .35 * pud;
    vec2 g = vec2(Lx.x - L.x, Lz.x - L.x) / .012;
    N = normalize(N - vec3(g.x, 0., g.y) * .85 * near * (1. - pud) * (1. - .3 * skin));
    slope = vec2(0.);
    ao *= 1. - .35 * L.y * near * (1. - pud);
    age = 0.;
    // outwards it thins into crumbs and single prints, until only the field is left
    float thin = t + (b1.g - .5) * .75 + (b2.r - .5) * .42 + (b3.g - .5) * .16 * near - .13 * L.y * near;
    holes = mix(1., 1. - smoothstep(.42, .82, thin), rim);
    holes *= mix(1., smoothstep(1., .86, t), rim);
  }
`;
export const mud = (id) => ({ glsl, main: main.replace('MUD_ID', id) });
