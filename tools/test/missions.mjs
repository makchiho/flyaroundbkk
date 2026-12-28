// Plays every mission of js/play/missions/ from start to end without a picture, every answer once, with everything that can go wrong going
// wrong, and checks what is said and where: node tools/test/missions.mjs [part of an id] [--times]
import { STAMPS, CLOTHES, STATIONS } from '../../js/play/missions/gifts.js';
import { CHOICES } from '../../js/play/hero/wardrobe.js';
import { existsSync, readFileSync } from 'node:fs';
import { OPENINGS } from '../../js/play/missions/openings.js';
import { MISSIONS, mission, Book, LINES } from '../../js/play/missions/book.js';
import { NEW } from '../../js/play/missions/save.js';
import { CAST, GUESTS, who, whereabouts } from '../../js/play/missions/cast.js';
import { CONDITIONS } from '../../js/play/missions/cond.js';
import { RIDES } from '../../js/play/missions/rides.js';
import { flatten, width } from '../../js/play/missions/steps.js';
import { Run, bends, whence } from '../../js/play/missions/engine.js';
import ITEMS from '../../js/play/missions/items.js';
import P from '../../js/play/missions/places.js';
import POINTS from '../../js/play/missions/points.js';
import WAYS from '../../js/play/missions/ways.js';
import { play, World } from './robot.mjs';
const LEGS = JSON.parse(readFileSync(new URL('./missions-legs.json', import.meta.url))),
  only = process.argv.slice(2).find((a) => !a.startsWith('--')),
  times = process.argv.includes('--times'),
  wrong = [],
  bad = (id, ...a) => wrong.push(id + ': ' + a.join(' ')),
  ALL = MISSIONS.filter((m) => !only || m.id.includes(only)),
  list = (a) => (Array.isArray(a) ? a : a === undefined ? [] : [a]),
  dist = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]);

// ---- what is written ----
// a name given twice in cast.js: the later one silently takes the place of the first, and the object cannot tell
{
  const text = readFileSync(new URL('../../js/play/missions/cast.js', import.meta.url), 'utf8'),
    seen = new Set();
  for (const [, id] of text.matchAll(/^  (\w+): (?:\{|one\()/gm)) {
    if (seen.has(id)) bad('cast', id, 'is written twice');
    seen.add(id);
  }
  if (seen.size < 100) bad('cast', 'only', seen.size, 'names found: does the test still read the file rightly?');
}
// what moves on its own feet, or rolls: world.js draws it. One it does not know leaves the player waiting for ever
const LOOSE = new Set(
  [...readFileSync(new URL('../../js/play/missions/world.js', import.meta.url), 'utf8').split('\nconst LOOSE = {')[1].split('\n};')[0].matchAll(/^  (\w+)\(/gm)].map((q) => q[1]),
); // prettier-ignore
const THAI = 66, // letters that fit two rows of a phone, without the vowels above and below
  ENGLISH = 80;
const KNOWN = new Set([...Object.keys(CAST), ...Object.keys(GUESTS), 'you', 'radio', 'crowd']);
const LINE = new Set(['at', 'wait', 'act', 'look', 'mood', 'wears', 'shot', 'sky', 'cue', 'if', 'walk']);
const STEP = new Set('go ride off fly leap train race chase follow find photo sneak tune cook until wait hold say meet scene choose title set give put jump'.split(' ')); // prettier-ignore
function lineOk(id, l) {
  if (!Array.isArray(l) || l.length < 3) return bad(id, 'not a line', JSON.stringify(l).slice(0, 80));
  const [w, th, en, o = {}] = l;
  if (!KNOWN.has(w)) bad(id, 'nobody called', w);
  if (width(th) > THAI) bad(id, `Thai too long (${width(th)})`, th);
  if (en.length > ENGLISH) bad(id, `English too long (${en.length})`, en);
  if (/[A-Za-z]{3}/.test(th.replace(/\b(LED|USB|GPS|OK)\b/g, ''))) bad(id, 'Latin letters in Thai', th);
  if (/[\u0E00-\u0E7F]/.test(en)) bad(id, 'Thai in the English', en);
  if (/ {2}|^ | $/.test(th + '|' + en)) bad(id, 'spaces', th, en);
  for (const k in o) if (!LINE.has(k)) bad(id, 'unknown word on a line:', k);
}
const two = (id, t, what, a = 60, b = 70) => {
  if (!t) return;
  if (!Array.isArray(t) || t.length < 2) return bad(id, what, 'is not in two languages');
  if (width(t[0]) > a || t[1].length > b) bad(id, what, 'too long:', t[0], '|', t[1]);
};
function cond(id, c) {
  if (!c || typeof c === 'function') return;
  for (const k in c) {
    if (!CONDITIONS.includes(k)) bad(id, 'unknown condition', k);
    if (k === 'any') c.any.forEach((q) => cond(id, q));
    if (k === 'not') cond(id, c.not);
    if (k === 'done') for (const d of list(c.done)) if (!mission[d]) bad(id, 'no mission', d);
  }
}
const WET = new Set(['water', 'shore', 'beach', 'path', 'air']);
const place = (id, n, what) => (P[n] ? true : (bad(id, 'no place', n, 'for', what), false));
for (const m of ALL) {
  const { id } = m;
  two(id, m.name, 'name', 34, 34);
  two(id, m.about, 'about', 70, 92);
  if (!LINES[m.line]) bad(id, 'line', m.line);
  if (!who(m.who)) bad(id, 'who', m.who);
  place(id, m.at, 'the beginning');
  for (const a of m.after ?? []) if (!mission[a]) bad(id, 'after', a);
  if (m.then && !mission[m.then]) bad(id, 'then', m.then);
  for (const i of m.items ?? []) if (!ITEMS[i]) bad(id, 'item', i);
  if (m.gives?.car && !RIDES[m.gives.car]) bad(id, 'car', m.gives.car);
  for (const [k, L] of [['stamp', { ...ITEMS, ...STAMPS }], ['outfit', CLOTHES], ['radio', STATIONS]]) if (m.gives?.[k] && !L[m.gives[k]]) bad(id, 'gives a', k, 'without a name', m.gives[k]); // prettier-ignore
  const n = m.online?.n;
  if (!n || n[0] < 1 || n[1] < n[0]) bad(id, 'online');
  const { steps, names } = flatten(m.steps);
  steps.forEach((s, i) => {
    const where = `${id} ${i} ${s.do}`;
    if (!STEP.has(s.do)) bad(where, 'unknown step');
    cond(where, s.if ?? s.unless ?? s.cond);
    two(where, s.goal, 'goal');
    if (s.title) two(where, s.title, 'title', 40, 44);
    for (const k of ['to', 'at', 'from']) if (typeof s[k] === 'string' && s.do !== 'jump') place(where, s[k], k);
    if (typeof s.of === 'string') place(where, s.of, 'of');
    for (const q of [...(s.path ?? []), ...list(s.past), ...(s.among ?? []), ...(s.gates ?? []).map((g) => g[0])])
      place(where, q, 'the way');
    if (s.path) for (let k = 1; k < s.path.length; k++) if (!WAYS[s.path[k - 1] + '>' + s.path[k]]) bad(where, 'no way', s.path[k - 1], '>', s.path[k]); // prettier-ignore
    if (s.to && s.do === 'jump' && names[s.to] === undefined) bad(where, 'no label', s.to);
    for (const k of ['lost', 'late']) if (s[k] && names[s[k]] === undefined) bad(where, 'no label', s[k]);
    for (const r of [...list(s.by), ...list(s.kind)]) if (r !== 'foot' && !RIDES[r] && !LOOSE.has(r)) bad(where, 'no vehicle', r);
    const ride = list(s.by).find((b) => b !== 'foot') ?? (s.do === 'ride' ? s.kind : null),
      goal = s.to ?? s.at;
    if (ride && P[goal] && s.do !== 'jump') {
      const k = P[goal][2],
        R = RIDES[ride];
      if (R.water ? k !== 'water' : !R.air && ride !== 'flytuk' && !['road', 'field', 'path', 'side'].includes(k)) bad(where, ride, 'cannot be at', goal, k); // prettier-ignore
      if (ride === 'flytuk' && s.do !== 'fly' && s.do !== 'leap' && !['road', 'field', 'side'].includes(k)) bad(where, 'number one cannot be at', goal, k); // prettier-ignore
    }
    if (s.do === 'meet' && ['water', 'air', 'roof'].includes(P[s.at]?.[2])) bad(where, 'nobody can stand at', s.at);
    if (s.by === 'foot' && s.do === 'go' && ['water', 'air'].includes(P[s.to]?.[2])) bad(where, 'nobody can walk to', s.to);
    const T = s.talk;
    if (T) for (const g of Array.isArray(T[0]?.[0]) ? T : [T]) g.forEach((l) => lineOk(where, l));
    if (Array.isArray(s.lines)) s.lines.forEach((l) => lineOk(where, l));
    else for (const k in s.lines ?? {}) (place(where, k, 'lines'), s.lines[k].forEach((l) => lineOk(where, l)));
    for (const k in s.oops ?? {}) two(where, s.oops[k], 'oops ' + k, 70, 82);
    if (s.do === 'choose') {
      const [w, th, en] = s.ask;
      if (th !== '...') lineOk(where, [w, th, en]);
      if (s.of.length < 2 || s.of.length > 4) bad(where, 'answers', s.of.length);
      for (const [a, b, o = {}] of s.of) {
        two(where, [a, b], 'answer', 48, 56);
        if (o.to && names[o.to] === undefined) bad(where, 'no label', o.to);
      }
    }
    if (s.do === 'cook') for (const [, key, th, en] of s.beats) if (!['left', 'up', 'right', 'use'].includes(key) || !th || !en) bad(where, 'beat', key); // prettier-ignore
    const S = s.spec ?? s.scene;
    if (S) {
      if (S.at) place(where, S.at, 'the scene');
      for (const k in S.cast ?? {}) if (!KNOWN.has(k)) bad(where, 'nobody called', k);
      const count = (s.lines ?? []).length;
      for (const k in S.shots ?? {}) if (+k >= (count || 1)) bad(where, `shot ${k} of ${count} lines`);
    }
  });
}
for (const k in CAST) for (const h of [0.5, 6, 9.5, 13, 17, 20, 23]) {
    const w = whereabouts(k, h);
    if (w && !P[w.place]) bad(k, 'is nowhere at', h, JSON.stringify(w));
  } // prettier-ignore

if (process.argv.includes('--cues')) {
  // every sound and every piece of music the stories ask for
  const of = {};
  const add = (k, id) => typeof k === 'string' && (of[k] ??= new Set()).add(id);
  for (const m of ALL)
    for (const s of flatten(m.steps).steps) {
      for (const k of [s.music, s.tune, s.spec?.music, s.scene?.music]) add(k, m.id);
      for (const l of [...(Array.isArray(s.lines) ? s.lines : []), ...(s.talk ?? []).flat(1)])
        if (Array.isArray(l)) add(l[3]?.cue, m.id);
    }
  for (const k of Object.keys(of).sort()) console.log(k.padEnd(16), [...of[k]].join(' '));
  process.exit(0);
}

// points of the famous places: those that are here must have them
for (const [name, point] of Object.entries(POINTS)) {
  const [place, id] = point.split('/');
  if (!P[name]) bad('points.js', 'no place', name);
  const f = new URL(`../../js/th/${place}/index.js`, import.meta.url);
  if (id[0] !== '@' && existsSync(f) && !readFileSync(f, 'utf8').includes(`id: '${id}'`))
    bad('points.js', place, 'has no point', id);
}

// ---- played ----
const legs = (from, s) => {
  // the length of the real way there, when the robot stands where a leg begins
  let best = null;
  for (const m of ['road', 'path', 'foot', 'water']) for (const k in LEGS) {
      const [a, b] = k.slice(0, k.indexOf('|')).split('>');
      if (b === s.to && k.endsWith('|' + m) && P[a] && Math.hypot(P[a][0] - from.E, P[a][1] - from.N) < 60) best = Math.min(best ?? 1e9, LEGS[k]);
    } // prettier-ignore
  return best;
};
const took = {};
for (const m of ALL) {
  const { steps } = flatten(m.steps),
    seen = new Set(),
    max = Math.max(1, ...steps.filter((s) => s.do === 'choose').map((s) => s.of.length));
  for (let pick = 0; pick < max; pick++) {
    for (const rich of [false, true]) {
      // once with a new ledger, once when everything has been done before
      const book = new Book({ ...NEW(), done: rich ? Object.fromEntries(MISSIONS.map((q) => [q.id, { n: 1 }])) : {} });
      try {
        const r = play(m, { pick, legs, book });
        for (const i of r.seen) seen.add(i);
        if (!pick && !rich) took[m.id] = r;
        if (r.run.over !== 'done') bad(m.id, 'ended', r.run.over);
        if (r.run.fails) bad(m.id, 'failed on the way', r.run.fails, r.failed.join(', '));
      } catch (e) {
        bad(m.id, 'pick', pick, e.stack.split('\n').slice(0, 3).join(' '));
      }
    }
  }
  // and once as the slowest of all, where somebody else can win
  if (steps.some((s) => s.do === 'race' && s.lost))
    try {
      const r = play(m, { legs, lose: true });
      for (const i of r.seen) seen.add(i);
      // carried to the finish in the dark one has not won, and the light comes on again
      if (r.run.vars.won) bad(m.id, 'the slowest of all has won');
      if (r.run.W.dark) bad(m.id, 'lost, and it stays dark');
    } catch (e) {
      bad(m.id, 'losing', e.stack.split('\n').slice(0, 3).join(' '));
    }
  const missed = steps
    .map((s, i) => [s, i])
    .filter(([s, i]) => !seen.has(i) && !['set', 'give', 'put', 'jump'].includes(s.do) && !s.if);
  if (missed.length) bad(m.id, 'never reached:', missed.map(([s, i]) => i + ' ' + s.do).join(', '));
  // everything goes wrong three times in every step, then is passed over
  try {
    let tried = {};
    play(m, {
      legs,
      skip: true,
      each(run) {
        const s = run.step_;
        if (!s || run.down) {
          if (run.ui.again?.pass && run.down > 1) run.pass();
          return;
        }
        if (
          ['go', 'race', 'chase', 'follow', 'sneak', 'cook', 'fly', 'tune', 'find'].includes(s.do) &&
          run.t > 2 &&
          (tried[run.i] ??= 0) < 3
        ) {
          tried[run.i]++;
          run.fail('time');
        }
      },
    });
  } catch (e) {
    bad(m.id, 'after failures', e.stack.split('\n').slice(0, 3).join(' '));
  }
  // every scene skipped as soon as it can be: the story goes on all the same
  try {
    const long = [];
    play(m, {
      legs,
      each(run) {
        const s = run.step_;
        if (!s || !run.ui.line || !['meet', 'scene'].includes(s.do)) return;
        if (long.at(-1)?.[0] !== run.i) long.push([run.i, run.t]);
        else if (run.t < long.at(-1)[1] + (s.spec?.least ?? 0) && run.t > long.at(-1)[1] + 0.5)
          bad(m.id, 'step', run.i, 'goes on after Skip');
        run.skip();
      },
    });
  } catch (e) {
    bad(m.id, 'skipping', e.stack.split('\n').slice(0, 3).join(' '));
  }
  // left and taken up again, or somebody joins: at every step, from nothing but what is shared
  try {
    const at = new Set();
    play(m, {
      legs,
      skip: true,
      each(run) {
        if (at.has(run.i) || run.over) return;
        at.add(run.i);
        const text = JSON.stringify(run.share());
        if (text.length > 260) bad(m.id, 'shares too much:', text.length, text);
        const W = new World(),
          two = new Run(m, W, { from: JSON.parse(text) });
        for (let k = 0; k < 5; k++) two.step(0.05);
        if (two.i < run.i) bad(m.id, 'went back from', run.i, 'to', two.i);
      },
    });
  } catch (e) {
    bad(m.id, 'taken up again', e.stack.split('\n').slice(0, 3).join(' '));
  }
}
// a picture that is wanted can be taken with the key, with the button on the glass and with the camera of the interface
for (const m of ALL) {
  const i = m.steps.findIndex((s) => s.do === 'photo');
  if (i < 0) continue;
  const W = new World(),
    run = new Run(m, W),
    s = m.steps[i];
  run.enter(i);
  Object.assign(W.me, { E: W.at(s.from ?? s.of).E, N: W.at(s.from ?? s.of).N });
  W.sees = () => 1;
  run.snapped();
  run.step(0.05);
  if (run.m.taken || run.ui.press) bad(m.id, 'takes a picture of something else for it');
  W.sees = () => 0.1;
  run.step(0.05);
  if (!run.ui.press) bad(m.id, 'does not offer the picture');
  const was = run.step_;
  run.snapped();
  run.step(0.05);
  if (run.step_ === was) bad(m.id, 'does not count the picture the camera has taken');
}
// what went wrong is said alone: nothing else that is written over the middle of the picture stays beside it
{
  const css = readFileSync(new URL('../../play.css', import.meta.url), 'utf8'),
    gone = css.match(/#hud:has\(\.h-again\.on\) > :is\(([^)]*)\)/)?.[1] ?? '';
  for (const c of ['.h-task', '.h-turn', '.h-line', '.h-stamp', '.h-ask'])
    if (!gone.split(', ').includes(c)) bad('play.css', c, 'stands under the words of what went wrong');
}
// who has lost the vehicle a step needs is sent back to it, wherever they are
for (const m of ALL)
  m.steps.forEach((s, i) => {
    if (!['go', 'find'].includes(s.do) || !s.by || [s.by].flat().includes('foot')) return;
    const W = new World(),
      run = new Run(m, W);
    run.enter(i);
    if (run.step_ !== s) return;
    W.me.ride = null;
    run.step(0.05);
    if (!/^Back to/.test(run.ui.goal?.[1])) bad(m.id, i, s.do, 'says nothing to whoever has lost the', String(s.by));
  });
// while the day turns to that of a feast behind closed eyes the step has not begun: nobody speaks, no second runs
for (const m of ALL) {
  const i = m.steps.findIndex((s) => s.feast);
  if (i < 0) continue;
  const W = new World(),
    run = new Run(m, W);
  run.enter(i);
  const was = run.i;
  W.turning = () => true;
  for (let k = 0; k < 200; k++) run.step(0.05);
  if (run.i !== was || run.t || run.ui.line) bad(m.id, 'goes on behind the curtain of the feast');
  W.turning = () => false;
  run.step(0.05);
  if (!run.t && run.i === was) bad(m.id, 'stands still after the curtain of the feast');
}
// what "use" does in a step is offered in that step alone
for (const m of ALL) {
  const i = m.steps.findIndex((s) => s.do === 'photo');
  if (i < 0 || !m.steps[i + 1]) continue;
  const W = new World(),
    run = new Run(m, W);
  run.enter(i + 1);
  run.ui.press = ['ถ่ายรูป', 'Take the picture'];
  for (let k = 0; k < 3; k++) run.step(0.05);
  if (run.ui.press && run.step_.do !== 'photo') bad(m.id, 'still offers to take the picture');
}
// how long it takes, and whether the time allowed is fair: a calm driver needs a quarter less than there is
for (const m of ALL) {
  const r = took[m.id];
  if (!r) continue;
  // a robot never misses a turn, and catches whom it wants at once: people take half as long again
  let sec = 0;
  r.run.steps.forEach(
    (s, i) =>
      (sec +=
        Math.max(r.spent[i] ?? 0, s.do === 'chase' ? 45 : 0) *
        (['say', 'scene', 'meet', 'cook', 'title', 'leap', 'choose'].includes(s.do) ? 1.1 : 1.3)),
  );
  const min = sec / 60,
    [a, b] = m.line === 'small' ? [1, 5.5] : m.line === 'side' ? [1, 10] : [m.short ? 1 : 1.5, 13.5]; // a short one is no fault
  if (min < a || min > b) bad(m.id, `takes ${min.toFixed(1)} minutes`);
  if (Math.abs(min - m.minutes) > Math.max(1, m.minutes * 0.2)) bad(m.id, `says ${m.minutes} minutes, takes ${min.toFixed(1)}`);
  r.run.steps.forEach((s, i) => {
    if (s.time && r.spent[i] > s.time * 0.85) bad(m.id, i, s.do, s.to ?? '', `needs ${r.spent[i] | 0} of ${s.time} s`);
    // short ones are judged by eye: this robot knows neither corners nor turning round
    if (s.time > 90 && r.spent[i] && r.spent[i] < s.time * 0.4)
      bad(m.id, i, s.do, s.to ?? '', `has ${s.time} s and needs only ${r.spent[i] | 0}`);
  });
  if (times)
    console.log(m.id.padEnd(22), min.toFixed(1).padStart(5), 'min', r.run.steps.map((s, i) => (r.spent[i] > 25 ? `${s.do}:${s.to ?? s.whom ?? s.rival ?? s.at ?? ''} ${r.spent[i] | 0}` : null)).filter(Boolean).join(' ')); // prettier-ignore
}

// phones and Windows have one shader for each sort of material: a thing that asks for the first alone has its lamps, gold and cloth as dull clay
{
  const text = readFileSync(new URL('../../js/play/missions/things.js', import.meta.url), 'utf8');
  for (const [, how] of text.matchAll(/look\.mat\(([^)]*)\)/g))
    if (how.split(',').length < 5) bad('things', `look.mat(${how}) names no sort of material`);
}
// ---- what is chased has a body, and a story left in the middle finds its stage again ----
const loose = [...readFileSync('js/play/missions/world.js', 'utf8').match(/const LOOSE = \{[\s\S]*?\n\};/)[0].matchAll(/^  (\w+)\(m/gm)].map((q) => q[1]); // prettier-ignore
for (const m of ALL) {
  const S = flatten(m.steps).steps;
  S.forEach((s, i) => {
    if (s.kind && !RIDES[s.kind] && !loose.includes(s.kind)) bad(m.id, i, s.do, 'nothing is drawn for', s.kind);
    if (s.spec?.keep && S[whence(S, i)].spec?.keep)
      bad(m.id, i, 'goes on with a scene, and whoever left it there finds no stage');
  });
}

// ---- down the stairs, not over the railing: the mark follows the way for as long as it is clearly longer than the straight line ----
{
  const w = [[0, 0], [10, 0], [10, 6], [0, 6]], // prettier-ignore
    m = {},
    at = (E, N, how = m) => String(Object.values(bends(w, { E, N }, how) ?? ['-']));
  // at the start, by the railing with the end straight below it, round the two corners; and over the railing after all
  const got = [at(0, 0.5), at(1, 4), at(9.6, 0.3), at(10, 5.5), at(0.5, 6), at(3, 6, {})];
  if (got.join(' ') !== '10,0 10,0 10,6 0,6 - -') bad('bends', got.join(' '));
}

// ---- the whole story in order ----
if (!only) {
  const b = new Book();
  let n = 0;
  for (let next = b.next(); next.length && n < 500; next = b.next()) (b.finish(next[0], 300), n++);
  if (n !== MISSIONS.length) bad('the book', 'ends after', n, 'of', MISSIONS.length);
  for (const id in CLOTHES) for (const [part, word] of Object.entries(CLOTHES[id].look)) if (!CHOICES[part]?.list.some((q) => q.id === word)) bad('clothes', id, part, word); // prettier-ignore
  if (b.returned() !== 77 || Object.keys(ITEMS).length !== 77) bad('the book', 'gives back', b.returned());
}
// the start screen promises what the book keeps
// the race on the start screen: decent driving and a minute at a red light still win it, dawdling does not
for (const [v, won] of [[9.5, true], [7, false]]) {
  const r = play(mission['side/saensaep'], { speed: (t) => (t > 40 && t < 100 ? 0 : v) });
  if (!!r.run.vars.won !== won) bad('side/saensaep', v, 'm/s and a minute of standing: won', !!r.run.vars.won);
} // prettier-ignore
for (const o of OPENINGS) {
  const m = mission[o.id];
  if (!m || m.after?.length || String(m.name) !== String(o.name))
    bad('openings', o.id, 'is not a story open from the beginning under that name');
  if (!existsSync(o.picture)) bad('openings', o.id, 'has no picture');
  if (o.line.some((t) => t.length > 45)) bad('openings', o.id, 'says too much');
}
console.log(wrong.length ? wrong.join('\n') + `\n${wrong.length} things wrong` : `missions: ${ALL.length} played, all well`);
process.exit(wrong.length ? 1 : 0);
