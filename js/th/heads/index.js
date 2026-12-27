// Heads of real human shape, out of files (made by tools/people, see README.md beside this). No three.js here: plain arrays, for a worker, Node or a page.
// const net = await base(url), man = await head('man', url); const f = figure(net, man); set(f, { smile: .3, blink: 1 });
const TYPES = { i2: Int16Array, u2: Uint16Array, u1: Uint8Array, i1: Int8Array, f4: Float32Array, u4: Uint32Array };
export const HERE = new URL('./files/', import.meta.url).href;
/** the parts of a file by name, and what its first lines say */
export function read(buffer) {
  const n = new DataView(buffer).getUint32(4, true),
    head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 8, n))),
    get = (name) => {
      const a = head.at[name];
      return a && new TYPES[a[2]](buffer, 8 + n + a[0], a[1]);
    };
  return { ...head, get, has: (name) => name in head.at };
}
const kept = new Map();
export const file = (name, from = HERE) => {
  const url = from + name + '.bin';
  if (!kept.has(url))
    kept.set(
      url,
      fetch(url).then(async (r) => {
        if (!r.ok) throw new Error(url + ' ' + r.status);
        return read(await r.arrayBuffer());
      }),
    );
  return kept.get(url);
};
export const KIND = { skin: 0, eye: 1, tooth: 2 };
const BALL = 20; // rings and spokes of an eyeball
/** one eyeball, front half and a little more: [points, normals, uv (unused), index]; the clear part bulges */
function ball([x, y, z, r], side) {
  const P = [],
    N = [],
    I = [],
    S = 24,
    clear = 0.43; // half the angle of the clear part, radians
  for (let i = 0; i <= BALL; i++) {
    const a = Math.pow(i / BALL, 1.15) * 1.75,
      k = Math.max(0, 1 - (a / clear) ** 2),
      R = r * (1 + 0.055 * k * (2 - k));
    for (let j = 0; j < S; j++) {
      const b = (j / S) * 2 * Math.PI,
        d = [Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)];
      P.push(x * side + d[0] * R, y + d[1] * R, z + d[2] * R);
      N.push(...d);
      if (i < BALL) {
        const p = i * S + j,
          q = i * S + ((j + 1) % S);
        if (i) I.push(p, q + S, q);
        I.push(p, p + S, q + S);
      }
    }
  }
  return { P, N, I };
}
/**
 * one person's own copy: { position, normal (xyz, openness), uv, kind (what it is, side, ...), hold (chest, neck, head), index, cards: {...} }.
 * Places are metres in the resting figure of 1.72 m.
 */
export function figure(net, h) {
  const n = net.corners,
    B = [ball(h.ball, 1), ball(h.ball, -1)],
    teeth = ['upper', 'lower'].filter((k) => h.has(k + '.p')),
    total = n + B.reduce((t, b) => t + b.P.length / 3, 0) + teeth.reduce((t, k) => t + h.get(k + '.p').length / 3, 0),
    f = {
      net,
      h,
      position: new Float32Array(total * 3),
      normal: new Float32Array(total * 4),
      uv: new Float32Array(total * 2),
      kind: new Float32Array(total * 2),
      hold: new Uint8Array(total * 3),
      index: null,
      face: {},
      from: {},
    },
    unit = net.unit,
    E = net.eye,
    p = h.get('p'),
    m = h.get('n'),
    ao = h.get('ao'),
    uv = net.get('uv'),
    I = Array.from(net.get('index'));
  f.hold.set(net.get('hold'));
  for (let i = 0; i < n; i++) {
    for (let e = 0; e < 3; e++) {
      f.position[i * 3 + e] = p[i * 3 + e] * unit + E[e];
      f.normal[i * 4 + e] = m[i * 3 + e] / 127;
    }
    f.normal[i * 4 + 3] = ao[i] / 255;
    f.uv[i * 2] = uv[i * 2] / 65535;
    f.uv[i * 2 + 1] = uv[i * 2 + 1] / 65535;
  }
  let v = n;
  const part = (P, N, J, kind, side) => {
    const c = P.length / 3;
    for (let i = 0; i < c; i++) {
      for (let e = 0; e < 3; e++) {
        f.position[(v + i) * 3 + e] = P[i * 3 + e];
        f.normal[(v + i) * 4 + e] = N[i * 3 + e];
      }
      f.normal[(v + i) * 4 + 3] = 1;
      f.kind[(v + i) * 2] = kind;
      f.kind[(v + i) * 2 + 1] = side;
      f.hold[(v + i) * 3 + 2] = 255;
    }
    for (const q of J) I.push(q + v);
    v += c;
    return v - c;
  };
  f.from.eyeL = part(B[0].P, B[0].N, B[0].I, KIND.eye, 1);
  f.from.eyeR = part(B[1].P, B[1].N, B[1].I, KIND.eye, -1);
  for (const k of teeth)
    f.from[k] = part(
      Float32Array.from(h.get(k + '.p'), (q, i) => q * unit + E[i % 3]),
      Float32Array.from(h.get(k + '.n'), (q) => q / 127),
      h.get(k + '.index'),
      KIND.tooth,
      k === 'upper' ? 1 : -1,
    );
  f.index = Uint16Array.from(I);
  f.cards = {};
  for (const k of ['brows', 'lashes'])
    if (h.has(k + '.p'))
      f.cards[k] = {
        position: Float32Array.from(h.get(k + '.p'), (q, i) => q * unit + E[i % 3]),
        uv: Float32Array.from(h.get(k + '.uv'), (q) => q / 65535),
        index: h.get(k + '.index'),
      };
  f.rest = { position: f.position.slice(), normal: f.normal.slice() };
  for (const c of Object.values(f.cards)) c.rest = c.position.slice();
  return f;
}
const TWO = { blink: ['blinkL', 'blinkR'], stare: ['wideL', 'wideR'] };
/** the face: { blink, blinkL, blinkR, stare, open, round, wide, smile, brow, worry, frown, squint, press } 0..1 each. Says whether anything changed */
export function set(f, how) {
  const w = {};
  for (const [k, x] of Object.entries(how)) for (const q of TWO[k] ?? [k]) if (q in f.net.shapes) w[q] = Math.max(w[q] ?? 0, x);
  let same = true;
  for (const k in f.net.shapes) if (Math.abs((w[k] ?? 0) - (f.face[k] ?? 0)) > 0.002) same = false;
  if (same) return false;
  f.face = w;
  const { position: P, normal: N } = f,
    n = f.net.corners,
    u = f.net.unit;
  P.set(f.rest.position);
  N.set(f.rest.normal);
  for (const c of Object.values(f.cards)) c.position.set(c.rest);
  for (const [k, x] of Object.entries(w)) {
    if (Math.abs(x) < 0.002) continue;
    const i = f.net.get(k + '.i'),
      p = f.net.get(k + '.p'),
      m = f.net.get(k + '.n'),
      a = x * u,
      b = x / 63;
    for (let j = 0; j < i.length; j++) {
      const q = i[j] * 3,
        r = i[j] * 4;
      for (let e = 0; e < 3; e++) {
        P[q + e] += p[j * 3 + e] * a;
        N[r + e] += m[j * 3 + e] * b;
      }
    }
    for (const c in f.cards) {
      const d = f.h.get(c + '.' + k);
      if (d) for (let j = 0; j < d.length; j++) f.cards[c].position[j] += d[j] * a;
    }
    if (k === 'open' && f.from.lower) {
      const d = f.h.get('lower.open');
      for (let j = 0; j < d.length; j++) P[f.from.lower * 3 + j] += d[j] * a;
    }
  }
  void n;
  return true;
}
