// What the large map asks of the way (js/play/map.js) is there where the page gives it one (js/play/hud/panels.js): node tools/test/map-way.mjs
// "Show the way" did nothing for two days, for every place: the map called way.lead, and what it was given held only what is known of the way.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = (f) => readFile(new URL('../../js/play/' + f, import.meta.url), 'utf8');
const [map, panels, way] = await Promise.all(['map.js', 'hud/panels.js', 'hud/way.js'].map(read));
const asked = new Set([...map.matchAll(/\bway\.(\w+)/g)].map((m) => m[1]));
assert.ok(asked.has('lead') && asked.has('stop'), 'the map still asks for the way itself');
const state = way.match(/export const way = \{([\s\S]*?)\n\};/)[1],
  known = new Set([...state.matchAll(/^ {2}(\w+):/gm)].map((m) => m[1]));
const given =
  panels.match(/atlas\(\{([\s\S]*?)\n {6}\}\)/)[1].match(/way: Object\.assign\(Object\.create\(way\), \{([^}]*)\}/)?.[1] ?? '';
for (const m of given.matchAll(/(\w+)\s*(?=[:,]|\s*$)/g)) known.add(m[1]);
for (const k of asked) assert.ok(known.has(k), `the map asks for way.${k}, which nobody gives it`);
console.log('map-way ok:', [...asked].join(', '));
