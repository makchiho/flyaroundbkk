// NODE_PATH=$(npm root -g) node tools/dev/hero/pockets.cjs URL OUT.png [reach] [x,z] : where does somebody who walks straight on end in a pocket? From the place where a new
// visitor sets foot (or x,z of the scene) everything solid within `reach` metres is asked for on a grid of 25 cm, for somebody a little wider than the walker. A pocket: one stands before
// something, it goes on behind it, and the way there leads back by BACK metres or more. Prints them, deepest first; the plan shows walls dark, pockets red.
const { chromium } = require('playwright'),
  fs = require('fs');
const [, , url, out, far = 100, from] = process.argv,
  reach = +far,
  STEP = 0.25,
  BACK = 3,
  WIDE = 0.42; // the walker is .28: a gap that has to be hit to a hand's breadth is no way through
(async () => {
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await (await b.newContext({ viewport: { width: 480, height: 320 } })).newPage();
  p.setDefaultTimeout(600000);
  p.on('pageerror', (e) => console.log('ERROR', e.stack.slice(0, 500)));
  await p.goto(url);
  await p.waitForFunction(() => window.B?.E && document.querySelector('#load')?.classList.contains('done'));
  await p.evaluate(() => document.querySelector('#go button[data-t=walk]').click());
  await p.waitForTimeout(15000);
  const start = await p.evaluate(async () => {
    const u = (f) => import(new URL('js/' + f, document.baseURI).href);
    window.PL = (await u('play/index.js')).play;
    window.SO = await u('play/solid.js');
    return [PL.me.x, PL.me.z, PL.me.yaw];
  });
  const [X, Z] = from ? from.split(',').map(Number) : start,
    n = Math.ceil((2 * reach) / STEP);
  console.log('start', start.map((v) => +v.toFixed(2)).join(', '));
  // 0 free, 1 solid, 2 not looked at; and the height one stands at
  const free = new Uint8Array(n * n).fill(2),
    high = new Float32Array(n * n);
  const PATCH = 30;
  for (let x = X - reach + PATCH / 2; x < X + reach; x += PATCH)
    for (let z = Z - reach + PATCH / 2; z < Z + reach; z += PATCH) {
      const r = await p.evaluate(
        async ([x, z, half, step, wide]) => {
          PL.enter('foot', { x, z, yaw: 0, sudden: true, again: true, firm: true });
          for (let i = 0; i < 80 && !SO.ready(x, z, half); i++)
            (SO.load(x, z, half + 15), await new Promise((r) => setTimeout(r, 100)));
          await new Promise((r) => setTimeout(r, 1500));
          const a = [],
            w = [];
          for (let v = z - half; v < z + half - 0.01; v += step)
            for (let u = x - half; u < x + half - 0.01; u += step) {
              const y = SO.ground(u, v, 1.2).y;
              w.push(+y.toFixed(2));
              a.push(SO.inside(u, v, wide, y + 0.35, 1.3).length ? 1 : 0);
            }
          return { a, w };
        },
        [x, z, PATCH / 2, STEP, WIDE],
      );
      const m = Math.round(PATCH / STEP),
        i0 = Math.round((x - PATCH / 2 - X + reach) / STEP),
        j0 = Math.round((z - PATCH / 2 - Z + reach) / STEP);
      for (let j = 0; j < m; j++)
        for (let i = 0; i < m; i++) {
          const k = (j + j0) * n + i + i0;
          if (i + i0 < n && j + j0 < n) ((free[k] = r.a[j * m + i]), (high[k] = r.w[j * m + i]));
        }
    }
  await b.close();
  // everywhere one can get to from the start
  const near = [1, -1, n, -n],
    goes = (a, c) => free[c] === 0 && Math.abs(high[a] - high[c]) < 0.45,
    here = new Uint8Array(n * n),
    at = (x, z) => Math.floor((z - Z + reach) / STEP) * n + Math.floor((x - X + reach) / STEP),
    q = [];
  const s0 = at(from ? X : start[0], from ? Z : start[1]);
  for (let r = 0; r < 12 && !q.length; r++) for (const d of near) if (free[s0 + d * r] === 0) q.push(s0 + d * r);
  for (const k of q) here[k] = 1;
  for (let h = 0; h < q.length; h++) for (const d of near) if (!here[q[h] + d] && goes(q[h], q[h] + d)) (here[q[h] + d] = 1), q.push(q[h] + d); // prettier-ignore
  // eight ways to walk: how far must one go back at least to get AHEAD metres further on? Filled from there, the least step back first
  const AHEAD = 6,
    red = new Map(),
    found = [];
  for (let w = 0; w < 8; w++) {
    const c = Math.cos((w * Math.PI) / 4),
      s = Math.sin((w * Math.PI) / 4),
      along = (k) => ((k % n) * c + Math.floor(k / n) * s) * STEP;
    for (const k of q) {
      // only where something stands right in front, and it is free again behind it
      const f = (m) => k + Math.round((c * m) / STEP) + Math.round((s * m) / STEP) * n;
      if (here[f(0.3)] || !here[f(AHEAD)]) continue;
      // and close on both sides: whoever stands before a fence sees it
      const beside = (o) =>
        [0.5, 1, 1.5, 2].some((m) => !here[k + Math.round((-s * m * o) / STEP) + Math.round((c * m * o) / STEP) * n]);
      if (!beside(1) || !beside(-1)) continue;
      const a0 = along(k),
        x0 = k % n,
        z0 = Math.floor(k / n);
      // nearest first within a box of 24 m: can one get to the far side without going back by more than BACK?
      let back = 99;
      for (const allow of [1, BACK, 6, 12]) {
        const seen = new Set([k]),
          L = [k];
        let ok = false;
        for (let h = 0; h < L.length && !ok; h++)
          for (const d of near) {
            const m = L[h] + d;
            if (!here[m] || seen.has(m) || !goes(L[h], m)) continue;
            const g = along(m) - a0;
            if (g < -allow || Math.hypot((m % n) - x0, Math.floor(m / n) - z0) * STEP > 14) continue;
            if (g > AHEAD - 1) {
              ok = true;
              break;
            }
            seen.add(m);
            L.push(m);
          }
        if (ok) {
          back = allow;
          break;
        }
      }
      if (back > BACK)
        (red.set(k, back), found.push([back, (x0 + 0.5) * STEP + X - reach, (z0 + 0.5) * STEP + Z - reach, w * 45]));
    }
  }
  // neighbours are one pocket
  const groups = [];
  for (const [back, x, z, w] of found) {
    const g = groups.find((g) => g.w === w && Math.hypot(g.x - x, g.z - z) < 2.5);
    if (g) (g.n++, (g.back = Math.max(g.back, back)));
    else groups.push({ back, x, z, w, n: 1 });
  }
  groups.sort((a, b) => Math.hypot(a.x - start[0], a.z - start[1]) - Math.hypot(b.x - start[0], b.z - start[1]));
  for (const g of groups)
    if (g.n > 1) console.log(`${Math.hypot(g.x - start[0], g.z - start[1]).toFixed(0).padStart(4)} m from the start  x ${g.x.toFixed(1)} z ${g.z.toFixed(1)}  walking towards ${g.w} (0 east, 90 south), back ${g.back === 99 ? 'more than 12' : 'up to ' + g.back} m, ${g.n} places`); // prettier-ignore
  fs.writeFileSync(
    out + '.json',
    JSON.stringify({ n, X, Z, reach, STEP, free: [...free].join(''), here: [...here].join(''), red: [...red] }),
  );
})();
