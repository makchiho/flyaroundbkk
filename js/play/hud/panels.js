// What lies over the world and stops it for a while: the map of the country, the menu, the camera. One at a time.
import { play } from '../index.js';
import { hold, grab, release, onHand } from '../input.js';
import { toScene, toCountry } from '../../land/frame.js';
import { atlas } from '../map.js';
import { menu } from './menu.js';
import { photo } from './photo.js';
import { start } from './start.js';
import { way, stop } from './way.js';
import { ready } from '../solid.js';
import { waiting, unmade, runJobs } from '../../hooks.js';
import { land } from '../../land/index.js';
import { desk } from './desk.js';
import { kept, keep } from './save.js';
import { t, own, onTongue, dress } from './say.js';
import { el } from './panes.js';
import * as todo from './todo.js';
import { together, wardrobe, stories, departures } from './rooms.js';
const body = document.body.classList;
export let open = null; // 'map' | 'menu' | 'photo'
/** h = { me, S, ctx, hud } from index.js */
export function panels({ me, S, ctx, hud }) {
  const { C, E } = ctx;
  let map = null,
    cam = null;
  const over = (name) => {
      open = hud.panel = name;
      play.paused = true;
      hold(true);
      body.toggle('reading', true);
      S.root.classList.add('under');
    },
    back = () => {
      open = hud.panel = null;
      play.paused = false;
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
        way,
        jump: dive,
        shut: shutMap,
        marks: () => [...hud.marks, ...todo.marksOf()],
        can: { drive: () => !!play.vehicles },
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
    let landed = false;
    open = hud.panel = 'dive';
    play.paused = false;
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
        part = E.stands ? E.stands({ x, z }) : near ? 0.5 : land.busy() ? 0.7 : 0.9;
      return {
        of: !near && (part > 0.995 || E.idle?.() !== false) ? 1 : Math.min(0.99, Math.max(0.3, part)),
        what: !near && land.busy() ? 'comes_hills' : 'comes_life',
        foot: true,
      };
    };
    // first what lies round the place, the wide view once one stands there: it is some thirty megabytes
    if (E.Q) E.Q.landing = true;
    try {
      await map.dive(E1, N1, how, share);
    } finally {
      if (E.Q) E.Q.landing = false;
    }
    if (open === 'dive') back();
  }
  // ---- anywhere in the country ----
  let asked = 0; // of several journeys asked for at once the last one counts, not the one whose street is found last
  async function jump(E1, N1, how = {}) {
    const mode = how.mode || 'foot',
      turn = ++asked;
    if (mode !== 'fly') {
      // to the nearest street, not into a house or a river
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
      return ctx.mods?.bird?.enter?.({ auto: false });
    }
    // again: whoever is on foot or at the wheel already is put down there all the same
    const at = { x, z, yaw: how.yaw || 0, sudden: true, again: true };
    if (!play.enter(mode, { ...at, ride: how.ride || kept.garage.at(-1) })) play.enter('foot', at);
  }
  play.jump = jump; // the missions go by it too
  play.dive = (...a) => (showMap(), dive(...a)); // for checks (tools/dev/frames/load.cjs)
  // ---- the menu ----
  const page = (id) => document.getElementById(id),
    vehicles = () => play.vehicles?.list || [];
  const api = {
    has: (w) =>
      ({ garage: () => vehicles().length > 0, wardrobe: () => play.hero?.OUTFITS?.length > 0, together: () => !!play.online, stories: () => !!play.missions?.list, departures: () => !!play.transit?.board, radio: () => !!ctx.mods?.sound?.radio })[w]?.() ?? true, // prettier-ignore
    pages: { together, wardrobe, stories, departures, radio: (box) => hud.radio.pane(box) }, // others may add their own page: api.pages.name = (element) => {}, its word in WORDS of say.js
    shut: back,
    resume() {},
    map: () => showMap(),
    photo: () => showPhoto(),
    overview() {
      play.enter('map');
      const [x, z] = toScene(me.E, me.N);
      C.set({ x, z, y: 0, d: 900, yaw: 0, pit: 0.5 });
      page('fly')?.click();
    },
    graphics: (v) => setPicture(v),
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
  play.on('photo', (o) => o?.inn && me.out && !open && (showPhoto(), cam?.snap()));
  onHand('jobs', () => showMenu('jobs'));
  // M opens the map from the page's own view of the city as well
  addEventListener('keydown', (e) => {
    if (e.code !== 'KeyM' || e.repeat || e.metaKey || e.ctrlKey || e.altKey || me.out || open) return;
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range') return;
    if (document.body.classList.contains('clean') || document.querySelector('dialog[open], #load')) return;
    const p = ctx.mods?.bird?.flying?.() ? ctx.mods.bird.state.p : C.t;
    [me.E, me.N] = toCountry(p.x, p.z);
    showMap();
  });
  S.$('mini').onclick = () => showMap();
  S.$('menu').onclick = () => showMenu();
  S.root.querySelector('.h-quit').onclick = () => (S.leave ? S.leave() : todo.jobs.quit());
  onTongue(() => (map?.words(), cam?.words()));
  // ---- how fine the picture is: the page's own ladder, held on one rung or left to itself ----
  function setPicture(v) {
    const G = window.B?.gov;
    if (!G) return;
    G.judge0 ||= G.judge;
    if (v === 'auto') return void (G.judge = G.judge0);
    G.judge = () => {}; // stays where it is put
    G.go({ high: 0, middle: Math.floor(G.rungs / 2), low: G.rungs - 1 }[v]);
  }
  if (kept.set.graphics !== 'auto') setTimeout(() => setPicture(kept.set.graphics), 8000);
  api.mini(kept.set.mini);
  if (kept.set.calm) api.calm(true);
  // ---- the beginning ----
  const from = () => {
    // where the opening flight is just now, brought down to the nearest street
    const b = ctx.mods?.bird,
      p = b?.flying?.() ? b.state.p : C.t;
    return toCountry(p.x, p.z);
  };
  const away = (mode) => () => (ctx.mods?.bird?.flying?.() && ctx.mods.bird.leave(), jump(...from(), { mode }));
  start({
    can: { drive: () => !!play.vehicles },
    walk: away('foot'),
    anywhere: () => (([me.E, me.N] = from()), showMap(null, { whole: true })),
    drive: away('drive'),
    fly: () => page('fly')?.click(),
    async goOn() {
      const [E1, N1, yaw, mode, ride] = kept.last,
        w = await desk.where(E1, N1).catch(() => null);
      showMap();
      dive(E1, N1, { mode, yaw, ride, name: w?.district && { en: w.district[0], th: w.district[1] }, line: w?.province && { en: w.province[0], th: w.province[1] } }); // prettier-ignore
    },
  });
  document.getElementById('dock')?.addEventListener('dress', () => dress());
  // where you were, for next time
  setInterval(() => {
    if (!me.out || open) return;
    kept.last = [Math.round(me.E), Math.round(me.N), +me.yaw.toFixed(2), me.mode, play.ride?.id || null];
    keep();
  }, 10000);
  addEventListener('blur', () => release());
  return { showMap, showMenu, showPhoto, jump, api };
}
export { own, t, el };
