// A full room: the client as the game has it, sixteen times, without a picture. Eight drive round a block one behind the other, eight walk about; what each of
// them sees of the others is laid over where they really were. Nobody may jump, slide or vanish.
//   WORLD=no server/dev.sh in one window, in the other: node server/sixteen.mjs [how many] [seconds] [pictures a second]
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
if (isMainThread) {
  const N = +process.argv[2] || 16,
    long = +process.argv[3] || 30,
    fps = +process.argv[4] || 30,
    from = Date.now(),
    all = [];
  let code = null;
  const ask = (w, what, a) => new Promise((yes) => (w.once('message', yes), w.postMessage({ what, a })));
  for (let i = 0; i < N; i++) {
    const w = new Worker(new URL(import.meta.url), { workerData: { i, fps } });
    w.on('error', (e) => (console.log('FAIL', i, e.stack), process.exit(1)));
    all.push(w);
    code = await ask(w, 'join', code);
  }
  for (let k = 0; k < 60; k++) {
    const n = await Promise.all(all.map((w) => ask(w, 'near')));
    if (n.every((x) => x === N - 1)) break;
    await sleep(500);
    if (k === 59) (console.log('FAIL not all see all:', n.join(' ')), process.exit(1));
  }
  console.log(N, 'see each other', ((Date.now() - from) / 1000).toFixed(1), 's after the first one came');
  await Promise.all(all.map((w) => ask(w, 'go')));
  await sleep(4000);
  await Promise.all(all.map((w) => ask(w, 'write')));
  await sleep(long * 1000);
  const R = await Promise.all(all.map((w) => ask(w, 'read'))),
    whose = new Map(R.map((r, i) => [r.name, i])),
    off = { car: [], foot: [] },
    odd = { car: [], foot: [] };
  let gone = 0,
    pictures = 0;
  for (const r of R) {
    let was = null;
    for (const [t, seen] of r.seen) {
      pictures++;
      if (seen.length < N - 1) gone++;
      const now = new Map();
      for (const [name, E, N1, v] of seen) {
        const j = whose.get(name),
          L = R[j].own,
          kind = j % 2 ? 'foot' : 'car';
        now.set(name, [t, E, N1]);
        let k = Math.min(L.length - 1, Math.max(1, Math.floor(((t - L[0][0]) / (L.at(-1)[0] - L[0][0])) * L.length)));
        while (k > 1 && L[k - 1][0] > t) k--;
        while (k < L.length - 1 && L[k][0] < t) k++;
        const [a, b] = [L[k - 1], L[k]],
          u = (t - a[0]) / Math.max(1, b[0] - a[0]);
        if (u >= 0 && u <= 1) off[kind].push(Math.hypot(a[1] + (b[1] - a[1]) * u - E, a[2] + (b[2] - a[2]) * u - N1));
        const p = was?.get(name);
        // a step further than the way it should have made in that time: a jump
        if (p && t > p[0]) odd[kind].push(Math.abs(Math.hypot(E - p[1], N1 - p[2]) - (v * (t - p[0])) / 1000));
      }
      was = now;
    }
  }
  const say = (l, k) => (l.sort((a, b) => a - b), (l[Math.floor(l.length * k)] ?? l.at(-1) ?? 0).toFixed(2));
  for (const k of ['car', 'foot'])
    console.log(k.padEnd(5), 'off where they are: half the time under', say(off[k], 0.5), 'm, 99 of 100', say(off[k], 0.99), 'm, worst', say(off[k], 1), 'm; a step out of time: 99.9 of 100', say(odd[k], 0.999), 'm, worst', say(odd[k], 1), 'm'); // prettier-ignore
  const ms = R.map((r) => r.ms).sort((a, b) => a - b);
  console.log('somebody missing in', gone, 'of', pictures, 'pictures; the game with the others takes', ms[N >> 1].toFixed(2), 'ms a picture, at the slowest page', ms.at(-1).toFixed(2)); // prettier-ignore
  const bad = gone || +say(odd.car, 1) > 1 || +say(odd.foot, 1) > 0.3;
  console.log(bad ? 'FAIL' : 'ok');
  process.exit(bad ? 1 : 0);
}

// ---- one player ----
const { i, fps } = workerData;
globalThis.sessionStorage?.clear?.();
const { page } = await import('../tools/test/online-page.mjs'),
  Plain = globalThis.WebSocket,
  G = await page(class extends Plain { constructor(u) { super(u, { headers: { origin: 'http://localhost:8800' } }); } }), // prettier-ignore
  { online, S } = G,
  car = i % 2 === 0,
  own = [],
  seen = [];
let on = false,
  write = false,
  took = 0,
  n = 0,
  last = performance.now();
G.go(car ? { mode: 'drive', id: 'sedan', E: 0, N: -i * 7, yaw: 0, v: 0 } : { mode: 'foot', E: 6, N: -i * 3, yaw: 0, v: 0 });
setInterval(() => {
  const t = performance.now(),
    dt = Math.min(0.1, (t - last) / 1000);
  last = t;
  // the cars go round a block of 120 m with round corners, those on foot round a small square
  if (on) {
    S.v = car ? 12 : 1.4;
    const r = car ? 14 : 2,
      side = car ? 92 : 14,
      lap = side * 4 + 2 * Math.PI * r;
    G.way = (G.way ?? (car ? lap - i * 7 : i * 3)) + S.v * dt;
    const q = ((G.way % lap) + lap) % (lap / 4);
    if (q > side) G.go({ yaw: S.yaw + (S.v * dt) / r });
  }
  G.step(dt);
  took += performance.now() - t;
  n++;
  if (!write) return;
  const now = online.clock.now();
  own.push([now, S.E, S.N]);
  seen.push([now, online.near.map((o) => [o.name.en, o.E, o.N, S.v && (o.vehicle ? 12 : 1.4)])]);
}, 1000 / fps);
parentPort.on('message', async ({ what, a }) => {
  let r = null;
  if (what === 'join') {
    a ? online.joinRoom(a) : online.makeRoom();
    r = online.room.code;
  } else if (what === 'near') r = online.near.length;
  else if (what === 'go') on = true;
  else if (what === 'write') ((write = true), (took = n = 0));
  else if (what === 'read') ((write = false), (r = { name: online.name.en, own, seen, ms: took / n }));
  parentPort.postMessage(r);
});
