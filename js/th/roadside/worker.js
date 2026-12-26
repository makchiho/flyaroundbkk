// Out of the way of the picture: builds the models of the roadside and works out what stands where.
import { levels } from './form.js';
import { KINDS } from './catalog.js';
import { MODELS } from './models/index.js';
self.onmessage = async ({ data }) => {
  if (data.model !== undefined) {
    const { name } = KINDS[data.model],
      made = levels(MODELS[name], { ground: true }),
      seen = [];
    // a level that is the one before it again is sent once
    const out = made.levels.map((l) => {
      const i = seen.indexOf(l);
      if (i >= 0) return { same: i, n: l.n };
      seen.push(l);
      return { same: seen.length - 1, n: l.n, data: l.data };
    });
    self.postMessage({ model: data.model, levels: out, lo: made.lo, hi: made.hi }, [...new Set(seen.map((l) => l.data.buffer))]);
    return;
  }
  const [{ answer }, { kept }] = await Promise.all([import('./rules.js'), import('../pads.js')]);
  const { reply, move } = answer(data, data.cell.old ? null : kept);
  self.postMessage({ ...reply, id: data.id }, move);
};
