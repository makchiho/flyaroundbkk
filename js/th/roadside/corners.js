// Where roads meet: signs that say where they go, the names of lanes, a gate into the village, motorbike taxis, a police box.
import { dice, from, LINK, ONEWAY } from './lines.js';
import { villageName } from './names.js';
import { PAINT } from './colours.js';
const turn = (q) => Math.atan2(Math.sin(q), Math.cos(q));
// which way an arm leaves the junction
const head = (a) => a.l.at(Math.max(0, Math.min(a.l.len, a.s + a.way * 8)))[2] + (a.way > 0 ? 0 : Math.PI);
export function corners(C) {
  for (const m of C.junctions) {
    if (new Set(m.arms.map((a) => a.l)).size < 2) continue;
    if (!C.old && m.best < 4.5) for (const a of m.arms) directions(C, m, a);
    const main = m.arms.find((a) => a.l.c === m.best),
      D = dice(C.ME + m.x, C.MN + m.y, 71);
    if (main.l.c > 4.5) continue;
    for (const a of m.arms) if (a.l.c > m.best + 0.5 && a.l.c < 6.5 && a.end) lane(C, m, main, a, D);
    if (C.town && m.best < 3.5 && m.arms.filter((a) => a.l.c < 4.5).length > 3 && D.is(0.35)) {
      const [x, y, b] = main.l.beside(Math.max(4, Math.min(main.l.len - 4, main.s + 13)), 1, main.l.half + 2.4);
      if (C.ground.claim(x, y, 1.3, 1.8)) C.put('police', x, y, b);
    }
  }
}
// the board for those who come in along this arm: what lies ahead, to the left and to the right
function directions(C, m, a) {
  if (a.l.c > 4.5 || (a.l.c > 3.5 && a.l.lit) || a.l.f & LINK || (a.l.f & ONEWAY && a.way > 0)) return;
  const inward = head(a) + Math.PI,
    rows = [];
  for (const b of m.arms) {
    if (b === a || b.l.c > 4.5 || (b.l.f & ONEWAY && b.way < 0)) continue;
    const q = turn(head(b) - inward);
    if (Math.abs(q) > 2.4) continue;
    const dir = Math.abs(q) < 0.6 ? 'up' : q > 0 ? 'left' : 'right',
      to = C.ahead(m.x, m.y, head(b)).find((t) => !rows.some((r) => r.th === t.th));
    if (to && !rows.some((r) => r.dir === dir)) rows.push({ dir, th: to.th, en: to.en, km: to.km, ref: b.l.ref });
  }
  if (!rows.length || (rows.length === 1 && rows[0].dir === 'up')) return;
  const way = -a.way, // the way they drive
    over = a.l.c < 2.5 && a.l.gap,
    side = way * (a.l.half + (over ? 1.4 : 2.6)),
    // nothing slender, such as the flags of a temple, may stand before the words
    clear = (s) => over || [2, 4, 6, 8].every((u) => C.ground.free(...a.l.at(s - way * u, way * (a.l.half + 1)), 0.3));
  let s = 0,
    spot = null;
  for (const more of [0, 12, -12, 24, 36, 0.1, 12.1]) {
    s = a.s + a.way * ((a.l.c < 2.5 ? 130 : 80) + more);
    if (s < 5 || s > a.l.len - 5 || (more % 1 === 0 && !clear(s))) continue; // better half hidden than none
    spot = a.l.at(s, side);
    if (C.ground.claim(spot[0], spot[1], over ? 0.6 : 1.3, over ? 1.5 : 2.6)) break;
    spot = null;
  }
  if (!spot) return;
  const [x, y, t] = spot;
  const order = ['up', 'left', 'right'];
  rows.sort((p, q) => order.indexOf(p.dir) - order.indexOf(q.dir));
  const say = { rows, blue: !a.l.ref || a.l.ref.length > 3 };
  C.say(over ? 'gantry' : 'board', 'guide', x, y, over ? (way > 0 ? t : t + Math.PI) : t - (way * Math.PI) / 2, say);
  if (m.best < 3.5) C.plate(a.l, s + a.way * 60, way, 'signWarn', m.arms.length > 3 ? 26 : 27, 1.6);
}
// the mouth of a smaller road
function lane(C, m, main, a, D) {
  const { ground: g } = C,
    s = a.s + a.way * (main.l.half + 2.6),
    out = head(a);
  if (s < 1 || s > a.l.len - 1) return;
  const beside = (s, u) => {
      const [x, y] = a.l.at(s);
      return [x - Math.sin(out) * u, y + Math.cos(out) * u]; // u to the left of those who go in
    },
    left = beside(s, a.l.half + 0.9); // on the right stands the round sign for those who come out
  if (a.l.lit && a.l.name && g.claim(...left, 0.3, 0.4)) C.say('soi', 'strip', ...left, out - Math.PI / 2, { soi: a.l.name });
  if (!C.old && !C.town && a.l.w < 7.8 && main.l.c > 1.5 && D.is(0.3)) {
    const at = a.s + a.way * (main.l.half + 11.8),
      [p, q] = [beside(at, 4.7), beside(at, -4.7)];
    if (at > 0 && at < a.l.len && g.free(...p, 0.6) && g.free(...q, 0.6)) {
      g.take(...p, 1);
      g.take(...q, 1);
      C.say('gate', 'strip', ...beside(at, 0), out - Math.PI / 2, {
        village: villageName(C.ME + m.x, C.MN + m.y, C.where),
        gate: true,
      });
    }
  } else if (C.town && a.l.lit && D.is(C.old ? 0.2 : 0.3)) {
    const [x, y, b] = main.l.beside(
      main.s + (D.is(0.5) ? 1 : -1) * (a.l.half + 4.5),
      D.is(0.5) || main.l.gap ? 1 : -1,
      main.l.half + 1.55,
    );
    if (g.claim(x, y, 1.2, 2)) {
      C.stand('winStand', x, y, b, D);
      for (let i = 0; i < 4; i++) {
        const [mx, my] = from(x, y, b, 2.6 + i * 0.8, 0.2);
        if (g.claim(mx, my, 0.5, 0.4)) C.put('scooter', mx, my, b + Math.PI / 2 + D.in(-0.1, 0.1), { col: D.pick(PAINT) });
      }
    }
  }
  if (a.l.c < 5.5)
    C.plate(a.l, a.s + a.way * (main.l.half + 2.4), -a.way, C.town ? 'townRound' : 'signStop', C.town ? 9 : 6, 0.9);
}
// the name of a village where its lamps begin
export function entrances(C) {
  const named = [];
  for (const l of C.lines) {
    if (!l.lit || l.c > 4.5 || l.f & LINK) continue;
    for (const way of [1, -1]) {
      const e = way > 0 ? 0 : l.x.length - 1,
        s = (d) => (way > 0 ? d : l.len - d);
      if (!C.lines.some((o) => !o.lit && [0, o.x.length - 1].some((i) => Math.hypot(o.x[i] - l.x[e], o.y[i] - l.y[e]) < 0.6)))
        continue;
      const [x, y, t] = l.at(s(8), way * (l.half + 2));
      // one name to a village, none among the streets of a town
      if (C.houses < 450 && !named.some((n) => Math.hypot(n[0] - x, n[1] - y) < 900) && C.ground.claim(x, y, 1, 1.2)) {
        named.push([x, y]);
        C.say('village', 'strip', x, y, t - (way * Math.PI) / 2, { village: villageName(C.ME + l.x[e], C.MN + l.y[e], C.where) });
      }
      C.plate(l, s(24), way, 'signRound', 1, 1.2);
      C.plate(l, s(44), way, 'signWarn', 43, 1.3);
    }
  }
}
