// The stories, tied to the page. js/mods.js calls init(ctx) once and update(dt) every frame.
//
//   story.start(id)        begin, or go on where it was left       story.quit()      leave it; it keeps its place
//   story.run              the Run that is on (engine.js), or null  story.book        the ledger (book.js): done, returned, what is open
//   story.share() / adopt(o)   for playing together: a small object that says how far the party is, see README.md
import { play } from '../index.js';
import { hud } from '../hud/index.js';
import * as world from './world.js';
import { Lanterns } from './lanterns.js';
import { Parade } from './parade.js';
import { Fleet } from './fleet.js';
import { Kite } from './kite.js';
import { Pupils } from './pupils.js';
import { light } from '../../th/bang-bao-light/light.js';
import { Rocket } from './rocket.js';
import { Fireballs } from './fireballs.js';
import { Guest, word } from './guest.js';
import { W, me } from './world.js';
import { Run, sofar } from './engine.js';
import { flatten } from './steps.js';
import { Book, MISSIONS, mission, LINES } from './book.js';
import { load, keep } from './save.js';
import { who, CAST } from './cast.js';
import { named, hang } from './gifts.js';
import { changes } from '../hud/who.js';
import { RIDES } from './rides.js';
import { clock } from '../online/clock.js';
import { trodden } from '../../th/pads.js';
import ITEMS, { thing, from } from './items.js';
const words = (a) => (Array.isArray(a) ? { th: a[0], en: a[1] } : a);
let ctx = null,
  run = null,
  panel = null, // what the interface draws
  lanterns = null, // the way through the air
  parade = null, // stars along a lane, and whoever drives behind
  fleet = null, // squid boats in a storm
  pupils = null, // twenty boats that come when a bell rings
  rocket = null, // the one of the rain festival
  lights = null, // of the Naga, out of the Mekong
  kite = null, // of the beach of Narathiwat, on its string
  fault = 0;
const book = new Book(load(), keep);
W.book = book;
W.saved = () => run && !run.over && !run.guest && book.left(run.share());
let calm = 0, // even pictures in a row, and how long they have been waited for
  late = 0;
// what a step wants "use" for stands where the word for a door stands, with its key, and on a phone as a button. The step hears the key itself
play.use('story', () => {
  const p = run && !run.over && run.ui.press;
  return p ? { id: 'story use', th: p[0], en: p[1], d: -3, go() {} } : null;
});
let arrive = 0; // seconds of dark left at the least before a story begins that was called up from far away
export const story = {
  book,
  get run() {
    return run;
  },
  start(id, { again = false } = {}) {
    const m = mission[id];
    if (!m || (!again && !book.open(m))) return false;
    if (run) end();
    else world.clear(); // whoever stood about here is wanted on the stage
    // nothing else is offered while one runs: the word "Begin" goes where it stood
    for (const q of next) (play.spot('story/' + q.id), drop(q));
    ((next = []), (story.giver = null));
    const left = !again && book.s.at?.id === id ? book.s.at : null;
    for (const [name, r] of m.trodden ?? []) trodden.push({ E: W.at(name).E, N: W.at(name).N, r });
    // to its beginning, unless one is there already or it begins in the air
    const p = W.at(m.at);
    if (!m.self && !left && Math.hypot(p.E - me.E, p.N - me.N) > 90) {
      W.fade(1, 0);
      W.move(p, { ride: null, leap: true });
      arrive = 0.6;
    }
    // or to where it was left
    if (left) {
      const o = sofar(flatten(m.steps).steps, left.i, W),
        q = o.at && W.at(o.at);
      if (q && Math.hypot(q.E - me.E, q.N - me.N) > 400) {
        W.fade(1, 0);
        W.move(o.at, { ride: o.ride, leap: true });
        arrive = 0.6;
      }
    }
    // the opening flight, begun from the menu: whoever is on foot or at the wheel sits in the air first, or it would be over in the same frame
    if (m.self && play.mode !== 'fly' && !(left?.i >= 4)) {
      // in the dark: the city below comes back in pieces, and the picture stood still for each of them
      W.fade(1, 0);
      play.enter('fly', { sudden: true });
      W.move(m.at, { ride: 'flytuk' });
      arrive = 0.6;
    }
    run = new Run(m, W, { book, from: left });
    W.beasts?.(m.steps);
    W.people?.(m.steps);
    show();
    play.tell('story', 'start', id);
    return true;
  },
  /** The word on the start screen: on with what was left, else the next one that is open */
  begin() {
    if (run) return true;
    const id = book.s.at?.id ?? book.next()[0]?.id;
    return !!id && story.start(id);
  },
  quit() {
    if (!run) return;
    if (!run.guest) book.left(run.over ? null : run.share());
    end();
  },
  share: () => (run && !run.over && !run.guest ? run.share() : null),
  // ---- a story for two: whoever drives plays it, the friend behind sees it (guest.js) ----
  /** the driver: does a friend sit behind? */
  friend(on) {
    if (run && !run.guest) run.friend = !!on;
  },
  /** the driver: the story as one number of 32 bits, 0 without one. To be said again whenever it has changed */
  word: () => (run && !run.guest ? word(run, MISSIONS) : 0),
  /** the driver: the friend has answered question `i` with `k` */
  answer(k, i) {
    if (run && !run.guest && run.i === i && run.step_?.theirs) run.choose(k);
  },
  /** the friend: what the driver's page said; 0 when they get off or the driver has gone. answered(k, i): what they picked, to be told to the driver */
  hear(n, answered = null) {
    if (run?.guest) {
      const again = run.over && ((n >>> 7) & 3) === 0; // the driver has begun something new
      if (!n && run.over) return; // a card stays until it has been read
      if (!n || again || !run.same(n)) end();
    }
    if (!n) return;
    if (!run?.guest) {
      const no = (n & 127) - 1,
        state = (n >>> 7) & 3;
      if (!MISSIONS[no] || state === 1 || state === 2) return;
      // a story of their own waits where it is
      if (run) story.quit();
      run = new Guest(MISSIONS, W, n);
      show();
    }
    run.answered = answered;
    const was = run.over;
    run.hear(n);
    if (!was && run.over === 'done') reward(run);
    if (run.over === 'left') end();
  },
  adopt(o) {
    if (!o) return;
    if (run?.mission.id !== o.id) {
      if (run) end();
      run = new Run(mission[o.id], W, { book, from: o });
      show();
    } else run.adopt(o);
  },
};
export default story;
function end() {
  const id = run.mission.id;
  if (!run.over) run.quit();
  run = null;
  hud.story = panel = null;
  world.clear();
  lanterns?.clear();
  parade = void parade?.clear();
  fleet = void fleet?.clear();
  pupils = void pupils?.clear();
  light.out = false;
  rocket = void rocket?.clear();
  lights = void lights?.clear();
  trodden.length = 0;
  kite = void kite?.clear();
  if (flute?.told) lull(false, false);
  W.soars = null;
  if (play.hero?.soil) play.hero.soil.mud = 0;
  arrive = 0;
  document.body.classList.remove('telling', 'story');
  W.fade(0, 0.5);
  play.tell('story', 'end', id);
}
// how the interface sees it; see js/play/hud/SEAMS.md
function show() {
  const r = run;
  panel = {
    ui: r.ui,
    who: (id) => (id === 'radio' ? words(book.flags.mek ? ['เมฆ', 'Mek'] : ['วิทยุ 77.7', 'Radio 77.7']) : id === 'you' ? { th: 'คุณ', en: 'You' } : words(who(id)?.name ?? ['', ''])), // prettier-ignore
    say: () => r.say(),
    skip: () => r.skip(),
    choose: (i) => r.choose(i),
    pass: () => r.pass(),
    quit: () => story.quit(),
    done: () => read(r),
  };
  hud.story = panel;
}
// the card has been read: rewards, and on with whatever follows at once
function read(r) {
  if (r !== run) return;
  const m = r.mission;
  end();
  if (r.guest) return;
  if (m.then && !book.done[m.then]) story.start(m.then);
}
// the mission is over: what it brings, with the names of things on the card
function reward(r) {
  const m = r.mission,
    g = m.gives ?? {};
  // whoever saw it from the back seat has it in their own book only if it was open to them anyway; the fare is for both
  if (r.guest && !book.done[m.id] && !book.next().some((q) => q.id === m.id)) {
    const baht = Math.round((g.baht ?? 0) * 0.35);
    if (baht) W.give({ baht });
    return void Object.assign(r.ui.card, { baht, items: (m.items ?? []).map((i) => words([`${thing(i).th} → ${from(i).th}`, `${thing(i).en} → ${from(i).en}`])) }); // prettier-ignore
  }
  const { at, track } = book.s,
    had = book.done[m.id]?.best ?? 0,
    { first, best } = book.finish(m, r.time),
    baht = Math.round((g.baht ?? 0) * (first ? 1 : 0.35)),
    c = r.ui.card;
  if (r.guest) {
    // the time is the driver's, and a story of one's own waits where it was
    book.done[m.id].best = had;
    if (at?.id !== m.id) Object.assign(book.s, { at, track });
    book.keep(book.s);
  }
  W.give({ baht, car: first ? g.car : null });
  Object.assign(c, { baht, best: r.guest ? 0 : book.done[m.id].best, record: best && !r.guest, items: first ? (m.items ?? []).map((i) => words([`${thing(i).th} → ${from(i).th}`, `${thing(i).en} → ${from(i).en}`])) : [] }); // prettier-ignore
  if (!first) for (const k of ['stamp', 'car', 'outfit', 'radio']) delete c[k];
  if (!(play.hero && changes(play.hero))) delete c.outfit; // whole figures wear their own: nothing is promised that cannot be put on
  Object.assign(
    c,
    first && {
      ...named({ ...g, outfit: c.outfit && g.outfit }),
      ...(g.car && { car: words([RIDES[g.car].th, RIDES[g.car].en]) }),
    },
  );
  hang(book.s.outfits, play.hero); // what was given can be worn
  play.tell('story', 'done', m.id);
}
const far = (m) => Math.hypot(W.at(m.at).E - me.E, W.at(m.at).N - me.N);
export function list() {
  const rank = new Map(book.next().map((m, i) => [m.id, i]));
  return [...MISSIONS]
    .filter((m) => book.done[m.id] || rank.has(m.id) || (m.after ?? []).some((a) => book.done[a]))
    .sort((a, b) => (rank.get(a.id) ?? 500) - (rank.get(b.id) ?? 500))
    .map((m) => ({ id: m.id, name: words(m.name), line: words(m.about), part: LINES[m.line], far: far(m), done: !!book.done[m.id], locked: book.locked(m), start: () => story.start(m.id, { again: !!book.done[m.id] }) })); // prettier-ignore
}

export async function init(c) {
  ctx = c;
  await world.init(c);
  play.missions = { list, start: (id, o) => story.start(id, o) };
  play.story = story;
  // the interface's own camera counts as well for a picture that somebody asks for
  play.on('snapped', () => run?.snapped());
  play.hands = (input) => {
    const s = run?.step_;
    world.hands(input, !!run && !run.over && (run.ui.wide || W.turning() || s?.do === 'cook' || !!run.ui.card));
  };
}
// whom one has met: they and their places are in the stories that are done
let met = [],
  metAt = -1;
function known() {
  const n = Object.keys(book.done).length;
  if (n !== metAt) {
    metAt = n;
    const seen = new Set(MISSIONS.filter((m) => book.done[m.id]).flatMap((m) => [m.who, ...m.steps.flatMap((s) => Object.keys((s.spec ?? s.scene)?.cast ?? {}))])); // prettier-ignore
    met = Object.keys(CAST).filter((id) => seen.has(id));
  }
  return met;
}
// whoever stands at the beginning of a story: walk up to them and it begins
let next = [],
  asked = 0,
  idle = 0, // seconds on foot without a story
  told = false;
function board(dt) {
  if ((asked -= dt) > 0) return;
  asked = 1;
  if (play.mode !== 'fly') world.life(known(), clock.hour(), Object.fromEntries(next.filter((m) => W.at(m.at).kind !== 'water' && who(m.who)?.look).map((m) => [m.who, m.at]))); // prettier-ignore
  const old = next;
  next = play.mode === 'map' ? [] : book.next().filter((m) => !m.self && far(m) < 4000).slice(0, 6); // prettier-ignore
  for (const m of old) if (!next.includes(m)) (play.spot('story/' + m.id), drop(m));
  for (const m of next) {
    if (old.includes(m)) continue;
    const p = W.at(m.at);
    play.spot('story/' + m.id, { E: p.E, N: p.N, r: 4, id: 'talk', say: words([`เริ่ม "${m.name[0]}"`, `Begin “${m.name[1]}”`]), go: () => story.start(m.id) }); // prettier-ignore
    hud.marks.push({ E: p.E, N: p.N, kind: 'job', story: m.id, label: words(m.name) });
  }
  // the nearest who has something to tell; and whoever has walked about for a minute without a story hears of it, once
  const m = next.toSorted((a, b) => far(a) - far(b))[0],
    p = m && W.at(m.at);
  story.giver = m ? { E: p.E, N: p.N, label: words(m.name), id: m.id } : null;
  idle = play.mode === 'foot' ? idle + 1 : idle;
  if (idle < 60 || told || play.mode !== 'foot' || !m || far(m) > 700) return;
  told = true;
  const name = who(m.who)?.name,
    d = Math.max(10, Math.round(far(m) / 10) * 10);
  play.tell('hint', { th: `อีก ${d} ม. ${name?.[0] ?? 'มีคน'} กำลังโบกมือเรียกคุณ`, en: `${name?.[1] ?? 'Somebody'} is waving at you, ${d} m from here` }, 7); // prettier-ignore
}
const drop = (m) => {
  const i = hud.marks.findIndex((q) => q.story === m.id);
  if (i >= 0) hud.marks.splice(i, 1);
};
export function update(dt) {
  if (!ctx || fault > 5) return;
  try {
    step(Math.min(dt, 0.1));
    fault = 0;
  } catch (e) {
    if (!fault++) console.error('missions', e.stack || e);
    if (fault > 5) hud.story = null;
  }
}
// the beach of Ko Samet listens, and falls asleep (js/th/ko-samet/flute.js). A mission asks for it with nap: { play, sleep }: the step in which the
// player plays, and from which on they sleep
let flute = null;
function lull(play_, sleep) {
  if (!flute) return void (flute = import('../../th/ko-samet/flute.js').then((m) => (flute = m)));
  if (!flute.told) return;
  if (flute.told.play && !play_) play.act(null);
  Object.assign(flute.told, { play: play_, sleep });
}
// what the story puts into the picture and takes out of it, every frame
function shown(dt) {
  const { ui } = run,
    air = play.mode === 'fly' || play.mode === 'wing';
  if (air && !lanterns && ctx.E.scene) lanterns = new Lanterns(ctx.E);
  if (air) {
    // one word at a time: the lanterns show the rest of the way
    ui.marks.forEach((m, i) => {
      if (m.kind === 'gate') m.y = world.bare(m.E, m.N) + m.h;
      m.quiet = i > 0;
    });
    lanterns.draw(ui.wide ? [] : ui.marks, { E: me.E, N: me.N, y: world.bare(me.E, me.N) + me.up }, dt, world.roof);
  } else lanterns?.draw([], me, dt, world.roof);
  const P = run.mission.parade;
  if (P && !parade && ctx.E.scene) W.path(P.way, null, (line) => (parade = new Parade(ctx.E, W, P, line)));
  parade?.draw(me, dt, world.high, run.i > 2 ? W.vehicle.where(P.car) : null);
  const F = run.mission.fleet;
  if (F && !fleet && ctx.E.scene) fleet = new Fleet(ctx.E, F);
  light.out = !!F && !F.calm && run.i < F.lit;
  fleet?.draw(me, dt, !light.out, run.i, run.talk?.n ?? 0);
  const C = run.mission.pupils;
  if (C && !pupils && ctx.E.scene && run.i >= C.step - 1) pupils = new Pupils(ctx.E, C, world.people);
  pupils?.draw(me, dt, run.i, run.talk?.n ?? run.ui.line?.n ?? 0);
  if (run.mission.deck) world.onDeck(run.mission.deck, run.i);
  const R = run.mission.rocket;
  if (R && !rocket && ctx.E.scene) ((rocket = new Rocket(ctx.E, W, R)), (W.soars = () => rocket.up));
  rocket?.draw(
    me,
    dt,
    world.high,
    run.i > R.step || (run.i === R.step && (run.talk?.n ?? run.ui.line?.n ?? 0) >= R.line),
    run.i >= R.from,
    run.i >= R.back,
  );
  const L = run.mission.lights;
  if (L && !lights && ctx.E.scene && run.i >= L.step - 1) lights = new Fireballs(ctx.E, W, L);
  lights?.draw(dt, run.i, run.talk?.n ?? run.ui.line?.n ?? 0, W.wet);
  const Z = run.mission.nap;
  if (Z) lull(run.i === Z.play, run.i >= Z.sleep);
  const K = run.mission.kite;
  if (K && !kite && ctx.E.scene) kite = new Kite(ctx.E, W, K);
  kite?.draw(me, dt, world.high, run.i);
  // the page's own knobs make room for words spoken in the air
  document.body.classList.add('story');
  document.body.classList.toggle('telling', air && !me.auto ? true : !!(ui.line || ui.ask || ui.wide || ui.card));
}
// the blue wave of Sai Buri grows with the beat, and once painted it stays
const WAVE = 'south/paint';
function wave() {
  const on = run?.mission.id === WAVE,
    k = on ? run.steps.findIndex((s) => s.paints) : -1,
    N = run?.m?.notes;
  if (!on) return world.painted(book.done[WAVE] ? 1 : 0);
  if (run.i !== k || !N) return world.painted(run.i > k || run.over === 'done' ? 1 : 0);
  world.painted(Math.max(0, Math.min(1, (run.t - N[0].at) / (N.at(-1).at - N[0].at))));
}
function step(dt) {
  world.read(dt);
  wave();
  const bird = play.mode === 'fly';
  if (!run) {
    board(dt);
    return;
  }
  // whoever gets off in the middle of the opening flight goes for a walk: it waits, unseen, until they fly again
  if (run.mission.self && run.i < 4 && !bird && !run.over) {
    // also in the middle of the dark before it began
    if (arrive) ((arrive = 0), W.fade(0, 0.5));
    if (hud.story) {
      hud.story = null;
      lanterns?.clear();
      document.body.classList.remove('telling', 'story');
    }
    return void board(dt);
  }
  if (!hud.story) hud.story = panel;
  world.ease(run, dt);
  // from far off one arrives in the dark, and nothing begins before the place stands
  if (arrive) {
    if ((arrive = Math.max(0.01, arrive - dt)) > 0.01 || !W.settled()) return void (calm = late = 0);
    // the curtain rises on a picture that runs: what was still to be made is made before. A slow machine is not waited for longer than this
    calm = dt < 0.04 ? calm + 1 : 0;
    if (calm < 12 && (late += dt) < 1.5) return;
    arrive = 0;
    W.fade(0, 0.9);
  }
  const was = run.over;
  run.step(dt);
  if (!was && run.over === 'done') reward(run);
  if (run) shown(dt);
}
export { MISSIONS, ITEMS };
