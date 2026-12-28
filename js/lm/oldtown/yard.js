// The shapes of the old town. Runs in a worker (../yard-worker.js): no drawing code, no three.js.
import { Site, T } from './halls.js';
import { Mk } from './mk.js';
import { MODELS, make } from './models.js';
import { mount } from './mount.js';
import { loha } from './loha.js';
import { suthat } from './suthat.js';
import { demo } from './demo.js';
import { quarters } from './quarters.js';
import { piers, plain } from './avenue.js';
/** near: the fine parts of each place; far, lod: one mesh for all of them, see stage.js; copies: the many of one kind; onHill, flat: trees */
export function town() {
  const far = new Mk(),
    lod = new Mk(),
    rows = {},
    copies = {},
    onHill = [],
    flat = [],
    near = [mount, loha, suthat, demo, quarters].map((f) => {
      const S = new Site(far, lod, rows);
      for (const _ of f(S, f === mount ? onHill : flat));
      if (f === demo) (plain(S, T), piers(S, T));
      return S.near.raw();
    });
  for (const kind in rows) {
    const [draw, { shade, low }] = MODELS[kind];
    copies[kind] = {
      rows: Float32Array.from(rows[kind]),
      solid: shade ? make(low || draw) : null,
      models: low ? [make(draw), make(low)] : [make(draw)],
    };
  }
  return { near, far: far.raw(), lod: lod.raw(), copies, onHill, flat };
}
