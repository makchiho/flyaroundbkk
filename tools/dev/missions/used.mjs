// all places named in the story
const D = new URL('../../../js/play/missions/', import.meta.url).pathname;
import { readdirSync, existsSync } from 'node:fs';
import { flatten } from '../../../js/play/missions/steps.js';
import { CAST } from '../../../js/play/missions/cast.js';
const used = {};
const add = (n, w) => {
  if (n && typeof n === 'string') (used[n] ??= new Set()).add(w);
};
for (const d of ['story', 'side'])
  for (const f of readdirSync(D + d)) {
    if (!f.endsWith('.js')) continue;
    const list = (await import(D + d + '/' + f)).default;
    for (const m of list) {
      const { steps } = flatten(m.steps);
      add(m.at, m.id);
      for (const s of steps) {
        const w = m.id + ':' + s.do + (s.by ? '/' + [].concat(s.by).join('+') : '') + (s.kind ? '/' + s.kind : '');
        for (const k of ['to', 'at', 'from', 'of']) if (typeof s[k] === 'string' && s.do !== 'jump') add(s[k], w);
        for (const n of s.path ?? []) add(n, w);
        for (const n of [].concat(s.past ?? [])) add(n, w);
        for (const n of s.among ?? []) add(n, w);
        for (const g of s.gates ?? []) add(g[0], w);
        if (s.do === 'scene') add(s.spec.at, w);
        if (s.do === 'put') for (const k in s.who) add(s.who[k], w);
        if (s.do === 'scene' || s.do === 'meet') {
          const sh = (s.spec ?? s.scene)?.shots ?? {};
          for (const k in sh) for (const n of sh[k].slice(1)) if (typeof n === 'string' && n.includes('-')) add(n, w + '#shot');
        }
      }
    }
  }
for (const k in CAST) for (const d of CAST[k].days ?? []) add(d[2], 'cast:' + k);
const names = Object.keys(used);
console.log(names.length);
for (const n of names) console.log(n, '|', [...used[n]].slice(0, 3).join(' , '));
