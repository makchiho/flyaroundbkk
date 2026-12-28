// Is what the smith makes the same in two checkouts? For work on speed: nothing may look different, so nothing may be different.
//   node tools/dev/kit/same.mjs --was=OTHER/ [PLACE...]      OTHER: a worktree of the state before (git worktree add --detach OTHER HEAD)
// Every part and every copy at every level, corner for corner, as on a phone, with what one bumps into; names each difference, and both times at the end.
// Of places of karst only the near level: their rocks come from files.
import fs from 'node:fs';
import path from 'node:path';
const here = path.resolve(import.meta.dirname, '../../..') + '/',
  was = path.resolve(process.argv.find((a) => a.startsWith('--was='))?.slice(6) ?? '../base') + '/',
  asked = process.argv.slice(2).filter((a) => !a.startsWith('--')),
  all = fs.readdirSync(here + 'js/th').filter((d) => d !== 'kit' && fs.existsSync(`${here}js/th/${d}/place.js`));
const KARST = /morakot|phi-phi|maya|railay|cheow|ko-tapu|ang-thong/;
// how much a number may be off: places by a fifth of a millimetre, the rest by one step of rounding
const MAY = { position: 2e-4, aW: 2e-3, aN: 2, aC: 0, aX: 1.1, aE: 3, aG: 0 };
const off = (a, b, by) => {
  if (a.length !== b.length) return `length ${a.length} ${b.length}`;
  let most = 0;
  for (let i = 0; i < a.length; i++) most = Math.max(most, Math.abs(a[i] - b[i]));
  return most > by ? 'off by ' + most : '';
};
let models = 0,
  bad = 0;
const ms = [0, 0];
for (const name of asked.length ? asked : all) {
  try {
    const S = [];
    for (const root of [was, here]) {
      const { Smith } = await import(root + 'js/th/kit/smith.js'),
        m = await import(`${root}js/th/${name}/index.js`),
        s = new Smith(m.place, { flat: true, small: true });
      await s.open(m.build);
      S.push(s);
    }
    const compare = async (what, make) => {
      const o = [];
      for (const [i, s] of S.entries()) {
        const t = performance.now();
        o.push(await make(s));
        ms[i] += performance.now() - t;
      }
      const [a, b] = o,
        say = (k, q) => q && (bad++, console.log(name, what, k, q));
      models++;
      for (const k in MAY) if (a[k]) say(k, off(a[k][0], b[k][0], MAY[k]));
      say('index', off(a.index ?? [], b.index ?? [], 0));
      for (const k of ['walls', 'floors', 'kinds', 'lids']) say(k, off(a.hits?.[k] ?? [], b.hits?.[k] ?? [], 2e-3));
    };
    const { parts, sets } = S[0].P;
    await compare('far', (s) => s.far());
    for (const [k, p] of parts.entries())
      for (const l of p.close && !KARST.test(name) ? [1, 2] : [1]) await compare(`${p.name}, level ${l}`, (s) => s.part(k, l));
    for (const [k, p] of sets.entries())
      for (const l of p.close ? [0, 1, 2] : [0, 1]) await compare(`copies ${p.name}, level ${l}`, (s) => s.copy(k, l));
  } catch (e) {
    bad++;
    console.log(name, 'FAULT', e.message);
  }
}
console.log(models, 'models,', bad, 'differences; ms', ms.map(Math.round).join(' -> '));
