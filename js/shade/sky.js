// The air: atmosphere, clouds, moon and stars, the haze laid over the city and the shafts of light in it.
// The sky is painted once into a wide panorama (x: azimuth, y: square root of the sine of the elevation, so the
// horizon gets most of the rows) and only repainted when the hour, the weather or the wind has changed it.
// Clouds lie at real heights above the sea: the painter knows how high it stands (uEye).
import { CITY } from '../city.js';
import { SKYUV, COMMON, LAMPMAP, PHONE, WIN } from './common.js';
import { BEAM_GLSL } from './beam.js';
const CLOUDSH = COMMON.match(/float cloudSh[\s\S]*?\n}/)[0]; // cloud shade, exactly as the ground sees it
// the middle of town in the sky's kilometres, east and south
const MIDDLE = (CITY.middle || [0, 0]).map((v, i) => ((i ? -v : v) / 1000).toFixed(3)).join(', ');
export const ATMO = `
const vec3 BR = vec3(5.802, 13.558, 33.1) * 1e-3;
const float RG = 6360., RT = 6460.;
uniform float uHaze, uEye;  // uEye: height of the eye above the sea, km
float sph(vec3 o, vec3 d, float r) {
  float b = dot(o, d), c = dot(o, o) - r * r, h = b * b - c;
  return h < 0. ? -1. : -b + sqrt(h);
}
vec3 ext(float h) {
  float m = 4.44e-3 * uHaze * exp(-h / 1.2);
  return BR * exp(-h / 8.) + m + vec3(.65, 1.881, .085) * 1e-3 * max(0., 1. - abs(h - 25.) / 15.);
}
// sunlight left after its way through the air
vec3 sunT(vec3 p, vec3 s) {
  float t = sph(p, s, RT);
  float b = dot(p, s);
  if (b < 0. && dot(p, p) - b * b < RG * RG) return vec3(0.);
  vec3 o = vec3(0.);
  float dt = t / 10.;
  for (int i = 0; i < 10; i++) {
    float x = (float(i) + .5) / 10.;
    o += ext(length(p + s * x * x * t) - RG) * 2. * x * dt;
  }
  return exp(-o);
}
vec3 sky(vec3 d, vec3 s, out vec3 Tr) {
  vec3 o = vec3(0., RG + .05 + uEye, 0.);
  float t = sph(o, d, RT);
  vec3 L = vec3(0.), T = vec3(1.);
  float mu = dot(d, s), pr = .0596831 * (1. + mu * mu), g = .78, g2 = g * g,
        pm = .1193662 * ((1. - g2) * (1. + mu * mu)) / ((2. + g2) * pow(1. + g2 - 2. * g * mu, 1.5));
  float last = 0.;
  for (int i = 0; i < 22; i++) {
    float x = (float(i) + 1.) / 22.;
    float q = x * x * t, dt = q - last;
    vec3 p = o + d * (last + dt * .5);
    last = q;
    float h = length(p) - RG;
    vec3 R = BR * exp(-h / 8.);
    float M = 3.996e-3 * uHaze * exp(-h / 1.2);
    vec3 e = ext(h), st = sunT(p, s), St = exp(-e * dt);
    vec3 S = st * (R * pr + M * pm) + (R + M) * (st * .035 + vec3(.010, .016, .028) * smoothstep(-.12, .10, s.y));
    L += T * (S - S * St) / max(e, 1e-6);
    T *= St;
  }
  Tr = T;
  return L * 20.;
}
`;
// One slice of a small tiling volume of noise, made on the graphics card at start-up.
//   r: billows (soft noise pushed into round lumps), g: round cells in three sizes, b: finer cells, a: soft noise
// Nothing in r is smaller than an eighth of the volume: it is magnified most, and finer lumps would show the lattice.
export const VOL_FS = `
precision highp float;
varying vec2 vUv;
uniform float uZ;
uvec3 pcg(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z;
  v.y += v.z * v.x;
  v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z;
  v.y += v.z * v.x;
  v.z += v.x * v.y;
  return v;
}
vec3 h33(vec3 p, float n) { return vec3(pcg(uvec3(mod(p + n * 4., n)) + uint(n) * 57u) >> 8u) / 16777215.; }
float cells(vec3 p, float n) {
  p *= n;
  vec3 i = floor(p), f = p - i;
  float m = 9.;
  for (int z = -1; z < 2; z++)
    for (int y = -1; y < 2; y++)
      for (int x = -1; x < 2; x++) {
        vec3 o = vec3(x, y, z), r = o + h33(i + o, n) - f;
        m = min(m, dot(r, r));
      }
  return clamp(1. - sqrt(m) * 1.05, 0., 1.);
}
float soft(vec3 p, float n) {
  p *= n;
  vec3 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6. - 15.) + 10.);
  float s = 0.;
  for (int k = 0; k < 8; k++) {
    vec3 o = vec3(k & 1, (k >> 1) & 1, k >> 2), w = mix(1. - u, u, o);
    s += dot(h33(i + o, n) * 2. - 1., f - o) * w.x * w.y * w.z;
  }
  return s;
}
void main() {
  vec3 p = vec3(vUv, uZ);
  float a = .5 + .62 * (soft(p, 4.) + .5 * soft(p, 8.) + .25 * soft(p, 16.)), a2 = .5 + .70 * (soft(p, 4.) + .45 * soft(p, 8.));
  float c4 = cells(p, 4.), c8 = cells(p, 8.), w2 = c4 * .68 + c8 * .32;
  float w = c4 * .58 + c8 * .28 + cells(p, 16.) * .14;
  float fine = cells(p, 9.) * .6 + cells(p, 18.) * .4;
  gl_FragColor = vec4(clamp((a2 - (1. - w2) * .62) / .62 + .12, 0., 1.), w, fine, a);
}
`;

// For Windows (see WIN in common.js) the same clouds are written so that each density function stands in the program once: the look at a place and
// the looks from there toward the sun are turns of one loop, and the sunlight at the heights of the four kinds is worked out in another.
// The far towers have a program of their own (FAR_FS), drawn first: together they took that compiler too long.
const PAINT = `${WIN ? '\n#define WIN 1' : ''}
precision highp float;
precision highp sampler3D;
varying vec2 vUv;
uniform vec3 uSun, uMoon;
uniform float uNight, uTime;
uniform vec4 uCl;    // how much of each: fair-weather cumulus, broken high deck, far towers, cirrus
uniform vec4 uDk;    // low rain deck, storm in it, haze per km at the ground, smog
uniform vec4 uDeck[3];  // storms near by carry a piece of that deck of their own: x, z (km from the eye), radius, how closed
uniform vec4 uLie;   // km above the eye: floor of the cumulus, and what to add for its height above the sea ; the low deck ; a hint of green
uniform vec3 uDark;  // light of a clear night sky without lamps
uniform vec3 uRim;   // and of its lowest ten degrees, against which hills and trees stand
uniform vec3 uBlue;  // and of the blue hour
uniform float uBrown;  // smoke of the burning season
uniform vec4 uDome[5];  // towns below the horizon: east, south (a unit vector), strength, how wide
uniform mat3 uGal;   // from the scene to the plane of the Milky Way
uniform float uMilky, uMoonlit;  // strength of the Milky Way, of the moon
uniform float uNoon0;  // how clean the upper air is: strength of the afterglow
uniform vec3 uAmb;   // mean light of the sky dome
uniform vec3 uOver;  // underside of the deck by day
uniform vec3 uCity;  // town light thrown up into the air after dark
uniform vec3 uAirR;  // air beneath the deck
uniform float uWarm, uNoon, uEx;  // golden hour, high sun, exposure
uniform vec3 uSlit;  // low sun let in under the edge of the deck
uniform vec4 uTwA[7], uTwB[7];  // far towers: x, z, radius, top (km) ; anvil, seed, strength, lean
uniform sampler2D tNoise;
uniform sampler3D tVol;
uniform vec2 uAt;  // where the painter stands, km east and south: the low clouds belong to places, so flying passes under them
uniform vec2 uTexel;  // size of one texel of the panorama, radians: across, up (at 6 degrees)
${ATMO}
#define CB uLie.x
const float CT = 2.5;  // depth of the cumulus, km
float hg(float m, float g) { return (1. - g * g) / pow(1. + g * g - 2. * g * m, 1.5); }
float sat(float x) { return clamp(x, 0., 1.); }
float remap(float x, float a, float b) { return sat((x - a) / (b - a)); }
// the last light runs through orange, not straight to red: light bounced on its way fills some green back in
vec3 sunAt(float h) {
  vec3 t = sunT(vec3(0., RG + h, 0.), uSun);
  return max(t, t.r * vec3(1., .36, .10)) * 20.;
}
#ifdef WIN
vec3 gSt[3];  // sunlight at 2.2, 4.3 and 10 km
#endif
// flat noise with the right blur for how much of it one texel covers
vec4 fl(vec2 p, float foot) { return textureLod(tNoise, p, max(0., log2(foot * 512.))); }
// light that comes out of a cloud after a depth o: once, a few times and many times scattered
vec3 glow(float o, float mu, vec3 st) {
  return st * (exp(-o) * min(hg(mu, .74), 9.) * .085 + exp(-o * .40) * hg(mu, .32) * .21 + exp(-o * .11) * .078);
}
// what the air between here and a cloud leaves of it
float seen(float t, float y) { return exp(-uDk.z * min(t, 1.5 / max(y, .012)) - .0065 * t); }

// ---- fair-weather cumulus: flat floors, tops that tower where the cover is thickest ----
vec2 cuAt(vec2 p) { return p + uAt + uTime * vec2(.0065, .0025); }
float cuMap(vec2 q) {
  float m = textureLod(tNoise, q * .0165, 0.).g * .58 + textureLod(tNoise, q * .049 + .37, 0.).r * .42;
  float lo = mix(.70, .40, uCl.x);
  return smoothstep(lo, lo + .20, m);
}
#ifndef WIN
// above nought there is cloud, and the larger the number the further inside it
float cuLow(vec3 p) {
  float h = (p.y - CB) / CT;
  if (h < 0. || h > 1.) return 0.;
  vec3 q = vec3(p.x, p.y + uLie.y, p.z);
  q.xz = cuAt(p.xz);
  float c = cuMap(q.xz);
  if (c < .06) return 0.;
  float top = .15 + .85 * c * c, f = c * smoothstep(-.01, .05, h) * (1. - smoothstep(top * .30, top, h));
  return max(textureLod(tVol, q.xzy * vec3(.21, .21, .27), 0.).r, .7 * smoothstep(.10, .45, c) * smoothstep(.34, .10, h)) - 1. + f * 1.08;  // a closed floor, or seen from below a small cloud is a ring
}
float cu(vec3 p) {
  float b = cuLow(p);
  if (b <= 0.) return 0.;
  vec3 q = vec3(cuAt(p.xz), p.y + uLie.y - uTime * .002).xzy;
  float big = textureLod(tVol, q.xzy * .62, 0.).g - .45, small = textureLod(tVol, q.xzy * 2.05 + .3, 0.).b - .45;
  return sat((b - .23 + big * 1.05 + small * .42) * 6.);
}
#endif
float shell(float t, float r) { return exp(ceil(log(t) / log(1. + r)) * log(1. + r)); }
#ifdef WIN
float cuLow(vec3 p) {
  float h = (p.y - CB) / CT, r = 0.;
  vec3 q = vec3(p.x, p.y + uLie.y, p.z);
  q.xz = cuAt(p.xz);
  float c = cuMap(q.xz);
  if (c >= .06 && h >= 0. && h <= 1.) {
    float top = .15 + .85 * c * c, f = c * smoothstep(-.01, .05, h) * (1. - smoothstep(top * .30, top, h));
    r = max(textureLod(tVol, q.xzy * vec3(.21, .21, .27), 0.).r, .7 * smoothstep(.10, .45, c) * smoothstep(.34, .10, h)) - 1. + f * 1.08;  // a closed floor, or seen from below a small cloud is a ring
  }
  return r;
}
void cumulus(vec3 d, float mu, inout vec3 S, inout float A, vec3 L) {
  // every ray steps on the same shells around the eye, so neighbours agree about small clouds
  float t0 = CB / d.y, t1 = min((CB + CT) / d.y, t0 + 24.), t = shell(t0, .018), dc = t * .018, df = dc / 5., lo = t, at = 0., B = 1.;
  vec3 st = gSt[0], C = vec3(0.), sd = normalize(uSun + vec3(0., .03, 0.));
  bool in_ = false;
  int gap = 0;
  for (int i = 0; i < 170; i++) {
    if (t > t1 || B < .015) break;
    vec3 p = d * t;
    float D = 0., o = 0.;
    for (int k = 0; k < 6; k++) {  // here, then on the way to the sun
      vec2 w = k == 0 ? vec2(0.) : k == 1 ? vec2(.04, .08) : k == 2 ? vec2(.13, .15) : k == 3 ? vec2(.34, .32) : k == 4 ? vec2(.85, .75) : vec2(1.8, 1.1);
      vec3 u = p + sd * w.x;
      float b = cuLow(u);
      if (k > 2) b = sat(b * 4. - .5);
      else if (in_ && b > 0.) {
        vec3 q = vec3(cuAt(u.xz), u.y + uLie.y - uTime * .002);
        b = sat((b - .23 + (textureLod(tVol, q * .62, 0.).g - .45) * 1.05 + (textureLod(tVol, q * 2.05 + .3, 0.).b - .45) * .42) * 6.);
      }
      o += b * w.y;
      if (k == 0) D = b;
      if (!in_ || D <= .004) break;
    }
    if (!in_) {
      if (D > 0.) {
        in_ = true;
        gap = 0;
        dc = t * .018;
        df = dc / 5.;
        t = max(t - dc, lo);
      } else t *= 1.018;
    } else {
      if (D > .004) {
        gap = 0;
        float h = (p.y - CB) / CT;
        // the sky lights the tops, the sunlit town the floors
        vec3 am = uAmb * (.34 + .80 * sat(h * 1.8)) * (1. - .30 * D) + st * vec3(1., .93, .82) * max(uSun.y, 0.) * .022 * exp(-h * 4.) +
                  uCity * (1.35 * exp(-h * 9.) * (1. - .5 * D) + .16);
        vec3 li = glow(o * 13., mu, st) * (1. - .22 * exp(-D * 6.)) + am;
        float a = 1. - exp(-D * df * 30.);
        C += B * a * li;
        at += B * a * t;
        B *= 1. - a;
      } else if (++gap > 7) {
        in_ = false;
        t = shell(t, .018);
      }
      t += df;
      lo = t;
    }
  }
  if (B <= .995) {
    S += A * mix(L * (1. - B), C, seen(at / (1. - B), d.y));
    A *= B;
  }
}
// ---- far towers: cumulus congestus and thunderheads with anvils, tens of kilometres off ----
float tower(vec3 p, vec4 a, vec4 b, bool fine) {
  float H = a.w - .8, h = (p.y + uEye - .8) / H, den = 0.;
  if (h >= 0. && h <= 1.06) {
    vec2 q = p.xz - a.xy - vec2(b.w, b.w * .4) * h * h - (textureLod(tVol, vec3(b.y * .37, h * .55, .3), 0.).ga - .5) * a.z * 1.2;  // every height leans its own way, or it stands there like a box
    vec3 s = p + b.y * vec3(3.1, 0., 5.7);
    float n = textureLod(tVol, s.xzy * vec3(.050, .050, .042), 0.).g, lump = textureLod(tVol, s.xzy * vec3(.125, .125, .105) + .4, 0.).g, m = -1.;
    // a family of turrets: one tall, the others stepping down along the flank that feeds it
    for (int k = 0; k < 5; k++) {
      float g = float(k), z = h / (k == 0 ? 1. : .80 - .15 * g), z3 = z * z * z;
      vec2 o = k == 0 ? vec2(0.) : vec2(cos(b.y + g * .35), sin(b.y + g * .35)) * (.42 + .40 * g) * (k == 2 ? -.8 : 1.);
      float r = (k == 0 ? .98 : .82 - .05 * g) * (1.30 - .62 * z) * sqrt(max(1. - z3, 0.));
      m = max(m, z > 1.1 ? -1. : r - length(q / a.z - o));
    }
    den = max(m + ((n - .52) * 1.3 + (lump - .52) * .95) * smoothstep(-.55, .1, m), m * 1.3 - .24) - .55 * smoothstep(.20, .0, h);
    // the anvil: ice spread under the ceiling of the weather, its floor sloping up and away downwind
    if (b.x > .01) {
      vec2 w = q - vec2(.92, .37) * a.z * b.x * .75;
      float r = length(vec2(dot(w, vec2(.92, .37)) * .62, dot(w, vec2(-.37, .92)))) / (a.z * (.85 + .75 * b.x));
      float fib = textureLod(tVol, vec3(dot(s.xz, vec2(.92, .37)) * .016, dot(s.xz, vec2(-.37, .92)) * .06, s.y * .04), 0.).a;
      float fl0 = .70 + .22 * sat(r), band = smoothstep(fl0 - .05, fl0 + .06, h + (lump - .5) * .10) * (1. - smoothstep(.96, 1.02, h));
      den = max(den, (1. - r + (fib - .5) * 2.4 + (n - .5) * .9 + (lump - .5) * .6) * .5 * band - (1. - band) * .5);
    }
    den *= smoothstep(0., .03, h);
    if (fine && den > 0.) {
      float e = textureLod(tVol, s.xzy * .30, 0.).g * .6 + textureLod(tVol, s.xzy * .83 + .2, 0.).b * .4;
      den -= (1. - e) * .34 * (1. - .65 * smoothstep(.80, .92, h) * b.x);
    }
  }
  return sat(den * 3.6);
}
void towers(vec3 d, float mu, inout vec3 S, inout float A, inout float bare) {
  vec3 film = mix(vec3(1.), mix(vec3(.72, .59, .44), vec3(.60), smoothstep(.15, .36, uSun.y)), smoothstep(0., .10, uSun.y));  // held back in the sun, or the bright side would burn out and lose its billows
  vec3 sun2[2];
  for (int i = 0; i < 2; i++) sun2[i] = sunAt(i == 0 ? 1.2 : 9.);
  vec3 sd = normalize(uSun + vec3(0., .03, 0.));
  for (int i = 0; i < 7; i++) {
    vec4 a = uTwA[i], b = uTwB[i];
    float R = a.z * (2.4 + 1.1 * b.x), q2 = dot(d.xz, d.xz), q1 = dot(d.xz, a.xy), D2 = q1 * q1 - q2 * (dot(a.xy, a.xy) - R * R), D1 = sqrt(max(D2, 0.));
    float t0 = max(max((q1 - D1) / q2, .05), (.8 - uEye) / max(d.y, .004)), t1 = min((q1 + D1) / q2, (a.w * 1.05 - uEye) / max(d.y, .004));
    if (D2 > 0. && b.z >= .01 && A >= .02 && t1 > t0) {
      float dc = max(shell(t0, .0065) * .0065, R * .0165), t = dc > t0 * .0066 ? ceil(t0 / dc) * dc : shell(t0, .0065), df = dc / 4., lo = t, B = 1.;  // near by: even steps, or they would run out on the way
      vec3 C = vec3(0.);
      bool in_ = false;
      int gap = 0;
      for (int k = 0; k < 140; k++) {
        if (t > t1 || B < .02) break;
        vec3 p = d * t;
        float D = 0., o = 0.;
        for (int j = 0; j < 5; j++) {  // here, then on the way to the sun
          vec2 w = j == 0 ? vec2(0.) : j == 1 ? vec2(.22, .42) : j == 2 ? vec2(.75, .85) : j == 3 ? vec2(1.8, 1.5) : vec2(4., 2.6);
          float x = tower(p + sd * w.x, a, b, in_ && j < 2);
          o += x * w.y;
          if (j == 0) D = x;
          if (!in_ || D <= .004) break;
        }
        if (!in_) {
          if (D > 0.) {
            in_ = true;
            gap = 0;
            t = max(t - dc, lo);
          } else t += dc;
        } else {
          if (D > .004) {
            gap = 0;
            float h = sat(p.y / 11.);
            vec3 li = glow(o * 1.9, mu, mix(sun2[0], sun2[1], sqrt(h))) * (1. - .4 * exp(-D * 7.)) + uAmb * (.27 + .60 * h) * (1. - .44 * D) +
                      uCity * .35 * exp(-p.y * .4);
            float ac = 1. - exp(-D * df * 3.6);
            C += B * ac * li;
            B *= 1. - ac;
          } else if (++gap > 6) in_ = false;
          t += df;
          lo = t;
        }
      }
      if (B <= .995) {
        B = mix(1., B, b.z * uCl.z);
        C *= b.z * uCl.z;
        float f = exp(-uDk.z * .42 * min(length(a.xy), 1.5 / max(d.y, .012)) - .0022 * length(a.xy));
        S += A * f * C * film;
        bare += A * (1. - f) * (1. - B);
        A *= B;
      }
    }
  }
}
#else
void cumulus(vec3 d, float mu, inout vec3 S, inout float A, vec3 L) {
  if (uCl.x < .02 || d.y < .024) return;
  // every ray steps on the same shells around the eye, so neighbours agree about small clouds
  float t0 = CB / d.y, t1 = min((CB + CT) / d.y, t0 + 24.), t = shell(t0, .018), dc = t * .018, df = dc / 5., lo = t, at = 0.;
  vec3 st = sunAt(2.2), C = vec3(0.), sd = normalize(uSun + vec3(0., .03, 0.));
  float B = 1.;
  bool in_ = false;
  int gap = 0;
  for (int i = 0; i < 170; i++) {
    if (t > t1 || B < .015) break;
    vec3 p = d * t;
    if (!in_) {
      if (cuLow(p) > 0.) {
        in_ = true;
        gap = 0;
        dc = t * .018;
        df = dc / 5.;
        t = max(t - dc, lo);
      } else t *= 1.018;
      continue;
    }
    float D = cu(p);
    if (D > .004) {
      gap = 0;
      float o = (cu(p + sd * .04) * .08 + cu(p + sd * .13) * .15 + sat(cuLow(p + sd * .34) * 4. - .5) * .32 +
                 sat(cuLow(p + sd * .85) * 4. - .5) * .75 + sat(cuLow(p + sd * 1.8) * 4. - .5) * 1.1) * 13.;
      float h = (p.y - CB) / CT;
      // the sky lights the tops, the sunlit town the floors
      vec3 am = uAmb * (.34 + .80 * sat(h * 1.8)) * (1. - .30 * D) + st * vec3(1., .93, .82) * max(uSun.y, 0.) * .022 * exp(-h * 4.) +
                uCity * (1.35 * exp(-h * 9.) * (1. - .5 * D) + .16);
      vec3 li = glow(o, mu, st) * (1. - .22 * exp(-D * 6.)) + am;
      float a = 1. - exp(-D * df * 30.);
      C += B * a * li;
      at += B * a * t;
      B *= 1. - a;
    } else if (++gap > 7) {
      in_ = false;
      t = shell(t, .018);
    }
    t += df;
    lo = t;
  }
  if (B > .995) return;
  float f = seen(at / (1. - B), d.y);
  C = mix(L * (1. - B), C, f);
  S += A * C;
  A *= B;
}

// ---- far towers: cumulus congestus and thunderheads with anvils, tens of kilometres off ----
float tower(vec3 p, int i, bool fine) {
  vec4 a = uTwA[i], b = uTwB[i];
  float y = p.y + uEye - .8, H = a.w - .8, h = y / H;
  if (h < 0. || h > 1.06) return 0.;
  vec2 q = p.xz - a.xy - vec2(b.w, b.w * .4) * h * h - (textureLod(tVol, vec3(b.y * .37, h * .55, .3), 0.).ga - .5) * a.z * 1.2;  // every height leans its own way, or it stands there like a box
  vec3 s = p + b.y * vec3(3.1, 0., 5.7);
  float n = textureLod(tVol, s.xzy * vec3(.050, .050, .042), 0.).g;
  float lump = textureLod(tVol, s.xzy * vec3(.125, .125, .105) + .4, 0.).g;
  // a family of turrets: one tall, the others stepping down along the flank that feeds it
  float m = -1.;
  for (int k = 0; k < 5; k++) {
    float g = float(k), top = k == 0 ? 1. : .80 - .15 * g, z = h / top;
    if (z > 1.1) continue;
    vec2 o = k == 0 ? vec2(0.) : vec2(cos(b.y + g * .35), sin(b.y + g * .35)) * (.42 + .40 * g) * (k == 2 ? -.8 : 1.);
    float r = (k == 0 ? .98 : .82 - .05 * g) * (1.30 - .62 * z) * sqrt(max(1. - z * z * z, 0.));
    m = max(m, r - length(q / a.z - o));
  }
  // (the lumps shape its rim. Its heart is closed: with holes in it a tower before the sun would be a pale one)
  float den = max(m + ((n - .52) * 1.3 + (lump - .52) * .95) * smoothstep(-.55, .1, m), m * 1.3 - .24) - .55 * smoothstep(.20, .0, h);
  // the anvil: ice spread under the ceiling of the weather, its floor sloping up and away downwind
  if (b.x > .01) {
    vec2 w = q - vec2(.92, .37) * a.z * b.x * .75;
    float r = length(vec2(dot(w, vec2(.92, .37)) * .62, dot(w, vec2(-.37, .92)))) / (a.z * (.85 + .75 * b.x));
    float fib = textureLod(tVol, vec3(dot(s.xz, vec2(.92, .37)) * .016, dot(s.xz, vec2(-.37, .92)) * .06, s.y * .04), 0.).a;
    float fl0 = .70 + .22 * sat(r), band = smoothstep(fl0 - .05, fl0 + .06, h + (lump - .5) * .10) * (1. - smoothstep(.96, 1.02, h));
    den = max(den, (1. - r + (fib - .5) * 2.4 + (n - .5) * .9 + (lump - .5) * .6) * .5 * band - (1. - band) * .5);
  }
  den *= smoothstep(0., .03, h);
  if (den <= 0.) return 0.;
  if (fine) {
    float e = textureLod(tVol, s.xzy * .30, 0.).g * .6 + textureLod(tVol, s.xzy * .83 + .2, 0.).b * .4;
    den -= (1. - e) * .34 * (1. - .65 * smoothstep(.80, .92, h) * b.x);
  }
  return sat(den * 3.6);
}
void towers(vec3 d, float mu, inout vec3 S, inout float A, inout float bare) {
  vec3 film = mix(vec3(1.), mix(vec3(.72, .59, .44), vec3(.60), smoothstep(.15, .36, uSun.y)), smoothstep(0., .10, uSun.y));  // held back in the sun, or the bright side would burn out and lose its billows
  vec3 sLo = sunAt(1.2), sHi = sunAt(9.),
       sd = normalize(uSun + vec3(0., .03, 0.));
  for (int i = 0; i < 7; i++) {
    vec4 a = uTwA[i], b = uTwB[i];
    float R = a.z * (2.4 + 1.1 * b.x), q2 = dot(d.xz, d.xz), q1 = dot(d.xz, a.xy), D2 = q1 * q1 - q2 * (dot(a.xy, a.xy) - R * R);
    if (D2 <= 0. || b.z < .01 || A < .02) continue;
    D2 = sqrt(D2);
    float t0 = max(max((q1 - D2) / q2, .05), (.8 - uEye) / max(d.y, .004)), t1 = min((q1 + D2) / q2, (a.w * 1.05 - uEye) / max(d.y, .004));
    if (t1 <= t0) continue;
    float dc = max(shell(t0, .0065) * .0065, R * .0165), t = dc > t0 * .0066 ? ceil(t0 / dc) * dc : shell(t0, .0065), df = dc / 4., lo = t, B = 1.;  // near by: even steps, or they would run out on the way
    vec3 C = vec3(0.);
    bool in_ = false;
    int gap = 0;
    for (int k = 0; k < 140; k++) {
      if (t > t1 || B < .02) break;
      vec3 p = d * t;
      if (!in_) {
        if (tower(p, i, false) > 0.) {
          in_ = true;
          gap = 0;
          t = max(t - dc, lo);
        } else t += dc;
        continue;
      }
      float D = tower(p, i, true);
      if (D > .004) {
        gap = 0;
        float o = tower(p + sd * .22, i, true) * .42 + tower(p + sd * .75, i, false) * .85 + tower(p + sd * 1.8, i, false) * 1.5 +
                  tower(p + sd * 4., i, false) * 2.6;
        float h = sat(p.y / 11.);
        vec3 li = glow(o * 1.9, mu, mix(sLo, sHi, sqrt(h))) * (1. - .4 * exp(-D * 7.)) + uAmb * (.27 + .60 * h) * (1. - .44 * D) +
                  uCity * .35 * exp(-p.y * .4);
        float ac = 1. - exp(-D * df * 3.6);
        C += B * ac * li;
        B *= 1. - ac;
      } else if (++gap > 6) in_ = false;
      t += df;
      lo = t;
    }
    if (B > .995) continue;
    B = mix(1., B, b.z * uCl.z);
    C *= b.z * uCl.z * film;
    float f = exp(-uDk.z * .42 * min(length(a.xy), 1.5 / max(d.y, .012)) - .0022 * length(a.xy));
    S += A * f * C;
    bare += A * (1. - f) * (1. - B);
    A *= B;
  }
}
#endif

// ---- thin decks seen from below ----
// a broken deck of cloudlets near 4 km: catches the last light on its underside
float acAt(vec2 q, float foot) {
  vec2 w = fl(q * .021 + .7, foot * .021).ga - .5;
  float m = fl(q * .0085 + w * .03 + .11, foot * .0085).r * .62 + fl(q * .027 + .3, foot * .027).b * .38;
  float lo = mix(.74, .44, uCl.y), cover = smoothstep(lo - .05, lo + .26, m);
#ifndef WIN
  if (cover < .01) return 0.;
#endif
  // cloudlets in ranks across the wind; too far off to tell apart, they run together
  vec2 r = vec2(q.x * .93 + q.y * .37, q.y * .93 - q.x * .37);
  float c = mix(.44, textureLod(tVol, vec3(r * vec2(.17, .25) + w * .22, .3), 0.).g, 1. - smoothstep(.10, .45, foot)),
        f = mix(.42, textureLod(tVol, vec3(r * vec2(.55, .75) + w * .5, .7), 0.).b, 1. - smoothstep(.03, .14, foot));
#ifdef WIN
  if (cover < .01) cover = -9.;
#endif
  return sat((cover * 1.02 - (1. - c) * .72 - (1. - f) * .26 + .12) * 1.7);
}
void altocumulus(vec3 d, float mu, inout vec3 S, inout float A, vec3 L) {
#ifndef WIN
  if (uCl.y < .02) return;
#endif
  float H = 4.3 - uEye;
  float by = d.y * 6360., t = -by + sqrt(by * by + 2. * 6360. * H);
  vec2 q = d.xz * t + uAt + uTime * vec2(.010, .004);
  float foot = t * uTexel.y / max(d.y, .03) * .6;
#ifdef WIN
  vec2 sx = normalize(uSun.xz) * min(1. / max(abs(uSun.y), .12), 7.);
  float D = 0., o = 0.;
  for (int k = 0; k < 4; k++) {
    vec2 w = k == 0 ? vec2(0.) : k == 1 ? vec2(.07, .5) : k == 2 ? vec2(.20, .8) : vec2(.5, 1.);
    float x = acAt(q + sx * w.x, foot);
    o += x * w.y;
    if (k == 0) D = x;
    if (D < .004) break;
  }
  vec3 st = gSt[1];
#else
  float D = acAt(q, foot);
  if (D < .004) return;
  vec2 sx = normalize(uSun.xz) * min(1. / max(abs(uSun.y), .12), 7.);
  float o = acAt(q + sx * .07, foot) * .5 + acAt(q + sx * .20, foot) * .8 + acAt(q + sx * .5, foot);
  vec3 st = sunAt(4.3);
#endif
  // when the sun is low its light comes in under the deck, so thick parts burn instead of going dark
  float under = (1. - smoothstep(.02, .20, uSun.y));
  vec3 li = glow(o * mix(1.7, .75, under) + D * .5, mu, st) * mix(1., 1.35, under) + uAmb * mix(.8, .62, D) + uCity * .55;
  float al = (1. - exp(-D * (1.2 + 3.4 * D))) * .95, f = seen(t, d.y);
  S += A * mix(L * al, li * al, f);
  A *= 1. - al;
}
// ice cloud near 10 km, combed out by the wind
void cirrus(vec3 d, float mu, inout vec3 S, inout float A, vec3 L) {
#ifndef WIN
  if (uCl.w < .02) return;
#endif
  float H = 10. - uEye;
  float by = d.y * 6360., t = -by + sqrt(by * by + 2. * 6360. * H);
  vec2 q = d.xz * t + uAt + uTime * vec2(.02, .006);
  q = vec2(q.x * .94 + q.y * .34, -q.x * .34 + q.y * .94);
  float foot = t * uTexel.y / max(d.y, .05) * .5;
  vec2 w = fl(q * .0061, foot * .006).rb - .5;
  float m = fl(q * .0043 + .21 + w * .05, foot * .0043).g;
  float s = fl(q * vec2(.0055, .046) + w * vec2(.08, .32), foot * .03).r * .52 + fl(q * vec2(.019, .15) + w * vec2(.22, .80), foot * .09).b * .33 +
            fl(q * vec2(.07, .52) + w * vec2(.4, 1.6), foot * .3).g * .15;
  float D = smoothstep(.40, .74, m) * smoothstep(.30, .80, s) * uCl.w;
#ifdef WIN
  vec3 st = gSt[2];
#else
  if (D < .004) return;
  vec3 st = sunAt(10.);
#endif
  vec3 li = st * (hg(mu, .62) * .06 + .13) + uAmb * .5 + uCity * .06;
  float al = (1. - exp(-D * 1.7)) * .85, f = exp(-uDk.z * min(t, 1.5 / max(d.y, .012)) - .0016 * t);
  S += A * mix(L * al, li * al, f);
  A *= 1. - al;
}

// ---- the low deck of a wet day: a heavy, smoky ceiling with darker scud torn off beneath it ----
// how closed it is over a place so many km east and south of the eye
float deckAt(vec2 q) {
  float c = uDk.x;
  for (int i = 0; i < 3; i++) c = max(c, uDeck[i].w * smoothstep(uDeck[i].z + 5., uDeck[i].z - .5, length(q - uDeck[i].xy)));
  return c;
}
vec3 ceiling(vec3 d, float mu, out float al) {
  float k = 1. / (d.y + .030), H = uLie.z;
  vec2 q = d.xz * k * H + uAt + uTime * vec2(.011, .004), wd = vec2(.83, .55);
  float foot = H * k * k * uTexel.y * .35;
  vec2 w1 = fl(q * .043, foot * .043).rg - .5;
  vec2 w2 = fl(q * .11 + w1 * .16, foot * .11).gb - .5;
  float big = fl(q * .031 + w1 * .05 + .5, foot * .031).b, mid = fl(q * .096 + w1 * .20, foot * .096).r,
        sm = fl(q * .29 + w2 * .26, foot * .29).g, fine = fl(q * .85 + w2 * .7, foot * .85).b;
  float th = big * .46 + mid * .34 + sm * .14 + fine * .06;  // how low and heavy it hangs here
  vec2 e = wd * .55;
  float th2 = fl((q + e) * .031 + w1 * .05 + .5, foot * .031).b * .46 + fl((q + e) * .096 + w1 * .20, foot * .096).r * .34 +
              fl((q + e * .5) * .29 + w2 * .26, foot * .29).g * .14 + fine * .06;
  float thin = (1. - smoothstep(.37, .64, th)), rel = clamp((th2 - th) * 4., -.5, .5);
  // scud: long torn rags drawn out by the wind
  vec2 p = vec2(dot(q, wd), dot(q, vec2(-wd.y, wd.x))) * 1.5;
  vec2 w3 = fl(p * vec2(.05, .09) + .2, foot * .1).rb - .5;
  float rag = fl(p * vec2(.040, .115) + w3 * vec2(.10, .22), foot * .09).r * .60 +
              fl(p * vec2(.13, .33) + w3 * vec2(.3, .55), foot * .27).g * .28 + fl(p * vec2(.40, .95) + w2 * .5, foot * .8).b * .12;
  float sc = smoothstep(.465, .64, rag) * (.80 + .15 * uDk.y);
  float day = .50 + .85 * thin * thin + rel * .35, town = .52 + .74 * thin + rel * .42;
  float az = fl(vec2(atan(d.x, -d.z) / 6.2831853, .37) * vec2(1., .5), .02).g;
  // strongest over the middle of town
  vec2 mid0 = d.xz * min(k, 16.) * H + uAt - vec2(${MIDDLE});
  vec3 up = uCity * vec3(1., .96, 1.03) * (.62 + .8 * az) * (.72 + .55 * exp(-dot(mid0, mid0) * .035));
  float shut = deckAt(d.xz * min(k, 22.) * H);
  // under a single storm it is far darker than on a grey day: the light has kilometres of cloud to come through
  vec3 over = uOver * (1. - .58 * clamp(shut - uDk.x, 0., 1.));
  vec3 c = over * day * (1. + .55 * pow(max(mu, 0.), 4.) * thin) + up * town;
  c = mix(c, over * .46 + up * vec3(.26, .31, .38), sc);
  c = mix(c, c * (.62 + .5 * thin), uDk.y);
  // a low sun reaches in under the edge of the cloud and sets its underside alight, billow by billow, longest where it goes down
  float to = dot(normalize(d.xz + 1e-5), normalize(uSun.xz + 1e-5)) * .5 + .5;
  c += uSlit * smoothstep(.20, .06, uSun.y) * (.03 + 1.2 * to * to * to * to) * exp(-d.y * 2.4) * max(.10 + 1.0 * thin * thin + rel * 2.2, .02) * (1. - .75 * sc);
  c *= mix(vec3(1.), vec3(.90, 1.07, .97), uLie.w);  // hail and a deep cloud with a low sun behind it: the sky goes green
  al = smoothstep(.12, .75, shut + (th - .5) * .9 + sc * .2) * smoothstep(0., .3, shut);
  return c;
}

// The Milky Way: a band with a bulge towards the Archer, split by dark clouds, and the two small galaxies near the southern pole
vec3 milky(vec3 d) {
  vec3 g = uGal * d;
  float l = atan(g.y, g.x), b = g.z, n = textureLod(tVol, g * .55 + .2, 0.).a, m = textureLod(tVol, g * 1.7 + .6, 0.).a, f = textureLod(tVol, g * 4.3, 0.).g;
  float wide = .10 + .045 * exp(-l * l * 1.6), wob = b + .02 * sin(l * 2.3 + 1.) + (n - .5) * .05;
  float disk = exp(-wob * wob / (2. * wide * wide)) * (.34 + .66 * exp(-l * l * .55)), core = exp(-l * l * 7. - b * b * 34.);
  float I = disk * (.55 + .9 * smoothstep(.35, .7, m)) + core * 1.15;
  // the great rift: from the Swan down to the Scorpion's tail, with arms reaching out of the plane
  float r = (wob - .012 - .035 * sin(l * 1.7 + .4)) / (.030 + .035 * n), rift = exp(-r * r) * smoothstep(-.9, -.1, l) * smoothstep(1.9, .9, l);
  rift = max(rift, .9 * smoothstep(.52, .70, m * .6 + f * .4) * exp(-wob * wob * 60.));
  I *= 1. - .82 * clamp(rift * (.55 + .9 * f), 0., 1.);
  I *= .86 + .28 * f;
  I *= .8 + .4 * smoothstep(.45, .75, textureLod(tVol, g * 11., 0.).b);  // unresolved stars
  vec3 c = mix(vec3(.78, .87, 1.), vec3(1., .90, .78), clamp(core * 1.3 + .35 * disk, 0., 1.)) * I;
  float s1 = dot(g, vec3(.1460, -.8266, -.5436)), s2 = dot(g, vec3(.3860, -.6017, -.6993));
  c += vec3(.8, .9, 1.) * (.42 * exp((s1 - 1.) * 900.) + .24 * exp((s2 - 1.) * 2600.)) * (.6 + .8 * f);
  return c;
}

`;
// the clear sky in the direction of one texel of the panorama: what stands behind the clouds
const AIM = `  float az = (uv.x - .5) * 6.2831853, y = uv.y * uv.y, c = sqrt(max(0., 1. - y * y));
  vec3 d = vec3(sin(az) * c, y, -cos(az) * c);
`,
  BARE = (stars) => `  vec3 T, L = sky(normalize(vec3(d.x, max(d.y, .004), d.z)), uSun, T);
  float town = .72 + .56 * fl(vec2(uv.x * 2., .61), .03).r;  // the city is not equally bright all the way round
  L += uNight * uDark * (.45 + .55 * d.y) + uRim * smoothstep(.24, 0., d.y);
  vec2 dh = normalize(d.xz + 1e-5);
  L += uBlue * (.62 + .38 * dot(dh, normalize(uSun.xz))) * (1.15 - .55 * d.y) + uBlue * pow(max(dot(dh, normalize(uSun.xz)), 0.), 3.) * exp(-d.y * 10.) * vec3(9.5, 2.9, .3);
${stars}  // town light: a warm band along the horizon, thinning out fast into the dark
  L += uCity * town * (vec3(1.75, 1.45, 1.02) * exp(-d.y * 19.) + .50 * exp(-d.y * 5.) + .10 * exp(-d.y * 1.5));
  // towns beyond the horizon, each a dome of light over its place
  for (int i = 0; i < 5; i++)
    L += uDome[i].z * vec3(1.35, .92, .60) * exp((dot(dh, uDome[i].xy) - 1.) * uDome[i].w) * exp(-d.y * (5. + .22 * uDome[i].w)) * uNight;
  // under a high sun light bounces about in the damp low air until the horizon is nearly white
  L *= 1. + uNoon * (.02 + .85 * exp(-d.y * 5.5));
  L = mix(L, dot(L, vec3(.3, .55, .15)) * vec3(.955, 1., 1.05), .55 * exp(-d.y * 9.) * smoothstep(0., .3, uSun.y));
  // smog takes the blue out of the sky and leaves it milky
  float grey = dot(L, vec3(.3, .55, .15));
  L = mix(L, grey * vec3(1.05, 1., .92), uDk.w * .72 * exp(-d.y * 1.1));
`;
// what the far towers send to the eye, over nothing, and what they let through
export const FAR_FS = `${PAINT}
uniform vec4 uPart;  // the strip being painted: where it begins, how wide it is (shares of the panorama), where it begins in texels, 1: there are towers
void main() {
  vec2 uv = vec2(uPart.x + vUv.x * uPart.y, vUv.y);
${AIM}  vec3 S = vec3(0.);
  float A = 1., bare = 0.;  // bare: how much of the clear sky the haze before them shows
  towers(d, dot(d, uSun), S, A, bare);
  if (bare > 0.) {
${BARE('')}  S += bare * L;
  }
  gl_FragColor = vec4(S, A);
}
`;
export const SKY_FS = `${PAINT}
uniform vec4 uPart;
uniform sampler2D tFar;
void main() {
  vec2 uv = vUv;
${AIM}${BARE('  if (uMilky > .0001) L += milky(d) * T * uMilky;\n')}  float mu = dot(d, uSun), mm = max(dot(d, uMoon), 0.), nm = uNight * (1. - smoothstep(.0, .12, uSun.y));
  L += nm * T * vec3(.75, .85, 1.) * (pow(mm, 900.) * .10 + pow(mm, 60.) * .012) * uMoonlit;
  // the last purple light: for a quarter of an hour after sunset the upper air glows rosy over the place where the sun went down
  float af = smoothstep(-.02, -.055, uSun.y) * smoothstep(-.13, -.075, uSun.y);
  if (af > 0.) L += af * uNoon0 * vec3(.052, .020, .034) * exp(-pow((d.y - .24) / .17, 2.)) * pow(max(dot(dh, normalize(uSun.xz)), 0.), 2.5);
  vec3 S = vec3(0.), low = vec3(0.);
  float A = 1., al = 0.;
  float dk = (deckAt(dh * 2.5) + deckAt(dh * 7.) + deckAt(dh * 16.)) / 3.;
  if (uDk.x + uDeck[0].w + uDeck[1].w + uDeck[2].w > .01) {
    low = ceiling(d, mu, al);
    S = low * al;
    A = 1. - al;
  }
  if (A > .01) {
#ifdef WIN
    for (int i = 0; i < 3; i++) gSt[i] = sunAt(i == 0 ? 2.2 : i == 1 ? 4.3 : 10.);
    if (uCl.x >= .02 && d.y >= .024) cumulus(d, mu, S, A, L);
    if (uCl.y >= .02) altocumulus(d, mu, S, A, L);
    if (uPart.w > 0.) {
      vec4 F = texelFetch(tFar, ivec2(gl_FragCoord.xy) - ivec2(uPart.z, 0), 0);
      S += A * F.rgb;
      A *= F.a;
    }
    if (uCl.w >= .02) cirrus(d, mu, S, A, L);
#else
    cumulus(d, mu, S, A, L);
    altocumulus(d, mu, S, A, L);
    if (uPart.w > 0.) {
      vec4 F = texelFetch(tFar, ivec2(gl_FragCoord.xy) - ivec2(uPart.z, 0), 0);
      S += A * F.rgb;
      A *= F.a;
    }
    cirrus(d, mu, S, A, L);
#endif
  }
  // from high up the feet of far clouds stand in the lowest rows, and the haze over the land takes its colour from there: they would be drawn
  // out over the ground as columns. There the haze has swallowed them
  float feet = mix(1., smoothstep(.014, .055, d.y), clamp(uEye * 2. - .3, 0., 1.));
  S = mix(L * (1. - A), S, feet);
  L = L * A + S;
  L = mix(L, grey * vec3(.68, .60, .485), uBrown * (.60 + .37 * exp(-d.y * 2.2)));  // smoke lies before the clouds, too
  L *= mix(vec3(1.), vec3(1.07, .93, .70), uWarm * (.22 + .78 * pow(max(mu, 0.), 5.)));
  // under the deck the air itself is grey: the ceiling sinks into it toward the horizon
  float f = dk * (1. - exp(-(.013 + .010 * uDk.y) / (d.y * d.y * 2.4 + d.y * .06 + 1e-4)));
  vec3 air = uAirR * (.85 + .3 * town) * (1. + .7 * pow(max(mu, 0.), 3.) * smoothstep(-.05, .15, uSun.y));
  // the break in the deck is ragged: streaks of it stand between streaks of cloud
  float torn = fl(vec2(az * .55, y * 7. + az * .12), .02).g * .65 + fl(vec2(az * 1.7 + .3, y * 19.), .03).r * .35;
  torn = mix(1., .25 + 1.6 * smoothstep(.36, .62, torn), uNight);
  air += uSlit * (pow(max(mu, 0.), 7.) + .10 * (1. - uNight)) * exp(-d.y * d.y * mix(60., 110., uNight)) * torn;
  L = mix(L, air, f);
  A *= 1. - f;
  // hold the glare round the sun to what a film could, so that the clouds in front of it keep their shape
  float x = max(L.r, max(L.g, L.b)) * uEx;
  // (it goes from orange over gold to pale: held back in its own colour it would be redder than the sky beside it, and no brighter)
  L = mix(L, vec3(1., .84, .56) * x / uEx, .55 * smoothstep(.7, 4., x) * (1. - smoothstep(.75, .95, L.g / max(L.r, 1e-5))) * smoothstep(-.04, .02, uSun.y) * smoothstep(.11, .05, uSun.y));
  if (x > 1.2) L = mix(L, vec3(x / uEx), .22 * smoothstep(1.5, 9., x)) * (1.2 + 1.5 * log(1. + (x - 1.2) / 1.5)) / x;
  gl_FragColor = vec4(L, A);
}
`;

// ---- light and shade in the air between the buildings, at a quarter of the resolution ----
// Walks each line of sight through the sun's shadow maps. x: share of the haze that is in sunlight, y: how much thicker
// or thinner than average the drifting haze is there, z: distance, for a clean upscale. After dark the walk goes through the light
// of the streets instead, read from the maps of lampMap(): x is its red and w its blue; the haze pass makes up a green between them.
export const SHAFT_FS = `
precision highp float;
precision highp sampler2DShadow;
varying vec2 vUv;
uniform sampler2D tD, tNoise;
uniform sampler2DShadow tS0, tS1, tS2;
uniform mat4 uSM0, uSM1, uSM2;
uniform vec3 uR, uU, uF, uCam, uSun;
uniform vec2 uNF;
uniform vec4 uHaz, uCloud, uCells[2];
uniform float uFrame, uTime, uLay, uVol, uNight, uDamp, uFloor, uFine, uDamps;
uniform vec4 uDampAt[4], uDampHow[4];  // pockets of damp air, js/sky/damp.js
${LAMPMAP}
${CLOUDSH}
float sun(vec3 P) {
  vec3 q = (uSM0 * vec4(P, 1.)).xyz;
  if (max(abs(q.x - .5), abs(q.y - .5)) < .49 && q.z < 1.) return texture(tS0, q - vec3(0., 0., .0006));
  q = (uSM1 * vec4(P, 1.)).xyz;
  if (max(abs(q.x - .5), abs(q.y - .5)) < .49 && q.z < 1.) return texture(tS1, q - vec3(0., 0., .0006));
  q = (uSM2 * vec4(P, 1.)).xyz;
  if (max(abs(q.x - .5), abs(q.y - .5)) < .49 && q.z < 1.) return texture(tS2, q - vec3(0., 0., .0006));
  return 1.;
}
void main() {
  float z = textureLod(tD, vUv, 0.).r, zl = uNF.x * uNF.y / (uNF.y - z * (uNF.y - uNF.x));
  vec3 v = uF + uR * (vUv.x * 2. - 1.) + uU * (vUv.y * 2. - 1.);
  float k = length(v), d = min(zl * k, 11000.);
  v /= k;
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * mod(uFrame, 16.), vec2(.06711056, .00583715))));
  float lit = 0., thick = 0., W = 0., W2 = 0., od = 0.;
  const int N = ${PHONE ? 10 : 18};
  for (int i = 0; i < N; i++) {
    float x = (float(i) + j) / float(N), t = d * x * x, dt = 2. * x * d / float(N);
    vec3 P = uCam + v * t;
    float y = max(P.y - uFloor, 0.), a = uHaz.x * exp(-y / 900.) + uHaz.y * exp(-y / uLay), w = a * dt * exp(-od);
    od += a * dt;
    if (uVol > .5) lit += w * (y > 900. ? 1. : sun(P)) * cloudSh(P.xz - uSun.xz / max(uSun.y, .14) * y);
    W += w;
    // banks of thicker air a few hundred metres across, drifting
    vec2 q = P.xz + vec2(P.y * .8, -P.y * .5) + uTime * vec2(5., 2.);
    float n = textureLod(tNoise, q * .00033, 0.).r * .6 + textureLod(tNoise, q * .00105 + .3, 1.).g * .4;
    thick += w * (n + (.5 - y / 260.) * .16);
    W2 += w;
  }
  gl_FragColor = vec4(uVol > .5 ? lit / max(W, 1e-7) : 0., thick / max(W2, 1e-7), min(zl, 60000.), 0.);
  if (uDamps > .5) {
    // the stretch of the way from the first pocket to the last, in steps of its own; by day the fourth number is free for it
    float t0 = 1e5, t1 = 0.;
    for (int i = 0; i < 4; i++) {
      vec3 s = 1. / vec3(uDampAt[i].w, uDampHow[i].x, uDampAt[i].w), o = (uCam - uDampAt[i].xyz) * s, q = v * s;
      float a = dot(q, q), b = dot(o, q), h = b * b - a * (dot(o, o) - 1.);
      if (h > 0. && uDampHow[i].y > 0.) {
        h = sqrt(h);
        if (h > b) t0 = min(t0, max((-b - h) / a, 0.));
        t1 = max(t1, (h - b) / a);
      }
    }
    float dt = (min(t1, d) - t0) / 16., sum = 0., deep = 0.;
    if (dt > 0.)
      for (int i = 0; i < 16; i++) {
        vec3 P = uCam + v * (t0 + (float(i) + j) * dt);
        float a = 0.;
        for (int k = 0; k < 4; k++) {
          vec3 q = (P - uDampAt[k].xyz) / vec3(uDampAt[k].w, uDampHow[k].x, uDampAt[k].w);
          a += uDampHow[k].y * smoothstep(1., .2, dot(q, q));
        }
        // it drifts in wisps
        a *= .45 + 1.1 * textureLod(tNoise, P.xz * .021 + P.y * vec2(.017, -.013) + uTime * vec2(.0021, -.0013), 0.).r;
        deep += a * dt;
        sum += a * dt * exp(-deep) * (.06 + sun(P));
      }
    gl_FragColor.w = sum;
  }
  if (uNight < .02) return;
  // street light only fills the lowest hundred metres: spend all steps there, none on the sky above
  float TOP = 120. + uFloor;
  float t0 = uCam.y > TOP ? (uCam.y - TOP) / max(-v.y, 1e-4) : 0., t1 = min(d, 3200.);
  if (v.y > 1e-4) t1 = uCam.y > TOP ? 0. : min(t1, (TOP - uCam.y) / v.y);
  t1 = min(t1, t0 + 2400.);
  if (t1 <= t0) return;
  vec3 g = vec3(0.);
  const int M = 12;
  for (int i = 0; i < M; i++) {
    float x = (float(i) + j) / float(M), t = t0 + (t1 - t0) * x * mix(x, 1., .35), dt = (t1 - t0) * (2. * x * .65 + .35) / float(M);
    vec3 P = uCam + v * t;
    vec4 l = lampMap(P.xz);
    vec2 fine = abs((P.xz - uLocA[0].xy) * uLocA[0].zw - .5);
    l.rgb *= mix(uFine, 1., smoothstep(.39, .5, max(fine.x, fine.y)));  // not at once, or an edge stands in the sky; .39: RIM in js/th/lamplight.js
    float y = max(P.y - uFloor, 0.), up = max(P.y - l.a * 32., 0.), a = uHaz.x + uHaz.y * exp(-y / uLay) + uDamp * exp(-y / 34.);
    g += l.rgb * (.7 * exp(-up / 13.) + .3 * exp(-up / 42.)) * a * dt * exp(-a * t);
  }
  g *= uNight;
  if (uVol < .5) gl_FragColor.x = g.r;
  gl_FragColor.w = g.b;
}
`;

const Q = `precision highp float;varying vec2 vUv;${PHONE ? '\n#define PHONE 1\n' : ''}`;
export const FOG_FS =
  Q +
  `
uniform sampler2D tC, tD, tA, tSky, tSkyP, tShaft, tNoise;
uniform vec3 uR, uU, uF, uCam, uSun, uSunCol, uMoon, uDisc;
uniform vec3 uDay, uPole, uMoonC;  // the sun even when it is down, the pole of the sky, the moon through the air
uniform vec2 uPx, uNF, uSPx;
uniform vec4 uHaz;     // haze per metre: mixed through the lowest km, lying on the ground, hanging from the cloud ; bank contrast
uniform vec3 uHzC;    // what it does to red, green and blue
uniform vec3 uNear;   // colour of the first few hundred metres of air
uniform vec3 uTown;   // town light in the air near the streets
uniform vec4 uGlare;  // sunlight in the haze: strength, share of haze light that comes straight from the sun, stars, cloud detail
uniform vec4 uBolt;   // where lightning is, and how bright
uniform vec4 uDrift;  // km the clouds have blown, and the eye has flown, since the two pictures were painted
uniform float uNight, uMix, uLay, uTime, uStreets, uRain;
uniform vec2 uEdge;   // where the streamed land ends the view closes in: from here on, over so many metres
uniform float uFloor, uBase, uBow, uShim, uWide, uSteam, uGround;  // the low ground round about ; where rain falls from ; strength of a rainbow ; of hot air
uniform vec4 uShaft[3];  // rain falling from storms near by: x, z from the eye, radius, extinction per metre
uniform vec3 uShaftC;
uniform sampler2D tMist;  // fog in the valleys and cloud on the hills (mist.js): its light, and in alpha what is seen through it
uniform float uMisty, uDamps;
${SKYUV}
${BEAM_GLSL}
float Z(vec2 u) {
  float z = textureLod(tD, u, 0.).r;
  return uNF.x * uNF.y / (uNF.y - z * (uNF.y - uNF.x));
}
vec4 pan(vec2 u, float l) { return mix(textureLod(tSkyP, u, l), textureLod(tSky, u, l), uMix); }
// lightning: in the air it is a wide pale bloom; seen through cloud it is brightest at its heart and broken up by the
// shape of the cloud in front
vec3 flashAir(vec3 D) { return uBolt.w * uWide * vec3(.58, .68, 1.) * (.035 + .30 * pow(clamp(dot(D, uBolt.xyz), 0., 1.), 7. / uWide)); }
vec3 bolt(vec3 D, vec4 s, vec2 su) {
  float m = clamp(dot(D, uBolt.xyz), 0., 1.), sh = dot(pan(su, 2.).rgb, vec3(.33)) / max(dot(pan(su, 5.5).rgb, vec3(.33)), 1e-4);
  float k = pow(m, min(34. / (uWide * uWide), 170.)) * 2.2 * sqrt(uWide) + (pow(m, 6. / uWide) * .30 + .025) * uWide;
  vec3 c = uBolt.w * vec3(.66, .72, 1.) * k * clamp(.12 + pow(sh, 3.) * .85, .08, 3.);
  return mix(c * (1. - s.a), flashAir(D) * (1. - s.a), exp(-max(D.y, 0.) * 6.5));
}
// one picture of the sky, slid along with the wind and smoothly enlarged: five bilinear taps make a cubic
vec4 cubic(sampler2D t, vec3 D, vec2 blown) {
  D.y = max(D.y, 0.);
  D.xz += blown * D.y / (1.9 + 4. * exp(-D.y * 8.));  // what stands low in the sky is far off and hardly moves
  D = normalize(D);
  vec2 su = skyUv(D), sz = vec2(textureSize(t, 0));
  // fray the edges of the clouds a little below what the panorama can hold
  vec2 q = vec2(su.x * 6.2831853, su.y);
  vec2 n = textureLod(tNoise, q * vec2(5., 9.), 0.).rg * .6 + textureLod(tNoise, q * vec2(13., 23.), 0.).gb * .4 - .5;
  su += n * uGlare.w * vec2(1., 1.6) / sz * smoothstep(.02, .10, D.y) * smoothstep(.12, .5, length(D.xz));  // not overhead, where it would draw a star
#ifdef PHONE  // (the picture is fine enough for a small screen, and each is looked at in every frame)
  return textureLod(t, su, 0.);
#endif
  vec2 p = su * sz - .5, f = fract(p), w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f),
       w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w = w1 + w2, o = w2 / w;
  p = floor(p) + .5;
  vec2 a = (p - 1.) / sz, b = (p + o) / sz, c = (p + 2.) / sz;
  vec4 s = textureLod(t, vec2(b.x, a.y), 0.) * w.x * w0.y + textureLod(t, vec2(a.x, b.y), 0.) * w0.x * w.y +
           textureLod(t, b, 0.) * w.x * w.y + textureLod(t, vec2(c.x, b.y), 0.) * w3.x * w.y +
           textureLod(t, vec2(b.x, c.y), 0.) * w.x * w3.y;
  return max(s / (w.x * w0.y + w0.x * w.y + w.x * w.y + w3.x * w.y + w.x * w3.y), 0.);
}
vec3 heavens(vec3 D) {
  vec2 su = skyUv(vec3(D.x, max(D.y, 0.), D.z));
  vec4 s = cubic(tSky, D, uDrift.zw);
  if (uMix < 1.) s = mix(cubic(tSkyP, D, uDrift.xy), s, uMix);
  if (D.y < 0.) s = pan(skyUv(normalize(vec3(D.x, .004, D.z))), 2.);
  vec3 r = s.rgb;
  float up = smoothstep(-.001, .003, D.y);
  // the sun's disc
  float mu = dot(D, uDay), e = acos(clamp(mu, -1., 1.));
  // in every colour a multiple of the sky about it: a red one before a white glow comes out of the film's curve as a dark spot
  if (uDay.y > -.05) r += s.a * up * ((uDisc + r * 5.) * (1. - smoothstep(.0052, .0066, e)) + uDisc * .012 * exp(-e * 38.));
  // moon: a lit ball with its seas
  vec3 mx = normalize(cross(uMoon, uPole)), my = cross(mx, uMoon);  // its north towards the pole, so that it leans over as it sets
  vec2 q2 = vec2(dot(D, mx), dot(D, my)) / .0105;
  float r2 = dot(q2, q2), clear = uGlare.z * s.a * up;
  if (clear > .003 && dot(D, uMoon) > .99) {
    // it is lit from where the sun is, and the dark part a little by the earth
    vec3 mn = vec3(q2, sqrt(max(1. - r2, 0.)));
    float li = max(dot(mn, vec3(dot(uDay, mx), dot(uDay, my), -dot(uDay, uMoon))), 0.), seas = textureLod(tNoise, q2 * .11 + .3, 0.).r;
    r = mix(r, r * mix(1., .6, uNight) + uMoonC * vec3(1.06, 1., .90) * (.012 * uNight + 1.05 * pow(li, .6) * mix(.35, 1., uNight)) * (1.12 - .85 * smoothstep(.45, .68, seas)),
            (1. - smoothstep(.95, 1.03, r2)) * clear);
  }
  return r + bolt(D, s, su);
}
// depth of haze along the view line for a layer that thins out with height
float layer(float H, float y0, float y1, float d) {
  float a = exp(-y0 / H), b = exp(-y1 / H), k = (y1 - y0) / H;
  return abs(k) > .01 ? (a - b) / k * d : a * d;
}
// what the quarter-size pass found in the air before this pixel: x sunlit share, y thickness, z see streets()
vec3 aerial(float z) {
  vec3 s = vec3(0.);
  vec2 u = vUv / uSPx - .5, f = fract(u);
  float w = 1e-5;
  z = min(z, 60000.);
  for (int i = 0; i < 4; i++) {
    vec2 o = vec2(i & 1, i >> 1);
    vec4 q = textureLod(tShaft, (floor(u) + .5 + o) * uSPx, 0.);
    float k = (o.x > .5 ? f.x : 1. - f.x) * (o.y > .5 ? f.y : 1. - f.y);
    k = (k + .02) * exp(-abs(q.z - z) / (z * .06 + 1.));
    s += q.xyw * k;
    w += k;
  }
  return w > 2e-5 ? s / w : vec3(uGlare.y < .02 ? 0. : 1., .5, 0.);
}
// light of signs and lamps scattered on the way to the eye
vec3 streets(vec3 s) {
  float r = uGlare.y < .02 ? s.x : s.z * 1.5;
  return vec3(r, mix(min(r, s.z), max(r, s.z), .36), s.z) * uStreets;
}
// the sun in a pocket of damp air (js/sky/damp.js), s: how much of it the way to the eye has met
vec3 damp(vec3 c, float s, float mu) {
  return c * (1. - .07 * min(s, 1.)) + mix(uSunCol, vec3(dot(uSunCol, vec3(.3, .55, .15))), .4) * s * (.30 + .75 * pow(mu, 3.) + 1. * pow(mu, 16.));
}
// how much haze lies on the way to a point
float air(float y0, float y1, float d) {
  float I = layer(900., y0, y1, d) * uHaz.x + layer(uLay, y0, y1, d) * uHaz.y;
  float r = max(d - uEdge.x, 0.) / uEdge.y;
  return I + r * r * 1.1;
}
// Rain that falls from storms near by, seen from outside: a leaning pillar under each cloud. Returns what it lets through, and how far off it is
float pillars(vec3 D, float d, out float far) {
  float od = 0., s = 1e-5, az = atan(D.x, -D.z);
  far = 0.;
  vec2 lean = vec2(.10, -.05), q = D.xz - lean * D.y, o = -lean * (uCam.y - uFloor);
  float a = max(dot(q, q), 1e-4);
  for (int i = 0; i < 3; i++) {
    vec2 m = uShaft[i].xy - o;
    float r = uShaft[i].z, b = dot(q, m), h = b * b - a * (dot(m, m) - r * r);
    if (h <= 0. || uShaft[i].w <= 0.) continue;
    h = sqrt(h);
    float t0 = max((b - h) / a, 0.), t1 = min((b + h) / a, d), top = (uBase - uCam.y) / (abs(D.y) > 1e-4 ? D.y : 1e-4);
    if (D.y > 0.) t1 = min(t1, top);
    else if (uCam.y > uBase) t0 = max(t0, top);
    if (t1 <= t0) continue;
    // streaks: nearer curtains hang in front of further ones
    float n = textureLod(tNoise, vec2(az * 1.9 + float(i) * .37 + D.y * .3, D.y * .35 - uTime * .0006), 1.).r * .6 +
              textureLod(tNoise, vec2(az * 7. + D.y * 1.2, D.y * .8 - uTime * .002), 1.).g * .4;
    // and it thins out to the sides, streak by streak, or it would stand there with straight edges like a box
    float side = sqrt(max(1. - h * h / (a * r * r), 0.));
    float w = uShaft[i].w * (t1 - t0) * (.30 + 1.4 * smoothstep(.3, .72, n)) * smoothstep(1., .45, side + (.5 - n) * .7 * side);
    od += w;
    far += w * mix(t0, t1, .25);
    s += w;
  }
  far /= s;
  return exp(-od);
}
// the rainbow: red outside, a fainter one the other way round above it, the sky between them darker and that within brighter
vec3 bow(vec3 D) {
  float a = acos(clamp(-dot(D, uDay), -1., 1.)) * 57.29578;
  vec3 p = (a - vec3(42.1, 41.3, 40.5)) / vec3(.75, .7, .75), q = (a - vec3(50.6, 51.6, 52.9)) / vec3(1.3, 1.2, 1.3);
  return exp(-p * p) * vec3(1., .82, .95) + .33 * exp(-q * q) + .16 * smoothstep(41.5, 37., a) * smoothstep(8., 34., a) - .10 * smoothstep(42.5, 44., a) * smoothstep(50.5, 49., a);
}
// what stands between the eye and a point besides the haze
vec3 between(vec3 c, vec3 D, float d, vec3 H, float vis) {
  if (uShaft[0].w + uShaft[1].w + uShaft[2].w > 0. || uBow * uRain > .001) {
    float far, T = pillars(D, d, far), y0 = max(uCam.y - uFloor, 0.);
    vec3 A = exp(-air(y0, max(y0 + D.y * far, 0.), far) * uHzC), S = uShaftC * mix(.8, 1.15, smoothstep(-.05, .3, D.y));
    S += uSunCol * (.006 + .05 * pow(max(dot(D, uSun), 0.), 5.)) * (1. - .6 * vis);
    c = mix(mix(H, S, A), c, T);
    if (uBow > .001) c = max(c + bow(D) * uBow * uSunCol * .035 * (1. - T + (1. - exp(-d / 1500.)) * min(uRain * 1.6, .8)), c * .8);
  }
  if (uMisty > .5) {
    // the quarter-size picture of the mist, laid on so that it stops at edges
    // (three by three, or the grain of its steps shows as a weave)
    vec2 u = vUv / uSPx, f = fract(u) - .5, a = .5 * (.5 - f) * (.5 - f), b = .75 - f * f;
    vec4 s = vec4(0.);
    float w = 1e-5, z = min(d, 60000.), zv = min(Z(vUv), 60000.);
    for (int i = 0; i < 9; i++) {
      vec2 o = vec2(i % 3, i / 3) - 1., g = (floor(u) + .5 + o) * uSPx;
      float k = (o.x < -.5 ? a.x : o.x < .5 ? b.x : 1. - a.x - b.x) * (o.y < -.5 ? a.y : o.y < .5 ? b.y : 1. - a.y - b.y);
      k = (k + .01) * exp(-abs(textureLod(tShaft, g, 0.).z - zv) / (z * .06 + 1.));
      s += textureLod(tMist, g, 0.) * k;
      w += k;
    }
    s = w > 2e-5 ? s / w : textureLod(tMist, vUv, 0.);
    c = c * s.a + s.rgb;
  }
  return c;
}
void main() {
  float zb = textureLod(tD, vUv, 0.).r;
  vec3 v = (uF + uR * (vUv.x * 2. - 1.) + uU * (vUv.y * 2. - 1.)) * min(Z(vUv), uNF.y);
  vec3 P = uCam + v;
  float d = length(v);
  vec3 D = v / d;
  vec2 u0 = vUv;
  // hot air trembles over the ground: what is seen far away through it wavers
  if (uShim > .01 && zb < .9999999) {
    float a = uShim * smoothstep(90., 700., d) * exp(-max(P.y - uGround, 0.) / 14.) * exp(-max(uCam.y - uGround, 0.) / 25.);
    u0.y += a * 2.2 * uPx.y * (textureLod(tNoise, vec2(vUv.x * 5., vUv.y * 26. - uTime * .35), 0.).r - .5) * 2.;
  }
  vec3 c = textureLod(tC, u0, 0.).rgb;
  if (zb >= .9999999) {
    // lights drawn against the sky keep their glow, dimmed by the air
    c = heavens(D) + c * exp(-900. * (uHaz.x + uHaz.y * .3));
    c = between(c, D, 90000., pan(skyUv(normalize(vec3(D.x, .010 + max(D.y, 0.) * .35, D.z))), 4.).rgb, 0.);
    if ((uNight > .02 && D.y < .7) || uDamps > .5) {
      vec3 s = aerial(60000.);
      if (uDamps > .5) c = damp(c, s.z, max(dot(D, uSun), 0.));
      else c += streets(s) * smoothstep(.7, .3, D.y);  // cut off at once it left a round edge at thirty degrees
    }
    if (uBeamC.x > 0.) {
      // through a row of doors the sun is white: its red disc gives way to the glare
      c *= 1. - .97 * uBeamSun.w * smoothstep(.99985, .99996, dot(D, uSun));
      c += beamLight(uCam - uBeamAt.xyz, D, 9000., dot(D, uSun));
    }
    gl_FragColor = vec4(max(c, 0.), 1.);
    return;
  }
  float z = Z(vUv), ao = 0., w = 0.;
#ifdef PHONE  // four looks between the dots of the half-size picture
  for (int y = 0; y < 2; y++)
    for (int x = 0; x < 2; x++) {
      vec4 a = textureLod(tA, vUv + (vec2(x, y) * 2. - 1.) * uPx * 1.5, 0.);
#else
  for (int y = -1; y <= 1; y++)
    for (int x = -1; x <= 1; x++) {
      vec4 a = textureLod(tA, vUv + vec2(x, y) * uPx * 2., 0.);
#endif
      float k = exp(-abs(a.g - z) / (z * .02 + .2));
      ao += a.r * k;
      w += k;
    }
  ao /= max(w, 1e-4);
  c *= mix(1., ao, .80);
  vec3 sh = aerial(z), street = streets(sh);
  if (uGlare.y < .02) sh.x = 1.;
  float y0 = max(uCam.y - uFloor, 0.), y1 = max(P.y - uFloor, 0.);
  float I = air(y0, y1, d) * exp((sh.y - .5) * uHaz.w);
  // the ragged floor of the cloud: the tallest roofs vanish into it (seen from below only)
  float b0 = min(y0, 380.), b1 = min(y1, 380.);
  I += layer(-46., b0 - 285., b1 - 285., d) * uHaz.z * (.55 + .9 * sh.y) * (1. - smoothstep(170., 380., y0));
  vec3 T = exp(-I * uHzC);
  float far = 1. - exp(-I * 1.35), mu = max(dot(D, uSun), 0.);
  vec3 H = pan(skyUv(normalize(vec3(D.x, .010 + max(D.y, 0.) * .35, D.z))), 4.).rgb;
  vec3 S = mix(uNear, H, far * far * (3. - 2. * far));
  float lit = mix(1., pow(sh.x, 1.4), uGlare.y * (.45 + .55 * mu * mu));
  S *= lit;
  c = c * T + S * (1. - T);
  // forward glare of a low sun, cut into shafts by whatever stands in the way; far off the horizon colour already holds it
  float gl = .22 * pow(mu, 3.) + .9 * pow(mu, 14.) + 2.6 * pow(mu, 90.);
  c += uSunCol * uGlare.x * gl * sh.x * sh.x * (1. - exp(-I * 2.6)) * exp(-I * .9);
  // light from streets and signs hangs in the lowest air
  float g = layer(38., y0, y1, d) * (uHaz.x + uHaz.y) * 1.6;
  c += uTown * (1. - exp(-g)) * (.45 + 1.1 * smoothstep(.40, .70, textureLod(tNoise, P.xz * .0021, 0.).g)) * exp(-I * .6);
  if (uDamps > .5) c = damp(c, sh.z, mu);
  else c += street;
  c += flashAir(D) * (1. - T);
  // wet asphalt steams when the sun comes back: rags no higher than a man that hang one behind the other, best seen against the light
  if (uSteam > .01 && uCam.y - uGround < 40.) {
    float od = 0., far = min(d, 160.), k = log(max(far, 3.) / 2.5) / 6.;
    for (int i = 0; i < 6; i++) {
      float t = 2.5 * exp(k * (float(i) + .5));
      vec3 q = uCam + D * t;
      float h = q.y - uGround;
      if (h < -3. || h > 5.) continue;
      vec2 w = q.xz * .031 + vec2(h * .05, float(i) * .37) - vec2(.004, .002) * uTime;
      float n = textureLod(tNoise, w, 0.).g * .62 + textureLod(tNoise, w * 3.3 + vec2(.012, -.02) * uTime + h * .09, 0.).r * .38;
      od += smoothstep(.50, .74, n) * exp(-max(h, 0.) / .9) * t * k * smoothstep(2.5, 7., t);
    }
    c = mix(c, uNear * 1.1 + H * .2 + uSunCol * (.03 + .30 * pow(mu, 5.)) * sh.x, .55 * (1. - exp(-od * .035 * uSteam)));
  }
  c = between(c, D, d, H, 1. - sh.x);
  if (uBeamC.x > 0.) c += beamLight(uCam - uBeamAt.xyz, D, d, dot(D, uSun));
  gl_FragColor = vec4(max(c, 0.), 1.);
}
`;
