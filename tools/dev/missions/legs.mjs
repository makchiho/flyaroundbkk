// every way somebody goes in the story: from, to, by what, and whether the line itself is needed
const D = new URL('../../../js/play/missions/', import.meta.url).pathname;
import { readdirSync, writeFileSync } from 'node:fs';
const { flatten } = await import(D + 'steps.js');
const { RIDES } = await import(D + 'rides.js');
const out = {};
const med = (by) => {
  const b = [].concat(by ?? 'foot')[0];
  const R = RIDES[b];
  return b === 'foot' || b === 'monkey' || b === 'elephant'
    ? 'foot'
    : !R
      ? 'foot'
      : R.air || b === 'flytuk&air'
        ? 'air'
        : R.water
          ? 'water'
          : ['bicycle', 'samlor', 'motorbike', 'scooter'].includes(b)
            ? b === 'scooter' || b === 'samlor'
              ? 'road'
              : 'path'
            : 'road';
};
const add = (a, b, m, line, who) => {
  if (!a || !b || a === b) return;
  const k = a + '>' + b + '|' + m;
  out[k] ??= { from: a, to: b, m, line: false, who: [] };
  out[k].line ||= line;
  out[k].who.push(who);
};
for (const d of ['story', 'side'])
  for (const f of readdirSync(D + d)) {
    if (!f.endsWith('.js')) continue;
    for (const m of (await import(D + d + '/' + f)).default) {
      let at = m.at,
        by = 'foot';
      for (const s of flatten(m.steps).steps) {
        const w = m.id + ':' + s.do;
        if (s.do === 'ride') {
          add(at, s.at, med(by) === 'water' ? 'foot' : 'foot', false, w);
          at = s.at;
          by = s.kind;
        } else if (s.do === 'off') by = 'foot';
        else if (s.do === 'go') {
          if (s.by === 'foot') by = 'foot';
          else if (s.by) by = [].concat(s.by)[0];
          add(at, s.to, med(by), false, w);
          at = s.to;
        } else if (s.do === 'sneak') {
          add(at, s.to, 'foot', false, w);
          at = s.to;
        } else if (s.do === 'fly') {
          at = s.to;
          by = 'flytuk';
        } else if (s.do === 'leap') {
          at = s.to;
          by = s.by ?? by;
        } else if (s.do === 'train') {
          at = s.to;
          by = 'foot';
        } else if (['race', 'chase', 'follow'].includes(s.do)) {
          const M = med(s.by ?? by),
            K = med(s.kind ?? by);
          add(at, s.path[0], M, false, w);
          for (let i = 1; i < s.path.length; i++)
            add(s.path[i - 1], s.path[i], M === 'air' || K === 'water' ? 'water' : M, true, w);
          at = s.path.at(-1);
        } else if (s.do === 'find') {
          let p = at;
          for (const n of s.among) {
            add(p, n, med(s.by ?? by), false, w);
            p = n;
          }
          at = s.is ?? s.among.at(-1);
        } else if (s.do === 'photo' && s.from) {
          add(at, s.from, med(by), false, w);
          at = s.from;
        } else if (s.do === 'meet' && s.at) {
          if (!s.sit) by = 'foot';
          add(at, s.at, 'foot', false, w);
          at = s.at;
        } else if (s.do === 'tune') {
          add(at, s.at, med(s.by ?? by), false, w);
          at = s.at;
        } else if (s.do === 'hold' && s.at) {
          add(at, s.at, 'foot', false, w);
          at = s.at;
        } else if (s.do === 'scene' && s.spec?.at && s.spec.you) at = s.spec.at;
      }
    }
  }
writeFileSync(new URL('legs-in.json', import.meta.url), JSON.stringify(Object.values(out)));
console.log(Object.keys(out).length);
