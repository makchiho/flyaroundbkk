// Ties the small jobs (jobs.js), stamps and postcards to the page: what they need of the world, and what the player sees of them.
import { play } from '../index.js';
import { Jobs, ride, rides, deliveries, trial, trials, course, sightAt, judge, cards } from './jobs.js';
import { DISHES } from './jobs-data.js';
import { PROVINCES } from './thailand.js';
import { desk } from './desk.js';
import { way, lead, stop } from './way.js';
import { kept, keep, purse, today } from './save.js';
import { t, own, clock, metres, minutes, money } from './say.js';
import { stamp, day } from './panes.js';
import { land } from '../../land/index.js';
import { standing } from '../../th/index.js';
import { Finds, pieces, reading } from './finds.js';
const { hypot } = Math;
let H = null; // { me, S, ctx }
export let jobs = null;
export let finds = null;
export function begin(h) {
  H = h;
  const { me, S, ctx } = h;
  jobs = new Jobs({
    me,
    hour: () => ctx.E?.hour ?? 12,
    sky: () => ctx.mods?.weather?.word?.() || 'clear',
    random: Math.random,
    lead(E, N, name, step) {
      const j = jobs.now;
      if (step?.gate) {
        // the road of a trial is one road: shown whole at the first gate
        if (step.gate === 1) lead(j.line.at(-2), j.line.at(-1), name, me, me.by, { quiet: true, hold: true, route: j.route });
        return;
      }
      lead(E, N, name, me, me.by, { quiet: true, hold: true });
    },
    stop,
    say: (l, sec) => S.line(own(l), sec),
    pay: (n, why) => purse.add(n, why),
    tell: (e, j, slip) => play.tell('job', e, j, slip),
    near: (E, N, r, n) => desk.near(E, N, r, n),
    snap: (E, N) => desk.snap(E, N),
    route: (a, b, by) => desk.route(a, b, { by: by === 'foot' ? 'car' : by }),
    done(slip, j) {
      kept.done[j.kind || 'trial'] = (kept.done[j.kind || 'trial'] || 0) + 1;
      if (slip.record) kept.best[j.id] = slip.time;
      keep();
      if (slip.pay) purse.add(slip.pay);
      const rows = slip.rows.map(([w, n]) => [own(w), money(n)]);
      if (slip.time) rows.unshift([t('time_taken'), clock(slip.time)], [t('best'), clock(slip.best)]);
      else rows.push([t('way_long'), metres(slip.metres)]);
      S.slip({ title: own(slip.title), rows, total: slip.pay ? money(slip.pay) : '' });
    },
  });
  finds = new Finds({ standing, kept, today, found, more });
  jobs.add(rides);
  jobs.add(deliveries);
  play.on('bump', (p) => jobs.bump(p ?? 0.5));
  play.on('folk', (what, d) => {
    if (what === 'buy' && !eaten(d.item, d.baht)) d.ok = false; // heard at once: they keep the food
    if (what === 'lift') lift(d);
    if (what === 'rumour') rumour = d;
    if (what === 'way' && !jobs.now) lead(d.E, d.N, { en: d.en, th: d.th }, me, me.by); // shown the way by somebody
  });
  play.on('job', guest);
}
let rumour = null; // the last place somebody in the street has told of: a mark on the maps until one has been there
// Somebody in the street has asked for a lift, and the answer was yes: a ride like the others, without the fetching
async function lift({ who, name, to, baht }) {
  const { me } = H,
    here = { name: name?.en, th: name?.th, E: me.E, N: me.N },
    r = await desk.route([me.E, me.N], [to.E, to.N], { by: me.by === 'foot' ? 'tuktuk' : me.by }).catch(() => null);
  if (!r) return H.S.line(t('no_way'), 5);
  const j = ride({ from: here, to: { name: to.en, th: to.th, E: to.E, N: to.N }, length: r.length, seconds: r.seconds }, { who: [name?.en, name?.th], in: ['To {to}.', 'ไป{to}'] }, me.by === 'tuktuk', baht); // prettier-ignore
  j.guest = who;
  jobs.start(j);
}
// Whoever is carried can be seen, where there are people (js/th/folk/): waiting at the kerb, then on the back seat
function guest(what, j) {
  const F = play.folk,
    s = j.steps?.[j.step];
  if (!F || !j.sits?.includes('tuktuk') || j.clock) return;
  if (what === 'begin' && j.guest === undefined)
    j.guest = F.put?.({ id: 'fare', E: j.from.E, N: j.from.N, act: 'hail', name: { en: j.title[0], th: j.title[1] } }) ?? null;
  else if (what === 'board' && j.guest) F.board?.(j.guest, play.ride, 1);
  else if (what === 'alight' && j.guest) F.alight?.(j.guest, play.me.x, play.me.y, play.me.z);
  else if (what === 'quit' && j.guest) s?.sit || s?.at === undefined ? j.guest.remove?.() : F.alight?.(j.guest, play.me.x, play.me.y, play.me.z); // prettier-ignore
}
/** Something from a stall: pays for it, and remembers the dish if it is one of those one should have had. false: not enough money */
export function eaten(item, baht = 0) {
  if (baht && !purse.pay(baht, own(item))) return (H.S.line(t('too_dear', { n: baht - purse.has }), 4), false);
  const s = (item.en || '').toLowerCase(),
    d = DISHES.find((q) => q[0] === item.id || s.includes(q[1].toLowerCase()) || (item.th || '').includes(q[2]));
  if (d && !kept.food[d[0]]) {
    kept.food[d[0]] = today();
    keep();
    H.S.line(t('dish_new', { name: own([d[1], d[2]]), n: Object.keys(kept.food).length, of: DISHES.length }), 5);
  }
  return true;
}
// standing at something worth a look: its name, and a line about it
function found(f, fresh) {
  if (fresh) {
    keep();
    play.tell('find', f.id);
  }
  if (jobs.now) return; // somebody is talking from the back seat
  const words = [own(f.name), own(f.about)].filter(Boolean).join('. ');
  rest = pieces(fresh ? `${t('found')}: ${words}` : words);
  say();
}
// what there is to say about it, a piece at a time for as long as one stays: a page of words would stand before the thing itself
let rest = [];
const say = () => {
  const w = rest.shift();
  if (w) H.S.line(w, reading(w));
};
const more = () => rest.length && !jobs.now && !H.S.busy() && say();
/** What is written at the side while something is under way */
export function atHand() {
  const j = jobs?.now;
  if (!j) return null;
  const s = j.steps[j.step],
    run = j.clock === 'up' && j.riding ? j.t - j.riding : null;
  return {
    title: own(j.title),
    words: own(s.words),
    clock: s.count ? String(s.count) : run !== null ? clock(run) : j.left !== null ? clock(Math.max(0, j.left)) : '',
    late: j.left !== null && j.left < 15,
  };
}
function heard() {
  if (rumour && hypot(rumour.E - H.me.E, rumour.N - H.me.N) < 40) rumour = null;
  return rumour ? [{ E: rumour.E, N: rumour.N, kind: 'find', label: { en: rumour.en, th: rumour.th } }] : [];
}
export const marksOf = () => {
  const j = jobs?.now;
  if (!j)
    return jobs
      ? [
          ...finds.marks(),
          ...heard(),
          ...jobs.waiting.filter((q) => q.sits.includes(H.me.by)).map((q) => ({ E: q.from.E, N: q.from.N, kind: 'job' })),
        ]
      : [];
  const s = j.steps[j.step];
  return s.gate ? [{ E: s.at[0], N: s.at[1], kind: 'job' }] : [];
};
/** Where a light should stand on the ground: the next place of the job, or the nearest who waits */
export function ring() {
  const j = jobs?.now,
    s = j?.steps[j.step];
  if (s) return s.at ? { E: s.at[0], N: s.at[1], r: s.r } : null;
  if (way.goal || !jobs) return null;
  let best = null,
    d = 260;
  for (const q of jobs.waiting) {
    const l = q.sits.includes(H.me.by) ? hypot(q.from.E - H.me.E, q.from.N - H.me.N) : 1e9;
    if (l < d) ((d = l), (best = q.from));
  }
  return best;
}
/** Everything on offer, for the menu */
export function offers(jump) {
  const L = jobs.waiting.map((j) => ({
    title: j.title,
    about: j.about,
    pay: j.pay,
    far: hypot(j.from.E - H.me.E, j.from.N - H.me.N),
    near: true, // somebody who waits hereabouts
    start: () => jobs.start(j),
  }));
  for (const d of trials) {
    const [E, N] = d.points[0],
      far = hypot(E - H.me.E, N - H.me.N);
    if (far > 60000) continue;
    const best = kept.best[d.id];
    L.push({ title: d.title, about: d.about, pay: best ? `${t('best')} ${clock(best)}` : t('against_clock'), far, button: t('race'), start: () => race(d, far > 2500 ? jump : null) }); // prettier-ignore
  }
  for (const c of cards) {
    const far = hypot(c.E - H.me.E, c.N - H.me.N);
    if (far > 40000 || kept.cards[c.id]) continue;
    L.push({ title: c.name, about: c.text, pay: ['a photo there earns ฿100', 'ถ่ายรูปที่นั่นได้ ฿100'], far, button: t('take_me'), start: () => lead(c.E, c.N, { en: c.name[0], th: c.name[1] }, H.me, H.me.by, { near: 60 }) }); // prettier-ignore
  }
  return L.sort((a, b) => a.far - b.far).slice(0, 14);
}
async function race(d, jump) {
  H.S.line(t('finding'), 8);
  const r = await course(d, (a, b, by) => desk.route(a, b, { by })).catch(() => null);
  if (!r) return H.S.line(t('no_road_yet'), 5);
  const line = Float64Array.from(r.line),
    j = trial(d, { ...r, line }, kept.best[d.id]);
  j.route = { line, length: r.length, seconds: r.seconds, steps: [{ kind: 'arrive', at: r.length, i: line.length / 2 - 1, E: line.at(-2), N: line.at(-1) }], parts: [] }; // prettier-ignore
  H.S.line(`${metres(r.length)}, ${minutes(r.seconds)}`, 4);
  if (jump) jump(line[0], line[1], { mode: 'drive', yaw: Math.atan2(line[2] - line[0], line[3] - line[1]) });
  jobs.start(j);
}

// ---- stamps ----
let here = null,
  since = 0,
  look = 0,
  small = null, // the famous place whose stamp came last
  spot = null; // where that was: [E, N]
const fresh = (p, s) => {
  if (kept.stamps[p[0]]) return;
  kept.stamps[p[0]] = today();
  keep();
  H.S.stamp(stamp(p, day(today())), own([p[1], p[2]]), s);
  play.tell('stamp', p[0]);
};
/** Ten times a second while somebody is out there on foot or on wheels; flying over does not count */
export function visit(now, province) {
  if (now < look) return;
  look = now + 700;
  // one place, one stamp: the smaller one first, and that of the province when one has gone on, half a kilometre at least
  const s = sightAt(H.me.E, H.me.N);
  if (s && !kept.stamps[s.id]) return ((small = s.id), (spot = [H.me.E, H.me.N]), fresh([s.id, s.name, s.th], true));
  // (the desk answers with a new object each time: the names tell whether it is another one)
  if (province && own(province) !== own(here)) ((here = province), (since = now));
  if (here && now - since > 3500 && (!spot || s?.id !== small || hypot(H.me.E - spot[0], H.me.N - spot[1]) > 500)) {
    const p = PROVINCES.find((q) => q[1] === here.en || q[1] === here[0]);
    if (p && !kept.stamps[p[0]]) fresh(p);
  }
}

/** A picture has been taken: is it one of the postcards? shot as in jobs.js; paper: the picture on a canvas */
export function taken(shot, paper) {
  const { x, z } = H.ctx.E.camera.position,
    r = judge({ ...shot, y: shot.y - land.at(x, z), aspect: innerWidth / innerHeight, hour: H.ctx.E.hour });
  if (!r) return '';
  const name = own(r.card.name);
  if (!r.ok) return t('card_' + r.why, { name });
  if (kept.cards[r.card.id]) return t('card_again', { name });
  // kept small, for the passport
  const c = document.createElement('canvas'),
    k = 300 / Math.max(paper.width, paper.height);
  c.width = paper.width * k;
  c.height = paper.height * k;
  c.getContext('2d').drawImage(paper, 0, 0, c.width, c.height);
  kept.cards[r.card.id] = [today(), c.toDataURL('image/jpeg', 0.72)];
  purse.add(100, t('cards'));
  return t('card_ok', { name });
}
