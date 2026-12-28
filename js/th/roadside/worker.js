// Out of the way of the picture: builds the models of the roadside and works out what stands where.
import { levels } from './form.js';
import { KINDS } from './catalog.js';
import { MODELS } from './models/index.js';
import * as tracks from '../transit/clear.js';
// Somebody waits for the answer to a question, so that goes first; the models it will need are built in between and after, one at a time: thirty of
// them in a row took five seconds, and the street below whoever wanted to walk stayed bare for as long
const wanted = [];
let asked = 0,
  building = false;
const build = () => {
  building = false;
  if (asked || !wanted.length) return;
  // (one that fails holds up none of those behind it)
  try {
    model(wanted.shift());
  } finally {
    soon();
  }
};
// (by way of the clock, so that a question that has come meanwhile is heard first)
const soon = () => {
  if (building || asked || !wanted.length) return;
  building = true;
  setTimeout(build);
};
self.onmessage = async ({ data }) => {
  if (data.model !== undefined) {
    const at = wanted.indexOf(data.model);
    // every message has its answer, or js/turns.js waits for it: a second question for the same model has none of its own
    if (at >= 0 || data.again) self.postMessage({ id: 0 });
    if (at >= 0) wanted.splice(at, 1);
    else if (data.again) return; // built already, it is on its way
    data.first ? wanted.unshift(data.model) : wanted.push(data.model);
    return soon();
  }
  asked++;
  try {
    await reply(data);
  } catch (e) {
    self.postMessage({ id: data.id ?? 0, err: String(e.stack || e) });
  } finally {
    asked--;
    soon();
  }
};
function model(i) {
  const { name } = KINDS[i],
    made = levels(MODELS[name], { ground: true }),
    seen = [];
  // a level that is the one before it again is sent once
  const out = made.levels.map((l) => {
    const i = seen.indexOf(l);
    if (i >= 0) return { same: i, n: l.n };
    seen.push(l);
    return { same: seen.length - 1, n: l.n, data: l.data };
  });
  self.postMessage({ model: i, levels: out, lo: made.lo, hi: made.hi }, [...new Set(seen.map((l) => l.data.buffer))]);
}
async function reply(data) {
  if (data.wake) {
    await Promise.all([import('./rules.js'), inTown()]).catch(() => 0); // asked for again when it is needed
    return self.postMessage({ id: 0 });
  }
  const { answer } = await import('./rules.js'),
    theirs = await (data.cell.old ? inTown() : inCountry()),
    [E, N] = data.cell.mid;
  if (!data.cell.old) await (await import('./terrain.js')).survey(data.cell).catch((e) => console.warn('land', e));
  // nothing stands on a railway either (js/th/transit)
  await tracks.need(E - 660, N - 660, E + 660, N + 660).catch((e) => console.warn('tracks', e));
  const { reply: found, move } = answer(data, (x, y) => theirs(x, y) || !tracks.free(x, y, 'wall'));
  self.postMessage({ ...found, id: data.id }, move);
}
// where somebody else has furnished the ground, by country metres: the plots of places made by hand
const inCountry = async () => {
  const { kept } = await import('../pads.js');
  return (E, N) => !kept(E, N, 'house');
};
const inTown = async () => {
  const G = await import('../../extras/ground.js');
  await G.surveyed;
  // the district that is modelled house by house brings its own streets, up to the far pavement
  const hero = (x, y) => G.inHero(x, y) || G.inHero(x + 9, y) || G.inHero(x - 9, y) || G.inHero(x, y + 9) || G.inHero(x, y - 9);
  return (E, N) => hero(E, N) || G.cleared(E, N) || G.paved(E, N);
};
