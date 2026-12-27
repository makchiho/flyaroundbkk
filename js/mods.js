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
import * as sound from './mod/sound.js';
import * as places from './th/index.js';
import * as hud from './play/hud/index.js';
import * as play from './play/index.js';
import * as online from './play/online/index.js';
import { life as transit } from './th/transit/index.js';
import * as missions from './play/missions/index.js';
import * as yipeng from './th/lanna/yipeng.js';
import * as animals from './th/animals/index.js';
import { extras } from './extras/page.js';
// in the order they are set up; rail, hero and sites are hand-made and belong to one city (js/extras/page.js)
export const mods = { weather, rooftops, signs, houses, rail: {}, streets, people, air, lens, bird, sound, hero: {}, places, sites: {}, play, online, hud, missions, animals };
mods.yipeng = yipeng; // sky lanterns over Chiang Mai
mods.transit = transit; // after play, which may be sitting in one of its trains
/** Fetches the hand-made parts of this city. -> the landmarks among them that are always there */
export const handmade = () =>
  extras().then((m) => {
    Object.assign(mods, m.mods);
    return m.landmarks;
  });
// The game is set up once the city is on show: the first picture does without it
const GAME = new Set(['play', 'online', 'hud', 'missions', 'transit', 'animals', 'yipeng']);
const up = new Set();
/** game: undefined: everything, false: all but the game, true: the game, a part a frame */
export async function initMods(ctx, game) {
  for (const k in mods) {
    if (game !== undefined && GAME.has(k) !== game) continue;
    if (game) await new Promise((r) => setTimeout(r, 30));
    try {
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
