// Whoever arrives at a place finds it standing: only so many places stand at a time (MOST in js/th/index.js, fewer and with a shorter reach on
// phones), those deepest within their reach. Markets count as if they stood all week. Run: node tools/test/crowded.mjs
import { list } from '../../js/th/list.js';
import { site } from '../../js/th/site.js';
const faults = [];
for (const p of list)
  for (const a of [p.arrive, ...(p.views ?? [])].filter(Boolean)) {
    const [E, N] = site(p).toCountry(a.x, a.z);
    for (const [on, most, less] of [
      ['a computer', 7, 1],
      ['a phone', 3, 0.6],
    ]) {
      const near = list
        .map((q) => {
          const s = site(q);
          return [Math.hypot(s.E - E, s.N - N) - q.reach * less, q.id];
        })
        .filter(([d]) => d < 150)
        .sort((x, y) => x[0] - y[0]);
      const k = near.findIndex(([, id]) => id === p.id);
      if (k < 0 || k >= most) faults.push(`${p.id} does not stand for its own visitors on ${on}: ${near.slice(0, most).map(([, id]) => id).join(', ')} come first`); // prettier-ignore
    }
  }
faults.forEach((f) => console.log(f));
console.log(faults.length ? `${faults.length} faults` : 'crowded ok');
process.exit(faults.length ? 1 : 0);
