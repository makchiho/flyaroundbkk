// Every elevated station of Bangkok's city trains: node pipeline/country/transit_halls.mjs [--list]   -> js/th/transit/data/halls.json
// From the stations of rail.json and what the city's own tiles (data/t*.png) have at each: the tracks with their height, and the outlines that
// stand for the station there. A station without a raised track beside it lies under the ground; one on a plot modelled by hand is left out.
//   { line, th, en, code?, E, N, a (direction of the track, radians from east to north), up (metres from the street to the rails), l, w (half the length and
//     width of the hall), t: [offsets of the tracks to the left], out: [[E, N, half length, half width, angle] ...] of the outlines to fold away }
import { readFile, writeFile } from 'node:fs/promises';
const root = new URL('../../', import.meta.url);
globalThis.fetch = async (u) => new Response(await readFile(new URL(String(u))));
const { table } = await import(root + 'js/data.js'),
  { Course } = await import(root + 'js/th/transit/course.js'),
  { cleared } = await import(root + 'js/lm/clear.js'),
  { inStation } = await import(root + 'js/rail/line.js'),
  { over } = await import(root + 'js/aside.js');
const SIZE = { bts: [75, 11.4], mrt: [84, 11.6], arl: [106, 10.4], mono: [52, 13.6] }, // half the length and width of a hall, if the map does not say
  OF = { 'blue Bang Wa': 'ring' }, // where the outline is not a box
  NOT = ['blue Tha Phra'], // two stations across each other
  RUN = 1.9, // metres along for each metre down a stair, landings included
  floorOf = (up) => Math.min(up - 6, 13); // of the concourse above the street; js/th/transit/halls.js has the same
const DATA = new URL('js/th/transit/data/', root),
  S = 1250,
  GX = -25500,
  GY = -30000,
  tiles = new Map(),
  tile = (i, j) => {
    const k = i + '_' + j;
    if (!tiles.has(k)) tiles.set(k, table(new URL('data/t' + k + '.png', root).href).then((T) => sort(T, i, j), () => null)); // prettier-ignore
    return tiles.get(k);
  };
function sort(T, tx, ty) {
  const rails = [],
    decks = [],
    streets = [],
    boxes = [],
    rings = [];
  let b = 0,
    r = 0,
    v = 0,
    h = 0,
    p = 0,
    ring = 0,
    q = 0;
  for (let k = 0; k < 16; k++) {
    const [n0, n1, n2, np, , nr] = T.c[k],
      x0 = GX + (tx * 4 + (k % 4)) * S,
      y0 = GY + (ty * 4 + (k >> 2)) * S;
    for (const e = b + n0 + n1 + n2; b < e; b++)
      boxes.push({ x: x0 + (T.bx[b] / 65535) * S, y: y0 + (T.by[b] / 65535) * S, l: T.bl[b] / 100, w: T.bw[b] / 100, a: (T.ba[b] / 65535) * Math.PI, h: T.bh[b] / 20, k: T.bk[b] }); // prettier-ignore
    for (let i = 0; i < nr; i++, r++) {
      const n = T.rn[r],
        up = T.rf[r] & 4,
        P = [];
      for (let j = 0; j < n; j++, v++) P.push([x0 + S / 2 + T.rx[v] / 10, y0 + S / 2 + T.ry[v] / 10, up ? T.rh[h++] / 4 : 0]);
      if (T.rc[r] < 6 && T.rw[r] > 24 && !(T.rf[r] & 32))
        for (let j = 1; j < n; j++) streets.push([...P[j - 1], ...P[j], T.rw[r] / 20]);
      if (up && T.rc[r] < 7 && T.rw[r] > 24) decks.push({ w: T.rw[r] / 20, P });
      if (up && T.rc[r] >= 7) rails.push({ c: T.rc[r], w: T.rw[r] / 10, P });
    }
    for (const e = p + np; p < e; p++)
      for (let i = 0; i < T.pr[p]; i++) {
        const n = T.pn[ring++],
          P = [];
        for (let j = 0; j < n; j++, q++) P.push([x0 + S / 2 + T.px[q] / 20, y0 + S / 2 + T.py[q] / 20]);
        if (!i) rings.push({ P, h: T.ph[p] / 20, k: T.pk?.[p] });
      }
  }
  return { rails, decks, streets, boxes, rings };
}
const { lines } = JSON.parse(await readFile(new URL('rail.json', DATA))),
  out = [],
  left = [];
for (const l of lines) {
  if (['srt', 'local'].includes(l.kind)) continue;
  const file = await readFile(new URL(`rail-${l.id}.bin`, DATA)),
    c = Course.fromFile(l.at, l.n, file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength)),
    Q = [0, 0, 0, 0, 0];
  for (const [s, , th, en] of l.stations) {
    if (NOT.includes(l.id + ' ' + en) || (l.id === 'airlink' && out.some((q) => q.line === l.id && q.en === en))) continue;
    c.at(s, Q);
    const [E, N, ux, uy] = Q,
      T = (await Promise.all([[0, 0], [150, 0], [-150, 0], [0, 150], [0, -150]].map(([a, b]) => tile(Math.floor((E + a - GX) / 5000), Math.floor((N + b - GY) / 5000))))).filter((t, i, A) => t && A.indexOf(t) === i); // prettier-ignore
    const across = (x) => {
        // the tracks x metres on along the line: [offset to the left, height]
        c.at(s + x, Q);
        const [e, n, vx, vy] = Q,
          t = [];
        for (const { rails } of T)
          for (const L of rails) {
            if (L.c < 8) continue;
            for (let i = 1; i < L.P.length; i++) {
              const [a, b] = [L.P[i - 1], L.P[i]],
                f = (p) => (p[0] - e) * vx + (p[1] - n) * vy,
                [fa, fb] = [f(a), f(b)];
              if (fa > 0 === fb > 0) continue;
              const m = fa / (fa - fb),
                off = -(a[0] + (b[0] - a[0]) * m - e) * vy + (a[1] + (b[1] - a[1]) * m - n) * vx,
                turn = ((b[0] - a[0]) * vx + (b[1] - a[1]) * vy) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1),
                h = a[2] + (b[2] - a[2]) * m;
              if (Math.abs(off) < (l.kind === 'mono' ? 3 : l.kind === 'arl' ? 5 : 16) && Math.abs(turn) > 0.9 && h > 8)
                t.push([off, h]);
            }
          }
        return t;
      },
      mid = (A) => A.sort((a, b) => a - b)[A.length >> 1],
      near = [],
      flat = (q) => [(q[0] - E) * ux + (q[1] - N) * uy, -(q[0] - E) * uy + (q[1] - N) * ux];
    for (const { boxes, rings } of T) {
      for (const B of boxes) {
        const [x, y] = flat([B.x, B.y]),
          a = Math.atan2(Math.sin(2 * (B.a - Math.atan2(uy, ux))), Math.cos(2 * (B.a - Math.atan2(uy, ux)))) / 2;
        if (Math.hypot(x, y) < 260 && B.l > 0) near.push({ x, y, a, l: B.l, w: B.w, h: B.h, k: B.k, E: B.x, N: B.y });
      }
      for (const R of rings) {
        const P = R.P.map(flat),
          m = [0, 1].map((k) => P.reduce((n, p) => n + p[k], 0) / P.length);
        if (Math.hypot(...m) < 300)
          near.push({
            x: m[0],
            y: m[1],
            P,
            h: R.h,
            k: R.k,
            E: R.P.reduce((n, p) => n + p[0], 0) / R.P.length,
            N: R.P.reduce((n, p) => n + p[1], 0) / R.P.length,
          });
      }
    }
    // what the map has for the station: long, narrow, along the line and over it
    const is = (B) => B.l ? Math.abs(B.a) < 0.2 && Math.abs(B.x) < 60 && Math.abs(B.y) < 17 && ((over(B.k, B.l, B.w) && B.h > 5) || (B.k === 6 && B.l > 45 && B.w < 22)) : OF[l.id + ' ' + en] === 'ring' && B.k === 6 && Math.hypot(B.x, B.y) < 45; // prettier-ignore
    const mine = near.filter(is),
      all = [-60, -40, -20, 0, 20, 40, 60].map(across),
      // where the map has lost the track for a while: as high as at the station before
      // where the map lets the end of a line down to the street, as high as at the station before
      ramp = s > l.len - 200 && Math.max(...all.flat().map((q) => q[1])) - mid(all.flat().map((q) => q[1])) > 2,
      up =
        (ramp ? undefined : mid(all.flat().map((q) => q[1]))) ??
        (l.tunnel.some(([a, b]) => s > a && s < b) || (s > l.len - 60 && !ramp) ? undefined : out[out.length - 1]?.up),
      hand = cleared(E, N) || inStation(E, N);
    if (up === undefined || hand) {
      left.push([l.id, en, hand ? 'made by hand' : mine.length ? 'no track above ground, but an outline' : 'under the ground']);
      continue;
    }
    // tracks: those that most of the cuts have
    const seen = all.flat().filter((q) => Math.abs(q[1] - up) < 3).map((q) => q[0]).sort((a, b) => a - b), // prettier-ignore
      t = [];
    for (let i = 0; i < seen.length;) {
      let j = i;
      while (j < seen.length && seen[j] - seen[i] < 3) j++;
      if (j - i >= 3) t.push(mid(seen.slice(i, j)));
      i = j;
    }
    if (l.kind === 'mono') t.splice(0, 9, 0);
    if (!t.length) t.push(-2.2, 2.2);
    if (t.length === 1 && l.kind !== 'mono') t.splice(0, 9, t[0] > 0 ? t[0] - 4.4 : t[0], t[0] > 0 ? t[0] : t[0] + 4.4);
    const wide = Math.max(...t) - Math.min(...t),
      [L0, W0] = SIZE[l.kind],
      B = mine.find((q) => q.l),
      long = B ? Math.min(Math.max(B.l, L0 - 12), L0 + 4) : L0,
      w = Math.max(W0, wide / 2 + (wide > 9 ? 3.4 : 7.4)),
      to = (x) => Math.max(long + 2, Math.min(l.len - long - 2, s + x)) - s, // all of it on the line
      first = B ? Math.max(-30, Math.min(30, B.x)) : 0,
      // and not round a corner
      off = (x) => {
        c.at(s + x, Q);
        const [e, n, vx, vy] = Q;
        return Math.max(...[-long, long].map((d) => (c.at(s + x + d, Q), Math.abs(-(Q[0] - e) * vy + (Q[1] - n) * vx))));
      },
      shift = [0, 15, -15, 30, -30, 45, -45, 60, -60, 80, -80].map((d) => to(first + d)).find((x) => off(x) < 1.6) ?? to(first),
      z0 = (Math.max(...t) + Math.min(...t)) / 2;
    c.at(s + shift, Q);
    const [e0, n0, vx, vy] = Q,
      a = Math.atan2(vy, vx),
      bend = [];
    for (let x = -120; x <= 120; x += 20) {
      c.at(s + shift + x, Q);
      bend.push(+(-(Q[0] - e0) * vy + (Q[1] - n0) * vx).toFixed(2));
    }
    const o = {
      line: l.id, kind: l.kind, th, en,
      E: +(e0 - vy * z0).toFixed(1), N: +(n0 + vx * z0).toFixed(1), a: +a.toFixed(4), up: +up.toFixed(2),
      l: +long.toFixed(1), w: +w.toFixed(1), t: t.map((q) => +(q - z0).toFixed(1)),
    }; // prettier-ignore
    if (Math.max(...bend.map(Math.abs)) > 0.25) o.bend = bend;
    // stairs down at the four corners: where the lower part of a flight finds pavement, [side (1 left), end (1 forward), from the hall's wall, where along it begins]
    const S = T.flatMap((q) => q.streets).filter(
        (q) => Math.hypot((q[0] + q[3]) / 2 - e0, (q[1] + q[4]) / 2 - n0) < 260 + Math.hypot(q[0] - q[3], q[1] - q[4]) / 2,
      ),
      homes = near.filter((q) => !mine.includes(q)),
      inside = (x, y, B) => {
        if (B.l) {
          const dx = x - B.x, dy = y - B.y, ca = Math.cos(B.a), sa = Math.sin(B.a); // prettier-ignore
          return Math.abs(dx * ca + dy * sa) < B.l + 0.6 && Math.abs(-dx * sa + dy * ca) < B.w + 0.6;
        }
        let r = false;
        for (let i = 0, j = B.P.length - 1; i < B.P.length; j = i++)
          if (
            B.P[i][1] > y !== B.P[j][1] > y &&
            x < ((B.P[j][0] - B.P[i][0]) * (y - B.P[i][1])) / (B.P[j][1] - B.P[i][1]) + B.P[i][0]
          )
            r = !r;
        return r;
      },
      curve = (x) => {
        const i = Math.max(0, Math.min(11, Math.floor((x + 120) / 20))), f = (x + 120) / 20 - i; // prettier-ignore
        return bend[i] + (bend[i + 1] - bend[i]) * f;
      },
      road = (x, y) =>
        S.some(([ax, ay, , bx, by, half]) => {
          const e = e0 + x * vx - y * vy, n = n0 + x * vy + y * vx, dx = bx - ax, dy = by - ay, f = Math.max(0, Math.min(1, ((e - ax) * dx + (n - ay) * dy) / (dx * dx + dy * dy || 1))); // prettier-ignore
          return Math.hypot(ax + dx * f - e, ay + dy * f - n) < half + 0.5;
        }),
      floor = floorOf(o.up),
      run = floor * RUN + 3.2;
    o.st = [];
    for (const side of [1, -1])
      for (const end of [1, -1]) {
        let best = null;
        for (let out = 1.4; out < 17 && !best; out += 0.6)
          for (const from of [0.52, 0.4, 0.62, 0.28, 0.16, 0.72])
            for (const dir of [end, -end]) {
              if (best) continue;
              const x0 = end * from * long,
                y = (x) => curve(x + shift * 0) + z0 + side * (w + out + 1.1);
              let ok = Math.abs(x0 + dir * run) < 150;
              for (let d = -1; d <= run + 1.5 && ok; d += 1.5) {
                const x = x0 + dir * d,
                  h = floor - Math.max(0, d - 1) / RUN;
                for (const k of [-1.3, 0, 1.3]) {
                  if (h < 5.4 && road(x, y(x) + k)) ok = false;
                  if (homes.some((B) => Math.abs(B.x - (x + shift)) < 90 && inside(x + shift, y(x) + k, B) && B.h > h - 2))
                    ok = false;
                }
              }
              if (ok) best = [side, end, +out.toFixed(1), +x0.toFixed(1), dir];
            }
        if (best) o.st.push(best);
      }
    // lifts: a shaft of two metres on the pavement in line with a stair, beyond its landing or beyond its foot: [side, x, from the hall's wall]
    o.lf = [];
    const lc = l.kind === 'mono' ? o.l - 0.6 : o.l * 0.76 + 1.6; // half the length of the concourse
    for (const [side, , out, x0, dir] of o.st) {
      if (o.lf.some((q) => q[0] === side)) continue;
      for (const d of [-3.2, -5, -8, -12, -16, -22]) {
        const x = x0 + dir * d,
          y = curve(x) + z0 + side * (w + out + 1.1);
        if (Math.abs(x) > lc - 1.5 || o.st.some((q) => q[0] === side && (x - q[3]) * q[4] > -2.4 && (x - q[3]) * q[4] < run + 2))
          continue;
        if ([-1.3, 0, 1.3].some((a) => [-1.3, 0, 1.3].some((b) => road(x + a, y + b) || homes.some((B) => inside(x + shift + a, y + b, B))))) continue; // prettier-ignore
        o.lf.push([side, +x.toFixed(1), out]);
        break;
      }
    }
    // what crosses above it: the roof keeps below that
    let over_ = 99;
    for (const q of T)
      for (const L of [...q.rails, ...q.decks])
        for (let i = 1; i < L.P.length; i++)
          for (let m = 0; m <= 1; m += 0.1) {
            const e = L.P[i - 1][0] + (L.P[i][0] - L.P[i - 1][0]) * m - o.E,
              n_ = L.P[i - 1][1] + (L.P[i][1] - L.P[i - 1][1]) * m - o.N,
              h = L.P[i - 1][2] + (L.P[i][2] - L.P[i - 1][2]) * m,
              x = e * vx + n_ * vy,
              y = -e * vy + n_ * vx;
            if (h > o.up + 3 && Math.abs(x) < o.l + 6 && Math.abs(y) < o.w + 5) over_ = Math.min(over_, h);
          }
    if (over_ < 60) o.top = +(over_ - 2.2).toFixed(1); // the lower edge of a bridge
    // houses that reach into the hall
    o.bad = homes.filter((B) => B.h > floor - 1 && [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9].some((x) => [-1, -0.5, 0, 0.5, 1].some((y) => inside(x * long + shift, curve(x * long) + z0 + y * w, B)))).map((B) => [+B.E.toFixed(1), +B.N.toFixed(1), +B.h.toFixed(0)]); // prettier-ignore
    // the station once more, drawn as a common house: its middle lies in the hall, or it is low and reaches far in from the side
    const deep = (B) => w - (B.l ? Math.abs(B.y - z0) - Math.abs(B.l * Math.sin(B.a)) - Math.abs(B.w * Math.cos(B.a)) : Math.min(...B.P.map((q) => Math.abs(q[1] - z0)))),
      again = homes.filter((B) => o.bad.some((q) => q[0] === +B.E.toFixed(1) && q[1] === +B.N.toFixed(1)) && ((Math.abs(B.y - z0) < w * 0.9 && Math.abs(B.x) < long) || (B.l > 55 && Math.abs(B.y - z0) < w + 4 && Math.abs(B.a) < 0.2) || (deep(B) > 4 && B.h < 26))); // prettier-ignore
    o.bad = o.bad.filter((q) => !again.some((B) => q[0] === +B.E.toFixed(1) && q[1] === +B.N.toFixed(1)));
    o.out = [...mine, ...again].map((B) => [+B.E.toFixed(1), +B.N.toFixed(1)]);
    o.miss = (hand ? 'hand ' : '') + all.map((q) => q.length).join('');
    out.push(o);
  }
}
if (process.argv.includes('--list')) {
  for (const o of out) console.log(o.line.padEnd(9), o.en.padEnd(26), 'up', o.up, 'l', o.l, 'w', o.w, 't', o.t.join(' '), 'lifts', o.lf.length, 'st', o.st.length, o.st.map((q) => q[2]).join(' '), 'out', o.out.length, 'bad', o.bad.map((q) => q[2]).join(' '), 'top', o.top ?? '-', 'bend', o.bend ? Math.max(...o.bend.slice(2, 11).map(Math.abs)).toFixed(1) : 0, o.miss); // prettier-ignore
  for (const q of left) console.log('left out:', q.join(' | '));
}
for (const o of out) delete o.miss;
await writeFile(new URL('halls.json', DATA), '[\n' + out.map((o) => JSON.stringify(o)).join(',\n') + '\n]\n');
console.log(out.length, 'stations');
