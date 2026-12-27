// Many people in one draw: their movements lie ready in a picture, a row a moment, three points a bone, and every person only says which row.
// No three.js here. Nothing is computed for a person but place and row, so a thousand cost the page what ten do.
import { pose, sample, matrices, ground } from './index.js';
/**
 * the movements as numbers for a float picture (RGBA, not smoothed): { data, width, height, clips: { name: [first row, rows, seconds, loops, metres a round] } }
 * h: the person, moves: the movements, list: names of clips, fps: rows a second, else 30 for what is short and quick and 15 for the rest (between rows the card goes over smoothly).
 * One table is for one skeleton: everybody who has the same bones in the same places shares it
 */
export function bake(h, moves, list = Object.keys(moves.clips), fps = 0) {
  const n = h.parent.length,
    clips = {};
  let height = 0;
  for (const c of list) {
    const m = moves.clips[c],
      rows = Math.max(2, Math.round(m.secs * (fps || (m.secs < 3 ? 30 : 15))) + 1);
    clips[c] = [height, rows, m.secs, m.loop, 0];
    height += rows;
  }
  const data = new Float32Array(n * 12 * height),
    P = pose(h),
    W = new Float32Array(n * 12);
  for (const c of list) {
    const [first, rows, secs, loop] = clips[c];
    for (let i = 0; i < rows; i++) {
      // the end of a round is its beginning: a little before the end, or it would fall back to the first picture with its first place
      sample(h, moves, c, Math.min((i / (rows - 1)) * secs, secs - 1e-4), P);
      matrices(h, P, W, data.subarray((first + i) * n * 12, (first + i + 1) * n * 12));
    }
    if (loop) data.copyWithin((first + rows - 1) * n * 12, first * n * 12, (first + 1) * n * 12);
    clips[c][4] = moves.shared
      ? ground(h, moves, c).speed * secs
      : (moves.clips[c].stride ?? Math.hypot(moves.clips[c].go[0], moves.clips[c].go[2])) * h.hips;
  }
  return { data, width: n * 3, height, clips };
}
/** the row of a moment, with a fraction; t: seconds since this person began */
export function row(table, clip, t) {
  const [first, rows, secs, loop] = table.clips[clip],
    f = loop ? (((t / secs) % 1) + 1) % 1 : Math.min(Math.max(t / secs, 0), 1);
  return first + Math.min(f * (rows - 1), rows - 1.001);
}
/** how fast a clip has to run for feet that do not slide: seconds of the clip a second, at so many metres a second */
export const pace = (table, clip, speed, tall = 1) =>
  table.clips[clip][4] ? (speed * table.clips[clip][2]) / (table.clips[clip][4] * tall) : 1;
/**
 * The people of one figure. max: how many at most. Each has 13 numbers (STRIDE):
 * place (x, y, z against `origin`, so that they do not tremble far out) and direction | row, second row, how much of the second, height | colours of hair, skin, top and trousers (looks.js), -1: as painted | how much of them is there (`shown`)
 */
export const STRIDE = 13;
export class Crowd {
  constructor(max, levels = 3) {
    this.max = max;
    this.n = 0;
    this.origin = [0, 0, 0];
    this.all = new Float32Array(max * STRIDE);
    this.levels = Array.from({ length: levels }, () => ({
      data: new Float32Array(max * STRIDE),
      n: 0,
    }));
  }
  /** person i: where in the world, which way (0 = +z, to the left is more), which rows, how much taller than the figure, four colours, and how much is shown, 0..1: for coming and going, by dots thrown away. For one figure in place of another at the same spot: the one that goes x, the one that comes -x (it gets the very dots the other lacks) */
  set(i, x, y, z, turn, a, b = a, w = 0, tall = 1, colours = null, shown = 1) {
    const d = this.all,
      o = i * STRIDE;
    d[o] = x - this.origin[0];
    d[o + 1] = y - this.origin[1];
    d[o + 2] = z - this.origin[2];
    d[o + 3] = turn;
    d[o + 4] = a;
    d[o + 5] = b;
    d[o + 6] = w;
    d[o + 7] = tall;
    for (let e = 0; e < 4; e++) d[o + 8 + e] = colours ? colours[e] : -1;
    d[o + 12] = shown;
    if (i >= this.n) this.n = i + 1;
  }
  /**
   * who is drawn how fine: cam where it stands, planes (four numbers each, inside is positive; may be left out), steps: metres where the next coarser figure begins.
   * after the last step nobody is drawn; soft: over which part of the way to a step two levels go over into each other. Fills levels[l].data, .n
   */
  sort(cam, planes, steps, soft = 0.1) {
    const d = this.all,
      [ox, oy, oz] = this.origin;
    for (const l of this.levels) l.n = 0;
    next: for (let i = 0; i < this.n; i++) {
      const o = i * STRIDE;
      if (!(d[o + 7] > 0)) continue;
      const x = d[o] + ox, y = d[o + 1] + oy + 0.9 * d[o + 7], z = d[o + 2] + oz, far = Math.hypot(x - cam[0], y - cam[1], z - cam[2]); // prettier-ignore
      const own = d[o + 12];
      if (!own) continue;
      let l = 0;
      while (l < steps.length && far > steps[l]) l++;
      if (l >= this.levels.length || l >= steps.length) continue;
      if (planes) for (const p of planes) if (p[0] * x + p[1] * y + p[2] * z + p[3] < -1.3 * d[o + 7]) continue next;
      const put = (l, much) => {
        const to = this.levels[l],
          at = to.n++ * STRIDE;
        for (let e = 0; e < 12; e++) to.data[at + e] = d[o + e];
        to.data[at + 12] = much;
      };
      // the last tenth before a step: both levels, each with the dots the other one lacks; at the last step they thin out
      const from = steps[l] * (1 - soft), x1 = own === 1 && far > from ? Math.min((far - from) / (steps[l] - from), 0.999) : 0; // prettier-ignore
      put(l, x1 ? 1 - x1 : own);
      if (x1 && l + 1 < Math.min(this.levels.length, steps.length)) put(l + 1, x1 - 1);
    }
    return this;
  }
  /** after sort(): who throws a real shadow (all round the camera up to `near` + 2 m, also those behind it) and who has a round patch (in sight, from `near` - 2 m to `far`) */
  shadows(cam, planes, near = 15, far = 60) {
    const d = this.all, [ox, oy, oz] = this.origin; // prettier-ignore
    const cast = (this.cast ??= { n: 0, data: new Float32Array(d.length) }), spots = (this.spots ??= { n: 0, data: new Float32Array(d.length) }); // prettier-ignore
    cast.n = spots.n = 0;
    next: for (let i = 0; i < this.n; i++) {
      const o = i * STRIDE;
      if (!(d[o + 7] > 0) || !d[o + 12]) continue;
      const x = d[o] + ox, y = d[o + 1] + oy, z = d[o + 2] + oz, away = Math.hypot(x - cam[0], y - cam[1], z - cam[2]); // prettier-ignore
      if (away < near + 2) cast.data.set(d.subarray(o, o + STRIDE), cast.n++ * STRIDE);
      if (away < near - 2 || away > far) continue;
      if (planes) for (const p of planes) if (p[0] * x + p[1] * y + p[2] * z + p[3] < -1) continue next;
      spots.data.set(d.subarray(o, o + STRIDE), spots.n++ * STRIDE);
    }
    return this;
  }
}
/** the thirteenth number: iD in the corners, on to a varying, and in the first line of main() of the dots: `if (away(vD)) discard;` */
export const FADE_GLSL = `bool away(float much) { if (much == 1.) return false; float n = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))); return much > 0. ? n >= much : n < -much; }`;
/** the round patch under one person: a flat square from -1 to 1 (x, z), iA and iB for everybody; uReach: near, far. Drawn see-through and without writing depth */
export const SPOT_VERT = `attribute vec4 iA, iB; uniform vec3 uAway; uniform vec2 uReach; varying vec3 vS;
void main() { vec3 c = iA.xyz + uAway, p = c + vec3(position.x, 0., position.z) * .5 * iB.w; float d = length(c); p.y += .012 + d * .0008;
  vS = vec3(position.xz, smoothstep(uReach.x - 2., uReach.x + 2., d) * (1. - smoothstep(uReach.y * .75, uReach.y, d))); gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(p, 1.); }`;
export const SPOT_FRAG = `varying vec3 vS; uniform float uDark;
void main() { float r = max(1. - dot(vS.xy, vS.xy), 0.); gl_FragColor = vec4(0., 0., 0., r * r * vS.z * uDark); }`;
/**
 * for the corners: `Folk f = folk(position, normal);` gives .p against uOrigin, .n, and .turn for whatever else has a direction. SHARES: bones a corner listens to, 4 near, 2 far.
 * attributes aB (numbers of the bones), aS (shares, 0..1), and for every person iA, iB, iC; uniforms tMoves, and uOrigin minus the camera as uAway
 */
export const CROWD_GLSL = (SHARES = 4) => `
attribute vec4 aB, aS, iA, iB, iC; uniform highp sampler2D tMoves; uniform vec3 uAway;
struct Folk { vec3 p, n; mat3 turn; };
void bones(float at, float much, inout vec4 x, inout vec4 y, inout vec4 z) {
  int r = int(at); float f = fract(at); 
  for (int i = 0; i < ${SHARES}; i++) {
    float s = aS[i] * much; if (s <= 0.) continue;
    int k = int(aB[i] + .5) * 3;
    x += s * mix(texelFetch(tMoves, ivec2(k, r), 0), texelFetch(tMoves, ivec2(k, r + 1), 0), f);
    y += s * mix(texelFetch(tMoves, ivec2(k + 1, r), 0), texelFetch(tMoves, ivec2(k + 1, r + 1), 0), f);
    z += s * mix(texelFetch(tMoves, ivec2(k + 2, r), 0), texelFetch(tMoves, ivec2(k + 2, r + 1), 0), f);
  }
}
Folk folk(vec3 p, vec3 n) {
  vec4 x = vec4(0.), y = x, z = x;
  float all = ${SHARES > 3 ? '1.' : 'max(' + ['aS.x', 'aS.y', 'aS.z'].slice(0, SHARES).join(' + ') + ', .01)'};
  bones(iB.x, (1. - iB.z) / all, x, y, z);
  if (iB.z > 0.) bones(iB.y, iB.z / all, x, y, z);
  float c = cos(iA.w), s = sin(iA.w);
  mat3 T = mat3(c, 0., -s, 0., 1., 0., s, 0., c), B = mat3(x.xyz, y.xyz, z.xyz);
  return Folk(T * vec3(dot(x, vec4(p, 1.)), dot(y, vec4(p, 1.)), dot(z, vec4(p, 1.))) * iB.w + iA.xyz, normalize(T * (n * B)), T);
}
vec3 fromCamera(Folk f) { return f.p + uAway; }`;
