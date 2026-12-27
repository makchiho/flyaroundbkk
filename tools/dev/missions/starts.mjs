// Which way does the vehicle of a story look, and which way does the road go? node tools/dev/missions/starts.mjs [part of an id] [--all]
// A story that puts one behind the wheel with one's back to the way begins with "Turn back". Prints every start that is more than 75 degrees
// off, every way that turns back within 150 m of it, and every one whose line ends more than 25 m before the mark.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import '../../test/city.mjs';
import { MISSIONS } from '../../../js/play/missions/book.js';
import { flatten } from '../../../js/play/missions/steps.js';
import P from '../../../js/play/missions/places.js';
const root = path.resolve(import.meta.dirname, '../../..'),
  all = process.argv.includes('--all'),
  part = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? '',
  RAD = Math.PI / 180,
  known = new Map();
let n = 0,
  bad = 0;
for (const m of MISSIONS) {
  if (!m.id.includes(part)) continue;
  const S = flatten(m.steps).steps;
  for (let i = 0; i + 1 < S.length; i++) {
    if (S[i].do !== 'ride' || !P[S[i].at] || P[S[i].at][2] === 'water') continue;
    const s = S.slice(i + 1).find((q) => !['say', 'cond'].includes(q.do)),
      to = s?.path?.at(-1) ?? s?.to;
    if (!s || !['go', 'race', 'chase', 'follow'].includes(s.do) || s.lane || !P[to] || P[to][2] === 'water' || to === S[i].at)
      continue;
    if (/boat|longtail|elephant|horse|raft|ski|kayak|wing|plane/.test(S[i].kind)) continue;
    const key = S[i].at + '>' + to;
    if (known.has(key)) continue;
    known.set(key, 1);
    let out = '';
    try {
      out = execFileSync('node', [path.join(root, 'tools/dev/missions/drive.mjs'), S[i].at, to], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1e8 }); // prettier-ignore
    } catch {}
    const L = out
      .match(/\[(.*)\]/)?.[1]
      .split(',')
      .map(Number);
    n++;
    if (!L) {
      bad++;
      console.log(`${m.id}: ${key} no way found`);
      continue;
    }
    // where the road goes 9 m on
    let k = 2;
    while (k + 3 < L.length && Math.hypot(L[k] - L[0], L[k + 1] - L[1]) < 9) k += 2;
    const [E, N, , yaw = 0] = P[S[i].at],
      road = Math.atan2(L[k] - E, L[k + 1] - N) / RAD,
      off = Math.abs(((((road - yaw) % 360) + 540) % 360) - 180),
      early = [...out.split('\n')[0].matchAll(/(uturn|u-turn|back|turn)@(\d+)/g)].find((q) => +q[2] < 150),
      short = Math.hypot(L.at(-2) - P[to][0], L.at(-1) - P[to][1]), // the line on the road stops, and the mark is further on
      wrong = off > 75 || early || short > 25;
    if (wrong) bad++;
    if (wrong || all) console.log(`${m.id}: ${S[i].kind} ${key} looks ${Math.round(yaw)}, the road goes ${Math.round((road + 360) % 360)}: ${Math.round(off)} off ${early ? early[0] : ''}${short > 25 ? `ends ${Math.round(short)} m before the mark` : ''} ${out.split('\n')[0].slice(3, 60)}`); // prettier-ignore
  }
}
console.log(`${n} starts looked at, ${bad} look the wrong way`);
process.exitCode = bad ? 1 : 0;
