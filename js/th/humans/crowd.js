// Many people in one draw: their movements lie ready in a picture, a row a moment, three points a bone, and every person only says which row.
// No three.js here. Nothing is computed for a person but place and row, so a thousand cost the page what ten do.
import { pose, sample, matrices } from "./index.js";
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
      rows = Math.max(
        2,
        Math.round(m.secs * (fps || (m.secs < 3 ? 30 : 15))) + 1,
      );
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
      matrices(
        h,
        P,
        W,
        data.subarray((first + i) * n * 12, (first + i + 1) * n * 12),
      );
    }
    if (loop)
      data.copyWithin(
        (first + rows - 1) * n * 12,
        first * n * 12,
        (first + 1) * n * 12,
      );
    clips[c][4] =
      Math.hypot(moves.clips[c].go[0], moves.clips[c].go[2]) * h.hips;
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
  table.clips[clip][4]
    ? (speed * table.clips[clip][2]) / (table.clips[clip][4] * tall)
    : 1;
/**
 * The people of one figure. max: how many at most. Each has 12 numbers:
 * place (x, y, z against `origin`, so that they do not tremble far out) and direction | row, second row, how much of the second, height | three colours, free
 */
export class Crowd {
  constructor(max, levels = 3) {
    this.max = max;
    this.n = 0;
    this.origin = [0, 0, 0];
    this.all = new Float32Array(max * 12);
    this.levels = Array.from({ length: levels }, () => ({
      data: new Float32Array(max * 12),
      n: 0,
    }));
  }
  /** person i: where in the world, which way (0 = +z, to the left is more), which rows, how much taller than the figure, and a number for the colours */
  set(i, x, y, z, turn, a, b = a, w = 0, tall = 1, colours = 0) {
    const d = this.all,
      o = i * 12;
    d[o] = x - this.origin[0];
    d[o + 1] = y - this.origin[1];
    d[o + 2] = z - this.origin[2];
    d[o + 3] = turn;
    d[o + 4] = a;
    d[o + 5] = b;
    d[o + 6] = w;
    d[o + 7] = tall;
    d[o + 8] = colours;
    if (i >= this.n) this.n = i + 1;
  }
  /**
   * who is drawn how fine: cam where it stands, planes (four numbers each, inside is positive; may be left out), steps: metres where the next coarser figure begins.
   * after the last step nobody is drawn. Fills levels[l].data, .n
   */
  sort(cam, planes, steps) {
    const d = this.all,
      [ox, oy, oz] = this.origin;
    for (const l of this.levels) l.n = 0;
    next: for (let i = 0; i < this.n; i++) {
      const o = i * 12;
      if (!(d[o + 7] > 0)) continue;
      const x = d[o] + ox, y = d[o + 1] + oy + 0.9 * d[o + 7], z = d[o + 2] + oz, far = Math.hypot(x - cam[0], y - cam[1], z - cam[2]); // prettier-ignore
      let l = 0;
      while (l < steps.length && far > steps[l]) l++;
      if (l >= this.levels.length || l >= steps.length) continue;
      if (planes)
        for (const p of planes)
          if (p[0] * x + p[1] * y + p[2] * z + p[3] < -1.3 * d[o + 7])
            continue next;
      const to = this.levels[l];
      to.data.set(d.subarray(o, o + 12), to.n++ * 12);
    }
    return this;
  }
}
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
  float all = ${SHARES > 3 ? "1." : "max(" + ["aS.x", "aS.y", "aS.z"].slice(0, SHARES).join(" + ") + ", .01)"};
  bones(iB.x, (1. - iB.z) / all, x, y, z);
  if (iB.z > 0.) bones(iB.y, iB.z / all, x, y, z);
  float c = cos(iA.w), s = sin(iA.w);
  mat3 T = mat3(c, 0., -s, 0., 1., 0., s, 0., c), B = mat3(x.xyz, y.xyz, z.xyz);
  return Folk(T * vec3(dot(x, vec4(p, 1.)), dot(y, vec4(p, 1.)), dot(z, vec4(p, 1.))) * iB.w + iA.xyz, normalize(T * (n * B)), T);
}
vec3 fromCamera(Folk f) { return f.p + uAway; }`;
