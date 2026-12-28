// What a step of the traffic costs, in milliseconds, without a browser; and whether a change has altered what anybody does:
//   [CO=checkout] node --import ./tools/dev/drive/hook-game.mjs tools/dev/drive/ms-sim.mjs [seconds 40] [seed 7] [wheel] [car]
// Siam at six in the evening as somebody on foot has it (430 m round about), thirty steps a second, chance taken from a seed. `sum` is made of
// where everybody stands at the end: the same number before and after a change means the same drive, to the last bit. wheel: the eye moves
// on along Rama I at 50 km/h, as from a car. car: a player's car stands on the street that is nearest, and its driver waits in the jam. Runs three times; the machine must be idle.
const now = performance.now.bind(performance);
let ms = 1.8e12;
Date.now = performance.now = () => ms;
let S = +(process.argv[3] || 7);
Math.random = () => (S = (S * 16807) % 2147483647) / 2147483647;
const { city } = await import('./game.mjs'); // after chance has its seed
const D = (process.env.CO ? 'file://' + process.env.CO : new URL('../../..', import.meta.url).href.replace(/\/$/, '')) + '/js/',
  sim = await import(D + 'traffic/sim.js'),
  net = await import(D + 'traffic/net.js'),
  secs = +(process.argv[2] || 40),
  wheel = process.argv.includes('wheel'),
  car = process.argv.includes('car');
for (const id of ['5_5', '5_6', '4_5', '4_6'])
  for (const [c, d] of await city.tile(id)) sim.enter({ ...c, key: c.cx + '_' + c.cy, cars: d.cars || [] }, net.minor(d));
sim.stops.push({ x: 528, y: 20 }, { x: 531, y: 40 });
const dens = sim.busy(18);
for (let r = 0; r < 3; r++) {
  S = +(process.argv[3] || 7);
  ms = 1.8e12;
  let x = wheel ? 900 : 521,
    y = -25;
  const all = [],
    hidden = (w) => Math.hypot(w.e.X[0] - x, w.e.Y[0] - y) > 340 || (Math.hypot(w.e.X[0] - x, w.e.Y[0] - y) > 90 && w.e.Y[0] < y);
  for (const v of [...sim.cars]) sim.leave(v);
  sim.focus(1e5, 1e5, 430, dens); // everything to sleep
  sim.focus(x, y, 430, dens);
  sim.settle();
  let last = x,
    mine = null;
  for (let k = 0; k < secs * 30; k++) {
    ms += 1000 / 30;
    if (wheel) x -= 13.9 / 30;
    const t = now();
    if (Math.abs(x - last) > 45) sim.focus((last = x), y, 430, dens);
    sim.guests.length = 0;
    if (car) {
      if (!k) {
        let best = 1e9;
        for (const v of sim.cars)
          if (Math.hypot(v.x - x, v.y - y) < best)
            ((best = Math.hypot(v.x - x, v.y - y)), (mine = { x: v.x, y: v.y, h: v.h, an: v.an, hl: 2.2, hw: 0.9, v: 0 }));
      }
      sim.foreign.length = 0;
      sim.foreign.push(mine);
      sim.driver.at = mine;
    }
    if (!wheel) sim.guests.push({ x, y, h: 0, r: 0.45, vx: 0, vy: 0, care: false });
    sim.regulate(dens, hidden, false, 1 / 30);
    sim.step(1 / 30);
    all.push(now() - t);
  }
  let sum = 0;
  for (const v of sim.cars)
    sum = (sum * 31 + Math.round(v.x * 1e6) + Math.round(v.y * 1e6) * 7 + Math.round((v.an || 0) * 1e6)) % 1e12;
  const s = [...all].sort((a, b) => a - b),
    f = (q) => s[Math.min(s.length - 1, Math.floor(q * s.length))].toFixed(2),
    still = [...sim.cars].filter((v) => v.v < 0.05).length;
  console.log(`${sim.cars.size} vehicles, ${still} of them standing: middle ${f(0.5)}, mean ${(all.reduce((a, b) => a + b, 0) / all.length).toFixed(2)}, hundredth ${f(0.99)}, worst ${f(1)} ms a step; sum ${sum}`); // prettier-ignore
}
process.exit(0);
