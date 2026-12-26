// How often an instrument that leads lies a half step above a note of the harmony, by time, over eight songs of each station.
//   node tools/dev/sound/clash.mjs [station ...]
import { makers } from '../../../js/play/radio/station.js';
const LEAD = /^(thum|woman|man|sax|synth|lead|brass|accordion|saw|violin|phin|melodica|khim|ranat|khlui|guitar|pi|bell|choir)$/,
  HARM = /^(epiano|strings|pad|cut|organ|accordion|guitar|khaen|brass|bass|slap)$/;
const all = process.argv.slice(2);
for (const id of all.length ? all : Object.keys(makers).filter((k) => k !== 'news')) {
  const by = {};
  for (let k = 1; k <= 8; k++) {
    const s = makers[id].compose(k * 31, k),
      N = s.events.flatMap((e) =>
        e.notes
          ? e.notes.map((n) => ({ inst: e.inst, t: e.t + n.t, d: n.d, m: n.m }))
          : [{ ...e }, ...(e.also || []).map((a) => ({ ...e, m: e.m + a }))],
      );
    const H = N.filter((e) => HARM.test(e.inst)).sort((a, b) => a.t - b.t);
    for (const e of N) {
      if (!LEAD.test(e.inst) || e.d < 0.3) continue;
      const b = (by[e.inst] ??= [0, 0]);
      let c = 0;
      for (const h of H) {
        if (h.t > e.t + e.d) break;
        if (h === e || h.inst === e.inst || h.t + h.d < e.t) continue;
        const o = Math.min(e.t + e.d, h.t + h.d) - Math.max(e.t, h.t);
        if (o < 0.25) continue;
        const i = (((Math.round(e.m) - Math.round(h.m)) % 12) + 12) % 12;
        if (i === 1) c = Math.max(c, o);
      }
      b[0] += e.d;
      b[1] += c;
    }
  }
  console.log(
    id.padEnd(9),
    Object.entries(by)
      .map(([k, [a, b]]) => `${k} ${((100 * b) / a).toFixed(0)}%`)
      .join('  '),
  );
}
