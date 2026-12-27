// node tools/express.mjs [see] : writes js/next/express.js, what stands along the expressways of Bangkok (js/traffic/express.js): where the exits lead
// (from the network of the open map, th/net/main.png), the kilometres and the gates at the ways up. Run it again when th/net or data/t*.png changes.
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { net } from '../js/land/netfiles.js';
const root = new URL('../', import.meta.url),
  old = globalThis.fetch;
globalThis.fetch = (u, o) => (String(u).startsWith('file:') ? readFile(new URL(u)).then((b) => new Response(b)) : old(u, o));
const G = await net(new URL('th/net/main.png', root).href),
  tiles = new Set((await readdir(new URL('data/', root))).map((f) => /^t(\d+_\d+)\.png$/.exec(f)?.[1]).filter(Boolean)),
  inside = (E, N) => tiles.has(Math.floor((E + 25500) / 5000) + '_' + Math.floor((N + 30000) / 5000)),
  out = new Map(),
  into = new Map(),
  put = (m, k, e) => (m.has(k) ? m.get(k).push(e) : m.set(k, [e])),
  link = (e) => (G.flags[e] & 1) > 0,
  main = (e) => G.cls[e] === 0 && !link(e) && (G.flags[e] & 2) > 0,
  name = (e) => G.names[G.name[e]];
for (let e = 0; e < G.edges; e++) {
  put(out, G.from[e], e);
  put(into, G.to[e], e);
  if (!(G.flags[e] & 2)) (put(out, G.to[e], ~e), put(into, G.from[e], ~e)); // ~e: the other way
}
const id = (e) => (e < 0 ? ~e : e),
  end = (e) => (e < 0 ? G.from[~e] : G.to[e]);
// the line of an edge in metres
const line = (e) => {
  const P = [[G.x[G.from[e]], G.y[G.from[e]]]];
  for (let i = G.first[e]; i < G.first[e + 1]; i++) P.push([G.px[i], G.py[i]]);
  P.push([G.x[G.to[e]], G.y[G.to[e]]]);
  return P.map(([x, y]) => [x / 10, y / 10]);
};
// d metres before the end of edge e, back along the same road: [east, north, heading], or null where it begins later
function back(e, d) {
  for (let n = 0; n < 60; n++) {
    const P = line(e);
    for (let i = P.length - 1; i; i--) {
      const [ax, ay] = P[i - 1],
        [bx, by] = P[i],
        l = Math.hypot(bx - ax, by - ay);
      if (l < 0.01) continue;
      if (d <= l) return [bx - ((bx - ax) * d) / l, by - ((by - ay) * d) / l, Math.atan2(by - ay, bx - ax)];
      d -= l;
    }
    e = (into.get(G.from[e]) || []).find((q) => q >= 0 && main(q));
    if (e === undefined) return null;
  }
  return null;
}
const heading = (e) => {
  const P = line(e);
  let k = 1;
  while (k < P.length - 1 && Math.hypot(P[k][0] - P[0][0], P[k][1] - P[0][1]) < 40) k++;
  return Math.atan2(P[k][1] - P[0][1], P[k][0] - P[0][0]);
};
const MINOR = /service|frontage|\bsoi\b|ซอย|บริการ|คู่ขนาน|พรรษา/i;
const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// as it is written over the lanes
const words = ([en, th], fast) => ({
  th: (th || en).replace(/^ถนน/, '').replace(/ ?\(.*\)$/, ''),
  en: en
    .replace(/ (Road|Rd)$/, ' Rd.')
    .replace(/ Expressway$/, ' Exp.')
    .replace(/^(Motorway M\d+).*/, '$1'),
  fast,
});
// where one gets to by a link: the first street with a name and the first other expressway
function leads(e, from) {
  const seen = new Set([e]),
    Q = [[e, 0]];
  let road = null,
    fast = null;
  while (Q.length && !(road && fast)) {
    Q.sort((a, b) => a[1] - b[1]);
    const [q, d] = Q.shift(),
      i = id(q);
    if (!link(i)) {
      const n = name(i);
      if (G.cls[i] === 0) (n[0] || n[1]) && n[0] !== from[0] && (fast ??= [n, d]);
      else if (G.cls[i] < 4.5 && n[0] && n[1] && !MINOR.test(n.join(' '))) road ??= [n, d];
      if (G.cls[i] === 0 || !MINOR.test(n.join(' ')) || d > 2500) continue; // on through a service road to one that people know
    }
    if (d < 4500)
      for (const r of out.get(end(q)) || [])
        if (!seen.has(r) && id(r) !== i) {
          seen.add(r);
          Q.push([r, d + G.long[id(r)]]);
        }
  }
  const all = [];
  // a street far behind a junction of expressways is not what the exit is for
  if (fast && !(road && road[1] < fast[1] * 0.6)) all.push({ ...words(fast[0], 1), d: fast[1] });
  if (road && !(fast && road[1] > fast[1] * 1.5)) all.push({ ...words(road[0], 0), d: road[1] });
  return all;
}
// ---- the exits, along each road from one to the next ----
const exits = new Map(); // node -> { edge that comes there, to: [...], side }
for (let e = 0; e < G.edges; e++) {
  if (!main(e) || !inside(G.x[G.to[e]] / 10, G.y[G.to[e]] / 10)) continue;
  const on = out.get(G.to[e]) || [],
    go = on.find((q) => q >= 0 && main(q)),
    off = on.filter((q) => q >= 0 && link(q));
  if (go === undefined || !off.length) continue;
  const to = off.flatMap((q) => leads(q, name(e))).filter((t, i, l) => l.findIndex((o) => o.th === t.th) === i);
  if (to.length)
    exits.set(G.to[e], { e, go, to: to.slice(0, 2), side: turn(heading(off[0]) - heading(go)) > 0 ? 'left' : 'right' });
}
// the exits that come after this one, with metres
function next(x) {
  const list = [];
  let e = x.go,
    d = 0;
  for (let n = 0; n < 200 && d < 25000; n++) {
    d += G.long[e];
    const q = exits.get(G.to[e]);
    if (q) list.push([q, d]);
    e = (out.get(G.to[e]) || []).find((q) => q >= 0 && main(q));
    if (e === undefined) break;
  }
  return list;
}
const signs = [],
  round = (p) => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10, Math.round(p[2] * 1000) / 1000],
  row = (dir, t, km) => ({ dir, th: t.th, en: t.en, km });
for (const x of exits.values()) {
  const later = next(x).flatMap(([q, d]) => q.to.map((t) => [t, d])),
    ahead = later.find(([t]) => !x.to.some((o) => o.th === t.th)),
    far = later.filter(([t]) => t.fast && !x.to.some((o) => o.th === t.th)).find(([t]) => t.th !== ahead?.[0].th),
    up = [ahead, far].filter(Boolean).map(([t, d]) => row('up', t, String(Math.max(1, Math.round(d / 1000))))),
    blue = !x.to[0].fast,
    here = back(x.e, 30),
    before = back(x.e, 530);
  if (here && inside(here[0], here[1]))
    signs.push([
      ...round(here),
      { rows: [...up.slice(0, x.to.length > 1 ? 1 : 2), ...x.to.map((t) => row(x.side, t, ''))], blue },
    ]);
  if (before && inside(before[0], before[1]))
    signs.push([...round(before), { rows: x.to.map((t) => row(x.side, t, '500 m')), blue }]);
}
// ---- kilometres: from where a road of one name begins ----
const stones = [],
  seen = new Set();
for (let e = 0; e < G.edges; e++) {
  if (!main(e) || seen.has(e) || !(name(e)[0] || name(e)[1])) continue;
  const same = (q) => q >= 0 && main(q) && G.name[q] === G.name[e];
  if ((into.get(G.from[e]) || []).some(same)) continue; // not where it begins
  let d = 0,
    km = 1,
    q = e;
  while (q !== undefined && !seen.has(q)) {
    seen.add(q);
    const P = line(q);
    for (let i = 1; i < P.length; i++) {
      const [ax, ay] = P[i - 1],
        [bx, by] = P[i],
        l = Math.hypot(bx - ax, by - ay);
      while (km * 1000 <= d + l) {
        const t = (km * 1000 - d) / l,
          p = [ax + (bx - ax) * t, ay + (by - ay) * t, Math.atan2(by - ay, bx - ax)];
        if (inside(p[0], p[1])) stones.push([...round(p), km]);
        km++;
      }
      d += l;
    }
    q = (out.get(G.to[q]) || []).find(same);
  }
}
// ---- the gates: on the ways up from a street, one third along, 60 m behind the street at least ----
const gates = [],
  used = new Set();
for (let e = 0; e < G.edges; e++) {
  if (!main(e)) continue;
  for (const first of (into.get(G.to[e]) || []).filter((q) => q >= 0 && link(q))) {
    // back down to the street; where ways up from several streets join, each has its own gate
    const walk = (q, way, d) => {
      if (used.has(q) || d > 2500 || way.length > 12) return;
      used.add(q);
      const from = (into.get(G.from[q]) || []).filter((r) => id(r) !== q),
        links = from.filter((r) => r >= 0 && link(r)),
        street = from.find((r) => !link(id(r)) && G.cls[id(r)] > 0);
      if (street !== undefined) {
        const L = [q, ...way].flatMap((r, i) => line(r).slice(i ? 1 : 0)),
          all = L.reduce((n, p, i) => (i ? n + Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) : 0), 0);
        if (all < 150) return;
        let left = Math.min(Math.max(60, all * 0.3), 160);
        for (let i = 1; i < L.length; i++) {
          const l = Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]);
          if (left <= l) {
            const p = [L[i - 1][0] + ((L[i][0] - L[i - 1][0]) * left) / l, L[i - 1][1] + ((L[i][1] - L[i - 1][1]) * left) / l, Math.atan2(L[i][1] - L[i - 1][1], L[i][0] - L[i - 1][0])]; // prettier-ignore
            const w = words(name(e), 1);
            if (inside(p[0], p[1]) && (w.th || w.en) && !gates.some((g) => Math.hypot(g[0] - p[0], g[1] - p[1]) < 60))
              gates.push([...round(p), w.en, w.th]);
            break;
          }
          left -= l;
        }
      } else for (const r of links) walk(r, [q, ...way], d + G.long[q]);
    };
    walk(first, [], 0);
  }
}
const js = `// Written by tools/express.mjs from the open map, do not change by hand: what stands along the expressways of Bangkok (js/traffic/express.js).
// Places in country metres with the heading of those who drive there. prettier-ignore
// signs over the lanes: [east, north, heading, { rows, blue }] as js/th/roadside/signs.js paints them
export const SIGNS = ${JSON.stringify(signs)};
// kilometres from where the road of that name begins: [east, north, heading, km]
export const STONES = ${JSON.stringify(stones)};
// gates at the ways up: [east, north, heading, English, Thai name of the road]
export const GATES = ${JSON.stringify(gates)};
`;
await writeFile(new URL('js/next/express.js', root), js);
console.log(signs.length, 'signs,', stones.length, 'kilometres,', gates.length, 'gates,', Math.round(js.length / 1024), 'KB');
if (process.argv.includes('see')) for (const s of signs.filter((_, i) => i % 9 === 0).slice(0, 26)) console.log(s.slice(0, 2).join(), s[3].rows.map((r) => `${r.dir} ${r.en}|${r.th} ${r.km}`).join(' / ')); // prettier-ignore
