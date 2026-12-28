// js/govern.js on machines of different strength: does it find an even pace, and keep it when the phone grows hot? No page needed, a second or two.
//   node tools/test/govern.mjs
// The model: a frame costs cpu ms, and card ms at sharpness 1, half of which goes by the dots drawn and half by the dots shown (measured: a third
// to a half of a phone's looks into textures are spent at the size that is shown). The display shows a frame only on a beat of its own.
import { Governor } from '../../js/govern.js';
const S = [2, 1.75, 1.5, 1.25, 1, 0.9, 0.8, 0.66], // the phone's rungs in js/main.js
  O = [3, 2.75, 2.5, 2.25, 2, 1.8, 1.6, 1.4],
  F = [1, 1, 1, 1, 1, 0.8, 0.65, 0.5];
let bad = 0;
//    name, cpu, card, slowest pace allowed, share of frames that may miss it, softest mean rung
// (weak: one beat of a 120 Hz display late, 42 ms, now and then: not seen at that pace)
// (from the middling one down an even thirty is what is wanted, at the sharpness that allows: people mind a foggy city more than thirty pictures a second)
for (const [name, cpu, card, pace, share, soft] of [
  ['strong', 3, 3, 17, 0.02, 0.5],
  ['good', 5, 9, 17, 0.08, 5],
  ['middling', 6, 13, 34, 0.05, 5],
  ['weak', 8, 17, 34, 0.13, 4.5],
  ['very weak', 12, 25, 34, 0.1, 6.5],
])
  for (const rate of [60, 120]) {
    let seed = 1,
      at = 0,
      n = 0,
      late = 0,
      sum = 0,
      moves = 0;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
      g = new Governor({ rungs: S.length, start: 4, eager: true, hold: S.length - 2, apply: () => moves++ });
    while (at < 180000) {
      const l = g.level,
        cost = cpu * (0.7 + 0.3 * F[l]) + card * (0.5 * S[l] ** 2 * (0.85 + 0.15 * F[l]) + (0.5 * O[l] ** 2) / 4),
        ms = cost * (at > 90000 ? 1.25 : 1) * (1 + 0.12 * (r() - 0.5) + (r() < 0.02 ? 0.5 : 0)),
        shown = (Math.max(1, Math.ceil((ms * rate) / 1000 - 0.02)) * 1000) / rate;
      at += shown;
      n++;
      sum += l;
      late += shown > pace;
      g.frame(shown);
    }
    const ok = late / n <= share && sum / n <= soft && moves <= 24;
    bad += !ok;
    console.log(
      `${ok ? 'ok ' : 'BAD'} ${name} at ${rate} Hz: ${((100 * late) / n).toFixed(1)} % over ${pace} ms, mean rung ${(sum / n).toFixed(1)}, ${moves} changes in three minutes`,
    );
  }
// a rung the visitor has picked is kept, however slow it is, also after the page has gone lower for a moment; left to itself again, it moves again
{
  const g = new Governor({ rungs: S.length, start: 4, eager: true, hold: S.length - 2, apply: () => {} }),
    run = (ms, n) => {
      while (n--) g.frame(ms * (1 + 0.1 * Math.random()));
      return g.level;
    };
  g.fix(0);
  const slow = run(70, 600);
  g.go(4);
  const back = run(20, 200);
  g.fix(null);
  const down = run(45, 600);
  g.fix(6);
  const quick = run(8, 2000);
  g.fix(null);
  const up = run(8, 2000),
    ok = slow === 0 && back === 0 && down > 1 && quick === 6 && up === 0;
  bad += !ok;
  console.log(
    `${ok ? 'ok ' : 'BAD'} picked: ${slow} ${back}, left to itself ${down}; picked low: ${quick}, left to itself ${up}`,
  );
}
// while a scene is on nothing changes but at a cut, and then only downwards; what it wanted meanwhile comes when the scene is over
{
  const moved = [],
    g = new Governor({ rungs: S.length, start: 3, apply: (l) => moved.push(l) }),
    run = (ms, n, cut) => {
      while (n--) (g.still(true, cut && !n), g.frame(ms * (1 + 0.1 * Math.random())));
      return moved.length;
    };
  const talk = run(45, 200),
    cut = run(45, 100, true),
    at = g.level,
    calm = run(8, 3000, true),
    same = g.level;
  g.still(false);
  for (let i = 0; i < 2500; i++) g.frame(8);
  const ok = talk === 0 && cut === 1 && at > 3 && same === at && calm === 1 && g.level < at;
  bad += !ok;
  console.log(
    `${ok ? 'ok ' : 'BAD'} in a scene: ${talk} changes, ${cut} with a cut, to ${at}; quick again ${calm}, after it ${g.level}`,
  );
}
console.log(bad ? 'govern: ' + bad + ' BAD' : 'govern ok');
process.exit(bad ? 1 : 0);
