// Everything between the player and the world. This file ties the parts together and decides what is said when; how it looks is in
// screen.js, touch.js, play.css. js/mods.js calls init(ctx) and update(dt).
import { play } from '../index.js';
import * as input from '../input.js';
import { inner } from '../camera.js';
import { hands, onHand, buzz } from '../input.js';
import { toCountry, toScene, O } from '../../land/frame.js';
import { screen } from './screen.js';
import { thumbs } from './touch.js';
import { Mini } from './mini.js';
import { desk } from './desk.js';
import { way, lead, stop, follow, onWay, behind } from './way.js';
import { begin as tour } from './tour.js';
import { kept, keep, once, onMoney } from './save.js';
import { WORDS, t, own, tight, onTongue, metres, minutes, money, lang } from './say.js';
import { panels } from './panels.js';
import * as todo from './todo.js';
import { first, begin, hand, tick as firstTick, choosy, allowed, settling } from './first.js';
import { covered } from '../../clouds.js';
import { sightAt } from './jobs.js';
import { Line } from './line3d.js';
import { Over } from './over.js';
import { talkBox } from './talk.js';
import { storyBoard } from './story.js';
import { folks } from './folks.js';
import { dial } from './dial.js';
const { hypot, round, abs, max, min } = Math,
  body = document.body.classList;
let ctx = null,
  S = null,
  mini = null,
  line = null,
  box = null,
  board = null,
  tuner = null, // the radio
  sights = null, // where one could fly
  flownAt = 0,
  crowd = null, // people and players round you
  pads = null;
// the player in country metres: what every part of the interface goes by
export const me = { E: 0, N: 0, y: 0, yaw: 0, look: 0, speed: 0, mode: 'map', out: false, by: 'foot' };
export const hud = {
  way,
  place: { road: null, district: null, province: null },
  marks: [], // { E, N, kind, label } others may add their own: shown on the small and the large map
  goal: (E, N, name, o) => lead(E, N, name, me, me.by, o),
  stop: () => stop(),
  say: (words, sec) => S?.line(typeof words === 'string' ? words : own(words), sec),
  caption: (name, under, sec) => S?.caption(name, under, sec),
  task: null, // { title, words, clock, late, quit: words or false, leave() }: what somebody else (a mission) wants done; comes before the small jobs
  story: null, // a mission that is being played, see story.js
  talk: null, // somebody in the street: { name, words, second, choices, more, pick(i) }, see talk.js
  over: null, // words that stand in the world, see over.js
  panel: null, // the name of the open panel
};
// how a vehicle finds its way
const BY = { scooter: 'scooter', bike: 'scooter', motorbike: 'scooter', tuktuk: 'tuktuk', cycle: 'cycle', bicycle: 'cycle' };

export async function init(c) {
  if (c.still && !new URLSearchParams(location.search).has('hud')) return;
  ctx = c;
  ctx.mods ??= (await import('../../mods.js')).mods;
  S = screen();
  hud.S = S;
  const canvas = (ctx.canvas = document.getElementById('c'));
  input.init(canvas);
  play.read = input.read;
  pads = thumbs(canvas, S.root);
  mini = new Mini(S.$('mini').querySelector('canvas'));
  if (matchMedia('(pointer: coarse)').matches) hands.kind = 'touch';
  S.root.dataset.hand = hands.kind;
  // the connection goes: said again now and then, when nothing else is to be read, and once when it is back
  let gone = false;
  setInterval(() => {
    if (navigator.onLine === false) {
      if (!S.busy()) S.line(t('offline'), gone ? 6 : 10);
      gone = true;
    } else if (gone) ((gone = false), S.line(t('online'), 4));
  }, 2000);
  onHand('kind', (k) => ((S.root.dataset.hand = k), hint(), hand()));
  play.on('mode', (m, was) => mode(m, was));
  play.on('hint', (w, sec) => S.line(own(w), sec));
  play.on('place', () => (falling = 0));
  play.on('brought', brought);
  // others first: what lies at hand is nearer than something that has yet to come
  play.use('fetch', () =>
    S.tukOn() ? { id: 'fetch', d: 90, say: { en: WORDS.fetch[0], th: WORDS.fetch[1] }, go: fetch } : null,
  );
  S.$('tuk').onclick = fetch;
  play.on('bump', (p = 0.5) => buzz(p, 60 + 120 * p));
  onMoney((n, d, why) => S.money(money(n), d ? (d > 0 ? '+' : '−') + money(abs(d)) : '', why));
  onWay((w) => {
    S.root.classList.toggle('led', !!way.goal);
    if (w === 'none' && !way.goal?.hold) S.line(t('no_way'), 6);
    if (w === 'there' && !way.last?.why) (S.turn(null), S.caption(way.last.name || t('arrive'), t('arrive'), 4));
  });
  onTongue(() => (pads.words(), (told = ''), (S.root.lang = lang())));
  hud.over = new Over(S.root, ctx.E.camera);
  box = talkBox(S.root);
  board = storyBoard(S.root, box);
  hud.over.add('marks', () => (hud.story?.ui.wide ? [] : board.marks(hud.story).filter((m) => !m.quiet)).map((m) => ({ ...m, kind: 'go', h: (m.h || 0) + 2.4, y: m.floor ? m.y + 2.4 : m.y, words: m.name }))); // prettier-ignore
  hud.over.add('mine', () => (mine && !hud.story && mine.d > 3 ? [mine] : []));
  begin({ me, S, hud });
  crowd = folks({ S, hud });
  tuner = hud.radio = dial({ S, ctx });
  if (ctx.E.scene) line = new Line(ctx.E);
  todo.begin({ me, S, ctx });
  sights = tour({ S });
  hud.over.add('tour', () => sights.marks());
  Object.assign(hud, panels({ me, S, ctx, hud }));
  document.addEventListener('gesturestart', (e) => me.out && e.preventDefault()); // iPhones zoom whatever they are told
}

// ---- in and out of the world ----
const OUT = new Set(['map', 'fly']);
function mode(m, was) {
  const out = !OUT.has(m);
  if (out !== me.out) {
    me.out = out;
    falling = out ? performance.now() + 25000 : 0;
    body.toggle('play', out);
    S.root.hidden = !out;
    input.live(out);
    if (out) {
      S.root.classList.remove('quiet', 'air');
      input.grab();
    } else (S.keys(null), pads.free());
  }
  me.mode = m;
  if (out) hint(m, was);
}
// how it is done, said once for each way of getting about and each kind of hand
let coming = false,
  hintDue = 0,
  falling = 0; // until when one may still be on the way down: nobody reads how to walk in mid-air
const landing = (now) => covered() || (now < falling && !(play.ride?.way >= 1));
// and the first picture of a place is looked at for a moment before anything is offered in it
const QUIET = 2500;
let cloudy = 0;
const settled = (now) => (landing(now) && (cloudy = now + QUIET), now >= cloudy);
// the vehicle itself may still be on its way
const activity = () => (play.ride || play.mode === 'drive' ? 'drive' : 'foot');
const guest = () => play.mode === 'aboard' || !!play.ride?.guest; // somebody else drives: nothing to be told about pedals
function hint() {
  if (!me.out || first.on || guest()) return; // a newcomer is shown it, see first.js
  const m = activity(),
    h = hands.kind;
  if (kept.told[`how-${m}-${h}`]) return;
  hintDue = performance.now() + 1400;
}
function giveHint() {
  if (guest()) return;
  const m = activity(),
    h = hands.kind;
  if (!once(`how-${m}-${h}`)) return;
  if (h === 'touch') return S.line(t(m === 'drive' && hands.tilt !== null ? 't_tilt' : 't_' + m), 7);
  if (h === 'pad') return S.line(t('p_' + m), 8);
  const W = [['W', 'A', 'S', 'D'], t(m === 'drive' ? 'h_drive' : 'h_walk')];
  // three things, no more: the rest is in the settings, for those who look for it
  S.keys(
    m === 'drive'
      ? [W, [['E'], t(play.vehicles?.astride?.(play.ride?.id) ? 'h_off' : 'h_out')], [['Q'], t('h_radio')]]
      : [W, [['E'], t('h_in')], [['M'], t('h_map')]],
    14,
  );
}

// ---- the minute after the first steps: one line on what one could do now, once and never again ----
const LOOK_ROUND = 40000, // so long nobody is spoken to
  CALM = 7000; // and so long nothing else may have been written
let since = 0,
  loud = 0;
function fetch() {
  S.tuk(0);
  play.vehicles?.bring?.('tuktuk');
}
function invite(now) {
  if (S.tukOn() && (activity() !== 'foot' || mine || hud.story || way.goal || todo.jobs.now)) S.tuk(0);
  if (kept.told.could || !me.out || first.on) return;
  // whoever has found something needs no advice
  if (hud.story || play.ride || way.goal || mine || todo.jobs.now) return void once('could');
  since ||= now;
  if (S.busy() || now < falling || hintDue) loud = now;
  if (now - since < LOOK_ROUND || now - loud < CALM || activity() !== 'foot' || play.offer) return;
  once('could');
  const near = hud.marks.some((m) => m.story && hypot(m.E - me.E, m.N - me.N) < 900);
  if (near) return S.line(t('could_story'), 8);
  // no words, and nothing in the middle: its picture at the edge, to be pressed
  S.tuk(6);
}

// ---- what was taken out of the garage and stands on the street ----
let mine = null;
function brought(id, p) {
  const [E, N] = toCountry(p.x, p.z);
  mine = {
    E,
    N,
    id,
    kind: 'go',
    h: 2.6,
    d: hypot(E - me.E, N - me.N),
    words: play.vehicles.list.find((v) => v.id === id)?.label,
  };
  // farther off vehicles.js says so itself
  if (mine.d > 6 && mine.d <= 25) (S.line(t('waits'), 5), (mine.told = true));
}
function mineNow() {
  if (!mine) return;
  mine.d = hypot(mine.E - me.E, mine.N - me.N);
  if (mine.told && (mine.d < 7 || play.mode !== 'foot')) ((mine.told = false), S.line('', 0));
  if (play.mode !== 'foot' || mine.d > 400) mine = null;
}

// ---- where that is ----
let whereDue = 0,
  told = '',
  toldRoad = '',
  roadAt = 0;
let whereAt = null; // where that was asked last: whoever stands still need not ask again, and the helper can go
async function look(now) {
  whereDue = now + 900;
  if (whereAt && Math.hypot(me.E - whereAt[0], me.N - whereAt[1]) < 12) return;
  const at = [me.E, me.N],
    far = () => Math.hypot(me.E - at[0], me.N - at[1]) > 1000;
  if (whereAt && Math.hypot(at[0] - whereAt[0], at[1] - whereAt[1]) > 1000) S.left();
  whereAt = at;
  let w;
  try {
    w = await desk.where(me.E, me.N);
  } catch {
    whereAt = null;
    whereDue = now + 8000;
    return;
  }
  if (far()) return void (whereDue = 0); // gone meanwhile: that was the other end of the country
  const p = hud.place;
  p.road = w.road;
  p.district = w.district;
  p.province = w.province;
  // the district round the main town bears the name of the province: once is enough
  const twice = own(w.district)?.endsWith(own(w.province) || '?'),
    area = twice ? own(w.district) : [own(w.district), own(w.province)].filter(Boolean).join(', '),
    key = own(w.district) + '|' + own(w.province);
  // come into another district: its name, large, as at the beginning of a chapter
  if ((w.district || w.province) && key !== told && me.out && !landing(now)) {
    const begun = !told;
    told = key;
    // an island or a sight goes by its own name, not by that of the district on the mainland which it belongs to
    const s = sightAt(me.E, me.N);
    if (!first.on)
      S.caption(
        s ? [s.name, s.th] : w.district || w.province,
        s ? area : w.district && !twice ? own(w.province) : '',
        begun ? 4 : 5,
      );
    play.tell('district', p);
  }
  const r = own(w.road);
  if (r !== toldRoad) ((toldRoad = r), (roadAt = now));
  // off the roads nothing: the name of the district has just stood there in large letters
  S.road(w.road, own(w.road) ? area : '');
}

// a way the mission knows itself, where no map of the streets has one: [[E, N], ...]
function known(way) {
  const line = Float64Array.from(way.flat()),
    n = way.length - 1;
  let length = 0;
  for (let i = 0; i < n; i++) length += Math.hypot(way[i + 1][0] - way[i][0], way[i + 1][1] - way[i][1]);
  return {
    line,
    length,
    seconds: length / 4.5,
    steps: [{ kind: 'arrive', at: length, i: n, E: way[n][0], N: way[n][1] }],
    parts: [],
  };
}
// a mission asks for the way to a place; when it is over, so is that
let shownTo = '';
function shown(r) {
  if (r?.wet) r = null; // no street leads over the water: the mark and the small map do
  const key = r ? [r.E, r.N].map(round).join() : '';
  if (key === shownTo) return;
  if (r) lead(r.E, r.N, '', me, r.by || me.by, { quiet: true, hold: true, route: r.line ? known(r.line) : null });
  else if (way.goal?.hold) stop();
  shownTo = key;
}

// ---- once a frame ----
let side = null, // what a mission has written at the side
  quiet = false,
  back = false, // the way goes on behind one
  slow = 0;
let invited = false; // asked once, not again and again
export function update(dt) {
  if (!S) return;
  const now = performance.now(),
    bird = ctx.mods?.bird,
    air = !me.out && !!bird?.flying?.() && (!bird.state.auto || !!hud.story);
  if (!input.wasRead()) (input.read(dt), input.wasRead());
  if (!me.out && !air) {
    line?.draw(way, me, dt, null, false);
    if (!S.root.hidden) S.root.hidden = true;
    return;
  }
  if (air) {
    // the page's own flight: only the small map comes along
    const p = bird.state.p,
      v = bird.state.vel;
    [me.E, me.N] = toCountry(p.x, p.z);
    me.y = p.y;
    me.yaw = me.look = -bird.state.yaw;
    me.speed = v ? hypot(v.x, v.z) : bird.state.v || 0;
    me.by = 'foot';
    if (S.root.hidden) ((S.root.hidden = false), S.root.classList.add('air'));
  } else {
    const p = play.me;
    [me.E, me.N] = toCountry(p.x, p.z);
    me.y = p.y;
    me.yaw = p.yaw;
    me.speed = hypot(p.vx, p.vz);
    me.look = play.view?.yaw ?? p.yaw; // where the camera looks
    me.by = play.ride ? BY[play.ride.kind] || 'car' : 'foot';
  }
  if (me.out) tuner.draw(dt, now);
  if (hud.panel) return;
  // come by a friend's link: nobody is let in before they have read what the others see and said yes
  if (me.out && !hud.story && !invited && play.online?.invited) ((invited = true), hud.showMenu('together'));
  follow(me, me.by, dt, now);
  if (me.out && !hud.story && !first.on) (todo.jobs.tick(dt), todo.finds.tick(me, dt));
  const marks = hud.story ? board.marks(hud.story) : null;
  line?.draw(way, me, dt, marks?.find((m) => !m.peak) ?? todo.ring(), me.out);
  side = board.draw(hud.story);
  // a story in the air begins with a tuk-tuk that flies by itself: until somebody steers, how that is done is all there is to say
  if (side && air && bird.state.auto) side = { ...side, words: t('steer_' + hands.kind) };
  shown(hud.story?.ui?.route);
  if (!hud.story?.ui.line && !hud.story?.ui.ask) {
    const q = hud.talk || crowd.talk();
    box.show(q, q?.pick);
    hud.facing = !!play.folk?.with; // the camera looks over the shoulder at whom one talks with, see js/play/index.js
  } else hud.facing = false;
  hud.over.draw(me);
  if (kept.set.mini) mini.draw(sight(), dt);
  if ((slow -= dt) > 0) return;
  slow = 0.1;
  // ten times a second is enough for words
  if (now > whereDue) look(now);
  if (hintDue && now > hintDue && now > falling) ((hintDue = 0), giveHint());
  choosy(play.folk);
  firstTick(0.1);
  sights.tick(me, !me.out && !hud.story && !way.goal, min(1, (now - flownAt) / 1000));
  flownAt = now;
  invite(now);
  S.tick(now);
  mineNow();
  words(now);
}
const view = { E: 0, N: 0, yaw: 0, me: 0, speed: 0, line: null, from: 0, on: null, marks: [], stamp: 0 };
function sight() {
  view.E = me.E;
  view.N = me.N;
  view.speed = me.speed;
  view.yaw = play.ride ? me.yaw : me.look;
  view.me = me.yaw;
  view.line = way.route?.line || null;
  view.from = way.now?.i || 0;
  const M = (view.marks = []);
  if (way.goal) M.push({ E: way.goal.E, N: way.goal.N, kind: 'goal' });
  if (!me.out) for (const p of sights.marks()) M.push({ E: p.E, N: p.N, kind: 'goal' });
  for (const p of kept.pins) M.push({ E: p[0], N: p[1], kind: 'pin' });
  if (mine) M.push({ E: mine.E, N: mine.N, kind: 'ride' });
  // of those who have a story to tell only the nearest, or the rim is full of them; the large map has them all
  let teller = play.story?.giver ?? null,
    near = 1 / 0;
  for (const m of hud.marks) {
    if (!m.story) {
      M.push(m);
      continue;
    }
    const d = play.story?.giver ? 1 / 0 : hypot(m.E - me.E, m.N - me.N);
    if (d < near) ((near = d), (teller = m));
  }
  if (teller && !hud.story && !first.on) M.push({ ...teller, kind: 'tale' });
  if (play.online) M.push(...crowd.marks());
  if (hud.story) M.push(...board.marks(hud.story));
  else if (me.out && !first.on) M.push(...todo.marksOf());
  return view;
}
export const hourWords = (h) => {
  const m = round(h * 60) % 1440;
  return String((m / 60) | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
};
// how to get out: always until somebody has done it once, later when it has gone no faster than one walks for two seconds: let go, it rolls on for long
let stood = 0,
  sat = false;
function wayOut(now) {
  if (play.mode !== 'drive' || !play.ride) {
    if (sat && play.mode === 'foot') once('out');
    return ((sat = false), (stood = 0), '');
  }
  sat = true;
  if (settling()) return '';
  if (play.ride.way < 1) return ''; // still at the door: a press would do nothing
  // nobody gets out at speed
  if (me.speed > 2) return ((stood = 0), '');
  stood ||= now;
  return now - stood > (kept.told.out ? 2000 : 700) ? t(play.vehicles?.astride?.(play.ride.id) ? 'get_off' : 'out') : '';
}
// whoever sits in a train, a bus or somebody else's tuk-tuk reads where it goes
function aboard() {
  const T = play.mode === 'aboard' ? play.transit?.riding?.()?.trip : null;
  if (!T?.to) return null;
  // on rails and on the water the next stop is what one wants to know, and the line says where it goes
  const next = play.transit.nextStop?.();
  if (next) return { title: own(play.ride.label), words: own(next), quit: false };
  return { title: own(T.label), words: T.kind === 'road' && !T.naps ? t('no_stop') : t('bound_for', { name: own(T.to) }), quit: false }; // prettier-ignore
}
// up a wall, a ladder or a flight of stairs
let height = [0, 0],
  rose = -1e9;
function climbing(now) {
  const [y, at] = height;
  if (now - at > 400) {
    if (play.mode === 'foot' && now - at < 3000 && abs(me.y - y) / (now - at) > 2e-4) rose = now;
    height = [me.y, now];
  }
  return play.body?.mode === 'climb' || now - rose < 1500;
}
const flownOn = () => play.mode === 'fly' && ['say', 'wait', 'fly'].includes(play.story?.run?.step_?.do);
function words(now) {
  if (!me.out) {
    // in the air the third word of the wings says where one would come down, the same as the hint for a keyboard (js/play/below.js)
    // (a story that wants somebody to fly on does not hold out the roof below to them)
    const o = play.offer?.id === 'down' && !flownOn() ? play.offer : null,
      b = document.getElementById('land'),
      w = o ? own(o.say) : t('f_land');
    if (b.textContent !== w) b.textContent = w;
    b.classList.toggle('can', !!o);
  }
  const R = play.ride,
    driving = !!R;
  S.root.classList.toggle('driving', driving);
  S.dial(
    driving ? round(R.kmh ?? me.speed * 3.6) : null,
    t('kmh'),
    driving && R.gear === 'R' ? 'R' : null, // which gear it is in is the gearbox's business
    driving ? (R.revs ?? null) : null,
  );
  if (me.speed > 1.5) S.moving(now); // they have found out
  S.now(hourWords(ctx.E?.hour ?? 12), t(ctx.mods?.weather?.word?.() || 'clear'));
  S.root.classList.toggle('cloudy', covered());
  // the lamps are offered when there is a use for them
  const h = ctx.E?.hour ?? 12;
  S.root.classList.toggle('bright', h > 6.7 && h < 17.7 && (ctx.mods?.weather?.word?.() || 'clear') === 'clear');
  // what the third button would do
  const o = settled(now) && allowed(play.offer) && !(play.offer?.id === 'down' && flownOn()) ? play.offer : null,
    verb =
      !o || o.id === 'fetch' // its button stands at the edge
        ? ''
        : o.say
          ? own(o.say)
          : o.id === 'in' && own(o)
            ? t(o.astride ? 'on_name' : 'in_name', { name: own(o) })
            : WORDS[o.id]
              ? t(o.id)
              : own(o); // whoever offers something new brings its words along
  const out = wayOut(now), // asked always: it takes note of who has got out
    leave = o || now < cloudy ? '' : out;
  const key = hands.kind === 'pad' ? 'X' : 'E';
  S.tukKey(o?.id === 'fetch' && hands.kind !== 'touch' ? key : '');
  const also = verb && o?.also ? tight(own(o.also)) : '';
  S.ask(
    key,
    o && o.id !== 'out' ? tight(verb) : S.$('keys').classList.contains('on') ? '' : leave,
    hands.kind === 'pad' ? 'A' : t('space'),
    also,
  ); // the row of keys says it already
  pads.show(
    play.mode === 'foot' && play.body?.mode === 'swim' ? 'swim' : play.mode,
    tight(verb || leave),
    also && { words: also, wish: o.also.by },
  );
  S.root.classList.toggle('facing', !!hud.facing);
  if (hud.facing) S.root.classList.toggle('mirror', inner().hand < 0); // over the left shoulder: the player stands on the right
  S.hush = climbing(now);
  // the next corner
  const n = way.now;
  if (way.goal && n?.step) {
    back = behind(me.E, me.N, play.mode === 'foot' ? me.look : me.yaw, back) && me.speed < 8;
    const s = n.step,
      last = s.kind === 'arrive',
      soon = n.to < 1200 || last,
      to = own(s.name) || own(s.ref),
      name = to === own(hud.place.road) ? '' : to; // on the same road: which way is enough
    if (back) S.turn('uturn', '', t('turn_round'));
    else
      S.turn(
        soon ? s.kind : 'straight',
        metres(last ? n.left : n.to),
        last
          ? own(way.goal.name) || minutes(n.eta)
          : [soon ? (name ? t('onto', { name }) : t(s.kind)) : '', `${metres(n.left)}, ${minutes(n.eta)}`].filter(Boolean)[0],
      );
  } else if (way.goal && way.none) S.turn('arrive', metres(way.straight || 0), own(way.goal.name) || '');
  else if (way.goal) S.turn('straight', '', t('finding'));
  else S.turn(null);
  const task = side || hud.task || aboard() || (me.out ? todo.atHand() || crowd.game() : sights.task(me));
  S.task(task);
  if (!first.on && !landing(now)) todo.visit(now, hud.place.province);
  // standing about, nothing asked: the picture alone
  const idle = hands.at > 14 && me.speed < 0.4 && !way.goal && !task && !mine && !first.on;
  if (idle !== quiet) S.root.classList.toggle('quiet', (quiet = idle));
  // on the way down there is nothing to steer yet
  const down = landing(now);
  if (down !== coming) S.root.classList.toggle('coming', (coming = down));
}
