// What belongs to the road itself: poles, lamps, rails, signs of its bends and slopes, kilometre stones, stops and walks over it.
import { measure } from './towns.js';
import { dice, from, hash, LINK, BRIDGE, TRACK } from './lines.js';
import { paved } from './plots.js';
function lampOf(C, l) {
  if (C.old || !C.town) return C.old ? 'lamp' : 'lampOpen';
  if (l.c < 1.5 || C.seat > 0.6) return 'lamp';
  return C.where === 'north' ? 'lampSwan' : C.where === 'isan' ? 'lampNaga' : C.seat < 0.3 ? 'lampLotus' : 'lampSwan'; // the pride of the town
}
// Lamps and poles, in step with the pools of light that the road shader paints; out of town the lines of the electricity board
export function poles(C, l) {
  const { ground: g, put } = C,
    big = l.c < 3.5;
  let chain = [];
  const close = (how, side) => {
    // the wires want the road on their right
    if (chain.length) C.wires.push({ how, c: l.c, pts: (side > 0 ? chain : chain.reverse()).flat() });
    chain = [];
  };
  // a pole at s metres, or a little before or after when something is in the way; its wires go with the last one if that is not too far
  const pole = (kind, how, s, side, off, reach, slack, sway) => {
    for (const d of slack) {
      const [x, y, a] = l.beside(Math.max(1, Math.min(l.len - 1, s + d)), side, off);
      if (g.below(x, y) || !g.alone(x, y, 5) || !g.claim(x, y, 0.3, 0.5)) continue;
      const D = dice(C.ME + x, C.MN + y, 1),
        [u, v] = [D.in(-sway, sway), D.in(-sway, sway)],
        last = chain.at(-1);
      put(kind, x, y, a, { lean: [u, v] });
      // no wire at the height of a lorry over a bridge
      const over =
        last && [0.2, 0.35, 0.5, 0.65, 0.8].some((t) => g.below(last[0] + (x - last[0]) * t, last[1] + (y - last[1]) * t));
      if (last && (over || Math.hypot(last[0] - x, last[1] - y) > reach)) close(how, side);
      // the lean in the plan: u along the front, v towards the road
      chain.push([x, y, u * Math.cos(a) + v * Math.sin(a), u * Math.sin(a) - v * Math.cos(a)]);
      return [x, y, a, D];
    }
    return null;
  };
  if (l.lit && l.c < 6.5 && (l.c < 5.5 || l.w > 4)) {
    const step = big ? 32 : 26,
      how = C.town ? 'town' : 'low';
    for (let k = 0; (k + 0.5) * step < l.len - 2; k++) {
      const s = (k + 0.5) * step,
        lit = k & 1 ? 1 : -1;
      if (big) {
        const w = lit < 0 ? l.gapAt(s) : 0,
          [x, y, a] = l.beside(s, lit, l.half + (w ? Math.min(0.9, w / 2) : 0.7));
        if (g.below(x, y) || (!w && !g.claim(x, y, 0.3, 0.4))) continue;
        put(lampOf(C, l), x, y, a);
        if (C.town && k % 5 === 0 && !w) put('banner', x, y, a, { v: Math.floor(C.seat * 12) });
        continue;
      }
      const p = pole(
        C.town ? 'pole' : 'poleLow',
        how,
        s,
        l.side,
        l.half + 0.55,
        60,
        lit === l.side ? [0, 1.5, -1.5] : [0, 3, -3, 6, -6],
        0.012,
      );
      if (!p) continue;
      if (lit === l.side) put(C.town ? 'tubeLight' : 'lowLight', p[0], p[1], p[2]);
      else if (C.town && p[3].is(0.16)) put('trafo', p[0], p[1], p[2]);
      if (!C.town) continue;
      // years of cable, the meters of the houses, notes at eye level; the hanks hang on either side
      if (p[3].is(0.75)) put('nest', p[0], p[1], p[2], { size: [p[3].is(0.5) ? 1 : -1, 1, 1] });
      if (p[3].is(0.3)) put('meters', p[0], p[1], p[2] + (p[3].is(0.5) ? Math.PI : Math.PI / 2));
      if (p[3].is(0.4)) put('notes', p[0], p[1], p[2] + (p[3].is(0.5) ? 0 : Math.PI));
    }
    close(how, l.side);
  }
  if (C.old || l.c < 0.5 || l.f & (TRACK | LINK) || (l.lit && !big) || (l.c > 5.5 && hash(l.seed, 2) > 0.4)) return;
  const low = l.c > 5.5,
    step = low ? 36 : 40,
    off = l.half + (l.lit ? 3.2 : big ? 5.5 : 2.4),
    side = l.gap ? 1 : l.side,
    how = low ? 'low' : 'open';
  for (let s = step / 2; s < l.len; s += step) {
    const p = pole(low ? 'poleLow' : 'poleOpen', how, s, side, off, 90, [0, 5, -5, 10], 0.022);
    if (p && !low && p[3].is(0.05)) put('trafo', p[0], p[1], p[2]);
  }
  close(how, side);
}

// Bends: a warning before them, chevrons round the outside, rails where the land falls away, white posts elsewhere
export function bends(C, l) {
  if ((l.c > 5.5 && !l.g) || l.f & TRACK || (l.lit && l.c > (C.town ? 3.5 : 4.5))) return;
  const tight = l.c < 3.5 ? 1 / 240 : 1 / 110,
    runs = (l.runs = []);
  let run = null;
  const end = () => (run?.turn > 0.3 && runs.push(run), (run = null));
  for (let s = 6; s < l.len - 6; s += 6) {
    const k = l.bend(s);
    if (run && (Math.abs(k) <= tight || run.sign !== Math.sign(k))) end();
    if (Math.abs(k) <= tight) continue;
    run ??= { a: s, sign: Math.sign(k), turn: 0, k: 0 };
    run.b = s;
    run.turn += Math.abs(k) * 6;
    run.k = Math.max(run.k, Math.abs(k));
  }
  end();
  const walk = paved(C, l);
  for (const { a, b, sign, turn, k } of runs) {
    const mid = (a + b) / 2;
    if (!l.clear(mid, 14)) continue;
    const out = -sign, // the outside of a bend to the left is on the right
      drop = fall(l, out, mid),
      sharp = turn > 1.9,
      before = l.c < 4.5 ? 110 : 55,
      sign_ = (s) => (sharp ? (s > 0 ? 20 : 21) : s > 0 ? 16 : 17);
    if (!l.lit || drop < -1.5) {
      C.plate(l, a - before, 1, 'signWarn', sign_(sign));
      C.plate(l, b + before, -1, 'signWarn', sign_(-sign));
      if (sharp && l.c < 4.5) C.plate(l, a - before - 45, 1, 'signBig', 58, 1.8);
    }
    // none before a bank that rises, nor where people walk, unless it goes down behind them
    const rail = drop < -1.2 || (!walk && k > 1 / 60 && l.c < 4.5 && drop < 0.8);
    if (rail) rails(C, l, a - 14, b + 14, out);
    for (let s = a; s <= b; s += Math.max(8, Math.min(20, 0.2 / k))) {
      const [x, y, t] = l.at(s, out * (l.half + (walk ? walk + 0.6 : rail ? 1.5 : 1.1)));
      if ((out < 0 && l.gapAt(s)) || !C.ground.claim(x, y, 0.3, 0.4)) continue;
      // back to back, for both ways
      C.put(sign > 0 ? 'chevronL' : 'chevron', x, y, t - Math.PI / 2 - out * 0.15);
      C.put(sign > 0 ? 'chevron' : 'chevronL', x, y, t + Math.PI / 2 + out * 0.15);
    }
    for (let s = a - 24; s <= b + 24; s += 12) for (const side of rail ? [-out] : [out, -out]) post(C, l, s, side);
  }
}
// how much lower the land lies beside the road
const fall = (l, side, s) => (l.left ? l.value(side > 0 ? l.left : l.right, s) - l.value(l.g, s) : 0);
// rails along a straight edge over a drop
export function edges(C, l) {
  if (!l.left || l.c > 5.5) return;
  for (const side of [1, -1])
    for (let s = 8; s < l.len - 32; s += 24)
      if (fall(l, side, s + 12) < -3.2 && !l.runs?.some((r) => s + 24 > r.a - 14 && s < r.b + 14)) rails(C, l, s, s + 24, side);
}
function rails(C, l, a, b, side) {
  a = Math.max(3, a);
  b = Math.min(l.len - 3, b);
  // behind the pavement, if there is one
  const n = Math.floor((b - a) / 4),
    off = l.half + (paved(C, l) ? paved(C, l) + 0.2 : 0.75);
  for (let i = 0; i < n; i++) {
    const s = a + 2 + i * 4,
      [x, y, t, long] = l.piece(s - 2, s + 2, side, off);
    if (C.ground.look(x, y) !== 0 || !l.clear(s, 8) || (side < 0 && l.gapAt(s))) continue;
    // open where the way of a place made by hand comes down to the road
    if ([-1.6, 0, 1.6].some((u) => C.ground.shut?.(...from(x, y, t, u, 0)))) continue;
    // a bridge over a canal is not in that plan: no rail across it, not with an end either
    if ([-2.4, 0, 2.4].some((u) => meets(C, l, C.decks, ...from(x, y, t, u, 0)))) continue;
    C.put('rail', x, y, t, { size: [long / 4, 1, 1] });
    // its turned ends; the model has the one at its right hand
    if (i === 0 || i === n - 1) {
      const right = (i === 0) === side < 0;
      C.put('railEnd', ...from(x, y, t, right ? 2.5 : -2.5, 0), t, { size: [right ? 1 : -1, 1, 1] });
    }
  }
}
function post(C, l, s, side) {
  if (s < 1 || s > l.len - 1 || !l.clear(s, 7) || (side < 0 && l.gapAt(s))) return;
  if (paved(C, l)) return; // the kerb says as much
  const [x, y, t] = l.beside(s, side, l.half + 0.8);
  if (C.ground.claim(x, y, 0.2)) C.put('guide', x, y, t);
}
export function grades(C, l) {
  if (!l.g) return;
  let last = -1e9;
  for (let s = 10; s < l.len - 170; s += 40) {
    const p = (l.value(l.g, s + 160) - l.value(l.g, s)) / 160,
      up = p > 0;
    if (Math.abs(p) < 0.07 || s - last < 700) continue;
    last = s;
    C.plate(l, s, 1, 'signWarn', up ? 23 : 22);
    C.plate(l, s + 160, -1, 'signWarn', up ? 22 : 23);
    if (l.c > 4.5) continue;
    C.plate(l, up ? s + 175 : s - 15, up ? -1 : 1, 'signBig', 59, 1.9); // low gear, for those who go down
    C.plate(l, s + 60, 1, 'signRound', 8);
  }
}
// Kilometre stones, and the number of the road
export function stones(C, l) {
  if (l.c > 4.5 || l.f & LINK || (!l.ref && l.c > 2.5)) return;
  const ref = l.ref || String(100 + Math.floor(hash(l.seed, 4) * 900));
  let was = null;
  for (let s = 2; s < l.len; s += 12) {
    const [x, y, t] = l.at(s),
      q = measure(C.ME + x, C.MN + y, ref),
      km = Math.floor(q.km);
    if (was !== null && was !== km) {
      const [px, py, a] = l.beside(s, 1, l.half + 2.6),
        n = Math.max(km, was),
        to = C.ahead(x, y, t)[0];
      if (C.ground.claim(px, py, 0.4, 0.8))
        C.say('stone', 'stone', px, py, a, { km: n, ref, to: (to || q.from).th, far: to ? to.km : n });
      if (n % 5 === 0) {
        const [sx, sy] = l.at(s + 14, l.half + 1.4);
        if (C.ground.claim(sx, sy, 0.4)) C.say('shield', 'stone', sx, sy, t - Math.PI / 2, { shield: ref });
      }
    }
    was = km;
  }
}
// Places to wait, and walks over the road
export function stops(C, l) {
  if (l.c > 4.5 || l.f & (LINK | BRIDGE)) return;
  const known = C.points.filter((p) => p[2] === 3);
  for (let s = 30; s < l.len - 30; s += 10) {
    const [x, y] = l.at(s),
      D = C.dice(x, y, 420, 41);
    if (
      known.length
        ? !known.some((p) => Math.hypot(p[0] - x, p[1] - y) < l.half + 9)
        : !D.is(l.lit ? 0.5 : 0.22) || Math.floor(D() * 42) !== Math.floor(s / 10) % 42
    )
      continue;
    if (!l.clear(s, 14)) continue;
    const side = l.gap || D.is(0.5) ? 1 : -1,
      // a little further on where it would stand before a guest house
      at = [0, 12, -12, 24, -24].find(
        (d) =>
          s + d > 14 && s + d < l.len - 14 && l.clear(s + d, 14) && !C.inn?.(...l.beside(s + d, side, l.half + 1.5).slice(0, 2)),
      );
    if (at !== undefined) shelter(C, l, s + at, side, Math.floor(D() * 12));
  }
  if (l.c < 2.5 && l.lit)
    for (let s = 60; s < l.len - 60; s += 60)
      if (C.dice(...l.at(s).slice(0, 2), 60, 43).is(0.09) && l.clear(s, 30) && over(C, l, s)) s += 400;
}
function shelter(C, l, s, side, v) {
  const { ground: g, town } = C,
    [x, y, a] = l.beside(s, side, l.half + (town ? 1.5 : 3.0));
  if (!g.free(x, y, town ? 0.9 : 1.5) || !g.free(...from(x, y, a, 2.2, 0), 0.8) || !g.free(...from(x, y, a, -2.6, 0), 0.8))
    return;
  if (!town && g.home(x, y, a, 9)) return; // not across somebody's door
  if (!town && [-1.4, 0, 1.4].some((u) => !g.alone(...from(x, y, a, u, -1.9), 0.5))) return; // no pole before it
  g.take(x, y, 3.2);
  C.put(town ? 'shelter' : v % 2 ? 'salaWood' : 'sala', x, y, a, { v: town ? v : 33 });
  if (!town) C.plate(l, s - side * 9, side, 'signSquare', 44);
}
// a walk from the left pavement over all carriageways to the far side
function over(C, l, s) {
  const { ground: g } = C,
    dry = (q) => [0, 1.2, 2.4, 3.4].map((d) => g.look(...l.at(s, -(q + d))));
  let far = 0;
  for (let q = l.half + 1; q < 62 && !far; q++) {
    const p = dry(q);
    if (p.some((v) => v < 0 || v & 2)) return false;
    if (p.some((v) => v)) continue;
    let more = false; // only the strip in the middle?
    for (let d = 4; d < 26 && l.gap && q < l.half + 24 && !more; d++) more = (g.look(...l.at(s, -(q + d))) & 1) === 1;
    if (!more) far = q;
  }
  if (!far) return false;
  const a0 = l.half + 1.9,
    a1 = far + 1.6,
    [ax, ay, t] = l.at(s, a0),
    [bx, by] = l.at(s, -a1);
  if (!g.free(ax, ay, 1) || !g.free(...from(ax, ay, t, 8, 0), 0.8) || !g.free(...from(bx, by, t, 8, 0), 0.8)) return false;
  g.take(ax, ay, 5);
  g.take(bx, by, 5);
  const level = C.put('stairs', ax, ay, t),
    long = a0 + a1 - 1.2,
    n = Math.max(1, Math.round(long / 4));
  C.put('stairs', bx, by, t);
  for (let i = 0; i < n; i++)
    C.put('walkway', ...l.at(s, a0 - 0.6 - ((i + 0.5) * long) / n).slice(0, 2), t + Math.PI / 2, {
      size: [long / n / 4, 1, 1],
      level,
    });
  return true;
}
// does another of these roads lie at x, y, and at the height of this one?
function meets(C, l, roads, x, y) {
  let up;
  return roads.some(
    (o) => o !== l && !(o.f & TRACK) && o.c < 6.5 && o.on(x, y) && Math.abs(o.high(x, y) - (up ??= l.high(x, y))) < 1,
  );
}
// Railings of a bridge, and a warning before a narrow one
export function bridge(C, l) {
  if (C.old || !(l.f & BRIDGE) || l.f & TRACK) return;
  if (l.len < 90 && l.c > 1.5) for (const w of [1, -1]) C.plate(l, w > 0 ? 3.2 : l.len - 3.2, w, 'signWarn', 33);
  const n = Math.max(1, Math.round(l.len / 4));
  for (const side of [1, -1])
    for (let i = 0; i < n; i++) {
      const s = ((i + 0.5) * l.len) / n,
        [x, y, a, long] = l.piece(s - l.len / n / 2, s + l.len / n / 2, side, l.half + 0.18);
      if (C.spans.some((o) => o !== l && o.on(x, y))) continue; // two bridges side by side have none between them
      // nor is there one across a road that meets the bridge at its height
      if (meets(C, l, [...C.lines, ...C.decks, ...C.next], x, y)) continue;
      C.put('bridgeRail', x, y, a, {
        size: [long / 4, 1, 1],
        ...(l.g ? { sea: true, up: l.value(l.g, s) + (l.h ? l.value(l.h, s) : 0) } : {}),
      });
    }
}
