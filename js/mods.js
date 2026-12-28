// The parts that sit on top of the bare city. Each file in mod/ may export init(ctx) and update(dt, eye).
import { updateProps } from './props.js';
import { guard } from './hooks.js';
import { home } from './land/frame.js';
import * as weather from './mod/weather.js';
import * as rooftops from './mod/rooftops.js';
import * as signs from './mod/signs.js';
import * as houses from './th/houses/near.js';
import * as streets from './mod/streets.js';
import * as people from './mod/people.js';
import * as air from './mod/air.js';
import * as lens from './mod/lens.js';
import * as bird from './mod/bird.js';
import * as places from './th/index.js';
import * as play from './play/index.js';
import './th/animals/woods.js'; // keeps what the cells tell about trees, from the first cell on
import './sound/around.js'; // and about roads and houses, for the sound
import { extras } from './extras/page.js';
// in the order they are set up; rail, hero and sites are hand-made and belong to one city (js/extras/page.js)
export const mods = {
  weather,
  rooftops,
  signs,
  houses,
  rail: {},
  streets,
  people,
  air,
  lens,
  bird,
  hero: {},
  places,
  sites: {},
  play,
};
// Parts of the game that come over the line only once the city is on show, a third of all code. None of them may listen to the cells while its
// file loads: those that have arrived are not announced again. transit after play, which may be sitting in one of its trains.
const LATER = {
  // at its place at once, before its turn: an iPhone lets a page sound only if all of it is there when the button is touched
  sound: () => import('./mod/sound.js').then((m) => (mods.sound = m)),
  // what takes up the tap on Walk, Drive or Fly: before everything a visitor does not wait for
  hud: () => import('./play/hud/index.js'),
  online: () => import('./play/online/index.js'),
  missions: () => import('./play/missions/index.js'),
  animals: () => import('./th/animals/index.js'),
  yipeng: () => import('./th/lanna/yipeng.js'), // sky lanterns over Chiang Mai
  transit: () => import('./th/transit/index.js').then((m) => m.life),
};
for (const k in LATER) mods[k] = {};
/** Fetches the hand-made parts of this city. -> the landmarks among them that are always there */
export const handmade = () =>
  extras().then((m) => {
    Object.assign(mods, m.mods);
    return m.landmarks;
  });
// The game is set up once the city is on show: the first picture does without it
const GAME = new Set(['play', ...Object.keys(LATER)]);
const up = new Set();
/** game: undefined: everything, false: all but the game, true: the game, a part a frame */
export async function initMods(ctx, game) {
  const coming = {};
  if (game !== false)
    for (const k in LATER) {
      coming[k] = LATER[k]();
      coming[k].catch(() => {}); // told below, when its turn comes
    }
  for (const k in mods) {
    if (game !== undefined && GAME.has(k) !== game) continue;
    if (game) await new Promise((r) => setTimeout(r, 30));
    try {
      if (coming[k]) mods[k] = await coming[k];
      await mods[k].init?.(ctx);
    } catch (e) {
      console.error('mod', k, e.stack || e);
    }
    up.add(k);
    if (game && k === 'hud') mods.play.notice();
  }
}
const update1 = guard('mod', (k, dt, eye) => mods[k].update?.(dt, eye));
const OURS = new Set(['rail', 'hero', 'sites']); // what was made by hand for Bangkok rests while the scene is measured from another frame
export function updateMods(dt, eye) {
  for (const k in mods) if (up.has(k) && (home() || !OURS.has(k))) update1(k, dt, eye);
  updateProps(eye);
}
