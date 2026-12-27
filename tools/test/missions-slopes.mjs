// A drive whose words say up or down has to go up or down: node tools/test/missions-slopes.mjs [--all]
// Reads the goal of every way on wheels and the measured heights of the ground where it begins and ends. --all shows the level ones too.
import './city.mjs';
import * as H from '../../js/land/height.js';
import { MISSIONS } from '../../js/play/missions/book.js';
import { flatten } from '../../js/play/missions/steps.js';
import P from '../../js/play/missions/places.js';
import { lacks } from '../dev/missions/lacking.mjs';
const ENOUGH = 25, // metres that one feels as a hill
  SHORE = 2, // down to the water: any fall at all (a town on a lake lies hardly higher than its shore)
  wrong = [],
  rows = [],
  coarse = [];
const high = async (name) => {
  const [E, N] = P[name];
  await H.need(E - 100, N - 100, E + 100, N + 100);
  return H.at(E, N);
};
for (const m of MISSIONS) {
  let at = m.at;
  for (const s of flatten(m.steps).steps) {
    const to = s.path?.at(-1) ?? s.to ?? s.spec?.at ?? s.at,
      by = [s.by].flat()[0],
      words = (s.goal?.[1] ?? '').replace(/hold it down|slow(ing)? down|pick-up/gi, ''),
      says = /\b(up|climb|over the mountain)\b/i.test(words) ? 1 : /\bdown\b/i.test(words) ? -1 : 0;
    if (s.do === 'go' && says && P[at] && P[to] && (lacks(at) || lacks(to)) && by !== 'foot')
      coarse.push(`${m.id}: no land here for ${at} > ${to} (tile ${lacks(at) ?? lacks(to)}), NOT JUDGED`);
    else if (s.do === 'go' && by && by !== 'foot' && P[at] && P[to] && at !== to && says) {
      const [a, b] = [await high(at), await high(to)],
        rise = b - a,
        shore = /lake|sea|side|water|river/i.test(words);
      rows.push(`${m.id}: ${at} ${Math.round(a)} m > ${to} ${Math.round(b)} m, "${s.goal[1]}"`);
      // over a mountain: the top is in between, the ends may be level
      if (!/over the/i.test(words) && rise * says < (shore ? SHORE : ENOUGH)) wrong.push(rows.at(-1));
    }
    if (typeof to === 'string' && P[to]) at = to;
  }
}
if (coarse.length) console.log(coarse.join('\n'));
if (process.argv.includes('--all')) console.log(rows.join('\n'));
console.log(
  wrong.length
    ? 'does not go where its words say:\n' + wrong.join('\n')
    : `missions-slopes: ${rows.length} drives up or down, all well`,
);
process.exit(wrong.length ? 1 : 0);
