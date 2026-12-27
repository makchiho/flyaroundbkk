// A story for two: every mission is played once, and a friend on the back seat hears nothing but the one number of js/play/missions/guest.js.
// Do they see the same aim, the same words and the same end, and is nothing on their side moved, given or finished by itself?
//   node tools/test/missions-guest.mjs [part of an id]
import { MISSIONS } from '../../js/play/missions/book.js';
import { Guest, word, read, linesOf } from '../../js/play/missions/guest.js';
import { flatten } from '../../js/play/missions/steps.js';
import { play, World } from './robot.mjs';
const only = process.argv[2],
  wrong = [],
  bad = (...a) => wrong.push(a.join(' '));
let said = 0,
  words = 0,
  most = 0,
  asked = 0;
if (MISSIONS.length > 126) bad('more stories than seven bits can count');
for (const m of MISSIONS) {
  if (only && !m.id.includes(only)) continue;
  const { steps } = flatten(m.steps);
  if (steps.length > 63) bad(m.id, 'has', steps.length, 'steps, 63 fit');
  steps.forEach((s, i) => {
    if (linesOf(s).length > 31) bad(m.id, i, 'has', linesOf(s).length, 'lines, 31 fit');
    // the friend's page does not know what has been answered so far
    if (s.theirs && s.of.some(([, , o]) => o?.if)) bad(m.id, i, 'an answer of the friend hangs on a condition');
  });
  const W = new World(),
    touched = [];
  for (const k of ['give', 'move', 'mover', 'vehicle', 'company', 'done', 'fade']) {
    const f = W[k];
    W[k] = Object.assign((...a) => touched.push(k), f);
  }
  let guest = null,
    last = 0,
    n = 0;
  const { run } = play(m, {
    each(r) {
      r.friend = true;
      const w = word(r, MISSIONS);
      if (w !== Math.floor(w) || w < 0 || w > 0xffffffff) bad(m.id, 'not a number of 32 bits:', w);
      if (w !== last) (words++, n++);
      last = w;
      guest ??= new Guest(MISSIONS, W, w);
      guest.answered = (k, i) => (asked++, r.i === i && r.choose(k));
      guest.hear(w);
      Object.assign(W.me, { E: r.W.me.E, N: r.W.me.N, ride: r.W.me.ride });
      guest.step(1 / 15);
      if (guest.over) return bad(m.id, 'the friend is through before the driver, at step', r.i);
      if (guest.i !== r.i) bad(m.id, 'steps', guest.i, r.i);
      const l = r.talk?.on;
      if (l && guest.ui.line && guest.ui.line.en !== l[2]) bad(m.id, 'words:', guest.ui.line.en, '|', l[2]);
      if (l && !guest.ui.line && !guest.down) bad(m.id, 'the friend does not hear:', l[2]);
      if (l) said++;
      if (guest.ui.ask && guest.step_.theirs) guest.choose(0);
      if (r.ui.clock && guest.ui.clock && Math.abs(r.ui.clock.left - guest.ui.clock.left) > 8)
        bad(m.id, 'clocks', r.ui.clock.left, guest.ui.clock.left);
    },
  });
  most = Math.max(most, n);
  if (run.over !== 'done') bad(m.id, 'was not played to its end');
  guest.hear(word(run, MISSIONS));
  if (guest.over !== 'done' || !guest.ui.card) bad(m.id, 'no card for the friend');
  else if (Math.abs(guest.time - run.time) > 1) bad(m.id, 'the time on the card', guest.time, run.time);
  if (touched.length) bad(m.id, 'on the friend’s page', [...new Set(touched)].join(', '));
}
const a = read((3 + 1 + 512 * (5 + 64 * 7 + 2048 * 11 + 524288 * 15)) >>> 0);
if (a.no !== 3 || a.i !== 5 || a.n !== 7 || a.left !== 50 || a.harm !== 1) bad('packing', JSON.stringify(a));
for (const w of [...new Set(wrong)].slice(0, 30)) console.log(w);
console.log(wrong.length ? `${wrong.length} wrong` : `a story for two: all well; ${words} words for ${MISSIONS.length} stories, at most ${most} in one, ${asked} questions answered from the back seat`); // prettier-ignore
process.exit(wrong.length ? 1 : 0);
