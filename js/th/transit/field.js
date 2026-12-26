// What an airport has lying on the ground: runways with their markings, taxiways with the yellow line, aprons of concrete, lamps, windsock.
//   pieces(field) -> [{ key, E, N, h, make() -> Shape }]     one near each part of it, so that only what is near is built
// Heights come from field.top; everything lies a hand above the ground, each kind a little higher than the one before (seed: which layer it
// is, by which skin.js keeps them apart from afar).
import { Shape } from './shape.js';
import { K } from './kinds.js';
import { lamp } from './planes.js';
const LONG = 500, // metres of runway to a piece
  UP = { apron: 0.06, taxi: 0.08, run: 0.1, line: 0.125 };
const WHITE = 0xe8e8e2,
  YELLOW = 0xd9a21a;
// Cuts a polygon [[x, y], ...] into triangles (by ears; aprons have a few dozen corners)
export function ears(P) {
  let area = 0;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) area += (P[j][0] - P[i][0]) * (P[j][1] + P[i][1]);
  const I = P.map((_, i) => i),
    out = [],
    side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  if (area < 0) I.reverse();
  let tries = 0;
  while (I.length > 3 && tries < I.length) {
    const n = I.length,
      k = tries % n,
      [a, b, c] = [I[(k + n - 1) % n], I[k], I[(k + 1) % n]],
      [p, q, r] = [P[a], P[b], P[c]];
    const ear =
      side(p, q, r) > 1e-9 &&
      !I.some((i) => i !== a && i !== b && i !== c && side(p, q, P[i]) >= 0 && side(q, r, P[i]) >= 0 && side(r, p, P[i]) >= 0);
    if (ear) {
      out.push([a, b, c]);
      I.splice(k, 1);
      tries = 0;
    } else tries++;
  }
  if (I.length === 3) out.push([...I]);
  return out;
}
// strokes of the numbers on a runway, in boxes 1 wide and 1.6 high
const DIGIT = {
  0: [[0, 0, 0.22, 1.6], [0.78, 0, 1, 1.6], [0.22, 0, 0.78, 0.2], [0.22, 1.4, 0.78, 1.6]],
  1: [[0.4, 0, 0.64, 1.6], [0.2, 1.2, 0.4, 1.4]],
  2: [[0, 0, 1, 0.2], [0, 0.2, 0.22, 0.8], [0, 0.7, 1, 0.9], [0.78, 0.9, 1, 1.6], [0, 1.4, 0.78, 1.6]],
  3: [[0, 0, 1, 0.2], [0.78, 0.2, 1, 1.6], [0.2, 0.7, 0.78, 0.9], [0, 1.4, 0.78, 1.6]],
  4: [[0.62, 0, 0.84, 1.6], [0, 0.5, 1, 0.7], [0, 0.7, 0.22, 1.6]],
  5: [[0, 0, 1, 0.2], [0.78, 0.2, 1, 0.9], [0, 0.7, 0.78, 0.9], [0, 0.9, 0.22, 1.6], [0.22, 1.4, 1, 1.6]],
  6: [[0, 0, 0.22, 1.6], [0.22, 0, 1, 0.2], [0.78, 0.2, 1, 0.9], [0.22, 0.7, 0.78, 0.9], [0.22, 1.4, 1, 1.6]],
  7: [[0.62, 0, 0.84, 1.4], [0, 1.4, 1, 1.6]],
  8: [[0, 0, 0.22, 1.6], [0.78, 0, 1, 1.6], [0.22, 0, 0.78, 0.2], [0.22, 0.7, 0.78, 0.9], [0.22, 1.4, 0.78, 1.6]],
  9: [[0.78, 0, 1, 1.6], [0, 0, 0.78, 0.2], [0, 0.7, 0.22, 1.6], [0.22, 0.7, 0.78, 0.9], [0.22, 1.4, 0.78, 1.6]],
  L: [[0, 0, 0.22, 1.6], [0.22, 0, 1, 0.2]],
  R: [[0, 0, 0.22, 1.6], [0.78, 0.9, 1, 1.6], [0.22, 0.7, 0.8, 0.9], [0.22, 1.4, 0.78, 1.6], [0.6, 0, 0.84, 0.7]],
  C: [[0, 0, 0.22, 1.6], [0.22, 0, 1, 0.2], [0.22, 1.4, 1, 1.6]],
}; // prettier-ignore
export function pieces(f) {
  const out = [];
  // a piece round E0, N0; p(E, N, up) -> a corner of it
  const piece = (key, E0, N0, make) => {
    const h = f.top(E0, N0),
      p = (E, N, up) => [E - E0, f.top(E, N) + up - h, -(N - N0)];
    out.push({ key: `${f.id} ${key}`, E: E0, N: N0, h, make: () => { const S = new Shape(); make(S, p); return S; } }); // prettier-ignore
  };
  f.runs.forEach((r, no) => {
    const at = (s, l) => [r.a[0] + r.ux * s - r.uy * l, r.a[1] + r.uy * s + r.ux * l], // l: metres to the left
      n = Math.max(1, Math.round(r.len / LONG)),
      half = r.w / 2,
      name = (rev) => {
        const d = Math.round((((r.head + (rev ? 180 : 0)) % 360) + 360) / 10) % 36 || 36,
          near = f.runs.filter((q) => Math.abs(((q.head - r.head + 540) % 360) - 180) < 6);
        let side = '';
        if (near.length === 2) {
          const o = near.find((q) => q !== r),
            left = (o.a[0] - r.a[0]) * -r.uy + (o.a[1] - r.a[1]) * r.ux > 0;
          side = left !== rev ? 'R' : 'L';
        }
        return [String(d).padStart(2, '0'), side];
      };
    for (let i = 0; i < n; i++) {
      const s0 = i ? (i / n) * r.len : -60,
        s1 = i === n - 1 ? r.len + 60 : ((i + 1) / n) * r.len,
        [E0, N0] = at((s0 + s1) / 2, 0);
      piece(`run ${no} ${i}`, E0, N0, (S, p) => {
        // a rectangle along the runway from s, l to s', l', in strips so that it follows the slope
        const flat = (a, b, l0, l1, up, step = 60) => {
          const x0 = Math.max(a, s0),
            x1 = Math.min(b, s1),
            m = Math.ceil((x1 - x0) / step);
          for (let k = 0; k < m; k++) {
            const u = x0 + ((x1 - x0) * k) / m,
              v = x0 + ((x1 - x0) * (k + 1)) / m;
            // rubber is counted from whichever end is nearer
            const w = (s) => (u + v < r.len ? s : r.len - s);
            S.face([p(...at(u, l0), up), p(...at(v, l0), up), p(...at(v, l1), up), p(...at(u, l1), up)], [[w(u), l0], [w(v), l0], [w(v), l1], [w(u), l1]], [0, 1, 0]); // prettier-ignore
          }
        };
        S.ink(K.runway, 0x5b5b59, { more: 1, seed: 2 });
        flat(s0, s1, -half - 7.5, -half, UP.run - 0.02);
        flat(s0, s1, half, half + 7.5, UP.run - 0.02);
        S.ink(K.runway, 0x4d4d4c, { more: 1, light: 1, seed: 3 });
        flat(s0, s1, -half, half, UP.run);
        S.ink(K.runway, WHITE, { more: 3, seed: 4 });
        const line = (a, b, l0, l1) => flat(a, b, l0, l1, UP.line, 120);
        for (const s of [1, -1]) line(0, r.len, Math.min(s * (half - 1), s * (half - 1.9)), Math.max(s * (half - 1), s * (half - 1.9))); // prettier-ignore
        for (let s = 90; s < r.len - 90; s += 50) if (s + 30 > s0 && s < s1) line(s, s + 30, -0.45, 0.45);
        if (r.len < 1500) return;
        for (const rev of [false, true]) {
          const S0 = (s) => (rev ? r.len - s : s),
            box = (a, b, l0, l1) => {
              const [x, y] = [S0(a), S0(b)],
                [u, v] = rev ? [-l1, -l0] : [l0, l1];
              if (Math.max(x, y) > s0 && Math.min(x, y) < s1) line(Math.min(x, y), Math.max(x, y), u, v);
            };
          // piano keys, the number, the bars where to touch down
          const keys = Math.round(half / 3.75);
          for (let k = 0; k < keys; k++) for (const s of [1, -1]) box(6, 36, s > 0 ? 1.8 + k * 3.4 : -3.6 - k * 3.4, s > 0 ? 3.6 + k * 3.4 : -1.8 - k * 3.4); // prettier-ignore
          const [num, side] = name(rev),
            write = (word, from, wide) => {
              const w = wide * word.length + 1.6 * (word.length - 1);
              [...word].forEach((c, k) => {
                const left = w / 2 - k * (wide + 1.6);
                for (const [x0, y0, x1, y1] of DIGIT[c] || []) box(from + y0 * 5.6, from + y1 * 5.6, left - x1 * wide, left - x0 * wide); // prettier-ignore
              });
            };
          write(num, side ? 60 : 48, 3.4);
          if (side) write(side, 45, 3.4);
          for (const s of [1, -1]) {
            const L = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
            box(300, 350, ...L(9, 15));
            for (const [d, c] of [[150, 3], [450, 2], [600, 1]]) for (let q = 0; q < c; q++) box(d, d + 22.5, ...L(9 + q * 3, 10.8 + q * 3)); // prettier-ignore
          }
        }
      });
    }
  });
  // taxiways: a ribbon with a yellow line, cut where the map cuts them
  f.taxi.forEach((L, no) => {
    let len = 0;
    for (let i = 1; i < L.length; i++) len += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]);
    if (len < 4) return;
    const m = L[L.length >> 1];
    piece(`taxi ${no}`, m[0], m[1], (S, p) => {
      const small = f.runs[0].len < 1500,
        half = small ? 4 : f.who.includes('w') ? 12.5 : 9.5,
        // the corner between two legs
        N = L.map((q, i) => {
          const a = L[Math.max(0, i - 1)],
            b = L[Math.min(L.length - 1, i + 1)],
            d = [b[0] - a[0], b[1] - a[1]],
            l = Math.hypot(...d) || 1;
          return [-d[1] / l, d[0] / l];
        }),
        ribbon = (w, up) => {
          let s = 0;
          for (let i = 1; i < L.length; i++) {
            const [a, b, n, o] = [L[i - 1], L[i], N[i - 1], N[i]],
              d = Math.hypot(b[0] - a[0], b[1] - a[1]),
              k = Math.ceil(d / 60);
            for (let j = 0; j < k; j++) {
              const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
                nn = (t) => [n[0] + (o[0] - n[0]) * t, n[1] + (o[1] - n[1]) * t],
                [t0, t1] = [j / k, (j + 1) / k],
                [A, B, u, v] = [at(t0), at(t1), nn(t0), nn(t1)];
              S.face([p(A[0] - u[0] * w, A[1] - u[1] * w, up), p(B[0] - v[0] * w, B[1] - v[1] * w, up), p(B[0] + v[0] * w, B[1] + v[1] * w, up), p(A[0] + u[0] * w, A[1] + u[1] * w, up)], [[s + d * t0, -w], [s + d * t1, -w], [s + d * t1, w], [s + d * t0, w]], [0, 1, 0]); // prettier-ignore
            }
            s += d;
          }
          // round ends close the gaps where taxiways meet
          if (w > 1)
            for (const [q, o] of [
              [L[0], N[0]],
              [L[L.length - 1], N[N.length - 1]],
            ]) {
              const a0 = Math.atan2(o[1], o[0]),
                C = Array.from({ length: 10 }, (_, i) => [q[0] + Math.cos(a0 + (i / 10) * 6.2832) * w, q[1] + Math.sin(a0 + (i / 10) * 6.2832) * w]); // prettier-ignore
              S.face(C.map(([e, m]) => p(e, m, up - 0.004)), C.map(([e, m]) => [e - q[0], m - q[1]]), [0, 1, 0]); // prettier-ignore
            }
        };
      S.ink(K.runway, 0x595957, { more: 1, seed: 1 });
      ribbon(half, UP.taxi);
      S.ink(K.runway, YELLOW, { more: 3, seed: 5 });
      ribbon(0.11, UP.line + 0.004);
    });
  });
  f.apron.forEach((P, no) => {
    const e = P.reduce((t, q) => t + q[0], 0) / P.length,
      n = P.reduce((t, q) => t + q[1], 0) / P.length;
    piece(`apron ${no}`, e, n, (S, p) => {
      S.ink(K.runway, 0xa19d92, { more: 2, seed: 0 });
      for (const t of ears(P)) S.face(t.map((i) => p(P[i][0], P[i][1], UP.apron)), t.map((i) => [P[i][0] - e, P[i][1] - n]), [0, 1, 0]); // prettier-ignore
    });
  });
  // the lines that lead to the stands
  if (f.stands.length)
    piece('stands', f.stands[0].at[0], f.stands[0].at[1], (S, p) => {
      S.ink(K.runway, YELLOW, { more: 3, seed: 5 });
      const line = (a, b, w) => {
        const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
          u = [(-(b[1] - a[1]) / d) * w, ((b[0] - a[0]) / d) * w];
        S.face([p(a[0] - u[0], a[1] - u[1], UP.line), p(b[0] - u[0], b[1] - u[1], UP.line), p(b[0] + u[0], b[1] + u[1], UP.line), p(a[0] + u[0], a[1] + u[1], UP.line)], [[0, 0], [d, 0], [d, 1], [0, 1]], [0, 1, 0]); // prettier-ignore
      };
      for (const s of f.stands) {
        const [a, b] = [s.in[s.in.length - 2] || s.at, s.at],
          d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
          u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d],
          nose = [b[0] + u[0] * 13, b[1] + u[1] * 13];
        line(a, nose, 0.09);
        line([nose[0] - u[1] * 2.4, nose[1] + u[0] * 2.4], [nose[0] + u[1] * 2.4, nose[1] - u[0] * 2.4], 0.12);
      }
    });
  // all lamps in one piece: edges white, thresholds green and red, taxiways blue, the way in to the threshold, and four beside it that show the slope
  piece('lamps', f.land.a[0], f.land.a[1], (S, p) => {
    f.runs.forEach((r) => {
      const at = (s, l) => p(r.a[0] + r.ux * s - r.uy * l, r.a[1] + r.uy * s + r.ux * l, 0.4),
        half = r.w / 2 + 1.5,
        put = (s, l, c, size = 0.3, when = 5, phase = 0, up = 0) => {
          const q = at(s, l);
          lamp(S, q[0], q[1] + up, q[2], c, size, when, phase);
        };
      if (r.len < 1500) return;
      for (let s = 0; s <= r.len; s += 60) for (const l of [half, -half]) put(s, l, s < r.len - 600 ? 0xfff1d6 : 0xffc060);
      for (let k = -5; k <= 5; k++) {
        put(-3, (k * half) / 5, r === f.land ? 0x30ff70 : 0xff2a1c, 0.3);
        put(r.len + 3, (k * half) / 5, 0xff2a1c, 0.3);
      }
      if (r !== f.land) return;
      for (let s = 60; s <= 720; s += 60) {
        put(-s, 0, 0xfff1d6, 0.35, 5, 0, 0.6);
        if (s === 300) for (let k = -4; k <= 4; k++) if (k) put(-s, k * 3, 0xfff1d6, 0.35, 5, 0, 0.6);
        put(-s, 0.4, 0xffffff, 0.5, 6, s / 720, 0.6);
      }
      for (let k = 0; k < 4; k++) put(320, half + 14 + k * 9, k < 2 ? 0xffffff : 0xff3020, 0.4, 3);
    });
    if (f.runs[0].len > 1500)
      for (const L of f.taxi) {
        let left = 30;
        for (let i = 1; i < L.length; i++) {
          const d = Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]),
            u = [(L[i][0] - L[i - 1][0]) / d, (L[i][1] - L[i - 1][1]) / d];
          for (; left < d; left += 70)
            for (const s of [13, -13]) {
              const q = p(L[i - 1][0] + u[0] * left - u[1] * s, L[i - 1][1] + u[1] * left + u[0] * s, 0.35);
              lamp(S, ...q, 0x3058ff, 0.22, 5);
            }
          left -= d;
        }
      }
  });
  return out;
}
