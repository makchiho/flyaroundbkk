// node tools/test/meets.mjs : where a road goes on in the next square of 5 km there is no step in it (js/meets.js). Says `meets ok`
// Four pairs of tiles that had one of up to 6 m: a street in the hills, a motorway bridge, a pier's street, a road by the coast
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, rmSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const D = mkdtempSync(join(tmpdir(), 'meets-')),
  out = join(D, 'roads.json'),
  r = spawnSync(process.execPath, [new URL('../dev/ground/roads.mjs', import.meta.url).pathname, out, '0/1', '-42_125', '-41_125', '6_15', '7_15', '14_-15', '14_-16', '25_-15', '25_-16', '-24_116', '-24_115', '0_2', '-1_2'], { encoding: 'utf8', cwd: new URL('../../', import.meta.url).pathname }); // prettier-ignore
assert.equal(r.status, 0, r.stderr);
const { found, tiles, km } = JSON.parse(readFileSync(out, 'utf8'));
rmSync(D, { recursive: true });
assert(tiles === 12 && km > 100, `${tiles} tiles, ${km} km: the map is not there`);
assert.equal(found.step.length, 0, 'steps where roads meet: ' + found.step.slice(0, 5).join(' | '));
// and none that has only become a wall in a road: from the end of a bridge down to the street next door there were 2 m in 2 m
const walls = found.steep.filter(([, , up, on]) => up > 1 && up > 0.8 * on);
assert.equal(walls.length, 0, 'walls in the road: ' + walls.slice(0, 5).join(' | '));
console.log(`meets ok: ${km.toFixed(0)} km in ${tiles} tiles`);
