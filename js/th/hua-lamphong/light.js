// The light of the old station: a window worked out by a formula instead of a texture. Whatever lies in the hall asks which pane its ray to the
// sun goes through, so the glass throws its carpet over the floor, over the benches and up the wall; the same question along the eye's way
// gives the shafts in the air, and along the mirrored one the window in the polish of the floor.
import { M } from '../kit/mats.js';
import { F, W, S, HALL, SHED } from './plan.js';
const n = (x) => x.toFixed(3);
export const LIGHT = {
  glsl: `
// how open the front window is at p (x, y), and the colour of its glass; soft: metres over which its bars are blurred
vec4 pane(vec2 p, float soft) {
  float in_ = ${n(W.r)} - distance(p, vec2(0., ${n(W.c)})), low = p.y - ${n(W.y)}, e = min(in_, low);
  if (e < 0.) return vec4(0.);
  vec2 q = vec2(p.x, low) / vec2(.98, 1.03), f = abs(fract(q) - .5), b = abs(fract((q + vec2(2., 0.)) / 4.) - .5) * 4.;
  float w = max(soft, .01), bar = min(min((.5 - f.x) * .98 - .035, (.5 - f.y) * 1.03 - .035), min((2. - b.x) * .98 - .10, e - .06));
  vec2 c = floor(q);
  float r = fract(sin(dot(c, vec2(12.99, 78.23))) * 437.58);
  vec3 g = mix(vec3(.62, .90, .74), vec3(.80, .95, .84), r);
  g = mix(g, vec3(1., .60, .16), smoothstep(-.4, .4, 1.25 - in_));            // a border of amber along the arch
  g = mix(g, vec3(.95, .74, .30), step(low, 1.03) * .8);
  return vec4(g, clamp(bar / w + .5, 0., 1.) * clamp(.045 / w, .86, 1.));
}
// the fan over the tracks at the other end: amber, with white rays
vec4 fan(vec2 p, float soft) {
  float in_ = ${n(S.r)} - distance(p, vec2(0., ${n(S.c)})), low = p.y - ${n(S.y)};
  if (min(in_, low) < 0.) return vec4(0.);
  vec2 d = vec2(p.x, low + 2.);
  float a = atan(d.y, d.x) / 3.14159 * 26., l = length(d), k = fract(a), w = max(soft, .01),
    bar = min((.5 - abs(k - .5)) * l * .12 - .05, min((.5 - abs(fract(l / 2.4) - .5)) * 2.4 - .05, min(in_, low) - .08));
  vec3 g = mix(vec3(1., .52, .10), vec3(.98, .93, .80), step(.5, fract(a * .5)));
  return vec4(g, clamp(bar / w + .5, 0., 1.));
}
// the five doorways under the window, as the floor sees them
float doors(vec2 p, float soft) {
  float x = abs(p.x) < 19.25 ? (fract(p.x / 7.7 + .5) - .5) * 7.7 : 9., y = p.y - ${n(F)}, top = 4.55 - max(abs(x) - 1.1, 0.) * max(abs(x) - 1.1, 0.) * .9;
  return clamp((2.2 - abs(x)) / soft + .5, 0., 1.) * clamp((top - y) / soft + .5, 0., 1.);
}
// sunlight that comes to a through the glass, s: the way to the sun (both in metres of the place)
vec3 through(vec3 a, vec3 s, float soft) {
  vec3 c = vec3(0.);
  if (s.y < .01) return c;
  if (s.z > .02) {
    float t = -a.z / s.z;
    vec4 q = pane(a.xy + s.xy * t, soft + t * .006);
    c = q.rgb * q.a;
  }
  // the strip of glass along the ridge
  float t = (${n(HALL.top)} - a.y) / s.y;
  vec2 q = a.xz + s.xz * t;
  float w = soft + t * .009 + .02, bar = min(1.45 - abs(q.x), .5 - abs(fract(q.y / 1.5) - .5) * 1. - .04);
  if (q.y < -1. && q.y > ${n(-HALL.l)}) c += vec3(.86, .95, .92) * clamp(bar / w + .5, 0., 1.) * .8;
  return c;
}`,
  main: `
  mat3 R_ = mat3(modelMatrix);
  vec3 s_ = uSun * R_, o_ = vL + (uCam - vP) * R_, d_ = normalize(vL - o_), n_ = N;
  float far_ = distance(vL, o_), day = smoothstep(-.02, .06, uSun.y);
  bool hall_ = abs(vL.x) < ${n(HALL.x + 0.1)} && vL.z < -.05 && vL.z > ${n(-HALL.l)} && vL.y < ${n(HALL.top)};
  if (id == ${M.plain} && vX.x > .9) {
    // the glass itself: seen from within the sky stands in it, from without it is dark, and warm in the evening
    bool one = vL.z > -20.;
    vec4 q = one ? pane(vL.xy, px) : fan(vL.xy, px);
    bool from_ = one ? o_.z < vL.z : o_.z > vL.z;
    vec3 sky_ = envMap(R_ * d_, .05);
    float hot = max(dot(d_, s_), 0.);
    alb = mix(vec3(.050, .036, .024), q.rgb * (from_ ? .02 : .16), q.a);
    ro = mix(.6, .10, q.a);
    me = 0.; slope = vec2(0.);
    float pat = .80 + .40 * n4.r;                                                // old glass is never the same twice
    if (from_) glow += q.a * q.rgb * pat * (sky_ * .85 + uSunCol * day * (.045 + .30 * pow(hot, 24.) + 1.6 * pow(hot, 600.)));
    else {
      vec3 up_ = R_ * reflect(d_, normalize(n_ + vec3(n4.r - .5, n4.g - .5, 0.) * .03));
      glow += q.a * (envMap(up_, .04) * (.10 + .5 * pow(1. - abs(dot(d_, n_)), 4.)) + q.rgb * vec3(1., .66, .34) * dusk * (.34 + .25 * n2.g));
    }
  } else if (hall_ && uSun.y > .0) {
    float face = max(dot(n_, s_), 0.);
    if (face > 0.) glow += alb * uSunCol * day * face * through(vL + n_ * .02, s_, max(px, .012)) * (id == ${M.terrazzo} ? 1.15 : 1.);
  }
  // what the window hands on to walls, vault and floor: more of it near the glass, and a warm share of the carpet of light
  if (hall_ && !(id == ${M.plain} && vX.x > .9)) {
    float near_ = 1. / (1. + vL.z * vL.z / 700.), open_ = .55 + .45 * clamp(n_.z + .3, 0., 1.);
    glow += alb * ao * (vec3(.92, 1., .90) * dot(uSkyCol, vec3(.33)) * (.22 + .60 * near_) * open_ + uSunCol * day * max(s_.z, 0.) * vec3(1., .82, .55) * .075);
  }
  // the polished floor gives the windows back
  if (id == ${M.terrazzo} && hall_ && n_.y > .9) {
    vec3 m_ = reflect(d_, normalize(vec3((n2.r - .5) * .005, 1., (n2.g - .5) * .005)));
    float F_ = .045 + .80 * pow(1. - max(-d_.y, 0.), 5.);
    vec4 q = vec4(0.); float t = 0.;
    if (m_.z > .001) { t = -vL.z / m_.z; vec2 p_ = vL.xy + m_.xy * t; q = pane(p_, .05 + t * .010); if (p_.y < 6.) q = vec4(1., .98, .93, doors(p_, .1 + t * .010)); }
    else if (m_.z < -.001) { t = (${n(-SHED.end)} - vL.z) / m_.z; q = fan(vL.xy + m_.xy * t, .05 + t * .012); }
    glow += F_ * q.a * q.rgb * (envMap(R_ * m_, .1) * .85 * max(day, .08) + uSunCol * day * (.04 + .3 * pow(max(dot(m_, s_), 0.), 24.)));
    ro = .75;
  }
  // light in the air
  if (uSun.y > 0. && far_ < 260.) {
    vec3 lo = vec3(${n(-HALL.x)}, 0., ${n(-HALL.l)}), hi = vec3(${n(HALL.x)}, ${n(HALL.top)}, 0.), i_ = 1. / (d_ + step(abs(d_), vec3(1e-5)) * 1e-5),
      a_ = (lo - o_) * i_, b_ = (hi - o_) * i_, mi = min(a_, b_), ma = max(a_, b_);
    float t0 = max(max(mi.x, mi.y), max(mi.z, 0.)), t1 = min(min(ma.x, ma.y), min(ma.z, far_));
    if (t1 > t0 + .5) {
      vec3 sum = vec3(0.);
      float st = (t1 - t0) / 9.;
      for (int i = 0; i < 9; i++) sum += through(o_ + d_ * (t0 + (float(i) + g0) * st), s_, .22);
      float hot = max(dot(d_, s_), 0.);
      glow += sum * st * uSunCol * day * .026 * (.35 + 1.5 * hot * hot * hot + 3. * pow(hot, 16.));
    }
  }`,
};
