// node tools/test/handover.mjs [NAME ...] : does everything a place hands over arrive? A place is written down in the worker, where there is no
// document, and the page plays the notes back and runs build() again only as far as it was told to. Here build() runs once in one piece, as if
// there were no worker, and once that way; both have to come to the same list: trees, lamps, people, sounds, points, festival, skins, ticks,
// moving things, what is written onto P (P.rides) and every import(). And what a place says of its people (hours, snap ...) has to come to where
// they are made, each option: one that kit/place.js does not know would be lost without a word.
import './shell.mjs';
// the clock stands still: who looks towards the sun would turn a hair between the two
const Then = Date,
  now = Date.now();
globalThis.Date = class extends Then {
  constructor(...a) {
    super(...(a.length ? a : [now]));
  }
  static now = () => now;
};
import { existsSync, readdirSync } from 'node:fs';
const root = new URL('../../', import.meta.url).href,
  { Place } = await import(root + 'js/th/kit/place.js'),
  { Paper, NOTED, finish } = await import(root + 'js/th/kit/paper.js'),
  { runJobs } = await import(root + 'js/hooks.js'),
  dir = new URL('../../js/th/', import.meta.url),
  all = readdirSync(dir).filter((n) => n !== 'kit' && existsSync(new URL(n + '/place.js', dir))),
  names = process.argv.slice(2);
const page = { document: globalThis.document, window: globalThis };
const inPage = (on) => Object.keys(page).forEach((k) => (on ? (globalThis[k] = page[k]) : delete globalThis[k]));
const text = (a) =>
  JSON.stringify(a, (k, v) =>
    typeof v === 'function' ? 'f' : ArrayBuffer.isView(v) ? [...v] : typeof v === 'number' ? +v.toFixed(5) : v,
  ); // the sun has moved a little between the two
// what import() asks for is written down and not fetched
let log = [];
globalThis.lazy = (from, what) => (log.push(`import ${what}`), 'data:text/javascript,await new Promise(() => {})');
const quiet = async (f) => {
  const was = console.error;
  console.error = () => {};
  await f();
  console.error = was;
};
const said = (k, a) => `${k} ${text(a.length && text(a.at(-1)) === '{}' ? a.slice(0, -1) : a)}`; // empty options are none
/** listens at every call of P that hands something over; what such a call does by itself inside the page (a boat that rocks, the sun in its doors) is
 *  not a second one */
const listen = (P) => {
  let inside = 0;
  for (const k of [...NOTED, 'tick', 'moves', 'copies']) {
    const f = P[k];
    P[k] = (...a) => {
      if (!inside && ['crowd', 'seat'].includes(k) && a.length > 1 && a.at(-1)?.constructor === Object)
        options.push([k, a.at(-1)]);
      if (!inside && k !== 'copies') log.push(k === 'moves' ? `moves ${a[0]}` : k === 'tick' ? 'tick' : said(k, a));
      if (k === 'moves') return { o: {}, ...a[1], name: a[0] };
      if (['tick', 'skin', 'smoke'].includes(k)) return undefined;
      inside++;
      try {
        return f.apply(P, a);
      } finally {
        inside--;
      }
    };
  }
  return P;
};
let bad = 0,
  options = []; // [crowd or seat, what the place said of it]
for (const name of names.length ? names : all) {
  const { place, build } = await import(root + `js/th/${name}/index.js`),
    real = new Place(place, { flat: false }),
    how = { ground: real.ground },
    lists = [];
  // in one piece
  inPage(true);
  log = [];
  options = [];
  const whole = listen(new Paper(place, how)),
    own = new Set(Object.keys(whole)),
    written = [];
  Object.defineProperty(whole, 'look', { value: {} });
  Object.defineProperty(whole, 'ticks', { value: [] }); // by this a place knows that somebody will call its ticks
  whole.here = (f) => f(whole);
  await quiet(() => finish(build(new Proxy(whole, { set: (t, k, v) => (own.has(k) || written.push(k), (t[k] = v), true) }))));
  lists.push(log);
  // the way it goes in the game
  inPage(false);
  log = [];
  const paper = new Paper(place, how);
  await quiet(() => finish(build(paper)));
  const told = structuredClone(paper.told());
  inPage(true);
  log = [];
  listen(real);
  await quiet(async () => {
    real.state = 'on';
    real.rough = false;
    real.adopt(build, told);
    for (let i = 0; i < 4000 && !real.passed; i++) {
      runJobs(3, { x: 0, y: 0, z: 0 });
      await new Promise((r) => setImmediate(r));
    }
  });
  if (!real.passed) log.push('never came to its end');
  lists.push(log);
  const count = (l) => l.reduce((m, q) => m.set(q, (m.get(q) || 0) + 1), new Map()),
    [a, b] = lists.map(count),
    lost = [...a].filter(([q, n]) => (b.get(q) || 0) < n).map(([q]) => q),
    more = [...b].filter(([q, n]) => (a.get(q) || 0) < n).map(([q]) => q);
  for (const k of written) if (real[k] === undefined) lost.push('P.' + k);
  // from the notes to js/mod/people.js itself
  for (const [what, o] of options) {
    const q = real.rows.people.find((p) => p.is === what && Object.keys(o).every((k) => o[k] === undefined || text(p[k] ?? p.how?.[k]) === text(o[k]))); // prettier-ignore
    if (!q) lost.push(`${what} ${text(o)}: an option on its way to the people`);
  }
  const kinds = [...count(lists[0].map((q) => q.split(' ')[0]))].map(([k, n]) => `${k} ${n}`).join(', ');
  if (lost.length || more.length) {
    bad++;
    console.log(`BAD ${name}: ${[...lost.map((q) => 'lost ' + q), ...more.map((q) => 'too much ' + q)].map((q) => q.slice(0, 120)).join('; ')}`); // prettier-ignore
  } else console.log(`${name}: ${kinds}${written.length ? ', P.' + written.join(', P.') : ''}${told.live === Infinity ? ' (all of build() in the page)' : ''}`); // prettier-ignore
}
console.log(bad ? `${bad} places lose something` : 'all well');
process.exit(bad ? 1 : 0);
