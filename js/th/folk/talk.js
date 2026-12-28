// What people say: picks a line that fits who speaks, where, when and in what weather, and fills in the words that change with the speaker.
// Runs in Node too (tools/test/folk.mjs). The lines themselves are in lines/.
//
//   say(topic, who, now, words) -> { th, en, mood } or null
//     who  { sex: 'm' | 'f', age: 'child' | 'grown' | 'old', role, name: [Thai, English], seed }
//     now  { hour, month, wx: 'clear' | 'rain' | 'hot' ..., region, near: 'sea' | 'river' | '' }
//     words { item, place, baht, far, turn, compass }, each [Thai, English] or a plain value
//   ask(key, sir, words) -> { th, en }   what the player says
import street from './lines/street.js';
import work from './lines/work.js';
import trade from './lines/trade.js';

export const lines = new Map(); // topic -> [{ th, en, mood, want: { role: [...], at: [a, b], ... }, n }]
let count = 0;
export function add(text) {
  let topic = '',
    head = {};
  for (const raw of text.split('\n')) {
    const row = raw.trim();
    if (!row) continue;
    if (row[0] === '#') {
      const [t, ...rest] = row.slice(1).trim().split(/\s+/);
      topic = t;
      head = wants(rest);
      if (!lines.has(topic)) lines.set(topic, []);
      continue;
    }
    const [th, en, tail = ''] = row.split('|').map((s) => s.trim()),
      [mood = 'plain', ...more] = tail.split(/\s+/);
    lines.get(topic).push({ th, en, mood: mood || 'plain', want: { ...head, ...wants(more) }, n: count++ });
  }
}
function wants(parts) {
  const o = {};
  for (const p of parts) {
    const [k, v] = p.split('=');
    o[k] = k === 'at' || k === 'month' ? v.split('-').map(Number) : v.split(',');
  }
  return o;
}
[street, work, trade].forEach(add);

const within = ([a, b], x) => (a <= b ? x >= a && x < b : x >= a || x < b);
// how well a line fits: 0 not at all, more for one that is meant for just this moment
function fits(w, who, now) {
  let k = 1;
  if (w.role) {
    if (!w.role.includes(who.role)) return 0;
    k *= 5;
  }
  if (w.sex) {
    if (!w.sex.includes(who.sex)) return 0;
  }
  if (w.age) {
    if (!w.age.includes(who.age)) return 0;
    k *= 3;
  } else if (who.age === 'child') k *= 0.35;
  if (w.at) {
    if (!within(w.at, now.hour)) return 0;
    k *= 1.8;
  }
  if (w.month) {
    const [a, b] = w.month;
    if (!within([a, (b % 12) + 1], now.month)) return 0;
    k *= 1.6;
  }
  if (w.wx) {
    if (!w.wx.includes(now.wx)) return 0;
    k *= 5;
  }
  if (w.in) {
    if (!w.in.includes(now.region) || who.role === 'tourist') return 0;
    k *= 4;
  }
  if (w.near) {
    if (!w.near.includes(now.near)) return 0;
    k *= 3;
  }
  return k;
}
const MONK = new Set(['hello', 'chat', 'bye', 'way', 'wayfar', 'wayhere', 'rumour', 'noway']); // what a monk speaks about, in words nobody else uses
const recent = []; // numbers of the last lines heard, by anybody: nobody parrots the one before
/** All lines of a topic this person could say now, with their weights */
export function could(topic, who, now) {
  const own = topic === 'chat' && who.role && !['walker', 'keeper'].includes(who.role);
  return (lines.get(topic) || [])
    .map((l) => [l, fits(l.want, who, now) * (own && !l.want.role ? 0.6 : 1)])
    .filter((q) => q[1] > 0);
}
export function say(topic, who, now, words = {}, chance = Math.random()) {
  // monks and children do not take part in everything
  const monk = who.role === 'monk';
  if (monk && !MONK.has(topic)) topic = topic === 'wai' || topic === 'wave' ? 'hello' : 'chat';
  let all = could(topic, who, now);
  if (monk) all = all.filter(([l]) => l.want.role);
  const fresh = all.filter(([l]) => !recent.includes(l.n));
  if (fresh.length) all = fresh;
  let sum = all.reduce((s, q) => s + q[1], 0) * chance;
  const hit = all.find((q) => (sum -= q[1]) <= 0) ?? all[all.length - 1];
  if (!hit) return null;
  recent.push(hit[0].n);
  if (recent.length > 24) recent.shift();
  return { ...fill(hit[0], who, now, words), mood: hit[0].mood, n: hit[0].n };
}
const both = (v) => (Array.isArray(v) ? v : [v, v]);
export function fill({ th, en }, who, now = {}, words = {}) {
  const she = who.sex === 'f',
    old = who.age === 'old',
    child = who.age === 'child',
    north = now.region === 'north' && she && who.role !== 'tourist',
    W = {
      k: she ? (north ? 'เจ้า' : 'ค่ะ') : 'ครับ',
      q: she ? (north ? 'เจ้า' : 'คะ') : 'ครับ',
      i: child ? 'หนู' : old ? (she ? 'ป้า' : 'ลุง') : she ? 'ฉัน' : 'ผม',
      you: child ? 'พี่' : old ? 'หนู' : 'คุณ',
      name: who.name ? who.name[0] : '',
    },
    E = { name: who.name ? who.name[1] : '' };
  for (const k in words) [W[k], E[k]] = both(words[k]);
  const put = (s, m) => s.replace(/\{(\w+)\}/g, (_, k) => m[k] ?? '');
  return {
    th: put(th, W),
    en: put(en, E).replace(/(^|[.!?:] )([a-z])/g, (_, a, b) => (a[0] === ':' ? a + b : a + b.toUpperCase())),
  };
}
export function ask(key, sir, words = {}) {
  const l = lines.get('ask.' + key)?.[0];
  return l ? fill(l, { sex: sir ? 'm' : 'f' }, {}, words) : { th: '', en: '' };
}

// ---- distances and bearings in words ----
const N8 = [
  ['เหนือ', 'north'], ['ตะวันออกเฉียงเหนือ', 'north-east'], ['ตะวันออก', 'east'], ['ตะวันออกเฉียงใต้', 'south-east'],
  ['ใต้', 'south'], ['ตะวันตกเฉียงใต้', 'south-west'], ['ตะวันตก', 'west'], ['ตะวันตกเฉียงเหนือ', 'north-west'],
]; // prettier-ignore
/** dE, dN: from here to there */
export const compass = (dE, dN) => N8[Math.round((Math.atan2(dE, dN) / Math.PI) * 4 + 8) % 8];
export function far(m) {
  if (m < 950) {
    const q = m < 95 ? Math.max(10, Math.round(m / 10) * 10) : Math.round(m / 50) * 50;
    return [`${q} เมตร`, `${q} metres`];
  }
  const q = m < 9500 ? Math.round(m / 500) / 2 : m < 95000 ? Math.round(m / 1000) : Math.round(m / 10000) * 10;
  return [`${q} กิโล`, q === 1 ? 'one kilometre' : `${q} kilometres`];
}
const ORD = [
  ['แรก', 'first'],
  ['ที่สอง', 'second'],
  ['ที่สาม', 'third'],
  ['ที่สี่', 'fourth'],
];
const SIDE = { left: ['ซ้าย', 'left'], right: ['ขวา', 'right'] };
/**
 * How to get there from where somebody stands, facing `yaw` (radians, 0 north, clockwise).
 * path: [[E, N], ...] along the streets, its first point here; crossings: metres along the path at which a street leads off on a side,
 * [{ s, side: 'left' | 'right' | 'both' }]. Without a path only the direction is given, which is always right.
 */
export function directions(from, to, yaw, path = null, crossings = null) {
  const D = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const lookTo = (dE, dN) => {
    const a = Math.atan2(dE, dN) - yaw;
    return a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
  };
  const start = (a) =>
    Math.abs(a) < 0.6
      ? [['ตรงไปข้างหน้า', 'straight ahead']]
      : Math.abs(a) > 2.4
        ? [['ย้อนกลับไปทางข้างหลัง', 'back the way behind me']]
        : a < 0
          ? [['ไปทางซ้ายมือ' + 'ฉัน', 'that way, to my left']]
          : [['ไปทางขวามือ' + 'ฉัน', 'that way, to my right']];
  if (!path || path.length < 2) {
    const [t] = start(lookTo(to[0] - from[0], to[1] - from[1])),
      f = far(D);
    return [`${t[0].replace('ฉัน', '')} ${f[0]}`, `${t[1]}, ${f[1]}`];
  }
  // the first stretch, up to the first real corner
  let s = 0,
    corner = null,
    first = null;
  for (let i = 1; i < path.length; i++) {
    const dE = path[i][0] - path[i - 1][0],
      dN = path[i][1] - path[i - 1][1],
      a = Math.atan2(dE, dN);
    if (first === null && s + Math.hypot(dE, dN) > 4) first = a;
    if (first !== null && !corner) {
      // turned for good, not just a kink: compare with the way it runs after another 25 m
      const [E1, N1] = along(path, s + 25),
        b = Math.atan2(E1 - path[i - 1][0], N1 - path[i - 1][1]),
        t = b - first - 2 * Math.PI * Math.round((b - first) / (2 * Math.PI));
      if (Math.abs(t) > 0.7 && s > 6) corner = { s, side: t > 0 ? 'right' : 'left' };
      else if (Math.abs(t) < 0.5) first = a; // the road itself bends
    }
    s += Math.hypot(dE, dN);
  }
  const total = s,
    [go] = start(first === null ? 0 : lookTo(Math.sin(first), Math.cos(first))),
    plain = [go[0].replace('ฉัน', ''), go[1]];
  if (!corner) return [`${plain[0]} ${far(total)[0]}`, `${plain[1]}, ${far(total)[1]}`];
  // which street it is can only be said when all of them are known
  const nth = crossings?.filter((q) => q.s < corner.s - 4 && (q.side === corner.side || q.side === 'both')).length ?? 9,
    side = SIDE[corner.side],
    rest = far(total - corner.s);
  if (nth < 4)
    return [
      `${plain[0]} เลี้ยว${side[0]}ที่ซอย${ORD[nth][0]} แล้วไปอีก ${rest[0]}`,
      `${plain[1]}, ${side[1]} at the ${ORD[nth][1]} street, then ${rest[1]}`,
    ];
  return [
    `${plain[0]} ${far(corner.s)[0]} แล้วเลี้ยว${side[0]} ไปอีก ${rest[0]}`,
    `${plain[1]} for ${far(corner.s)[1]}, then ${side[1]}, and ${rest[1]} more`,
  ];
}
export function along(path, s) {
  for (let i = 1; i < path.length; i++) {
    const l = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
    if (s <= l || i === path.length - 1) {
      const t = l ? Math.min(1, s / l) : 0;
      return [path[i - 1][0] + (path[i][0] - path[i - 1][0]) * t, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * t];
    }
    s -= l;
  }
  return path[path.length - 1];
}
