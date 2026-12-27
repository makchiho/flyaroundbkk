// Players made of nothing but arithmetic, for the server on this machine (server/dev.sh):
//   node server/bots.mjs 30 [seconds 60] [--place E,N] [--spread metres 300] [--room CODE] [--kinds walk,car,...] [--alone share]
// They walk, ride and drive about, talk and wave. Prints messages, bytes and what a day of it would take of the free plan.
import { pathToFileURL } from 'node:url';
import { Net } from '../js/play/online/net.js';
import { anyName, PHRASES } from '../js/play/online/words.js';
import { MODE, EMPTY } from '../js/play/online/wire.js';
import { mover } from '../tools/test/online-track.mjs';
export const URL_ = process.env.WORLD || `ws://127.0.0.1:${process.env.PORT || 8791}`;
// each has a clock of its own, wrong by some seconds, as devices have
export function ownClock(wrong = 0) {
  let off = wrong;
  return {
    now: () => Date.now() + off,
    set: (t) => (off = t - Date.now()),
  };
}
export const socket = (u) => new WebSocket(u, { headers: { Origin: 'http://localhost:8800' } });
export class Bot {
  constructor({ kind = 'walk', seed = 1, E = 0, N = 0, code = '', open = false, url = URL_, idle = 0, device, hidden }) {
    this.go = mover(kind, seed);
    this.at = [E, N];
    this.idle = idle; // share of the time it stands about
    this.seed = seed;
    this.net = new Net({
      url,
      clock: ownClock((seed % 7) * 900 - 2700),
      secret: crypto.getRandomValues(new Uint8Array(16)),
      device,
      hidden,
      look: { name: anyName(), lang: seed & 1 ? 'th' : 'en', riders: 0, kind: kind === 'walk' ? 255 : seed % 5, colour: (seed * 7919 * 65537) & 0xffffff, variant: seed % 3, tone: seed % 6, seed: (seed % 97) / 97, look: [1, 2, 3, 4, 5, 6] }, // prettier-ignore
      socket,
    });
    this.where = { code, open };
    this.me = { ...EMPTY, E, N };
    this.t = Date.now();
  }
  join() {
    this.net.join({ E: this.at[0], N: this.at[1], ...this.where });
  }
  step() {
    const now = Date.now(),
      dt = Math.min(0.1, (now - this.t) / 1000);
    this.t = now;
    // stands about for a while, then goes on
    const still = Math.sin(now / 9000 + this.seed * 1.7) * 0.5 + 0.5 < this.idle;
    if (!still) {
      const s = this.go(now, dt);
      this.home ??= { E: this.at[0] - s.E, N: this.at[1] - s.N };
      this.me = { ...s, E: s.E + this.home.E, N: s.N + this.home.N };
    } else this.me = { ...this.me, vE: 0, vN: 0, vy: 0, turn: 0 };
    this.net.step(this.me, dt);
    if (Math.random() < dt / 25) this.net.say(Math.floor(Math.random() * PHRASES.length));
  }
}
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const ask = (p) => fetch(URL_.replace('ws', 'http') + p).then((r) => r.json());

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = process.argv.slice(2),
    opt = (k, d) => (a.includes('--' + k) ? a[a.indexOf('--' + k) + 1] : d),
    n = +a[0] || 2,
    seconds = +a[1] || 60,
    [E, N] = opt('place', '1200,-800').split(',').map(Number),
    spread = +opt('spread', 300),
    kinds = opt('kinds', 'walk,walk,scooter,car,run').split(','),
    alone = +opt('alone', 0),
    idle = +opt('idle', 0.3),
    bots = [];
  for (let i = 0; i < n; i++) {
    const far = i < n * alone, // so many are out in the country by themselves
      r = Math.sqrt((i * 0.618) % 1) * spread,
      w = i * 2.4;
    bots.push(new Bot({ kind: kinds[i % kinds.length], seed: i + 1, idle, E: far ? -200000 + i * 14000 : E + Math.cos(w) * r, N: far ? 300000 : N + Math.sin(w) * r, code: opt('room', '') })); // prettier-ignore
  }
  // so many in one process: they look round less often than a page does, and speak as often
  if (n > 60) for (const b of bots) b.net.lazy = 0.7;
  const states = () => bots.reduce((o, b) => ((o[b.net.state] = (o[b.net.state] ?? 0) + 1), o), {});
  const loop = setInterval(() => bots.forEach((b) => b.step()), n > 60 ? 100 : 33);
  for (const b of bots) {
    b.join();
    if (n > 20) await sleep(60);
  }
  await sleep(6000);
  const start = bots.map((b) => ({ ...b.net })),
    d0 = await ask('/day'),
    h0 = await ask('/hall'),
    t0 = Date.now();
  await sleep(seconds * 1000);
  const s = (Date.now() - t0) / 1000,
    sum = (k) => bots.reduce((x, b, i) => x + b.net[k] - start[i][k], 0),
    h1 = await ask('/hall');
  const out = sum('msgsOut') / s,
    inn = sum('msgsIn') / s;
  console.log(`${n} players for ${s.toFixed(0)} s: ${JSON.stringify(states())}, each sees ${(bots.reduce((x, b) => x + b.net.others.size, 0) / n).toFixed(1)} others`); // prettier-ignore
  console.log(`to the server   ${(out / n).toFixed(2)} messages a second each, ${(sum('bytesOut') / sum('msgsOut') || 0).toFixed(0)} bytes each; ${out.toFixed(0)} a second in all`); // prettier-ignore
  console.log(`from the server ${(inn / n).toFixed(1)} messages and ${(sum('bytesIn') / s / n / 1000).toFixed(2)} kB a second each; ${inn.toFixed(0)} a second in all`); // prettier-ignore
  const perHour = (out / n) * 3600;
  console.log(`one player for an hour: ${perHour.toFixed(0)} messages = ${(perHour / 20).toFixed(0)} units; a day's share of 65,000 units: ${(65000 / (perHour / 20)).toFixed(0)} hours of play, ${(65000 / (perHour / 20) / 24).toFixed(1)} players round the clock`); // prettier-ignore
  console.log('hall before', JSON.stringify({ ...h0, areas: undefined }), 'after', JSON.stringify({ ...h1, areas: undefined }), 'day', JSON.stringify({ units: d0.units, visits: d0.visits })); // prettier-ignore
  clearInterval(loop);
  bots.forEach((b) => b.net.leave());
  await sleep(300);
  process.exit(0);
}
