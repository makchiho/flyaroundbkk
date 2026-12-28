// What lies over the world and stops it for a while: the map of the country, the menu, the camera. One at a time.
import { back as lost } from '../../again.js';
import { play } from '../index.js';
import { START, LANE, start as begin } from '../spot.js';
import { hold, grab, release, onHand, hands } from '../input.js';
import { toScene, toCountry, geo } from '../../land/frame.js';
import { FAMOUS } from './thailand.js';
import { atlas } from '../map.js';
import { menu } from './menu.js';
import { photo } from './photo.js';
import { start, meanwhile } from './start.js';
import { want, covered } from './squares.js';
import { way, stop } from './way.js';
import { ready, hurry, load, bare } from '../solid.js';
import { waiting, unmade, runJobs, awaited } from '../../hooks.js';
import { land } from '../../land/index.js';
import { cover } from '../../clouds.js';
import { desk } from './desk.js';
import { arriveAt } from './arrive.js';
import { kept, keep } from './save.js';
import { t, own, onTongue, dress } from './say.js';
import { el, day } from './panes.js';
import * as todo from './todo.js';
import { together, wardrobe, stories, departures } from './rooms.js';
import { question } from './question.js';
const body = document.body.classList;
export let open = null; // 'map' | 'menu' | 'photo'
/** h = { me, S, ctx, hud } from index.js */
export function panels({ me, S, ctx, hud }) {
  const { C, E } = ctx;
  let map = null,
    cam = null;
  let still = null; // whoever flies hangs in the air as long as something lies over the picture: who moved the camera before
  const hang = () => {},
    over = (name) => {
      open = hud.panel = name;
      play.paused = true;
      if (name !== 'photo' && ctx.mods?.bird?.flying?.() && C.pilot) ((still = C.pilot), (C.pilot = hang)); // (the camera has a way of its own)
      hold(true);
      body.toggle('reading', true);
      S.root.classList.add('under');
    },
    // (whoever has gone elsewhere from the map or the menu has another camera by now, or none)
    goOn = () => {
      if (still && C.pilot === hang) C.pilot = still;
      still = null;
    },
    back = () => {
      open = hud.panel = null;
      play.paused = false;
      goOn();
      hold(false);
      body.remove('reading');
      S.root.classList.remove('under');
      if (me.out) grab();
      ctx.canvas.focus({ preventScroll: true });
    };
  const showMap = (p, o) => {
      if (open) return;
      map ||= atlas({
        me,
        // what is known of the way, and the two things the map does with it (js/play/hud/way.js gives them by themselves)
        way: Object.assign(Object.create(way), { lead: hud.goal, stop }),
        jump: dive,
        shut: shutMap,
        marks: () => [...hud.marks, ...todo.marksOf()],
        can: { drive: () => !!play.vehicles, evening: () => !play.story?.run },
      });
      over('map');
      map.show(p, o);
    },
    shutMap = () => {
      map.hide();
      back();
    };
  // from the map into the world: the map goes down to the place while the world there is fetched, and gives way to it. Until then the
  // hands rest and nothing is written under it: the first keys are shown to somebody who can see where they are
  async function dive(E1, N1, how) {
    let landed = false,
      whole = 0; // since when everything about the feet stands
    [E1, N1, how] = better(E1, N1, how);
    open = hud.panel = 'dive';
    S.left();
    play.paused = false;
    goOn();
    if (how.mode !== 'fly' && ctx.mods?.bird?.flying?.()) ctx.mods.bird.leave();
    jump(E1, N1, how)
      .catch((e) => console.error('jump', e.stack || e))
      .then(() => (landed = true));
    // what is there already, in the order in which it comes: the land, the streets and houses, what stands and walks about on them
    const share = () => {
      if (!landed) return { of: 0, what: 'comes_land' };
      const air = play.mode === 'fly' || play.mode === 'map',
        [x, z] = air ? toScene(E1, N1) : [play.me.x, play.me.z];
      // nobody sees the picture under the map: the time goes to what is being built
      runJobs(16, { x, z });
      if (!land.ready(x, z)) return { of: 0.08, what: 'comes_land' };
      if (!air && !ready(x, z, 30)) return { of: 0.3, what: 'comes_streets' };
      // from here on there is ground underfoot; what is missing is what stands on it and the land up to the hills
      const near = waiting({ x, z }, 60) || unmade(x, z, 150) > 0,
        part = E.stands ? E.stands({ x, z, y: air ? 700 : 0 }) : near ? 0.5 : land.busy() ? 0.7 : 0.9;
      if (near || air) whole = 0;
      else whole ||= performance.now();
      return {
        // whoever stands in a street does not wait for the last hill on the horizon: two seconds, and the rest comes in sight
        of:
          !near && (part > 0.995 || E.idle?.() !== false || (whole && land.shown(x, z) && performance.now() - whole > 2000))
            ? 1
            : Math.min(0.99, Math.max(0.3, part)),
        what: !near && land.busy() ? 'comes_hills' : 'comes_life',
        foot: true,
      };
    };
    // first what lies round the place, the wide view once one stands there: it is some thirty megabytes
    if (E.Q) E.Q.landing = E.Q.blind = true;
    // before the map goes the world is drawn twice beneath it: the first picture hands everything to the card, which can take a while
    const drawn = async () => {
      if (!E.Q) return;
      E.Q.blind = false;
      const t = performance.now(),
        n = (E.stat?.drawn || 0) + 2;
      while ((E.stat?.drawn ?? n) < n && !document.hidden && performance.now() - t < 5000)
        await new Promise((r) => setTimeout(r, 30));
    };
    try {
      await map.dive(E1, N1, how, share, drawn);
    } finally {
      if (E.Q) E.Q.landing = E.Q.blind = false;
    }
    if (open === 'dive') back();
    hands.at = 0; // whoever has just come wants to know where they are, however long the way was
  }
  // ---- anywhere in the country ----
  // a province, and a few famous places, have a better point for whoever walks than their own on the map
  const better = (E1, N1, how) => {
    const a = (how.mode || 'foot') === 'foot' && how.yaw === undefined ? arriveAt(E1, N1) : null;
    return a ? [a.E, a.N, a.yaw === undefined ? how : { ...how, yaw: a.yaw, found: true }] : [E1, N1, how];
  };
  let spots = null; // the famous places: [id, E, N]
  let asked = 0; // of several journeys asked for at once the last one counts, not the one whose street is found last
  async function jump(E1, N1, how = {}) {
    // without a connection there would be nothing there
    if (navigator.onLine === false && Math.hypot(E1 - me.E, N1 - me.N) > 400) return S.line(t('offline_go'), 6);
    [E1, N1, how] = better(E1, N1, how);
    const mode = how.mode || 'foot',
      roam = how.roam ?? how.yaw === undefined,
      turn = ++asked;
    spots ??= FAMOUS.map((f) => [f[0], ...geo(f[3], f[4])]);
    const spot = mode === 'foot' && how.yaw === undefined ? ctx.mods?.places?.arrival?.(E1, N1, spots, how.name?.en) : null;
    if (spot) (([E1, N1] = [spot.E, spot.N]), (how = { ...how, yaw: spot.yaw, found: true }));
    // to a pier: on to it, looking over the water, not on to the road behind it
    const pier = mode === 'foot' && how.yaw === undefined && how.name ? play.transit?.pierAt?.(E1, N1, how.name.en) : null;
    if (pier) (([E1, N1] = [pier.E, pier.N]), (how = { ...how, yaw: pier.yaw, found: true, roam: false, stood: pier.y }));
    if (mode !== 'fly' && !how.firm) play.hover?.(...toScene(E1, N1));
    if (mode !== 'fly' && !how.found) {
      // to the nearest street, not into a house or a river; found: whoever asks has looked already
      const { desk } = await import('./desk.js'),
        q = await desk.snap(E1, N1, 'car').catch(() => null);
      if (turn !== asked) return;
      if (q && q.d < 400) [E1, N1, how.yaw] = [q.E, q.N, how.yaw ?? q.dir];
    }
    stop();
    const [x, z] = toScene(E1, N1);
    if (mode === 'fly') {
      play.enter('map');
      C.set({ x, z, y: 0, d: 700, yaw: C.yaw, pit: 0.45 });
      // under the map (dive) nobody sees it; else in the cloud until there is land to fly over
      if (open !== 'dive') await cover(x, z);
      if (turn !== asked) return;
      return ctx.mods?.bird?.enter?.({ auto: false });
    }
    // from the ground up: with the height of the flight a vehicle would be set down on the roof of the station below it
    play.me.y = bare(x, z);
    // again: whoever is on foot or at the wheel already is put down there all the same
    // roam: nobody said which way to look, either way along the street will do; a place that has its own arrival says it
    const at = {
      x,
      z,
      yaw: how.yaw || 0,
      sudden: true,
      again: true,
      roam: roam && !spot,
      firm: how.firm,
      over: how.over,
      spot,
      stood: how.stood,
      soon: how.soon, // set down as soon as the ground carries
      look: how.look, // the paint of the vehicle, if it is one with a story
    };
    if (!play.enter(mode, { ...at, ride: how.ride || kept.garage.at(-1) })) play.enter('foot', at);
  }
  play.jump = jump; // the missions go by it too
  play.dive = (...a) => (showMap(), dive(...a)); // for checks (tools/dev/frames/load.cjs)
  // ---- the menu ----
  const page = (id) => document.getElementById(id),
    vehicles = () => play.vehicles?.list || [];
  const api = {
    has: (w) =>
      ({ garage: () => vehicles().length > 0 && play.mode !== 'fly', overview: () => play.mode !== 'fly', above: () => play.mode === 'fly' && !play.story?.run, wardrobe: () => !!(play.hero?.PEOPLE || play.hero?.OUTFITS)?.length, together: () => !!play.online, stories: () => !!play.missions?.list, departures: () => !!play.transit?.board, radio: () => !!ctx.mods?.sound?.radio })[w]?.() ?? true, // prettier-ignore
    pages: { together, wardrobe, stories, departures, radio: (box) => hud.radio.pane(box) }, // others may add their own page: api.pages.name = (element) => {}, its word in WORDS of say.js
    shut: back,
    goal: hud.goal,
    resume() {},
    map: () => showMap(),
    photo: () => showPhoto(),
    above: () => ctx.mods?.bird?.leave?.(),
    overview() {
      play.enter('map');
      const [x, z] = toScene(me.E, me.N);
      C.set({ x, z, y: 0, d: 900, yaw: 0, pit: 0.5 });
      page('fly')?.click();
    },
    sound: (v) => {
      const s = page('snd');
      if (v === undefined) return s?.getAttribute('aria-pressed') === 'true';
      if (s && (s.getAttribute('aria-pressed') === 'true') !== v) s.click();
    },
    calm: (v) => ctx.mods?.bird?.settings && (ctx.mods.bird.settings.calm = v),
    mini: (v) => S.root.classList.toggle('no-mini', !v),
    hour: () => E.hour,
    weather: () => ctx.mods?.weather?.current,
    vehicles,
    take: (v) => (m.hide(), play.vehicles.bring ? play.vehicles.bring(v.id) : play.enter('drive', { ride: v.id })),
    jobs: () => {
      const T = todo.atHand();
      return { now: T && { title: T.title, words: T.words }, offers: todo.offers(jump) };
    },
    quit: () => todo.jobs.quit(),
    close: () => m.hide(),
  };
  const m = menu(api);
  const showMenu = (w) => {
    if (open === 'menu') return m.hide();
    if (open) return;
    over('menu');
    m.show(w);
  };
  question(
    () => open === 'menu' || open === 'map',
    () => (open === 'menu' ? m.hide() : shutMap()),
  );
  const showPhoto = () => {
    if (open || !E.renderer) return;
    cam ||= photo(ctx, { where: () => hud.place, done: back, taken: todo.taken });
    over('photo');
    cam.show();
  };
  onHand('menu', () => showMenu());
  onHand('map', () => showMap());
  onHand('photo', showPhoto);
  // a picture taken together (js/play/online/): the count has reached nought, everybody's camera goes off by itself
  play.on('photo', (o) => {
    if (!o?.inn || !me.out || (open && open !== 'photo')) return;
    if (!open) showPhoto();
    cam?.snap(null, o.names && { names: o.names.map(own), day: day(o.day) });
  });
  // before that all line up for one camera, the same for everybody: it stands there while they count
  play.on('lineup', (at) => {
    if (!me.out || (open && open !== 'photo')) return;
    if (!open) showPhoto();
    cam?.aim(at);
  });
  onHand('jobs', () => showMenu('jobs'));
  // M opens the map from the page's own view of the city as well
  addEventListener('keydown', (e) => {
    if (!/^Key[MP]$/.test(e.code) || e.repeat || e.metaKey || e.ctrlKey || e.altKey || me.out || open) return;
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range') return;
    if (document.body.classList.contains('clean') || document.querySelector('dialog[open], #load:not(.done)')) return;
    // P from the air: the tuk-tuk hangs still for the picture
    if (e.code === 'KeyP') return void (S.root.classList.contains('air') && !S.root.hidden && showPhoto());
    const p = ctx.mods?.bird?.flying?.() ? ctx.mods.bird.state.p : C.t;
    [me.E, me.N] = toCountry(p.x, p.z);
    showMap();
  });
  // in the air as on the ground: Esc is the menu, and "Map" the map. The page's own keys would throw one back to the start
  const air = () => S.root.classList.contains('air') && !S.root.hidden && !open;
  addEventListener(
    'keydown',
    (e) => {
      if (
        e.key !== 'Escape' ||
        e.repeat ||
        !air() ||
        /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) ||
        document.querySelector('dialog[open], #go .chosen')
      )
        return;
      if (document.body.classList.contains('clean')) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      showMenu();
    },
    true,
  );
  /** Start on a gamepad in the air (js/ui.js): true if there is a menu to open. A moment later, or the same press would shut it again */
  play.menu = () => air() && (setTimeout(showMenu), true);
  const leave = page('map').onclick;
  page('map').onclick = (e) => {
    if (!air()) return leave?.(e);
    const { p } = ctx.mods.bird.state;
    [me.E, me.N] = toCountry(p.x, p.z);
    showMap();
  };
  S.$('mini').onclick = () => showMap();
  // the word Map beside those for flying opens the same map as everywhere else, and the flight waits. (It used to leave the flight, and with it the story)
  if (page('map')) page('map').onclick = () => showMap();
  S.$('menu').onclick = () => showMenu();
  S.$('photo').onclick = () => showPhoto();
  S.root.querySelector('.h-quit').onclick = () => (S.leave ? S.leave() : todo.jobs.quit());
  onTongue(() => (map?.words(), cam?.words()));
  api.mini(kept.set.mini);
  if (kept.set.calm) api.calm(true);
  // ---- the beginning ----
  const from = () => {
    // where the opening flight is just now, brought down to the nearest street
    const b = ctx.mods?.bird,
      p = b?.flying?.() ? b.state.p : C.t;
    return toCountry(p.x, p.z);
  };
  // The opening flight goes on until there is a street to step down to: whoever left it at once hung in the air over the roofs until the
  // ground was built. The word stays lit meanwhile
  let chosen = null,
    first = true; // nobody has come down yet
  const away = (mode) => async () => {
    if (chosen) return void (chosen = mode); // changed their mind on the way
    // on foot in one movement, down behind the player (js/play/descent.js); into a seat there is no such way, so that is done in a blink
    if (mode === 'foot') {
      // the flight goes on until the street is found, and the way down begins where it was: leaving it would first go up over the roofs
      chosen = mode;
      let [E1, N1] = from();
      // the first time over Siam: where the first picture is a good one. That street is known, nobody waits until the worker has read the map
      const above = [E1, N1],
        start = first && Math.hypot(START[0] - E1, START[1] - N1) < 500;
      if (start) [E1, N1] = begin(START);
      want(E1 - 200, N1 - 200, E1 + 200, N1 + 200, 1.15); // so that the small map is there when they are
      const q = start ? null : await desk.snap(E1, N1, 'car').catch(() => null),
        then = chosen;
      chosen = null;
      if (then !== mode) return away(then)();
      if (me.out || open || body.contains('fly')) return; // they have gone elsewhere
      first = false;
      if (q && q.d < 400) [E1, N1] = [q.E, q.N];
      if (ctx.mods?.bird?.flying?.()) {
        play.hover?.(...toScene(E1, N1));
        ctx.mods.bird.leave();
      }
      const [x, z] = toScene(...above);
      if (start) return void jump(E1, N1, { mode, yaw: START[2], roam: false, found: true, soon: true });
      return void jump(E1, N1, { mode, yaw: q?.d < 400 ? q.dir : undefined, roam: true, found: true, over: { x, z } });
    }
    chosen = mode;
    let [E1, N1] = from(),
      yaw;
    if (Math.hypot(LANE[0] - E1, LANE[1] - N1) < 700) [E1, N1, yaw] = begin(LANE);
    else {
      const q = await desk.snap(E1, N1, 'car').catch(() => null);
      if (q && q.d < 400) [E1, N1, yaw] = [q.E, q.N, q.dir];
    }
    const [t0, O0] = [performance.now(), toScene(E1, N1).join()];
    // the small map is to be there when the picture is: what it shows first is drawn on the way down
    const round = [E1 - 130, N1 - 130, E1 + 130, N1 + 130, 1.15],
      drawn = () => (want(...round), covered(...round) || !kept.set.mini);
    let spent = 0,
      firm = 0, // milliseconds since the road carries and all one could drive into is there
      then = t0;
    const mine = { x: 0, z: 0 }; // what is to stand there is built before everything else, as on foot
    // eight seconds of a running picture, and never more than twelve by the clock
    while (spent < 8000 && performance.now() - t0 < 12000 && toScene(E1, N1).join() === O0) {
      const [x, z] = toScene(E1, N1),
        now = performance.now();
      spent += Math.min(now - then, 250); // a machine that stands still has not been waited for
      const map = drawn() || spent > 1500,
        stands = ready(x, z, 34) && (ctx.mods?.places?.stands?.(x, z) ?? true);
      if (stands) firm += now - then;
      then = now;
      // What still waits for its turn somewhere in the city does not say where: over Bangkok there is always something. A second for it, no more
      if (map && stands && (firm > 1000 || !waiting({ x, z }, 60))) break;
      // in the air only what is right below is made firm: this street has to be asked for
      awaited.at = Object.assign(mine, { x, z });
      hurry(x, z, 34, awaited.most / 2);
      await new Promise((r) => setTimeout(r, 30));
      if (me.out || open || body.contains('fly')) {
        if (awaited.at === mine) awaited.at = null;
        return void (chosen = null); // they have gone elsewhere
      }
    }
    if (awaited.at === mine) awaited.at = null;
    mode = chosen;
    chosen = null;
    // a blink and one stands there: the flight down would go through whatever is above the street, here a station of the skytrain
    const lid = el('div', { className: 'h-blink' });
    document.body.append(lid);
    lid.offsetWidth;
    lid.classList.add('shut');
    await new Promise((r) => setTimeout(r, 240));
    try {
      if (ctx.mods?.bird?.flying?.()) ctx.mods.bird.leave();
      // what is not firm yet is made so in one go while it is dark: nobody sees that picture stand
      const [x, z] = toScene(E1, N1);
      load(x, z, 34);
      await jump(E1, N1, { mode, yaw, sudden: true, firm: true, found: true });
      C.hold?.(0); // leaving the tuk-tuk begins a glide of its own
      const t1 = performance.now();
      // until the ground there carries, and the picture from there has been drawn
      while (performance.now() - t1 < 2500 && !ready(play.me.x, play.me.z)) await new Promise(requestAnimationFrame);
      // two pictures at least; four where that is no time at all
      const t2 = performance.now();
      for (let i = 0; i < 4 && (i < 2 || performance.now() - t2 < 250); i++) await new Promise(requestAnimationFrame);
    } finally {
      lid.classList.remove('shut');
      setTimeout(() => lid.remove(), 700);
    }
  };
  start(
    {
      // the tale goes on where it was left, or begins; from the air it needs no way down
      story(id) {
        const T = play.story;
        if (!id) return T.start(T.book.s.at?.id ?? T.book.next()[0]?.id);
        // one of the pictures begins at once, though in the ledger it comes after others
        if (!T.start(id, { again: true }) || T.run.mission.self) return;
        const began = T.run; // its clock stands still until the place does
        meanwhile(
          id,
          () => E.stands?.({ x: play.me.x, z: play.me.z, y: 0 }) ?? 0.5,
          () => T.run !== began || began.t > 0,
        );
      },
      walk: away('foot'),
      anywhere: () => (([me.E, me.N] = from()), showMap(null, { whole: true })),
      drive: away('drive'),
      fly: () => page('fly')?.click(),
      friends: () => play.online ?? (ctx.mods?.missions?.init ? null : undefined), // (the stories are set up after the company)
      together: () => showMenu('together'),
      async go_on() {
        const [E1, N1, yaw, mode, ride] = kept.last,
          w = await desk.where(E1, N1).catch(() => null);
        showMap();
        dive(E1, N1, { mode, yaw, ride, name: w?.district && { en: w.district[0], th: w.district[1] }, line: w?.province && { en: w.province[0], th: w.province[1] } }); // prettier-ignore
      },
    },
    { story: () => !!play.story, drive: () => !!play.vehicles },
  );
  // the page had to begin anew while somebody was out in the streets
  if (lost?.mode === 'foot' || lost?.mode === 'drive') {
    showMap();
    dive(lost.E, lost.N, { mode: lost.mode, yaw: lost.yaw, ride: lost.ride, firm: true, found: true, stood: lost.up }).finally(
      () => (document.getElementById('go').hidden = false),
    );
  }
  document.getElementById('dock')?.addEventListener('dress', () => dress());
  // where you were, for next time
  setInterval(() => {
    if (!me.out || open) return;
    kept.last = [Math.round(me.E), Math.round(me.N), +me.yaw.toFixed(2), me.mode, play.ride?.id || null];
    keep();
  }, 10000);
  addEventListener('blur', () => release());
  // whoever has been here before may go on where they were: the ground of that place is drawn while the first words stand
  // and the streets below the opening flight, roughly: the drawing worker is awake then and knows the map
  setTimeout(() => {
    const [a, b] = from();
    if (!open && !me.out) want(a - 700, b - 700, a + 700, b + 700, 4);
  }, 2500);
  if (kept.last && Math.hypot(kept.last[0], kept.last[1]) > 30000)
    setTimeout(() => {
      const [E1, N1] = kept.last,
        w = innerWidth * 3,
        h = innerHeight * 3;
      if (!open && !me.out) want(E1 - w, N1 - h, E1 + w, N1 + h, devicePixelRatio > 1.25 ? 6 : 5.4);
    }, 4000);
  return { showMap, showMenu, showPhoto, jump, api };
}
export { own, t, el };
