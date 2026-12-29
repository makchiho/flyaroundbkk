// Other players in the same Thailand. js/play/index.js or the page calls init(ctx) once and update(dt) once a frame, after play.update() and before
// the people and the traffic are drawn. The rest of the game sees one object, play.online, described in SEAMS.md. Without a server, or with
// "Play alone", nothing here runs and nobody notices.
import { play } from '../index.js';
import { hooks } from '../../hooks.js';
import { O, toCountry, toScene } from '../../land/frame.js';
import { clock, ask as askTime } from './clock.js';
import { Net } from './net.js';
import { MODE, BIT, RIDERS, WHY, HIDDEN, wrap } from './wire.js';
import { ACTS, GROUPS, PHRASES, GESTURES, nameOf, anyName, goodName, newCode, cleanCode, showCode } from './words.js';
import { mine, forget, gesture, doing, vehicle, kinds, onSome, me } from './me.js';
import { Together, fare } from './together.js';
import * as others from './others.js';
import * as solid from '../solid.js';
import * as ride from './ride.js';
import { Knocks, Answer, turn } from './crash.js';
import { beds } from '../sleep.js';

// ---- where the server is ----
// Empty: there is none, everybody plays alone and the menu does not mention it. No line is opened before somebody has begun to play with "Multiplayer" chosen (js/play/hud/start.js)
export const SERVER = 'wss://flyaroundbkk-online.pk-code-pk.workers.dev';
const query = new URLSearchParams(globalThis.location?.search ?? '').get('online'),
  here = /^(localhost|127\.0\.0\.1)$/.test(globalThis.location?.hostname ?? ''),
  url = query === 'no' ? '' : here && /^\d+$/.test(query ?? '') ? `ws://127.0.0.1:${query}` : SERVER;

// ---- what is remembered on this device ----
const STORE = 'flyaround.online',
  read = (box, key) => {
    try {
      return JSON.parse(box().getItem(key));
    } catch {
      return null; // private windows have no memory
    }
  },
  write = (box, key, what) => {
    try {
      box().setItem(key, JSON.stringify(what));
    } catch {
      // see above
    }
  },
  local = () => localStorage,
  tab = () => sessionStorage;
const S = {
  name: anyName(),
  met: false, // has begun with "Multiplayer" chosen, or pressed "Play together" once. Before that nobody is asked for, told or shown anything, and no line to the server is opened
  alone: false,
  riders: 'friends', // who may sit with me, and with whom I may: strangers only for those who choose so
  world: null, // { ok, at }: whether the server has an open world, and when it said so. Until it has, none is offered
  quiet: false,
  ...read(local, STORE),
};
if (!goodName(S.name)) S.name = anyName();
const keep = () => write(local, STORE, S);
// who I am for as long as this tab is open: made up here, says nothing about me
const secret = Uint8Array.from(read(tab, 'flyaround.tab') ?? crypto.getRandomValues(new Uint8Array(16)));
write(tab, 'flyaround.tab', [...secret]);
const no = new Set(read(tab, 'flyaround.no') ?? []), // whom I do not want to see, for this tab
  HID = 'flyaround.hidden', // and for this device, as marks that only the server can tell anything from (server/hall.js, markOf)
  marks = () => ((L) => (Array.isArray(L) ? L.filter((m) => m >>> 0 === m) : []))(read(local, HID)),
  // the mark is made with a secret of this device, which the server is told and nobody else
  old = read(local, 'flyaround.device'),
  device = Uint8Array.from(old?.length === 8 ? old : crypto.getRandomValues(new Uint8Array(8)));
// there are only rooms, as far as is known: whoever is in none asks again after ten minutes
const roomsOnly = () => !room && !!S.world && !S.world.ok && Date.now() - S.world.at < 6e5;

let ctx = null,
  net = null,
  games = null,
  hud = null, // js/play/hud/index.js, once it is there
  purse = null,
  room = null, // { code, open }
  link = false, // the room came with a link and nobody has said yes to it yet
  rest = false, // nobody at this page just now
  quiet = 0, // seconds without a movement
  inMap = 0,
  done = false, // everybody has been put in place for this picture
  question = null,
  said = null,
  visiting = null, // { o, till }: whom I have asked whether I may come
  asked = 0, // when I last asked the others for something
  dressed = '',
  hidden = 0;
const words = (en, th) => ({ en, th }),
  nameOfOther = (o) => words(nameOf(o.look.name, 'en'), nameOf(o.look.name, 'th')),
  hint = (en, th, s = 4) => play.tell('hint', words(en, th), s),
  km = (m) => (m < 950 ? [`${Math.round(m / 50) * 50} m`, `${Math.round(m / 50) * 50} ม.`] : [`${(m / 1000).toFixed(1)} km`, `${(m / 1000).toFixed(1)} กม.`]), // prettier-ignore
  known = (id) => [...net.others.values()].find((o) => o.tag === id || 'player' + o.tag === id);

// what the others see of me
function look() {
  let wear = null;
  try {
    const h = play.hero,
      o = h?.outfit?.();
    if (o) wear = h.pack(o);
  } catch {
    // not dressed yet
  }
  return { name: S.name, lang: 'en', riders: RIDERS.indexOf(S.riders), ...vehicle(), look: wear?.length && wear.length < 24 ? [1, ...wear] : [0] }; // prettier-ignore
}
const dress = () => {
  const w = look(),
    key = JSON.stringify(w);
  if (key === dressed) return;
  dressed = key;
  net.dress(w);
};

// ---- things done together, in words ----
const goal = () => {
  const g = hud?.way?.goal;
  return g ? { E: g.E, N: g.N } : null;
};
// The picture together: whoever asks puts up one camera a few steps before them, where nothing stands between, and all pages take it from there.
// Its place goes with the question, as numbers; x: the gesture all make
const SMILE = ['cheer', 'wave', 'wai'];
function tripod() {
  const { x, y, z } = play.me,
    far = play.mode === 'foot' ? 4.4 : 8;
  let best = null;
  for (const turn of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) {
    const a = me.yaw + turn,
      [s, c] = [Math.sin(a), Math.cos(a)],
      free = Math.min(
        ...[-0.9, 0, 0.9].map((k) => solid.ray(x + c * k, y + 1.4, z + s * k, x + s * far + c * k, y + 1.5, z - c * far + s * k)),
      ),
      d = Math.max(1.6, far * Math.min(1, free) - (free < 1 ? 0.3 : 0));
    if (!best || d > best.d + 0.2) best = { d, a };
    if (free >= 1) break;
  }
  const [E, N] = toCountry(x + Math.sin(best.a) * best.d, z - Math.cos(best.a) * best.d);
  return { E, N, x: Math.floor(Math.random() * SMILE.length) };
}
const group = (g) =>
  [...g.with].filter((o) => o.s && o.look && !no.has(o.tag) && Math.hypot(o.s.E - g.from.E, o.s.N - g.from.N) < 7);
/** where the camera stands and how wide it has to see for all who are in the picture; null: I am too far off, and mine goes off where I am */
function lineup(g, left) {
  if (Math.hypot(me.E - g.from.E, me.N - g.from.N) > 7) return null;
  const [x, z] = toScene(g.E, g.N),
    all = [me, ...group(g)],
    mid = Math.atan2(g.from.E - g.E, g.from.N - g.N),
    a = all.map((s) => wrap(Math.atan2((s.s ?? s).E - g.E, (s.s ?? s).N - g.N) - mid)),
    d = Math.min(...all.map((s) => Math.hypot((s.s ?? s).E - g.E, (s.s ?? s).N - g.N))),
    side = 0.75 / Math.max(1.5, d), // half a person and an arm
    [lo, hi] = [Math.min(...a) - side, Math.max(...a) + side],
    { aspect } = ctx.E.camera,
    fov =
      (Math.max(2 * Math.atan(Math.tan(Math.min(1.3, (hi - lo) / 2)) / aspect), 2 * Math.atan(1.15 / Math.max(1.5, d))) * 180) /
      Math.PI,
    y = (g.by === 'me' ? me : (g.by.s ?? me)).y;
  return { x, y: y + 1.5, z, yaw: mid + (lo + hi) / 2, pit: -0.09, fov: Math.max(30, Math.min(88, fov)), count: left > 0 ? String(left) : '', act: left < 3 ? SMILE[g.x % SMILE.length] : null, since: performance.now() - (clock.now() - g.t0 + 2000) }; // prettier-ignore
}
const pose = (g, at) => {
  others.eyes.on = { look: [at.x, at.y, at.z], who: new Set(group(g)), act: at.act, since: at.since };
  play.tell('lineup', at);
};
const DO = {
  convoy: ['Follow me, all of you!', 'ขับตามกันมา!', () => ({ E: me.E, N: me.N })],
  photo: ['Photo together, in ten seconds', 'ถ่ายรูปด้วยกัน อีกสิบวินาที', () => tripod()],
  goal: ['Come along to my marker', 'ไปที่หมุดของฉันด้วยกัน', goal],
  race: ['Race me to my marker', 'แข่งกันไปที่หมุดของฉัน', goal],
  taxi: ['Who takes me to my marker?', 'ใครไปส่งที่หมุดของฉันได้บ้าง', goal],
};
function offer(what) {
  const p = DO[what]?.[2]();
  if (what === 'taxi' && S.riders !== 'all' && ![...net.others.values()].some((o) => o.friend)) return hint('Only for friends, unless you let anyone ride with you', 'เฉพาะกับเพื่อน เว้นแต่คุณจะเลือกให้ทุกคนนั่งไปด้วยได้'); // prettier-ignore
  if (!p) return hint('First set a marker on the map', 'ปักหมุดบนแผนที่ก่อนนะ');
  // the others hear one question in ten seconds from each of us
  if (clock.now() < asked + 10500) return hint('One moment', 'แป๊บนึงนะ', 2);
  asked = clock.now();
  games.offer(what, p, me);
}
const ASKS = {
  convoy: () => ['Come along? I lead the way.', 'ไปด้วยกันไหม เดี๋ยวนำทางให้'],
  photo: () => ['Photo together, in ten seconds?', 'ถ่ายรูปด้วยกันไหม อีกสิบวินาที'],
  goal: (d) => [`Come along? It is ${d[0]} from here.`, `ไปด้วยกันไหม อีก ${d[1]}`],
  race: (d) => [`A race? The finish is ${d[0]} away.`, `แข่งกันไหม เส้นชัยอีก ${d[1]}`],
  evening: (d, m, x) => EVENINGS[x].ask,
  story: (d, m, x) => {
    const { name } = stories.MISSIONS[(x & 127) - 1];
    return [`Come along? ${name[1]}`, `ไปด้วยกันไหม ${name[0]}`];
  },
  taxi: (d, m) => [`Can you take me there? ${d[0]}, ฿${fare(m)}.`, `ไปส่งหน่อยได้ไหม ${d[1]} ให้ ${fare(m)} บาท`],
};
// the evening of a festival, for the friends of my room: whoever says yes is taken there, whoever does not keeps their own ordinary evening
const EVENINGS = [
  { id: 'ping', ask: ['Yi Peng tonight? We go to the lanterns together.', 'คืนนี้ไปยี่เป็งกันไหม ไปดูโคมด้วยกัน'] },
  { id: 'sa-si', ask: ['Loy Krathong tonight? We go there together.', 'คืนนี้ไปลอยกระทงกันไหม ไปด้วยกันนะ'] },
  { id: 'dan-sai', ask: ['The ghosts of Dan Sai today? We go there together.', 'วันนี้ไปดูผีตาโขนที่ด่านซ้ายกันไหม ไปด้วยกันนะ'] },
];
let tonight = null; // { x: which, mine: begun by me, due: there is a friend who has not heard of it }
function evening(now, own) {
  const x = EVENINGS.findIndex((e) => e.id === now?.id),
    g = games.evening();
  if (x < 0) {
    tonight = null;
    return g && games.leave(g); // the others stay as long as they like
  }
  if (g && (own || g.x !== x)) games.leave(g);
  tonight = { x, mine: !!own, due: !!own };
}
function evenings(now) {
  if (
    tonight?.mine &&
    tonight.due &&
    room &&
    net.state === 'on' &&
    net.evenings &&
    now > asked + 10500 &&
    [...net.others.values()].some((o) => o.friend && o.look)
  ) {
    tonight.due = false;
    asked = now;
    const g = games.evening();
    if (g?.by === 'me') games.again(g);
    else games.offer('evening', { E: me.E, N: me.N, x: tonight.x }, me);
  }
  // what could not be asked at once, for a story or the map, is asked afterwards
  if (!question) for (const g of games.games.values()) if (['evening', 'story'].includes(g.game) && g.by !== 'me' && g.state === 'offer' && !g.inn && !games.knew.has(games.key(g.by, g.id))) told('offer', g); // prettier-ignore
}
// ---- a story for two ----
// The page of whoever drives plays it and says where it stands, one number at a time; the friend's page shows the same (js/play/missions/guest.js).
// If the line breaks or the friend gets off, the driver plays on alone.
let stories = null, // { MISSIONS, mark }: the list, and one byte that differs when two pages do not have the same one
  shut = 0; // no asking for a seat before
const listed = () => {
  stories ??= {};
  import('../missions/book.js').then(({ MISSIONS }) => (stories = { MISSIONS, mark: [...MISSIONS.map((m) => m.id).join()].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7) & 255 }), () => {}); // prettier-ignore
};
const runs = (n) => ((n >>> 7) & 3) === 0 || ((n >>> 7) & 3) === 3;
function story(now) {
  const { story: S2 } = play,
    g = games.of('story');
  if (!S2?.word || net.state !== 'on') return;
  const n = S2.word(),
    pals = [...net.others.values()].filter((o) => o.friend && o.look);
  if (!stories && (n || g || pals.length)) listed();
  if (g && g.by !== 'me') return along(g, n, now);
  if (!g) {
    if (!n || !runs(n) || !net.stories || !room || !stories?.MISSIONS || !pals.length || now < asked + 10500) return;
    asked = now;
    games.offer('story', { E: me.E, N: me.N, x: n, n: stories.mark }, me).told = new Set(pals.map((o) => o.tag));
    return;
  }
  if (!n) return games.leave(g);
  g.x = n;
  if (now > asked + 10500 && pals.some((o) => !g.told.has(o.tag))) {
    asked = now;
    for (const o of pals) g.told.add(o.tag);
    games.again(g);
  }
  S2.friend(g.with.size > 0);
  const who = [...g.with].map((o) => o.tag).join();
  // also when nothing has changed: whoever comes back after a break is told soon
  if (who && (n !== g.said || who !== g.to || now > g.next)) {
    [g.said, g.to, g.next] = [n, who, now + 10e3];
    games.mark(g, n);
  }
  card(g);
}
// the names stand on the card, and nowhere else
function card(g) {
  const { ui } = play.story.run ?? {};
  if (ui?.card && !ui.card.with) ui.card = { ...ui.card, with: [...g.with].filter((o) => o.look).map(nameOfOther) };
}
function along(g, n, now) {
  const o = g.by,
    { run } = play.story;
  // one of my own has begun, or I have closed this one
  if (n || (g.heard && runs(g.heard) && !run)) return games.leave(g);
  card(g);
  if (!o.s || !o.look || now < shut) return;
  if (net.riding) return;
  // to the driver, and onto the seat behind them, also when they have changed vehicles
  const d = Math.hypot(o.s.E - me.E, o.s.N - me.N),
    slow = Math.hypot(o.s.vE, o.s.vN) < 3,
    seat = d < 18 && o.view.id ? freeSeat(o) : 0;
  if (seat && slow) ((shut = now + 2000), net.ask(o, seat));
  else if (d > 60 && slow && play.mode !== 'map') ((shut = now + 9000), come(o));
}
function comeAlong(g) {
  if (!games.join(g)) return;
  if (net.riding) net.off();
  if (Math.hypot(g.by.s.E - me.E, g.by.s.N - me.N) > 15 || play.mode !== 'foot') come(g.by);
  shut = clock.now() + 2500;
}
const knocks = new Knocks(); // crashes between two of us, each counted once
let beside = null; // { g, till, landed }: to whom I still have to be brought, once it is known where they are and I have landed
play.on('place', () => beside && (beside.landed = true));
function toThem(now) {
  const { g, till, landed } = beside,
    o = g.by;
  if (now > till || g.state === 'over' || play.mode === 'map') return void (beside = null);
  if (!landed || !o.s || play.mode !== 'foot') return;
  const [E, N] = toCountry(play.me.x, play.me.z),
    d = Math.hypot(o.s.E - E, o.s.N - N);
  if (d > 3000) return;
  beside = null;
  if (d > 6) come(o);
}
async function goAlong(g) {
  if (!games.join(g)) return;
  if (net.riding) net.off();
  // beside the one who asked, who may have been put down at another corner of the place
  const b = { g, till: Infinity, landed: false };
  try {
    beside = b;
    await (await import('../../th/lanna/evening.js')).go(EVENINGS[g.x].id, { with: true });
    b.till = clock.now() + 60e3;
    // everybody is set down at the same spot: not into somebody who stands there already
    let k = 0;
    for (const o of net.others.values()) if (o.s && Math.hypot(o.s.E - me.E, o.s.N - me.N) < 1) k++;
    // (stood: on the same floor, or a better place would be looked for, fifty metres off)
    if (k && play.mode === 'foot') {
      b.landed = false;
      play.enter('foot', { x: play.me.x + Math.cos(me.yaw) * 1.2 * k, z: play.me.z + Math.sin(me.yaw) * 1.2 * k, yaw: me.yaw, again: true, stood: play.me.y }); // prettier-ignore
    }
  } catch (e) {
    beside = null;
    console.error('evening', e);
    games.leave(g);
  }
}
// no, or no answer: this one may ask again in some minutes, and after the next no much later. Nobody is pestered
function refuse() {
  const o = question?.by,
    visit = question?.visit;
  question = null;
  if (visit) net.visit(o, 2);
  if (!o || (o.friend && !visit)) return;
  o.refused = (o.refused ?? 0) + 1;
  o.hush = clock.now() + 60e3 * 4 ** Math.min(4, o.refused);
}
// somebody of my room wants to come to me, or answers whether I may come. Nobody arrives without having been let
function visits(o, w) {
  const now = clock.now();
  if (w === 0) {
    if (now < (o.wished ?? 0) + 10e3) return; // whatever their page does
    o.wished = now;
    if (S.quiet || question || hud?.story || play.mode === 'map' || no.has(o.tag) || !o.look || now < (o.hush ?? 0)) return;
    const n = nameOfOther(o);
    question = { visit: true, by: o, name: n, words: words(`${n.en} wants to come to you`, `${n.th} ขอมาหาคุณ`), till: now + 25000, answer: (yes) => (yes ? ((question = null), net.visit(o, 1)) : refuse()) }; // prettier-ignore
  } else if (visiting?.o === o) {
    const late = now > visiting.till;
    visiting = null;
    if (w === 1 && !late) come(o);
    else hint('Not now, they say', 'ตอนนี้เขายังไม่สะดวก');
  }
}
// a few steps behind, facing the same way; beside them where they stand before their bed, for behind them is the tent
// whoever says yes to a picture together is to be in it: beside the one who asked, the next one on the other side (see lineup). Those in a vehicle stay
function comeClose(g) {
  if (!games.join(g) || play.mode !== 'foot' || net.riding || Math.hypot(g.by.s.E - me.E, g.by.s.N - me.N) < 6) return;
  const k = Math.max(1, g.with.size);
  come(g.by, (k % 2 ? 1 : -1) * 1.1 * Math.ceil(k / 2));
}
// Whoever presses the same word arrives at the same spot. One of each two steps aside, on foot, or stands behind with their car: of two who have just
// come the one with the later name, and after some seconds whoever has just come, for one who has stood there for long looks no more
let arrived = 0; // how often it is still looked at: twenty times, eight seconds, from when the others are known
const stood = [0, 0];
for (const k of ['place', 'ride']) play.on(k, () => (arrived = 20));
function apart() {
  // put down, or put somewhere else once the ground there has come: nobody walks that fast
  if (Math.hypot(me.E - stood[0], me.N - stood[1]) > 3 + me.speed * 2) arrived = 20;
  [stood[0], stood[1]] = [me.E, me.N];
  if (net.state !== 'on') return void (arrived = 20);
  if (arrived-- <= 0) return void (arrived = 0);
  const foot = play.mode === 'foot',
    R = play.mode === 'drive' ? play.ride : null;
  if ((!foot && !(R?.put && R.id)) || net.riding || play.story?.run || me.speed > 2) return;
  const [hl, hw] = foot ? [0.45, 0.45] : others.halfOf(R.id),
    all = [...net.others.values()].filter(
      (o) => o.s && !o.host && Math.abs(o.s.y - play.me.y) < 2 && Math.hypot(o.s.E - me.E, o.s.N - me.N) < 60,
    ),
    [s, c] = [Math.sin(me.yaw), Math.cos(me.yaw)],
    // how much room there is between me, put to E, N, and the nearest of them; below nought: one in the other
    room = (E, N, which) =>
      Math.min(
        ...which.map((o) => {
          const [l, w] = o.view?.id && !o.view.craft ? others.halfOf(o.view.id) : [0.45, 0.45],
            [a, b] = [o.s.E - E, o.s.N - N];
          return Math.max(Math.abs(a * s + b * c) - hl - l, Math.abs(a * c - b * s) - hw - w);
        }),
      ),
    first = all.filter((o) => (o.tag < net.tag || arrived < 12) && !(Math.hypot(o.s.vE, o.s.vN) > 3));
  if (!first.length || room(me.E, me.N, first) >= 0) return;
  for (let i = 1; i <= 16; i++) {
    const [back, side] = foot ? [0, (i % 2 ? 1 : -1) * 1.2 * Math.ceil(i / 2)] : [i * 2, 0],
      [E, N] = [me.E - s * back + c * side, me.N - c * back - s * side];
    if (room(E, N, all) < (foot ? 0.1 : 1)) continue;
    const [x, z] = toScene(E, N),
      y = solid.ground(x, z, play.me.y + 0.6).y;
    if (Math.abs(y - play.me.y) > 1 || solid.inside(x, z, foot ? 0.4 : hw, y + 0.6, 0.9).length) continue;
    if (foot) play.enter('foot', { x, z, yaw: me.yaw, again: true, stood: y });
    else R.put(x, y + 0.02, z, Math.PI / 2 - me.yaw);
    return;
  }
}
function come(o, beside = 0) {
  const p = (o.host && o.host !== 'me' ? o.host : o).track.place(clock.now());
  if (!p) return;
  const bed =
      !o.view?.id &&
      beds.find(
        (b) => Math.hypot(b.E - p.E, b.N - p.N) < b.reach && b.of.some((q) => Math.hypot(q.at[0] - p.E, q.at[1] - p.N) < 2),
      ),
    [back, side] = beside && !o.view?.id ? [0.2, beside] : bed ? [0, 1.1] : [o.view?.id ? 6 : 2.5, 0],
    E = p.E - Math.sin(p.yaw) * back + Math.cos(p.yaw) * side,
    N = p.N - Math.cos(p.yaw) * back - Math.sin(p.yaw) * side;
  if (net.riding) net.off();
  // on a ferry or in a train: the country there first, then beside them, wherever it has got to meanwhile
  const deck = () => o.s?.on && !o.host && online.board?.(o.s.on.id, o.s.on.x, o.s.on.z);
  if (o.s?.on && online.board) {
    if (Math.hypot(p.E - me.E, p.N - me.N) < 1500 || !play.jump) return void deck();
    return void Promise.resolve(play.jump(p.E, p.N, { mode: 'foot', yaw: p.yaw, found: true, stood: p.y })).then(() => o.look && net.others.has(o.tag) && deck()); // prettier-ignore
  }
  // a few steps: no curtain, no landing
  if (play.mode === 'foot' && Math.hypot(p.E - me.E, p.N - me.N) < 40) {
    const [x, z] = toScene(E, N);
    return play.enter('foot', { x, z, yaw: p.yaw, again: true, stood: p.y });
  }
  // found: to them, not to the nearest street; stood: on their floor, be it a pier, a raft or a hall
  if (play.jump) play.jump(E, N, { mode: 'foot', yaw: p.yaw, found: true, stood: p.y });
  else {
    const [x, z] = toScene(E, N);
    play.enter('foot', { x, z, yaw: p.yaw, again: true });
  }
}
const fits = (o) => o.friend || (S.riders === 'all' && !o.look?.riders);
function told(what, g, who, place) {
  const name = who?.look ? nameOfOther(who) : null;
  if (what === 'offer') {
    const o = g.by,
      m = Math.hypot(g.E - me.E, g.N - me.N);
    if (S.quiet || question || hud?.story || play.mode === 'map' || no.has(o.tag) || !o.look || clock.now() < (o.hush ?? 0))
      return;
    if (g.game === 'story') {
      if (!stories) listed();
      if (!stories?.MISSIONS) return; // asked again as soon as the list is there
      games.knew.add(games.key(o, g.id));
      if (stories.mark !== g.n || !stories.MISSIONS[(g.x & 127) - 1] || !play.story?.hear) return; // a page of another day
    }
    if (g.game === 'evening') {
      games.knew.add(games.key(o, g.id)); // once, whatever the answer
      if (tonight?.x === g.x) return; // I am there already
    }
    if (g.game === 'taxi' && !fits(o)) return; // a stranger on my seat only if I have chosen so
    if (g.game === 'taxi' && !(onSome() && others.seatsOf(play.ride?.id).length > 1)) return;
    const w = ASKS[g.game](km(m), Math.hypot(g.E - g.from.E, g.N - g.from.N), g.x);
    question = { game: g, by: o, name: nameOfOther(o), words: words(...w), till: clock.now() + 15000, answer: (yes) => (yes ? ((question = null), g.game === 'evening' ? goAlong(g) : g.game === 'story' ? comeAlong(g) : g.game === 'photo' ? comeClose(g) : games.join(g)) : refuse()) }; // prettier-ignore
  } else if (what === 'mark') {
    if (g.by === 'me') return play.story?.answer?.(place.n, place.x);
    g.heard = place.x;
    play.story?.hear?.(place.x, (k, i) => games.mark(g, i, k));
    card(g);
    return;
  } else if (what === 'joined' && who !== 'me' && name) {
    if (g.game !== 'story') hint(`${name.en} joins you`, `${name.th} มาด้วย`);
    else if (g.by === 'me') hint(`${name.en} comes along. Wait for them`, `${name.th} มาด้วย รอเขาแป๊บนึง`, 5);
    if (g.game === 'race' && g.by === 'me' && g.state === 'offer') g.soon = clock.now() + 9000; // a moment for others to say yes
  } else if (what === 'start') {
    if (g.game === 'race' || (g.game === 'goal' && g.by !== 'me')) hud?.goal?.(g.E, g.N, g.game === 'race' ? words('The finish', 'เส้นชัย') : nameOfOther(g.by)); // prettier-ignore
    if (g.game === 'taxi' && g.driver === 'me') {
      hud?.goal?.(g.by.s?.E ?? g.from.E, g.by.s?.N ?? g.from.N, nameOfOther(g.by));
      hint('Your guest is waiting for you', 'ผู้โดยสารรออยู่');
    } else if (g.game === 'taxi' && g.by === 'me') hint(`${nameOfOther(g.driver).en} is coming for you`, `${nameOfOther(g.driver).th} กำลังมารับ`); // prettier-ignore
  } else if (what === 'count') {
    if (!g.inn) return;
    const at = g.game === 'photo' && lineup(g, who);
    if (at) {
      pose(g, at);
      if (at.act && !g.smiled) ((g.smiled = performance.now()), gesture(at.act, 4));
    } else if (who > 0) hint(String(who), String(who), 0.9);
    else if (g.game === 'race') hint('Go!', 'ไป!', 1.5);
  } else if (what === 'result') {
    const t = `${Math.floor(g.results[place - 1].t / 60)}:${(g.results[place - 1].t % 60).toFixed(1).padStart(4, '0')}`;
    if (who === 'me') hint(`Number ${place}, ${t}`, `ที่ ${place} เวลา ${t}`, 6);
    else hint(`${name.en}: number ${place}, ${t}`, `${name.th} ได้ที่ ${place} เวลา ${t}`, 5);
  } else if (what === 'over') {
    if (g.game === 'story') g.by === 'me' ? play.story?.friend?.(false) : g.heard && play.story?.hear?.(0);
    if (question?.game === g) question = null;
    if (g.game === 'photo' && who === 'now') {
      const near = lineup(g, 0),
        d = clock.date();
      if (near) pose(g, near);
      const go = () => play.tell('photo', { by: g.by === 'me' ? null : nameOfOther(g.by), inn: g.inn, names: near && [online.name, ...group(g).map(nameOfOther)], day: [d.year, d.month, d.day].map((v) => String(v).padStart(2, '0')).join('-') }); // prettier-ignore
      // only when the gesture has been drawn: on a slow page nobody had raised a hand yet
      if (near && g.inn && !(g.smiled < performance.now() - 1500)) setTimeout(() => (go(), (others.eyes.on = null)), 1500);
      else (go(), (others.eyes.on = null));
    }
    if (g.game === 'taxi' && who === 'there') {
      const b = fare(Math.hypot(g.E - g.from.E, g.N - g.from.N));
      if (g.driver === 'me') purse?.add?.(b, words('A ride for ' + nameOfOther(g.by).en, 'ไปส่ง' + nameOfOther(g.by).th));
      else if (g.by === 'me') hint('Here we are!', 'ถึงแล้ว!');
    }
    if (g.game === 'taxi' && who === 'taken' && g.driver !== 'me') hint('Somebody else was faster', 'มีคนรับไปแล้ว');
    if (g.inn && who === 'gone' && g.game !== 'evening') hint('The others have left', 'คนอื่นออกไปแล้ว');
  }
  play.tell('together', what, g, who);
}

// ---- what the interface and the other parts use ----
const near = [],
  WHAT = [
    ...Object.entries(GROUPS).map(([k, g]) => ({ name: words(...g), say: PHRASES.flatMap((p, i) => (p[0] === k ? [{ i, en: p[1], th: p[2] }] : [])) })), // prettier-ignore
    { name: words('Gestures', 'ท่าทาง'), say: GESTURES.map((g) => ({ i: 'act ' + g[0], en: g[1], th: g[2] })) },
    { name: words('Together', 'ทำด้วยกัน'), say: Object.entries(DO).map(([k, w]) => ({ i: 'do ' + k, en: w[0], th: w[1] })) },
  ];
export const online = {
  get state() {
    return online.alone ? 'alone' : roomsOnly() ? 'rooms' : net.state; // 'alone' | 'joining' | 'on' | 'full' | 'closed' | 'down' | 'old' | 'rooms'
  },
  get on() {
    return net.state === 'on';
  },
  get alone() {
    return S.alone || !S.met;
  },
  /** only meet() lets anybody in for the first time */
  setAlone(yes) {
    S.alone = !!yes;
    keep();
    if (yes) leave();
  },
  get met() {
    return S.met;
  },
  /** the start page, where "Multiplayer" is chosen under a line that says what the others see, and the button "Play together": nothing else may call this */
  meet() {
    S.met = true;
    link = false;
    online.setAlone(false);
  },
  /** somebody has come by the link of a room and has to be asked first */
  get invited() {
    return link && !!room && online.alone;
  },
  /** is there an open world, where one meets strangers? If not there are only rooms, and nothing else is to be offered */
  get world() {
    return !!S.world?.ok;
  },
  get many() {
    return room && !online.room.open ? net.others.size + 1 : Math.max(net.players, net.others.size + 1); // in a room of its own only those in there
  },
  near,
  groups: WHAT,
  get said() {
    return said && performance.now() < said.till ? said.words : null; // what I said myself, for a bubble over my own head
  },
  say(w) {
    const i = w?.i ?? w;
    if (Number.isInteger(i) && PHRASES[i]) {
      net.say(i);
      said = { words: words(PHRASES[i][1], PHRASES[i][2]), till: performance.now() + 4500 };
      if (/wave|hello/.test(PHRASES[i][0])) online.act('wave');
    } else if (typeof i === 'string') {
      const [what, k] = i.split(' ');
      if (what === 'act') online.act(k);
      else if (what === 'do') offer(k);
    }
  },
  act(name) {
    gesture(name);
    if (play.mode === 'foot') play.act?.(name, GESTURES.find((g) => g[0] === name)?.[3] ?? 3);
  },
  get name() {
    return words(nameOf(S.name, 'en'), nameOf(S.name, 'th'));
  },
  rename() {
    S.name = anyName();
    keep();
    dress();
  },
  get riders() {
    return S.riders;
  },
  setRiders(k) {
    if (!RIDERS.includes(k)) return;
    S.riders = k;
    keep();
    dress();
    // whoever may not sit there any more gets off at once
    for (const o of net.others.values()) if (o.host === 'me' && (k === 'none' || (k === 'friends' && !o.friend))) net.off(o);
    if (net.riding && k !== 'all' && !net.riding.on.friend) net.off();
  },
  get mute() {
    return S.quiet;
  },
  setMute(yes) {
    S.quiet = !!yes;
    keep();
  },
  /** how many this device has hidden */
  get hidden() {
    return Math.max(no.size, net.hidden.length);
  },
  /** not to be seen, heard or met again, and the other way round */
  hide(id) {
    const o = known(id);
    if (!o) return;
    no.add(o.tag);
    write(tab, 'flyaround.no', [...no].slice(-64));
    net.block(o);
  },
  forgive() {
    no.clear();
    net.forgive();
    write(tab, 'flyaround.no', []);
    write(local, HID, []);
  },
  get room() {
    if (!room) return null;
    return { code: showCode(room.code), link: `${location.origin}${location.pathname}#${room.open && online.world ? 'meet' : 'room'}=${room.code}`, open: room.open && online.world }; // prettier-ignore
  },
  /** open: the friends of the room meet in the world of all the others instead of one of their own */
  makeRoom: ({ open = false } = {}) => enter(newCode(), open),
  joinRoom: (code, { open = false } = {}) => enter(cleanCode(code), open),
  leaveRoom() {
    room = null;
    link = false;
    write(tab, 'flyaround.room', null);
    if (/^#(room|meet)=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
  },
  get asks() {
    return question;
  },
  get game() {
    return games.mine() ?? null;
  },
  start: () => ((g) => g && games.start(g))(games.mine()),
  quit: () => ((g) => g && games.leave(g))(games.mine()),
  /** asks a friend of my room whether I may come; if they say yes I am put there. Never to a stranger */
  visit(id) {
    const o = known(id);
    if (!o?.friend || no.has(o.tag)) return false;
    if (visiting && clock.now() < visiting.till - 19000) return (hint('One moment', 'แป๊บนึงนะ', 2), true);
    visiting = { o, till: clock.now() + 30000 };
    net.visit(o);
    const n = nameOfOther(o);
    hint(`${n.en} is asked whether you may come`, `กำลังถาม ${n.th} ว่าไปหาได้ไหม`);
    return true;
  },
  /** the name of the friend who is being asked just now, or null */
  get asking() {
    return visiting && clock.now() < visiting.till ? nameOfOther(visiting.o) : null;
  },
  /** a seat in the vehicle of somebody, the first that is free */
  sit(id) {
    const o = known(id),
      s = o && freeSeat(o);
    return s ? net.ask(o, s) : false;
  },
  // for those who drive: others as boxes, and a push from me when I ran into one
  /** does somebody sit on this seat of mine? */
  seated: (seat) => net && [...net.others.values()].some((o) => o.host === 'me' && o.seat === seat),
  solids: (x, z, r, out) => others.solids(x, z, r, out),
  // ix, iz: the speed they get from it; at: { along, side } where on their vehicle, -1 .. 1; mine: [x, z] the speed I got from it
  bump(id, ix, iz, at, mine) {
    const o = known(id);
    if (!o) return;
    const t = performance.now();
    net.bump(o, ix, iz, at?.along, at?.side);
    if (mine) knocks.mine(o.tag, mine[0], mine[1], t);
    // here they give way at once, until their own page says what became of them
    if (o.view?.id && !o.host) {
      const [hl, hw] = others.halfOf(o.view.id),
        a = Math.PI / 2 - o.view.yaw,
        [l, s] = [(at?.along ?? 0) * hl, (at?.side ?? 0) * hw],
        w = turn(ix, iz, l * Math.cos(a) + s * Math.sin(a), s * Math.cos(a) - l * Math.sin(a), hl * 2, hw * 2);
      (o.answer ??= new Answer()).knock(ix, iz, t, (net.took ?? 200) + (o.track.delay ?? 200), w);
    }
  },
  // for trains, ferries and planes that are at the same place for everybody: carrier(id) -> Matrix4 to scene metres or null;
  // aboard() -> null or { id: whole number, x, y, z, yaw } where I am in there, in its own axes
  // js/th/transit/together.js fills both in
  carrier: null,
  aboard: null,
  board: null, // (id, x, z): I step in there beside somebody
  /** what my hands do just now, for whoever moves my body while I sit: null or { act, t } */
  get doing() {
    return doing();
  },
  /** does another player sit there (x, y, z: the hips, in the scene)? first: only who has the older right to it than I, when both have sat down at once */
  taken: (x, y, z, first) => others.taken(x, y, z, first ? net.tag : Infinity),
  clock,
  levels: others.levels,
  get traffic() {
    return { in: net.bytesIn, out: net.bytesOut, msgsIn: net.msgsIn, msgsOut: net.msgsOut };
  },
};
function enter(code, open, by = false) {
  if (!code) return false;
  link = by;
  room = { code, open };
  write(tab, 'flyaround.room', room);
  history.replaceState(null, '', `#${open ? 'meet' : 'room'}=${code}`);
  if (S.alone && !by) online.setAlone(false); // a link alone brings nobody in who plays alone
  return true;
}
function fromLink() {
  const m = /^#(room|meet)=([\w-]+)/.exec(location.hash),
    code = m && cleanCode(m[2]);
  if (code) enter(code, m[1] === 'meet', true);
}
const freeSeat = (o) => {
  const v = o.view;
  if (!v?.on || !v.id || v.craft || o.host || o.look.riders === 2 || (!o.friend && (o.look.riders === 1 || S.riders !== 'all')))
    return 0;
  const taken = new Set([...net.others.values()].filter((q) => q.host === o).map((q) => q.seat));
  for (let i = 1; i < others.seatsOf(v.id).length && i < 8; i++) if (!taken.has(i)) return i;
  return 0;
};
function leave() {
  net.leave();
  others.clear();
  near.length = 0;
  question = visiting = null;
}

// ---- once a frame ----
const own = { on: false, id: null, matrix: null, yaw: 0 };
function people(dt) {
  if (done) return;
  done = true;
  const s = mine(dt, { bird: ctx.mods?.bird, aboard: online.aboard?.() ?? null });
  net.step(s, dt);
  const R = play.mode === 'drive' ? play.ride : null,
    m = R?.matrix;
  own.on = !!m;
  if (m) {
    own.id = R.id;
    own.matrix = m.elements ? m : (own.m4 ??= ctx.E.camera.matrix.clone()).fromArray(m);
    own.yaw = s.yaw;
  }
  others.settle(net.others, dt, ctx.E.camera.position, { carrier: online.carrier, hidden: (o) => no.has(o.tag), mine: own });
}
// whoever sleeps till morning in the open world has a clock of their own from then on (js/play/sleep.js): one line for them, and one for whoever is near
const SLEEP = ACTS.indexOf('sleep');
let asleep = false;
function sleepers(now) {
  if (S.quiet || room) return void (asleep = false);
  const close = [...net.others.values()].filter(
      (o) => o.look && o.s && !no.has(o.tag) && Math.hypot(o.s.E - me.E, o.s.N - me.N) < 30,
    ),
    was = asleep;
  asleep = play.mode === 'sleep';
  if (asleep && !was && close.length) hint('You sleep till morning. Your clocks differ until you meet in a room', 'คุณหลับถึงเช้า เวลาของคุณกับคนอื่นจะต่างกัน จนกว่าจะเจอกันในห้อง', 6); // prettier-ignore
  for (const o of close) {
    if (o.s.act !== SLEEP || now < (o.slept ?? 0)) continue;
    o.slept = now + 600e3;
    const n = nameOfOther(o);
    hint(
      `${n.en} sleeps till morning. Your clocks differ until you meet in a room`,
      `${n.th} หลับถึงเช้า เวลาของคุณสองคนจะต่างกัน จนกว่าจะเจอกันในห้อง`,
      6,
    );
  }
}
let slow = 0;
const names = [];
function now_and_then(dt) {
  const now = clock.now(),
    c = ctx.E.camera.position;
  dress();
  if (question && now > question.till) refuse();
  if (visiting && now > visiting.till) ((visiting = null), hint('No answer', 'ไม่มีคำตอบ'));
  evenings(now);
  story(now);
  if (beside) toThem(now);
  apart();
  sleepers(now);
  const g = games.mine();
  if (g?.soon && now > g.soon) ((g.soon = 0), games.start(g));
  // somebody who leads: the way there is asked for again when it has got far enough
  if (g?.game === 'convoy' && g.by !== 'me' && Math.hypot(g.E - (g.wE ?? 1e9), g.N - (g.wN ?? 1e9)) > 200) {
    [g.wE, g.wN] = [g.E, g.N];
    hud?.goal?.(g.E, g.N, nameOfOther(g.by));
  }
  if (g?.game === 'taxi' && g.driver === 'me' && !g.seated && g.by.host === 'me') {
    g.seated = true;
    hud?.goal?.(g.E, g.N, nameOfOther(g.by));
  }
  // whose name can be read: nobody behind a wall, and in every direction only the nearest, or the names of a crowd lie on top of each other
  names.length = 0;
  const says = (o) => o.sayTill > performance.now();
  for (const o of [...net.others.values()]
    .filter((q) => q.view?.on && q.d < 60)
    .sort((p, q) => says(q) - says(p) || q.friend - p.friend || p.d - q.d)) {
    const v = o.view,
      far = Math.max(1, Math.hypot(v.x - c.x, v.z - c.z)),
      side = Math.atan2(v.x - c.x, c.z - v.z),
      up = (v.y + 2.1 - c.y) / far,
      room = v.seen ? 0.2 : 0.24; // who has a name keeps it a little longer
    v.seen = o.friend || (solid.ray(c.x, c.y, c.z, v.x, v.y + 1.8, v.z) > 0.97 && !names.some(([a, u, high]) => up > u - 0.05 && up < u + high && Math.abs(wrap(a - side)) < room)); // prettier-ignore
    if (v.seen || says(o)) names.push([side, up, says(o) ? 0.16 : 0.05]); // a bubble reaches higher than a name
  }
  if (!hud) import('../hud/index.js').then((h) => (hud = h.hud), () => (hud ??= {})); // prettier-ignore
  if (!purse) import('../hud/save.js').then((h) => (purse = h.purse), () => (purse ??= {})); // prettier-ignore
}
export function update(dt) {
  if (!net) return;
  const m = play.mode,
    i = play.input ?? {};
  // is anybody there? Whoever has stood still for a quarter of an hour gives up the place for others
  const busy = i.move?.[0] || i.move?.[1] || i.look?.[0] || i.look?.[1] || i.gas || i.steer || i.use || me.vE || me.vN;
  quiet = busy ? 0 : quiet + dt;
  if (busy) rest = false;
  else if (quiet > 900) rest = true;
  inMap = m === 'map' ? inMap + dt : 0;
  const want = !online.alone && !rest && !document.hidden && !roomsOnly() && (m !== 'map' || !!room || (net.want && inMap < 180));
  if (!want) {
    if (net.want) (leave(), forget());
    done = false;
    return;
  }
  // this page is older than the server: asking again would not help, and every picture would ask
  if (net.state === 'old') return void (near.length = 0);
  if (!net.want || (net.code || '') !== (room?.code ?? '') || net.open !== !!room?.open) {
    forget();
    const [E, N] = toCountry(play.me.x, play.me.z);
    net.look = look();
    dressed = JSON.stringify(net.look);
    net.join({ E, N, code: room?.code ?? '', open: !!room?.open });
  }
  people(dt);
  done = false;
  others.traffic(dt);
  others.draw(net.others, dt, { riding: net.riding?.on, mine: own, people: ctx.mods?.people });
  games.step(me, net.riding?.on);
  if ((slow -= dt) < 0) {
    slow = 0.4;
    now_and_then(dt);
  }
  if (net.others.size) games.had = true;
  else if (net.state === 'on') games.had = false;
  // the list for the interface, in place
  const now = performance.now();
  let n = 0;
  for (const o of net.others.values()) {
    if (!o.look || !o.s || no.has(o.tag)) continue;
    const v = o.view,
      p = (near[n] ??= {});
    n++;
    p.id = o.tag;
    if (p.of !== o.look) ((p.of = o.look), (p.name = nameOfOther(o)));
    if (v?.on) ((p.E = v.x + O.x), (p.N = -v.z - O.z), (p.y = v.y - (o.host ? 0.8 : 0)));
    else ((p.E = o.s.E), (p.N = o.s.N), (p.y = o.s.y));
    p.d = o.d;
    p.yaw = v?.on ? v.yaw : o.s.yaw;
    p.friend = o.friend;
    p.colour = o.look.colour;
    p.away = o.s.mode === MODE.away; // looks at the map just now
    p.seen = !p.away && (v?.seen ?? true); // nothing stands between
    p.vehicle = v?.id ?? null;
    p.say = o.say && now < o.sayTill ? o.say : null;
    // somebody honks
    const horn = !!(o.s.bits & BIT.horn);
    if (horn && !o.horn && o.d < 200 && !S.quiet && v?.on && now > (o.honked ?? 0) + 1200) ((o.honked = now), play.tell('honk', v.x, v.y, v.z, v.id)); // prettier-ignore
    o.horn = horn;
  }
  near.length = n;
}
export async function init(c) {
  // the clock is for everybody, with or without company
  if (!here) askTime();
  if (!url || net || (c.still && !query)) return null; // pictures have nobody else in them unless they ask for it
  ctx = c;
  ctx.mods ??= (await import('../../mods.js')).mods;
  net = new Net({ url, clock, secret, device, hidden: marks(), look: look() });
  games = new Together({ net, clock, tell: told, fits });
  play.online = online;
  play.on('evening', evening);
  others.init({
    play,
    Tr: c.Tr,
    push: (o, ix, iz) => net.bump(o, ix, iz),
    passes: (o) => knocks.passes(o.tag, performance.now()),
  });
  ride.init({ net, step: people, left: () => games.of('story')?.by !== 'me' && games.of('story') && games.leave(games.of('story')) }); // prettier-ignore
  room = read(tab, 'flyaround.room');
  if (room && !cleanCode(room.code)) room = null;
  fromLink();
  addEventListener('hashchange', fromLink);
  hooks.shift.push(others.shift);
  document.addEventListener('visibilitychange', () => {
    clearTimeout(hidden);
    if (document.hidden) hidden = setTimeout(() => net.want && (leave(), forget()), 60e3);
  });
  if (!old) write(local, 'flyaround.device', [...device]);
  // The line in the middle of the game: a word only to somebody who was not alone, one when it goes and one when all is well again
  const ALONE = {
    slow: ['The line is slow. The others stand still for a while, you can go on.', 'สัญญาณช้า คนอื่นจะหยุดนิ่งสักพัก คุณเล่นต่อได้เลย'],
    joining: ['The line to the others is gone. You go on alone until it is back.', 'หลุดจากคนอื่นแล้ว เล่นคนเดียวต่อไปก่อนจนกว่าจะต่อได้อีก'],
    full: [
      'There are too many people about just now. You go on alone until there is room.',
      'ตอนนี้คนเต็มแล้ว เล่นคนเดียวไปก่อนจนกว่าจะมีที่ว่าง',
    ],
    closed: ['The others are back tomorrow. You go on alone.', 'เจอคนอื่นได้อีกทีพรุ่งนี้ เล่นคนเดียวต่อได้ตามปกติ'],
  };
  ALONE.down = ALONE.joining;
  let missed = null, // what I have been told of it
    soon = 0;
  const lost = (why, wait) => {
    clearTimeout(soon);
    soon = setTimeout(() => missed !== why && ALONE[why] && net.want && ((missed = why), hint(...ALONE[why], 7)), wait);
  };
  const well = () => {
    clearTimeout(soon);
    if (missed) hint('You are with the others again', 'กลับมาอยู่กับคนอื่นแล้ว');
    missed = null;
  };
  net.on('slow', (slow) => (slow ? lost('slow', 0) : well()));
  net.on('state', (state, was) => {
    if (state === 'on') well();
    else if (state === 'alone' || state === 'old') ((missed = null), clearTimeout(soon));
    else if (missed || (was === 'on' && (room || games.had))) lost(state, state === 'joining' || state === 'down' ? 6000 : 0);
    // what the server says about an open world
    if (net.state === 'on' || net.state === 'rooms')
      ((S.world = { ok: net.state === 'on' && net.world, at: Date.now() }), keep());
    play.tell('online', online.state);
  });
  net.on('hidden', (L) => write(local, HID, [...new Set([...marks(), ...L])].slice(-HIDDEN)));
  net.on('visit', visits);
  net.on('join', (o) => {
    if (no.has(o.tag)) return void net.block(o);
    if (o.friend && tonight?.mine) tonight.due = true;
    if (o.friend) hint(`${nameOfOther(o).en} is here`, `${nameOfOther(o).th} มาแล้ว`);
  });
  net.on('say', (o, n) => {
    if (S.quiet || no.has(o.tag) || !PHRASES[n]) return;
    o.say = words(PHRASES[n][1], PHRASES[n][2]);
    o.sayTill = performance.now() + 5000;
    if (o.look) play.tell('player', nameOfOther(o), o.say); // for those who listen instead of looking
  });
  net.on('answer', (why) => {
    if (games.of('story') && games.of('story').by !== 'me') return; // the page asked by itself and asks again
    const w = { no: ['There is no seat free', 'ไม่มีที่ว่าง'], far: ['Too far away', 'ไกลไป'], taken: ['That seat is taken', 'ที่นั่งนี้มีคนแล้ว'], closed: ['They would rather ride alone', 'เขาอยากไปคนเดียว'] }[WHY[why]]; // prettier-ignore
    if (w) hint(...w);
  });
  // somebody ran into me: a little push, and whoever makes a sport of it goes through me from then on
  net.on('bump', (o, x, z, along, side) => {
    const t = performance.now();
    o.pushes = (o.pushes ?? 0) * Math.exp((o.pushed ?? t) / 20e3 - t / 20e3) + 1;
    o.pushed = t;
    // (friends may bang about as they like)
    if (o.pushes > (o.friend ? 60 : 5)) o.ghost = true;
    if (o.ghost || no.has(o.tag) || play.mode !== 'drive') return;
    const rest = knocks.told(o.tag, x, z, t);
    if (!rest) return;
    const k = Math.min(1, (o.friend ? 15 : 4) / Math.max(0.01, Math.hypot(...rest)));
    play.tell('pushed', rest[0] * k, rest[1] * k, 'player' + o.tag, { along, side });
  });
  // a seat beside a friend is offered like any other door
  play.use?.('player', (m, reach) => {
    let best = null;
    for (const o of others.nearest()) {
      const v = o.view;
      if (!v.id || !v.on || Math.hypot(o.s.vE, o.s.vN) > 2) continue;
      const [hl, hw] = others.halfOf(v.id),
        dx = m.x - v.x,
        dz = m.z - v.z,
        a = Math.max(0, Math.abs(dx * Math.sin(v.yaw) - dz * Math.cos(v.yaw)) - hl),
        b = Math.max(0, Math.abs(dx * Math.cos(v.yaw) + dz * Math.sin(v.yaw)) - hw),
        d = Math.hypot(a, b),
        seat = d < reach && Math.abs(m.y - v.y) < 2.5 ? freeSeat(o) : 0;
      if (seat && (!best || d < best.d))
        best = { id: 'in', ...nameOfOther(o), astride: play.vehicles?.astride?.(v.id), d, go: () => net.ask(o, seat) };
    }
    return best;
  });
  play.movers?.push((x, z, r, out) => net.want && others.solids(x, z, r, out, true));
  import('../vehicles-specs.js').then(
    (s) => {
      if (s.LIST?.length) kinds.list = s.LIST;
      kinds.specs = s.SPECS ?? {};
    },
    () => {}, // not there yet: the list in me.js
  );
  return online;
}
export { clock };
