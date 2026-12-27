// The cape where it meets the sea. The height model has thirty metres between its points and ends in a straight wall, so a skin of rock is laid
// over it: along the line of the shore, up over the edge and into the grass. Below it a line of foam; and far out in the west, for whoever
// waits long enough, the green flash.
import { M } from '../kit/mats.js';
import { fielding } from '../karst-field.js';
import { draw } from '../karst.js';
import { rough } from './things.js';
const { min, max, hypot, floor, round, abs } = Math;
const mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; // prettier-ignore

/** the line where the land leaves the sea: [[x, z], ...] every so many metres, the sea on its left; [] where there is none (a level lawn) */
export const EVERY = 2; // metres
export function shore(y, sea, [x0, z0, x1, z1], every = EVERY) {
  const s = 5, n = round((x1 - x0) / s), m = round((z1 - z0) / s), H = new Float32Array((n + 1) * (m + 1)), next = new Map(); // prettier-ignore
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) H[j * (n + 1) + i] = y(x0 + i * s, z0 + j * s) - sea;
  // marching squares: each piece of the line from one edge of a square to another, the land on its right
  const at = (i, j) => H[j * (n + 1) + i], key = (p) => round(p[0] * 50) + ',' + round(p[1] * 50); // prettier-ignore
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], h = c.map((p) => at(...p)), ins = [], outs = []; // prettier-ignore
      for (let k = 0; k < 4; k++) {
        const a = h[k], b = h[(k + 1) % 4]; // prettier-ignore
        if (a > 0 === b > 0) continue;
        const t = a / (a - b), p = c[k], q = c[(k + 1) % 4], e = [x0 + mix(p[0], q[0], t) * s, z0 + mix(p[1], q[1], t) * s]; // prettier-ignore
        (a > 0 ? ins : outs).push(e);
      }
      for (let k = 0; k < min(ins.length, outs.length); k++) next.set(key(ins[k]), [ins[k], outs[k]]);
    }
  // the longest chain of pieces
  const heads = new Set(next.keys());
  for (const [, [, b]] of next) heads.delete(key(b));
  let best = [];
  for (const h of heads) {
    const line = [];
    for (let k = h, q; (q = next.get(k)) && line.length < 4000; k = key(q[1]))
      line.push(line.length ? q[1] : (line.push(q[0]), q[1]));
    if (line.length > best.length) best = line;
  }
  for (let r = 0; r < 3; r++) best = best.map((p, i) => (i && i < best.length - 1 ? [0, 1].map((k) => best[i - 1][k] / 4 + p[k] / 2 + best[i + 1][k] / 4) : p)); // prettier-ignore
  const out = [];
  let left = 0;
  for (let i = 1; i < best.length; i++) {
    const [a, b] = [best[i - 1], best[i]], l = hypot(b[0] - a[0], b[1] - a[1]); // prettier-ignore
    for (; left < l; left += every) out.push([mix(a[0], b[0], left / l), mix(a[1], b[1], left / l)]);
    left -= l;
  }
  return out;
}
/** Rock over a stretch of that line, from share a to share b of it, and the foam before it */
export function cliff(g, y, sea, line, a, b) {
  const L = line.slice(floor(a * line.length), floor(b * line.length) + 1), n = L.length - 1; // prettier-ignore
  if (n < 4) return;
  // the way inland, smoothed so that the skin does not fold in the bays
  const w = 9, In = L.map((_, i) => { const p = L[max(0, i - w)], q = L[min(n, i + w)], l = hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; }); // prettier-ignore
  const sign = y(L[n >> 1][0] + In[n >> 1][0] * 9, L[n >> 1][1] + In[n >> 1][1] * 9) > sea ? 1 : -1, REACH = 15, cache = new Map(); // prettier-ignore
  // the slope of the land inland of a point of the line, by its length
  const side = (i) => {
    if (cache.has(i)) return cache.get(i);
    const [x, z] = L[i], [u, v] = [In[i][0] * sign, In[i][1] * sign], P = [[-3.5, -3.2, 0]]; // prettier-ignore
    for (let d = -1; d <= REACH; d += 1) {
      const h = max(-3, y(x + u * d, z + v * d) - sea), q = P[P.length - 1]; // prettier-ignore
      P.push([d, h, q[2] + hypot(d - q[0], h - q[1])]);
    }
    const o = { P, u, v, top: P[P.length - 1][1] };
    cache.set(i, o);
    return o;
  };
  const skin = (U, V) => {
    const i = round(U * n), { P, u, v, top } = side(i), [x, z] = L[i], want = V * P[P.length - 1][2]; // prettier-ignore
    let k = 1;
    while (k < P.length - 1 && P[k][2] < want) k++;
    const p = P[k - 1], q = P[k], t = max(0, min(1, (want - p[2]) / (q[2] - p[2] || 1))), d = mix(p[0], q[0], t), h = mix(p[1], q[1], t); // prettier-ignore
    const s = (a * line.length + i) * EVERY, steep = ss(1.5, 7, top), edge = 1 - ss(0.62, 1, V); // prettier-ignore
    // buttresses and gullies, beds of rock that lean a little, blocks broken out of them
    const lean = h + s * 0.09 + 5 * rough(s * 0.02, 3), bed = lean / 3.1, f = bed - floor(bed), hard = rough(floor(bed) * 3.7, s * 0.045); // prettier-ignore
    const ridge = (q) => 1 - abs(2 * q - 1), big = ridge(rough(s * 0.045, 11 + h * 0.02)), block = rough(s * 0.23 + floor(bed) * 5.1, floor(bed) * 1.9), fine = rough(s * 0.7, h * 0.8); // prettier-ignore
    const crack = ridge(rough(s * 0.13 + h * 0.03, 40)) ** 7; // clefts from top to bottom
    let push =
      mix(0.8, 1, steep) *
      (0.6 +
        5 * big ** 1.6 +
        2.6 * hard * ss(0, 0.3, f) * ss(1, 0.86, f) +
        2.2 * (block > 0.5 ? 1 : 0.25) * ss(0.02, 0.2, f) +
        0.9 * fine -
        3.4 * crack);
    push *= edge * mix(1, 0.72, ss(0, 1, h / max(4, top)));
    const sink = 0.9 * ss(0.8, 1, V), up = edge * 1.1 * (fine - 0.35) + edge * ss(0.45, 0.62, V) * 0.9 * block; // prettier-ignore
    return [x + u * (d - push), sea + h + up - sink, z + v * (d - push)];
  };
  const seed = floor(a * 97) / 97;
  g.ink('rock', 0x84705a, { q: 0, age: 0.16, seed }).sheet(skin, n * [0.24, 1, 0.62][g.level], [10, 26, 16][g.level], { E: false, ao: (_, v) => 0.45 + 0.55 * ss(0, 0.4, v) }); // prettier-ignore
  // the skin ends three metres down: a foot under it, to where no low water and no diver sees in beneath
  g.ink('rock', 0x6a5c4c, { q: 0, age: 0.3, seed }).sheet(
    (U, V) => { const [x, h, z] = skin(U, 0), { u, v } = side(round(U * n)); return [x - u * 1.2 * (1 - V), mix(sea - 9, h, V), z - v * 1.2 * (1 - V)]; }, // prettier-ignore
    n * [0.24, 1, 0.62][g.level],
    1,
    { E: false },
  );
  // foam: a ribbon round the foot; see SKIN
  if (g.level)
    g.solid(false)
      .ink('plain', 0xf4f8f8, { q: 1, seed })
      .sheet(
        (U, V) => {
          const i = round(U * n),
            { u, v } = side(i),
            [x, z] = L[i],
            r = skin(U, 0.06);
          const o = 6.5 * V - 1.4;
          return [r[0] - u * o, sea + 0.14, r[2] - v * o];
        },
        n * 0.4,
        2,
        { U: (U, V) => [U * n * EVERY, V], E: false },
      ) // prettier-ignore
      .solid(true);
}
/** Outcrops of real rock along that line where it looks west, between them small coves: bodies for karst-field.js, their zero the sea */
export function outcrops(line, seed = 1) {
  const out = [];
  // a: half its length along the shore, b: half its breadth, h: how high; k: its number
  const block = ([X, Z], t, a, b, h, k, r, q) => ({
    plan: Array.from({ length: 11 }, (_, j) => {
      const w = (j / 11) * 2 * Math.PI, m = 0.78 + 0.5 * rough(k * 9.1 + j * 1.7, 4), u = a * m * Math.cos(w), v = b * m * Math.sin(w); // prettier-ignore
      return [X + t[0] * u - t[1] * v, Z + t[1] * u + t[0] * v];
    }),
    h,
    // it breaks along its beds, which all dip the same way, and along two sets of joints across them
    planes: [
      [[-0.34, 0.92, 0.2], 0, 0.78 + 0.14 * q],
      [[-0.86, 0.22, 0.46], 0.62 + 0.2 * r, 0.5],
      [[0.42, 0.16, 0.89], 0.6 + 0.3 * q, 0.5],
      [[-0.42, 0.2, -0.89], 0.85 - 0.25 * q, 0.5],
    ].map(([n, d, y]) => {
      // d: where the cut lies, as a share of how far the rock reaches that way
      const e = d * hypot(a * (n[0] * t[0] + n[2] * t[1]), b * (n[2] * t[0] - n[0] * t[1]));
      return { at: [X + n[0] * e, h * y, Z + n[2] * e], n, r: 99 };
    }),
    foot: -4,
    seed: 300 + k,
    lean: 0.16,
    notch: 0.7,
    tide: 0.9,
    rough: 1.5,
    hollow: 0.1,
    ledges: 1.5,
    crags: 0,
    drip: 0,
    shoulder: 0.8,
  });
  for (let i = 12, k = seed; i < line.length - 12; k++) {
    const r = rough(k * 5.7, 21), q = rough(k * 3.3, 8), big = 0.55 + 0.75 * r, a = 9.5 * big, b = 5.6 * (0.6 + 0.6 * q), h = 4 + 7.5 * r * (0.5 + 0.7 * q); // prettier-ignore
    const p = line[i - 4], o = line[i + 4], l = hypot(o[0] - p[0], o[1] - p[1]) || 1, t = [(o[0] - p[0]) / l, (o[1] - p[1]) / l]; // prettier-ignore
    if (line[i][0] < -128 && line[i][1] < 330) {
      out.push(block(line[i], t, a, b, h, k, r, q));
      // a smaller one that came down beside it, a little out in the water
      const d = a * (1.02 + 0.3 * q),
        c = 0.34 + 0.2 * q;
      out.push(
        block(
          [line[i][0] + t[0] * d - 2.4 * r, line[i][1] + t[1] * d],
          t,
          a * c,
          b * (c + 0.2),
          h * (0.3 + 0.24 * r),
          k + 50,
          q,
          r,
        ),
      );
    }
    i += round((a * 2 + 2 + 26 * rough(k * 2.9, 17) ** 2) / EVERY);
  }
  return out;
}
/** ... drawn, the sea at the height `sea` */
export function* standing(g, sea, bodies) {
  const c = [2.4, 0.8, 0.6][g.level], a = (x) => floor(x / c) * c; // prettier-ignore
  for (const body of bodies) {
    const F = yield* fielding(body), box = [a(F.box[0]), F.box[1], a(F.box[2]), a(F.box[3]) + c, F.box[4], a(F.box[5]) + c]; // prettier-ignore
    g.at(0, sea, 0, 0, 1, (g) => draw(g, F, box, c, { unit: c, colour: 0x84705a, green: 0, age: 0.3 }));
    yield;
  }
}
/** Where stones have fallen from it: [x, y, z, size, seed], for boulder() */
export function fallen(y, sea, line) {
  const out = [];
  for (let i = 4; i < line.length - 4; i++) {
    const r = rough(i * 7.3, 5), q = rough(i * 3.1, 9); // prettier-ignore
    if (r < 0.52) continue;
    const a = line[i - 3], b = line[i + 3], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], s = y(line[i][0] + u[0] * 8, line[i][1] + u[1] * 8) > sea ? 1 : -1, d = 3 + 9 * q; // prettier-ignore
    out.push([line[i][0] - u[0] * s * d, sea - 1.1, line[i][1] - u[1] * s * d, 0.7 + 2.6 * q * q * r, i]);
  }
  return out;
}
/** What the shader does for them (kit: P.skin). q = 1 on plain ink: foam; q = 1 and p = 1: the flash */
export const SKIN = {
  glsl: `#define PLAIN ${M.plain}\n#define LAWN ${M.lawn}`,
  main: `
  if (id == LAWN) {
    // the field from afar; from forty metres on it gives way to the blades of the land itself, and beside the trail it is trodden away
    if (vX.y * 6. < .95 + (n1.g - .5) * 1.6 || smoothstep(26., 62., dist + (n1.r - .5) * 24.) < g0 * .98 + .01) discard;
    // grass holds on ledges, not on walls; it ends in tufts
    float tuft = (n1.g - .5) * .42 + (n2.b - .5) * .34 + (n3.g - .5) * .2;
    if (up < .60 + tuft || vL.y < -42. + tuft * 9.) discard;
    float dry = n1.b * .6 + n2.g * .4;
    alb *= mix(vec3(.72, .84, .62), vec3(1.16, 1.06, .92), smoothstep(.34, .64, dry));
  }
  if (id == PLAIN && vX.y > .9) {
    if (vX.x > .9) {
      // the green flash: for some seconds the last sliver of the sun, and only in clear air
      vec3 d = normalize(vP - uCam);
      float k = smoothstep(-.0074, -.0060, uSun.y) * smoothstep(-.0034, -.0048, uSun.y) * (1. - uWet);
      vec2 e = vec2(dot(d.xz, normalize(vec2(-uSun.z, uSun.x))) / .0052, (d.y - .0002) / .0021);
      float a = k * max(1. - smoothstep(.55, 1., length(e)), .16 * exp(-dot(e, e) * .16));
      if (k < .01 || d.y < -.0004 || a < .02) discard;
      gl_FragColor = vec4(mix(vec3(.10, 1., .34), vec3(.55, 1., .30), smoothstep(.8, .1, length(e))) * 9. * a, 1.);
      if (g0 > a * 1.6) discard;
      return;
    }
    // foam: each wave runs up to the rock, breaks, and slides back in a lace that thins out
    float s = vW.x, far = vW.y, beat = uTime * .42 + n1.r * 5., run = .5 + .5 * sin(beat), back = .5 + .5 * cos(beat);
    float lace = ns(vec2(s * .11, far * .9 - run * .35) + seed).g * .55 + ns(vL.xz * .31 + run * .06).b * .45;
    // the sea does not break alike everywhere: strong on the corners, asleep in between
    float rough = smoothstep(.34, .66, ns(vec2(s * .013, .37) + seed).r * .7 + n1.g * .3);
    float reach = mix(.02, .30, rough) + .45 * run * n2.r * 1.6 * (.35 + .65 * rough), w = smoothstep(reach + .22, reach - .25, far) * (.62 + .5 * back);
    float foam = smoothstep(.62 - .42 * w, .70 - .30 * w, lace) * smoothstep(1., .7, far) * (.35 + .65 * rough);
    if (foam <= g0 * .9 + .06) discard;
    alb = mix(vec3(.46, .60, .61), vec3(.78, .83, .84), foam); ro = .7; ao = 1.;
  }`,
};
