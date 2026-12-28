// Where the separate parts of the city plug into the renderer.
import { O, home } from './land/frame.js';
export const hooks = {
  data: [], //   (D, x0, z0, size, file) => {}   box data about to be uploaded, may be rewritten: a cell (file undefined) or a distant 5 km stand-in
  cell: [], //   (cell, D) => {}   a 1250 m cell has arrived; D is the worker's raw data (see data notes in props.js)
  drop: [], //   (cell) => {}      the cell is leaving
  wild: [], //   (id, { x, z, side, t, y } or null) => {}  trees outside the city stand in a square (js/land/forest.js), or go: x, z its south-west corner in country metres, z minus north; t, y as woods.js in the worker gives them; or { x, z, side, stones } for boulders (js/land/boulders.js)
  room: [], //   (id, spots or null) => {}  where no tree outside the city may stand: E, N, radius, country metres, three numbers each (js/th/roadside)
  floor: [], //  (id, { X, Z, y, c, s, floors, boxes, kinds } or null) => {}  what add() of js/play/solid.js was given to stand on, or it goes (js/land/floors.js)
  stuff: [], //  (key, { posts, boxes }) => {}  what stands along the roads of a cell and is hard, as for add() of js/play/solid.js (js/th/roadside)
  water: [], //  ({ top, bank, quay }) => {}  the water of Bangkok as js/static.js makes it, once
  shape: [], //  (geometry, name, { flat, mesh }) => {}  a shape modelled for Bangkok whose corners are still in memory; flat: it is only ground
  props: [], //  (props, key, rows or null, frame the rows are measured from) => {}  the many of one kind in a cell (js/props.js), null when they go
  copies: [], // (geometry, rows, name) => {}  one model in many places of Bangkok for good, twelve numbers each: x y z turn, size x y z, ...
  bare: null, // (E, N) => whether the map is known to hold nothing at that place, open sea for example; js/country.js puts it here
  hour: [], //   (hour) => {}      the sun has moved
  shift: [], // (dx, dz) => {}  the scene is measured from another point (js/land/frame.js): add this to every scene position you keep
  draw: [], //   (dt) => {}      everything has moved and the camera stands: the picture is about to be drawn
  cut: [], //    (eye) => {}      the view has jumped: lists filled for where the eye looked before (js/sector.js) are filled anew, before the picture
  under: [], // (eye) => {}      once a frame before the land is drawn, for maps that it reads
  resize: [], // (W, H, rt) => {}  make your own targets here with rt(w, h, options)
  // Full-screen passes. Each is { on(), run(ctx, src) -> target }. ctx = { T, D, px, nf, ty, vp, pvp, ivp, dt, camera, renderer, pass, first, exposure, moved }
  //   lit:      linear HDR straight from the scene, before ambient occlusion and haze
  //   fogged:   after haze, before temporal antialiasing (jittered)
  //   resolved: after antialiasing, before bloom and the final grade
  pass: { lit: [], fogged: [], resolved: [] },
  landing: false, // behind the screen of a jump: only what stands about the feet, the rest can come after it
};
// A picture painted on a canvas for the last time: when the graphics card has it, the canvas is emptied and its memory comes back.
export const sheets = { small: false }; // phones: big sheets are brought to half their size, a quarter of the memory; whole: not this one, it has small letters
export function spent(t, whole = false) {
  const c = t.image;
  if (sheets.small && !whole && c.width >= 2048) {
    const half = Object.assign(document.createElement('canvas'), { width: c.width / 2, height: c.height / 2 }),
      g = half.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(c, 0, 0, half.width, half.height);
    c.width = c.height = 0;
    t.dispose(); // the card may have the big one already
    t.image = half;
  }
  t.onUpdate = () => {
    t.onUpdate = null;
    if (t.image) t.image.width = t.image.height = 0;
  };
  t.needsUpdate = true;
  return t;
}
// The same for a picture made of numbers that is not written to again: the card has it, so its numbers go. (A lost card begins the page anew.)
// The function is nobody's own: one made beside the sums that painted the picture would hold on to all of them, 4 MB for the lamps of Siam
export const given = (t) => {
  t.onUpdate = empty;
  t.needsUpdate = true;
  return t;
};
function empty(t) {
  t.onUpdate = null;
  t.image.data = null;
}
// Pictures with lettering are painted when the lettering is there: with the browser's stand-in for Thai it takes several times as long, and is
// painted over a moment later. Where it is slow to come they are painted without and once more with it. paint(true): that was the last time
export function lettered(fonts, sample, paint) {
  if (!globalThis.document?.fonts?.load) return paint(true);
  const late = setTimeout(() => paint(false), 4000);
  Promise.all(fonts.map((f) => document.fonts.load(f, sample)))
    .catch(() => 0)
    .then(() => (clearTimeout(late), paint(true)));
}
// Wraps the per-frame work of the parts: a fault in one is told once and never holds up the others (or the queue below).
export const guard = (kind, f) => {
  const told = new Set();
  return (name, ...a) => {
    try {
      f(name, ...a);
    } catch (e) {
      if (!told.has(name)) console.error(kind, name, e.stack || e);
      told.add(name);
    }
  };
};
// Work spread over frames: queue small jobs instead of doing a whole cell at once.
// Work queued inside from(place, f) belongs to that place, and so does whatever its jobs queue in turn.
export const jobs = [];
export const places = new Map(); // name -> [[E, N], ...], where the work of a place shows, country metres (wide: how far it reaches beyond them)
let owner = null,
  turn = 0;
export const later = (f) => jobs.push({ f, of: owner });
// Where somebody waits to be set down, { x, z } in the scene, or null. What they wait for is queued with sooner() and goes before everything else as
// long as they do: work in many little steps lined up behind all the others again after each of them, and took ten seconds instead of one
// most: ms of it in one picture, as js/engine.js has set it for this machine
export const awaited = { at: null, most: 8 };
export const sooner = (f) => jobs.push({ f, of: owner, soon: true });
// Work nobody sees, such as what one bumps into: it waits for as long as the loading screen is up. -> the job
let held = null;
export const unseen = (f, soon = false) => {
  const j = { f, of: owner, soon };
  (held || jobs).push(j);
  return j;
};
export const hold = (on) => {
  if (on) held ??= [];
  else if (held) (jobs.push(...held), (held = null));
};
export const from = (name, f) => {
  const was = owner;
  owner = name;
  try {
    return f();
  } finally {
    owner = was;
  }
};
/** The place whose work is being done or queued just now */
export const owned = () => owner;
// While a scene of the story is on nothing is built: what still waits is put aside as the curtain rises and comes back in its old order when it is
// over. Work of a place that is asked for meanwhile waits too, until it is dark; what belongs to no place, such as clothes, is done.
// dark: nobody sees anything just now, and building gets most of every picture. on: since when, or 0. Not for longer than `most`: a scene that hangs
// must not leave a city unbuilt
export const calm = { on: 0, dark: false, most: 90000, aside: [], over: -1e9 }; // over: when the last one ended
export function buildLater(on) {
  if (on && !calm.on) {
    calm.on = performance.now();
    calm.aside = jobs.splice(0);
  } else if (!on && calm.on) {
    calm.on = 0;
    calm.over = performance.now();
    jobs.unshift(...calm.aside.splice(0));
  }
}
const away = (name, eye) => {
  const p = places.get(name);
  return p && eye ? Math.min(...p.map(([x, y]) => Math.hypot(x - eye.x - O.x, y + eye.z + O.z))) : 0;
};
// Work for a place made by hand in Bangkok rests while the scene is measured from another frame. Those of the country begin with 'th:'
// On phones work for a place further off than apart.reach waits as well, until somebody comes nearer: it may never be needed, and its shapes
// would take the room of what is in sight.
// first(name) -> until the city is on show: is this place wanted for the first picture? undefined: that is for `reach` to say.
// after: names of places that are not in the first picture; their work waits until that is on show
// wait() -> the name of the place that was finished last, as long as its shapes are not on the graphics card yet: until then they take room twice, and
// no other place made by hand is worked on.
export const apart = { reach: Infinity, eye: null, first: null, after: null, wait: () => null };
// (but not the rough shape of a place, '~', which is little and there to be seen from afar: a great Buddha on its hill)
/** Is a place so far off that a phone leaves its work undone? */
export const beyond = (of) => apart.reach < Infinity && !of.endsWith('~') && away(of, apart.eye) > apart.reach;
let handing = null; // what wait() said when the jobs were last looked at
const rests = (of) =>
  of &&
  ((calm.on && !calm.dark) ||
    calm.aside.some((j) => j.of === of) ||
    apart.after?.has(of) ||
    (!home() && !of.startsWith('th:')) ||
    (apart.reach < Infinity && !of.endsWith('~') && !(apart.first?.(of) ?? !beyond(of))) ||
    (handing && handing !== of && !of.startsWith('th:')));
/** Does the work of a place rest just now? Then nobody should wait for it */
export const resting = rests;
const took = {};
let tardy = null;
// How full a picture is without what is built in it, in milliseconds, evened out: js/main.js tells it after every one. Building takes what is left of
// 14, and never less than 2.5, or a town would stand half built for minutes. (It used to get a share of every picture: the longer they were, the more
// it took, and the longer the next one was)
export const load = { own: 6, jobs: 0 };
export const room = (most = 12) => Math.max(2.5, Math.min(most, 14 - load.own));
export function told(ms) {
  load.own += (Math.min(40, Math.max(0, ms - load.jobs)) - load.own) * 0.1;
  load.jobs = 0;
}
/** for the tools: f(ms, job) after every job */
export const watch = (f) => (tardy = f);
// for checks: what is still waiting, and the milliseconds and jobs each part has had
export const queue = () => ({
  left: jobs.reduce((o, j) => ((o[j.of || 'streets'] = (o[j.of || 'streets'] || 0) + 1), o), {}),
  took: Object.fromEntries(Object.entries(took).map(([k, [ms, n]]) => [k, [Math.round(ms), n]])),
});
// Models made by hand in Bangkok: each of these says how many within so many metres of x, z (scene) are not complete yet
export const making = [];
export const unmade = (x, z, reach) => (home() ? making.reduce((n, f) => n + f(x + O.x, z + O.z, reach), 0) : 0);
// is anything left to do that does not rest?
export const atWork = () => jobs.some((j) => !rests(j.of));
// is anything left to do for the streets, or for a place within so many metres?
export const left = (eye, reach) => jobs.reduce((n, j) => n + (!j.of || (!rests(j.of) && away(j.of, eye) < reach)), 0);
export const waiting = (eye, reach) => jobs.some((j) => !j.of || (!rests(j.of) && away(j.of, eye) < reach));
// everything that belongs to no place, to the end (see recentre() in js/engine.js)
export function runPlain() {
  for (let i = 0; (i = jobs.findIndex((j) => !j.of)) >= 0;) {
    const [j] = jobs.splice(i, 1);
    try {
      j.f();
    } catch (e) {
      console.error('job', e.stack || e);
    }
  }
}
// The streets round the eye and the nearest place take turns; places further off wait. Each place's own work stays in order.
// But for work given with sooner(): while somebody hangs in the air it goes before all other, its own place's too. So never give one step with later()
// and a step that needs it with sooner().
// reach: metres; a place further off than that does not take turns with the streets, it comes when they are done
export function runJobs(ms = 3, eye = null, streets = false, reach = Infinity) {
  apart.eye = eye;
  handing = apart.wait();
  const t = performance.now(),
    far = new Map();
  for (const n of places.keys()) far.set(n, away(n, eye));
  // asked once for every place: at the start there are thousands of jobs, and each was gone through again after every single one
  const known = new Map(),
    rest = (of) => {
      if (!of) return false;
      if (!known.has(of)) known.set(of, rests(of));
      return known.get(of);
    };
  while (jobs.some((j) => !rest(j.of)) && performance.now() - t < ms) {
    let plain = -1,
      near = -1,
      best = Infinity;
    for (let i = 0; i < jobs.length; i++) {
      const { of } = jobs[i];
      if (!of) {
        if (plain < 0) plain = i;
      } else if ((far.get(of) ?? 0) < best && !rest(of)) [near, best] = [i, far.get(of) ?? 0];
    }
    const now = awaited.at ? jobs.findIndex((j) => j.soon && !rest(j.of)) : -1,
      // (what was made by hand right there too: it does not take turns with the streets of the whole city)
      first =
        now >= 0
          ? [now]
          : awaited.at && best < 400
            ? [near]
            : streets || best > reach || ++turn & 1
              ? [plain, near]
              : [near, plain],
      [j] = jobs.splice(first[0] < 0 ? first[1] : first[0], 1);
    const s = performance.now();
    try {
      from(j.of, j.f);
    } catch (e) {
      console.error('job', j.of || '', e.stack || e);
    }
    const k = (took[j.of || 'streets'] ??= [0, 0]),
      ran = performance.now() - s;
    k[0] += ran;
    k[1]++;
    tardy?.(ran, j);
  }
  load.jobs += performance.now() - t;
}
