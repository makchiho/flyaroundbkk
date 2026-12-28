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
let turn = 0; // how many times it was taken down
const open = new Map(); // the pieces that do not stand yet: name -> plan points on each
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
  // Every piece of the viaduct and every station is a place of its own the first time: they go up nearest first, and what lies beside or behind the eye
  // waits until the first picture is there (js/main.js). None is left out for being far away, for the line is seen along the whole of Rama I: that is
  // what the ~ says (js/hooks.js). Where a phone comes back to Bangkok the line is one place, and stands from end to end before the map goes: pieces
  // that came later were seen coming, and held up the first steps
  const build = () => {
    const pieces = [...viaduct.build({ walkway: street }), ...station.build(street)],
      put = (place, list) => {
        const at = list.flatMap((q) => q.at);
        places.set(place, Object.assign(at, { wide: WIDE }));
        open.set(place, at);
        from(place, () => {
          for (const q of list) q.jobs.forEach((f) => timed(f));
          timed(() => {
            open.delete(place);
            stats.people = folk.count();
          });
        });
      };
    if (turn) put('rail', pieces);
    else for (const q of pieces) put(`rail ${q.name}~`, [q]);
  };
  build();
  // Phones have no room for it while one is elsewhere in the country (see js/hero/index.js)
  if (!small()) return;
  let gone = false;
  hooks.shift.push(() => {
    if (home()) {
      if (gone) build();
      gone = false;
    } else if (!gone) {
      gone = true;
      turn++;
      for (const name of [...places.keys()]) if (/^rail( |$)/.test(name)) places.delete(name);
      open.clear();
      viaduct.fall();
      station.fall();
      folk.fall();
    }
  });
}
const WIDE = 30; // metres that a piece reaches beyond its points
making.push((x, z, reach) =>
  turn ? [...open.values()].filter((at) => at.some(([e, n]) => Math.hypot(e - x, n + z) < reach + WIDE)).length : 0,
);
export function update(dt, eye) {
  const s = small();
  slide(dt, eye);
  viaduct.update(eye, s ? 200 : 420);
  station.update(eye, s ? 160 : 420);
  train.update(eye);
  folk.update(dt, eye, s ? 90 : 240, s ? 0.5 : 1);
}
