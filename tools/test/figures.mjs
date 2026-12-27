// The people out of files (js/play/hero/figures.js) on the player's movements, with nothing drawn: node tools/test/figures.mjs [--say]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as H from '../../js/th/humans/index.js';
import { FIGURES, body } from '../../js/play/hero/figures.js';
import { BONE, SIDES } from '../../js/play/hero/rig.js';
import { fin, snorkel } from '../../js/play/hero/snorkel.js';
import { divide } from '../../js/play/hero/mend.js';
import { swimwear } from '../../js/play/hero/swim.js';
import { Frame } from '../../js/play/hero/pose.js';
import { Mover } from '../../js/play/hero/motion.js';
import { len, sub } from '../../js/play/hero/maths.js';
import { pack, unpack, whole } from '../../js/play/hero/wardrobe.js';

const open = (name) => {
    const b = fs.readFileSync(new URL(`../../js/th/humans/files/${name}.bin`, import.meta.url));
    return H.read(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  },
  flat = () => ({ y: 0, nx: 0, ny: 1, nz: 0 }),
  say = process.argv.includes('--say');

for (const [name, F] of Object.entries(FIGURES)) {
  const h = open(F.file),
    moves = open(F.moves),
    A = body(h, moves, F),
    { K } = A.whole,
    out = new Float32Array(117 * 12),
    note = {};
  // ---- the diving mask: cut to this face, its pane before the nose and not a box, the tube past the crown ----
  {
    const at = A.bind[BONE.head],
      t = performance.now(),
      s = snorkel(A, at),
      took = performance.now() - t,
      eye = A.whole.eyes[1] - at[1];
    assert.ok(s.pos.every(Number.isFinite) && s.nrm.every(Number.isFinite), name + ': the mask has holes');
    let nose = -1, crown = -1, pane = -1, high = -1; // prettier-ignore
    for (let i = 0; i < A.pos.length; i += 3) {
      const [x, y, z] = [0, 1, 2].map((e) => A.pos[i + e] - at[e]);
      if (Math.abs(x) < 0.006 && Math.abs(y - eye + 0.03) < 0.03) nose = Math.max(nose, z);
      if (Math.abs(x) < 0.2) crown = Math.max(crown, y);
    }
    for (let i = 0; i < s.pos.length; i += 3) {
      if (Math.abs(s.pos[i + 1] - eye) < 0.02) pane = Math.max(pane, s.pos[i + 2]);
      high = Math.max(high, s.pos[i + 1]);
    }
    assert.ok(pane > nose && pane < nose + 0.012, `${name}: the pane is ${((pane - nose) * 1000).toFixed(1)} mm before the nose`);
    assert.ok(high > crown + 0.05, name + ': the tube ends under the crown');
    if (say) console.log(name, 'mask', s.index.length / 3, 'triangles in', took.toFixed(0), 'ms');
  }
  // ---- swimming clothes: drawn in and never out by much, and what is no skin of a foot stays under the shirt or the shorts ----
  {
    const s = swimwear(A, () => [0, 0, 1]);
    // corners in one place stay together whatever each of them is marked as: hair, skin or cloth
    {
      const kinds = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], // prettier-ignore
        q = swimwear(A, (u, v) => kinds[(Math.floor(u * 97) + Math.floor(v * 89) * 2 + 300) % 3]),
        from = A.bind[BONE.neck][1] + 0.022,
        seen = new Map();
      let most = 0;
      for (let i = 0; i < A.pos.length / 3; i++) {
        const p = [...A.pos.subarray(i * 3, i * 3 + 3)];
        if (p[1] < from || Math.abs(p[0]) > 0.2) continue;
        const key = p.map((v) => Math.round(v * 5000)).join(),
          to = [...q.pos.subarray(i * 3, i * 3 + 3)];
        if (!seen.has(key)) seen.set(key, to);
        else most = Math.max(most, Math.hypot(...to.map((v, e) => v - seen.get(key)[e])));
      }
      assert.ok(most < 0.002, `${name}: hair and skin part by ${(most * 1000).toFixed(1)} mm in swimming clothes`);
    }
    assert.ok(s.index.length / 3 < 40000, `${name}: ${s.index.length / 3} triangles in swimming clothes`);
    assert.ok(s.pos.every(Number.isFinite) && s.normal.every(Number.isFinite), name + ': the swimming clothes have holes');
    assert.ok(s.hem < s.waist - 0.12, name + ': shorts that are none');
    let far = 0;
    // what is hair and skin is not known here, so only from the ankles to the waist, of the corners there were before
    for (let c = 0; c < A.pos.length / 3; c++)
      if (A.pos[c * 3 + 1] < s.waist && A.pos[c * 3 + 1] > 0.16)
        far = Math.max(far, Math.hypot(...[0, 1, 2].map((e) => s.pos[c * 3 + e] - A.pos[c * 3 + e])));
    // divided triangles leave no cracks: an edge that lay between two of them still does
    const loose = (pos, index) => {
        const E = new Map(),
          of = (i) => [0, 1, 2].map((e) => Math.round(pos[i * 3 + e] * 5000)).join();
        for (let t = 0; t < index.length; t += 3)
          for (let e = 0; e < 3; e++) {
            const [a, b] = [of(index[t + e]), of(index[t + ((e + 1) % 3)])];
            if (a !== b) E.set(a < b ? a + b : b + a, (E.get(a < b ? a + b : b + a) ?? 0) + 1);
          }
        return [...E.values()].filter((n) => n === 1).length;
      },
      before = A.whole.barefoot ?? A.index,
      parts = divide(A, before, (P, i, j, l) => (l > 0.034 ? 0.5 : 0));
    if (say) console.log(name, 'open edges', loose(A.pos, before), '->', loose(parts.pos, parts.index));
    assert.ok(loose(parts.pos, parts.index) <= loose(A.pos, before) * 3 + 6, name + ': cracks between divided triangles');
    assert.ok(s.index.length < before.length * 1.6, `${name}: ${s.index.length / 3} triangles to swim in`);
    assert.ok(far < 0.2, `${name}: a corner has gone ${far.toFixed(2)} m`);
    for (const q of SIDES) assert.ok(fin(A, q).pos.every(Number.isFinite), name + ': a fin with holes');
    if (say)
      console.log(
        name,
        'swimming clothes, farthest',
        far.toFixed(3),
        'waist',
        s.waist.toFixed(2),
        'hem',
        s.hem.toFixed(2),
        'triangles',
        s.index.length / 3,
      );
  }
  // ---- one recorded moment, by the reader's own way and by ours: the corners have to be in the same place ----
  for (const clip of ['stand', 'walk', 'run']) {
    const P = H.sample(h, moves, clip, 0.31, H.pose(h)),
      { M } = H.matrices(h, P),
      fr = new Frame(K.rest),
      turns = h.bones.map((_, b) => [...P.q.subarray(b * 4, b * 4 + 4)]);
    fr.bend(K.pose(turns, [...P.t.subarray(0, 3)]));
    const m = K.take(fr);
    let worst = 0;
    for (let i = 0; i < h.corners; i += 7) {
      const p = [0, 1, 2].map((e) => A.pos[i * 3 + e] * K.k);
      for (let r = 0; r < 3; r++) {
        let a = 0, b = 0; // prettier-ignore
        for (let e = 0; e < 4; e++) {
          const w = A.shares[i * 4 + e] / 255,
            j = h.get('bones')[i * 4 + e] * 12 + r * 4;
          a += w * (M[j] * p[0] + M[j + 1] * p[1] + M[j + 2] * p[2] + M[j + 3]);
          b += w * (m[j] * p[0] + m[j + 1] * p[1] + m[j + 2] * p[2] + m[j + 3]);
        }
        worst = Math.max(worst, Math.abs(a - b));
      }
    }
    note[clip] = +worst.toFixed(4);
    assert.ok(worst < 0.004, `${name}, ${clip}: ${worst.toFixed(3)} m off what was recorded`);
  }
  // ---- on foot: a sole that carries stays where it is, at the height of the floor ----
  for (const v of [0, 0.9, 1.5, 2, 2.5, 3, 4.5, 6]) {
    const m = new Mover(A.rest, A.body),
      fr = new Frame(A.rest),
      was = {},
      at = { x: 0, y: 0, z: 0, yaw: 0 };
    m.clips = A.whole.clips();
    let slip = 0, low = 9, high = -9, held = 0; // prettier-ignore
    for (let i = 0; i < 300; i++) {
      at.z -= v / 60;
      m.step(1 / 60, at, { vz: -v, still: true, look: null }, flat);
      fr.bend(m.pose);
      A.whole.take(fr, out);
      if (i < 60) continue;
      let deep = 9;
      for (const c of A.whole.soles ?? (A.whole.soles = soles(A))) deep = Math.min(deep, corner(A, out, c)[1] * K.k);
      low = Math.min(low, deep);
      high = Math.max(high, deep);
      for (const s of SIDES) {
        const o = m.record[s],
          p = [at.x, at.z + 0],
          j = BONE['toe' + s] * 12,
          b = A.bind[BONE['toe' + s]],
          q = [0, 1, 2].map(
            (r) => (out[j + r * 4] * b[0] + out[j + r * 4 + 1] * b[1] + out[j + r * 4 + 2] * b[2] + out[j + r * 4 + 3]) * K.k,
          ),
          now = [p[0] - q[0], 0, p[1] - q[2]];
        if (was[s]?.on && o.on && was[s].sole === 'ball' && o.sole === 'ball')
          ((slip = Math.max(slip, len(sub(now, was[s].now)))), held++);
        was[s] = { on: o.on, sole: o.sole, now };
      }
    }
    note[v + ' m/s'] = [slip, low, high].map((q) => +q.toFixed(3));
    assert.ok(held > (v > 5 ? 5 : 15), `${name} at ${v} m/s: no foot carries (${held})`);
    assert.ok(slip < Math.max(0.008, v * 0.003), `${name} at ${v} m/s: a foot slips ${slip.toFixed(3)} m`);
    assert.ok(low > -0.03, `${name} at ${v} m/s: a sole is ${low.toFixed(3)} m in the floor`);
  }
  const p = unpack(pack({ figure: name }));
  assert.equal(p.figure, name);
  assert.deepEqual(p, whole({ figure: name }));
  if (say) console.log(name, K.k.toFixed(3), JSON.stringify(note));
}
/** corners under 3 cm, a few of them */
function soles(A) {
  const l = [];
  for (let i = 0; i < A.pos.length / 3; i++) if (A.pos[i * 3 + 1] < 0.02) l.push(i);
  return l.filter((_, i) => i % 5 === 0);
}
function corner(A, m, i) {
  const o = [0, 0, 0];
  for (let e = 0; e < 4; e++) {
    const w = A.shares[i * 4 + e] / 255,
      j = A.bones[i * 4 + e] * 12;
    for (let r = 0; r < 3; r++) o[r] += w * (m[j + r * 4] * A.pos[i * 3] + m[j + r * 4 + 1] * A.pos[i * 3 + 1] + m[j + r * 4 + 2] * A.pos[i * 3 + 2] + m[j + r * 4 + 3]); // prettier-ignore
  }
  return o;
}
assert.equal(whole({ figure: 'nobody' }).figure, undefined);
console.log('figures ok');
