// Four-legged animals from a list of measures: cattle, goats, deer, cats, squirrels. Metres, facing +x, the ground at 0. Points of the right
// half; every part of the skin gets a name that the coat can ask for.
import { ss, mix } from '../field.js';
import { smooth, hoof } from './buffalo.js';
const { hypot } = Math;
export function beast(S) {
  const { back, belly, wide, rump, chest, neck, head, muzzle, fore, hind, tail } = S,
    H = S.height,
    skull = S.skull, // [radius long, high, wide]
    tl = tail.length,
    lean = Math.atan2(muzzle[1] - head[1], muzzle[0] - head[0]),
    c = Math.cos(lean),
    s = Math.sin(lean),
    // a place in the head's own frame: along the face, up from it, sideways, all in lengths of the face
    face = hypot(muzzle[0] - head[0], muzzle[1] - head[1]),
    at = (u, v, w = 0) => [head[0] + (u * c - v * s) * face, head[1] + (u * s + v * c) * face, w * face],
    hipY = mix(belly, back, 0.72),
    ear = S.ear,
    bones = {
      hips: [null, rump + (chest - rump) * 0.14, back * 0.94, 0],
      loin: ['hips', mix(rump, chest, 0.4), back * 0.95, 0],
      chest: ['loin', mix(rump, chest, 0.66), back * 0.93, 0],
      neck1: ['chest', neck[0][0], S.frame ? mix(neck[0][1], mix(belly, back, 0.61), 0.55) : neck[0][1], 0],
      neck2: ['neck1', neck[1][0], neck[1][1], 0],
      head: ['neck2', ...at(-0.12, 0)],
      jaw: ['head', ...at(0.12, -0.22)],
      earR: ['head', ...at(ear.at[0], ear.at[1], ear.at[2])],
      ...Object.fromEntries(tail.slice(0, -1).map((p, i) => ['tail' + (i + 1), [i ? 'tail' + i : 'hips', p[0], p[1], 0]])),
      armR: ['chest', ...fore[0].slice(0, 3)],
      elbowR: ['armR', ...fore[1].slice(0, 3)],
      wristR: ['elbowR', ...fore[2].slice(0, 3)],
      handR: ['wristR', ...fore[3].slice(0, 3)],
      thighR: ['hips', ...hind[0].slice(0, 3)],
      kneeR: ['thighR', ...hind[1].slice(0, 3)],
      hockR: ['kneeR', ...hind[2].slice(0, 3)],
      footR: ['hockR', ...hind[3].slice(0, 3)],
    },
    mid = (back + belly) / 2,
    deep = (back - belly) / 2,
    long = chest - rump,
    eye = S.eye;
  return {
    size: S.size ?? long * 1.55,
    height: H,
    cell: S.cell ?? Math.min(deep, wide) * 0.105,
    close: [
      [
        at(-0.1, 0)[0],
        at(1.15, 0)[0] + 0.02 * H,
        at(1.1, -0.35)[1],
        at(0, 0.45)[1],
        0,
        skull[2] * 1.15,
        face * (S.fine ?? 0.055),
      ],
      ...[fore[3], hind[3]].map((p) => [
        p[0] - H * 0.04,
        p[0] + H * 0.1,
        0,
        p[1] * 1.6,
        p[2] - H * 0.06,
        p[2] + H * 0.06,
        H * (S.sole ?? 0.016),
      ]),
    ],
    melt: deep * (S.frame && S.frame < 1 ? 0.6 : 0.3),
    lods: S.lods ?? [4800, 1300, 340],
    trunk: [long * 0.48, wide],
    toes: S.toes ?? [H * 0.05, H * 0.05],
    level: 0.6,
    bones,
    detail: (x, y) =>
      hypot(x - at(0.4, 0)[0], y - at(0.4, 0)[1]) < face * 0.85 ? 8 : y < H * 0.09 ? 4 : y < belly * 0.8 ? 2 : 1,
    paint(x, y, z, q) {
      const dx = x - head[0],
        dy = y - head[1],
        part = ['', 'body', 'neck', 'head', 'muzzle', 'jaw', 'nose', 'tail', 'fore', 'hind', 'foot', 'hump'][q.tag],
        o = {
          x: (x - rump) / long,
          y: y / H,
          z: z / wide,
          n: q.n,
          u: (dx * c + dy * s) / face,
          v: (-dx * s + dy * c) / face,
          w: z / face,
        },
        t = S.paint(part, o) || {};
      t.flow ??= part === 'fore' || part === 'hind' || part === 'foot' ? [-0.15, -1, 0] : part === 'tail' ? (S.tailFlow ?? [-0.6, -0.8, 0]) : q.tag > 2 && q.tag < 7 ? [-c, -s + 0.2, 0.25] : part === 'neck' ? [-0.75, -0.6, 0] : [-1, -0.3, 0]; // prettier-ignore
      t.hair ??= 0.6;
      if (q.tag > 2 && q.tag < 7) {
        // whose eyes look forward has a narrow rim, measured in depth as well, or half the face would be black from the front
        const rim = eye.rim ?? 1.4,
          d = hypot(o.u - eye.at[0], (o.v - eye.at[1]) * 1.2, eye.rim ? (o.w - eye.at[2]) * 0.8 : 0) / (eye.r / face);
        if (d < rim && z > skull[2] * 0.25) return { ...t, skin: [0.022, 0.017, 0.014], own: ss(rim, rim - 0.3, d), hair: 0 };
      }
      return t;
    },
    shape(b) {
      const f = [0, 0, 1];
      if (S.frame) {
        // what shows of the skeleton: ribs, a belly that rises to the groin, withers, sacrum, the corners of the hips and the hollow before them
        const q = S.frame, // how lean, 0..1
          T = (t, v, w = 0) => [mix(rump, chest, t), mid + deep * v, wide * w],
          pau = S.paunch ?? 1;
        b.egg('chest', T(0.7, -0.03), [long * 0.29, deep * 0.98, wide * 0.94], [0, 0.07], { k: deep * 0.3, tag: 1 });
        b.egg('loin', T(0.46, -0.02 + 0.1 * q), [long * 0.27, deep * (0.88 - 0.06 * q), wide * pau], [0, -0.13], { k: deep * 0.35, tag: 1 }); // prettier-ignore
        b.egg('hips', T(0.17, 0.3), [long * 0.2, deep * 0.6, wide * 0.68], [0, 0.12], { k: deep * 0.35, tag: 1 });
        b.rod('chest', T(0.8, 0.74), T(0.52, 0.66), deep * 0.24, deep * 0.2, { k: deep * 0.35, tag: 1 });
        b.rod('loin', T(0.52, 0.66), T(0.24, 0.76), deep * 0.2, deep * 0.2, { k: deep * 0.3, tag: 1 });
        b.rod('hips', T(0.24, 0.76), T(0.02, 0.6), deep * 0.2, deep * 0.16, { k: deep * 0.3, tag: 1 });
        b.egg('chest', T(0.94, -0.1), [long * 0.075, deep * 0.58, wide * 0.52], [0, 0.25], { k: deep * 0.4, tag: 1 });
        b.egg('loin', T(0.3, 0.3, 1.02), [long * 0.08, deep * 0.36, wide * 0.4 * q ** 1.6], [0.1, 0.3], {
          k: deep * (q < 1 ? 0.36 : 0.24),
          cut: true,
        });
        b.egg('hips', T(0.24, 0.66, 0.66), [long * 0.045, deep * 0.15, wide * (q < 1 ? 0.12 : 0.17)], [0, 0.3], {
          k: deep * (q < 1 ? 0.24 : 0.14),
          tag: 1,
        });
        b.egg('hips', T(0.005, 0.42, 0.32), [long * 0.03, deep * 0.14, wide * 0.14], [0, 0], { k: deep * 0.18, tag: 1 });
        b.egg('chest', T(0.645, 0.28, 1.06), [long * 0.03, deep * 0.5, wide * 0.16 * q], [0, -0.25], {
          k: deep * 0.2,
          cut: true,
        });
      } else {
        b.egg('chest', [mix(rump, chest, 0.72), mid - deep * 0.02, 0], [long * 0.33, deep * 1.0, wide * 0.92], [0, 0.06], {
          k: deep * 0.4,
          tag: 1,
        });
        b.egg('loin', [mix(rump, chest, 0.42), mid + deep * (S.tuck ?? 0.08), 0], [long * 0.34, deep * (1 - (S.tuck ?? 0.08)), wide * (S.paunch ?? 1)], [0, 0], { k: deep * 0.5, tag: 1 }); // prettier-ignore
        b.egg('hips', [mix(rump, chest, 0.15), mid + deep * 0.24, 0], [long * 0.2, deep * 0.74, wide * 0.76], [0, 0.1], {
          k: deep * 0.5,
          tag: 1,
        });
        b.rod('chest', [mix(rump, chest, 0.82), back - deep * 0.22, 0], [mix(rump, chest, 0.5), back - deep * 0.25, 0], deep * 0.23, deep * 0.22, { k: deep * 0.5, tag: 1 }); // prettier-ignore
        b.rod('hips', [mix(rump, chest, 0.42), back - deep * 0.24, 0], [mix(rump, chest, 0.06), back - deep * 0.3, 0], deep * 0.22, deep * 0.2, { k: deep * 0.4, tag: 1 }); // prettier-ignore
        b.egg('chest', [mix(rump, chest, 0.93), mid + deep * 0.02, 0], [long * 0.09, deep * 0.72, wide * 0.55], [0, 0.2], {
          k: deep * 0.5,
          tag: 1,
        });
      }
      // neck
      const [n1, n2] = neck;
      b.rod(
        'neck1',
        S.frame ? [mix(rump, chest, 0.88), mid + deep * 0.22, 0] : [mix(rump, chest, 0.86), mix(mid, back, 0.45), 0],
        [n2[0], n2[1], 0],
        n1[2],
        n2[2],
        {
          k: deep * 0.5,
          flat: [f, S.neckFlat ?? 0.72],
          tag: 2,
        },
      );
      b.rod('neck2', [n2[0], n2[1], 0], at(-0.06, -0.02), n2[2], skull[1] * 0.86, { k: n2[2] * 0.7, flat: [f, 0.8], tag: 2 });
      // head
      b.egg('head', at(0.1, 0.05), skull, [0, lean + 0.12], { k: skull[1] * 0.6, tag: 3 });
      b.egg('head', at(0.2, -0.1, (skull[2] * 0.62) / face), [face * 0.24, face * 0.18, skull[2] * 0.4], [0, lean], {
        k: skull[1] * 0.4,
        tag: 3,
      }); // cheek
      const mz = S.muzzleR; // [radius at the eyes, at the nose]
      b.rod('head', at(0.3, 0), at(0.93, 0), mz[0], mz[1], { k: skull[1] * 0.55, flat: [f, S.muzzleFlat ?? 0.85], tag: 4 });
      if (S.bridge)
        b.rod('head', at(0.25, S.bridge), at(0.92, S.bridge * 0.55), mz[0] * 0.5, mz[1] * 0.55, { k: mz[0] * 0.6, tag: 4 });
      b.egg(
        'head',
        at(eye.at[0] - 0.02, eye.at[1] + 0.07, (skull[2] * 0.68) / face),
        [face * 0.12, face * 0.06, skull[2] * 0.32],
        [0.1, lean],
        { k: face * 0.06, tag: 3 },
      ); // brow
      b.egg('head', at(1, S.nose?.up ?? 0), S.nose?.r ?? [mz[1] * 0.75, mz[1] * 0.85, mz[1] * 1.05], [0, lean], {
        k: mz[1] * 0.5,
        tag: 6,
      });
      b.rod('jaw', at(0.14, -0.24), at(0.86, -(mz[1] / face) * 1.05), mz[0] * 0.62, mz[1] * 0.62, {
        k: mz[1] * 0.45,
        flat: [f, S.jawWide ?? 1.1],
        tag: 5,
      });
      b.rod('head', at(0.62, -(mz[1] / face) * 0.72, (mz[1] / face) * 1.05), at(1.02, -(mz[1] / face) * 0.62, (mz[1] / face) * 0.5), mz[1] * 0.07, mz[1] * 0.07, { cut: true, k: mz[1] * 0.16 }); // prettier-ignore
      b.egg(
        'head',
        // set: the ball's middle itself is given, and the opening lies before it along the gaze
        eye.set ? eye.set.map((q, i) => q + eye.gaze[i] * eye.r * eye.open) : at(...eye.at, eye.at[2] + (eye.r / face) * 0.55),
        (eye.set ? [0.78, 0.7, 0.8] : [1.25, 0.9, 0.75]).map((q) => q * eye.r * (eye.cut ?? 1)),
        [0.3, lean],
        {
          cut: true,
          k: eye.r * 0.9,
        },
      );
      if (S.nostril)
        b.egg('head', at(...S.nostril), [mz[1] * 0.3, mz[1] * 0.15, mz[1] * 0.17], [0.6, lean - 0.3], {
          cut: true,
          k: mz[1] * 0.15,
        });
      b.egg('head', at(...ear.at), [ear.root, ear.root * 0.85, ear.root * 0.85], [0, 0], { k: ear.root * 0.9, tag: 3 });
      S.shape?.(b, { at, face, skull });
      b.chain(tail.slice(0, -1).map((_, i) => 'tail' + (i + 1)), tail.map((p) => [p[0], p[1], 0, p[2]]), { k: tail[0][2] * 1.2, join: tail[1][2] * 0.6, tag: 7 }); // prettier-ignore
      // legs: [x, y, z, radius] at shoulder, elbow, wrist, fetlock; hip, knee, hock, fetlock
      const [A, E, W, D] = fore,
        [G, K_, Q, L] = hind,
        blade = [mix(A[0], mix(rump, chest, 0.72), 0.45), mix(A[1], back, 0.42), A[2] * 0.95];
      b.egg('armR', blade, [long * 0.095, deep * 0.62, wide * 0.27], [0, -0.35], { k: deep * 0.4, tag: 8 });
      if (S.frame) {
        // the ridge of the shoulder blade, the point of the shoulder, thigh and heel
        b.rod('armR', [mix(blade[0], rump, 0.05), blade[1] + deep * 0.42, blade[2] * 0.95], [A[0] + long * 0.035, A[1] + deep * 0.05, A[2] * 1.12], wide * 0.1, wide * 0.17, { k: deep * 0.16, tag: 8 }); // prettier-ignore
        b.egg('thighR', [mix(G[0], K_[0], 0.45), mix(G[1], K_[1], 0.45), mix(G[2], K_[2], 0.6)], [long * 0.095, deep * 0.5, wide * 0.32], [0, 0.42], { k: deep * 0.3, tag: 9 }); // prettier-ignore
        b.egg('kneeR', [Q[0] - Q[3] * 0.95, Q[1] + Q[3] * 0.95, Q[2]], [Q[3] * 0.6, Q[3] * 0.85, Q[3] * 0.55], [0, 0.5], { k: Q[3] * 0.5, tag: 9 }); // prettier-ignore
      }
      b.rod('armR', A, E, A[3], E[3] * 1.25, { k: A[3] * 0.9, flat: [f, 0.72], tag: 8 });
      const m1 = [0, 1, 2].map((k) => mix(E[k], W[k], 0.6));
      b.rod('elbowR', E, m1, E[3] * 1.2, W[3] * 1.05, { k: E[3] * 0.8, flat: [f, 0.85], tag: 8 });
      b.rod('elbowR', m1, W, W[3] * 1.05, W[3] * 1.12, { k: W[3], tag: 8 });
      b.rod('wristR', W, D, W[3], D[3], { k: W[3] * 0.7, flat: S.frame ? [f, 0.74] : undefined, tag: 8 });
      if (S.frame && !S.soft) {
        b.egg('wristR', [W[0] + W[3] * 0.12, W[1], W[2]], [W[3] * 1.16, W[3] * 1.5, W[3] * 1.14], [0, 0], {
          k: W[3] * 0.5,
          tag: 8,
        });
        b.egg('handR', [D[0] - D[3] * 0.1, D[1], D[2]], [D[3] * 1.35, D[3] * 1.2, D[3] * 1.2], [0, 0], { k: D[3] * 0.6, tag: 8 });
        b.egg('footR', [L[0] - L[3] * 0.1, L[1], L[2]], [L[3] * 1.35, L[3] * 1.2, L[3] * 1.2], [0, 0], { k: L[3] * 0.6, tag: 9 });
      }
      b.egg(
        'thighR',
        [mix(G[0], rump, 0.1), mix(G[1], K_[1], 0.28), G[2]],
        S.frame ? [long * 0.115, (G[1] - K_[1]) * 0.72, wide * 0.36] : [long * 0.135, (G[1] - K_[1]) * 0.78, wide * 0.42],
        [0, 0.45],
        { k: deep * 0.45, tag: 9 },
      );
      b.rod('thighR', G, K_, G[3], K_[3] * 1.2, { k: G[3] * 0.7, flat: [f, 0.68], tag: 9 });
      const m2 = [0, 1, 2].map((k) => mix(K_[k], Q[k], 0.62));
      b.rod('kneeR', K_, m2, K_[3] * 1.12, Q[3] * 1.15, { k: K_[3] * 0.7, flat: [f, 0.75], tag: 9 });
      b.rod('kneeR', m2, Q, Q[3] * 1.12, Q[3] * 1.08, { k: Q[3], tag: 9 });
      b.rod('kneeR', [m2[0] - Q[3], m2[1] + Q[3], Q[2]], [Q[0] - Q[3] * 1.1, Q[1] + Q[3] * 0.9, Q[2]], Q[3] * 0.6, Q[3] * 0.62, {
        k: Q[3] * 1.1,
        tag: 9,
      }); // heel tendon
      b.rod('hockR', Q, L, Q[3], L[3], { k: Q[3] * 0.7, flat: S.frame ? [f, 0.74] : undefined, tag: 9 });
      if (S.hoof) {
        hoof(b, 'handR', D[0], D[2], S.hoof);
        hoof(b, 'footR', L[0], L[2], S.hoof * 0.95);
      } else {
        S.paw(b, 'handR', D[0], D[2]);
        S.paw(b, 'footR', L[0], L[2]);
      }
    },
    extras(F) {
      F.pair(() => {
        const o = at(eye.at[0], eye.at[1]),
          B = F.B;
        let z = skull[2] * 1.6;
        while (z > 0 && B.f(o[0], o[1], z) > 0) z -= skull[2] * 0.02;
        F.eye('head', eye.set ?? [o[0], o[1], z - eye.r * (eye.deep ?? 0.35)], eye.r, eye.gaze ?? [0.4, 0.03, 0.9], eye.colour);
        const e = ear.leaf;
        F.ear('earR', e.map(([u, v, w, r]) => [...at(u, v, w), r]), ear.face, { over: ear.over, inside: ear.inside ?? [0.3, 0.19, 0.15], cup: ear.cup ?? 0.5 }); // prettier-ignore
        if (S.horn) {
          F.tied('head').ink(S.horn.colour, 2);
          for (const L of S.horn.lines) F.tube(smooth(L.map(([u, v, w, r]) => [...at(u, v, w), r]), [4, 2, 1][F.fine]), [9, 6, 4][F.fine], { sq: S.horn.flat ?? 0.8, up: [1, 0, 0.01] }); // prettier-ignore
        }
        S.extras?.(F, { at, face });
      });
    },
    ...S.also,
  };
}
