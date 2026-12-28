// node --import ./tools/dev/drive/hook-game.mjs tools/test/longroad.mjs: the ground gives way under a road also far from the cell the road belongs to.
// It belongs to that of its middle; 236 of 3,749 km lay outside, and there grass grew over the Chon Buri motorway. Says `longroad ok`
import assert from 'node:assert/strict';
import '../dev/drive/game.mjs';
globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
const { cells, GX, GY, S } = await import('../../js/engine.js'),
  { hooks } = await import('../../js/hooks.js'),
  { cutLand } = await import('../../js/cut.js'),
  { land } = await import('../../js/land/index.js'),
  H = 1.4, // the road; the land lies at 0 to 2 m, whatever this machine has of it
  cell = (cx, cy, cars = []) => {
    const c = { cx, cy, key: cx + '_' + cy, wild: true, plan: { cars, lanes: [] }, mid: { x: GX + (cx + 0.5) * S, z: -GY - (cy + 0.5) * S } };
    cells.set(c.key, c);
    for (const f of hooks.cell) if (/version\+\+|changed|enters/.test(String(f))) f(c, {});
    return c;
  },
  at = (c, x, y) => cutLand(c.mid.x + x, c.mid.z - y),
  // 3 km long, to the south, bent: from the cell in the north through two others
  road = () => ({ x: Float32Array.of(0, 0, 30), y: Float32Array.of(500, 0, -2500), g: Float32Array.of(H, H, H), h: null, w: 17.4, c: 0, f: 2 });
const X = 70,
  Y = 0;
const south = cell(X, Y - 1),
  before = at(south, 10, 0);
const north = cell(X, Y, [road()]);
assert(Math.abs(at(north, 0, -100) - H) < 0.02, 'in its own cell');
assert(Math.abs(at(south, 12, 0) - H) < 0.02, `in the next one, which was there first: ${at(south, 12, 0)} instead of ${H}`);
const further = cell(X, Y - 2);
assert(Math.abs(at(further, 25, 100) - H) < 0.02, 'in the one after that, which came later');
assert(Math.abs(at(south, 200, 0) - land.at(south.mid.x + 200, south.mid.z)) < 1e-6, 'and nothing changes beside it');
cells.delete(north.key);
for (const f of hooks.drop) if (/changed|version\+\+|enters/.test(String(f))) f(north);
assert(Math.abs(at(south, 10, 0) - before) < 1e-6, 'gone with its cell');
console.log('longroad ok');
process.exit(0);
