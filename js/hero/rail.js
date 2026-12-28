// The Skytrain through the hero district: viaduct, stations and the people who wait for the trains of js/th/transit.
import { Q } from '../engine.js';
import { from, hooks, later, making, places } from '../hooks.js';
import { home } from '../land/frame.js';
import { uniforms, slide } from '../rail/shape.js';
import { draw } from '../rail/sheet.js';
import * as viaduct from '../rail/viaduct.js';
import * as station from '../rail/station.js';
import * as train from '../rail/train.js';
import * as line from '../rail/line.js';
import * as folk from '../rail/folk.js';
import { mods } from '../mods.js';
import { heroData } from './list.js';

const small = () => Q.slim;
export const stats = {
  ms: 0,
  longest: 0,
  people: 0,
  viaduct: viaduct.tris,
  stations: station.tris,
  folk: folk.stats,
};
export const trains = train.list;
export { line };
let turn = 0, // how many times it was taken down
  stands = false;
export async function init(ctx) {
  const street = !!mods.streets?.ground, // the detailed streets bring their own walkway, and stairs at two of the stations
    timed = (f, n = turn) =>
      later(() => {
        if (n !== turn) return; // it has been taken down meanwhile
        const t = performance.now();
        f();
        const d = performance.now() - t;
        stats.ms += d;
        stats.longest = Math.max(stats.longest, d);
      });
  // the stations in the list of buildings are modelled here: the automatic ones stay away
  const blocks = await heroData();
  for (const k in blocks) for (let i = blocks[k].length; i--;) if (/BTS/.test(blocks[k][i].name || '')) blocks[k].splice(i, 1);
  // before the streets bake their light map
  const light = mods.streets?.ground?.addPool;
  if (light) Object.assign(uniforms, mods.streets.ground.lampUniforms);
  if (light) for (const q of [...viaduct.glow(), ...station.glow()]) light(...q);
  // the sheet waits for its typeface; nothing else has to
  const sheet = draw().then((t) => (uniforms.tSheet.value = t));
  if (ctx.still) await sheet;
  const build = () => {
    [...viaduct.build({ walkway: street }), ...station.build(street)].forEach((f) => timed(f));
    timed(() => viaduct.finish().forEach((f) => timed(f)));
    timed(() => {
      folk.build();
      stats.people = folk.count();
      later(() => (stands = true)); // after the last of the viaduct
    });
  };
  build();
  // Phones have no room for it while one is elsewhere in the country (see js/hero/index.js). The first time it is built with the streets, from
  // then on as a place of its own, nearest first with the blocks
  if (!small()) return;
  places.set('siam railway', viaduct.stops.map((S) => [S.x, S.y])); // prettier-ignore
  let gone = false;
  hooks.shift.push(() => {
    if (home()) {
      if (gone) from('siam railway', build);
      gone = false;
    } else if (!gone) {
      gone = true;
      stands = false;
      turn++;
      viaduct.fall();
      station.fall();
      folk.fall();
    }
  });
}
making.push((x, z, reach) => +(turn > 0 && !stands && viaduct.stops.some((S) => Math.hypot(S.x - x, S.y + z) < reach + 100)));
export function update(dt, eye) {
  const s = small();
  slide(dt, eye);
  viaduct.update(eye, s ? 200 : 420);
  station.update(eye, s ? 160 : 420);
  train.update(eye);
  folk.update(dt, eye, s ? 90 : 240, s ? 0.5 : 1);
}
