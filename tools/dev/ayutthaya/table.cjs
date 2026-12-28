// One row a place for docs/thailand/fast: what somebody on a phone (iPhone 14, drawn by the processor) gets who jumps there from the start in Bangkok.
//   NODE_PATH=$(npm root -g) node table.cjs URL OUT id ...      URL: the packed page (node tools/build.mjs); pictures OUT-id.png; HOUR=10
// Triangles and calls are counted at the card's own functions, all passes of a frame together (shadows, reflections); the middle of nine frames.
// `card`: megabytes in buffers and textures as they were handed over, without what the browser adds.
const { chromium, devices } = require('playwright'), fs = require('fs');
const [url, out, ...ids] = process.argv.slice(2), root = new URL('../../../', require('url').pathToFileURL(__filename)).href;
const hooks = () => {
  const N = (window.CARD = { tris: 0, calls: 0, frames: [], bytes: 0 }), G = WebGL2RenderingContext.prototype, size = new WeakMap();
  const count = (f, n, k) => { const was = G[f]; G[f] = function (...a) { if (a[0] === 4) N.tris += (a[n] / 3) * (k ? a[k] : 1); N.calls++; return was.apply(this, a); }; }; // prettier-ignore
  count('drawElements', 1); count('drawArrays', 2); count('drawElementsInstanced', 1, 4); count('drawArraysInstanced', 2, 3);
  const multi = (e) => { const was = e?.multiDrawElementsWEBGL; if (was && !e.mine) { e.mine = 1; e.multiDrawElementsWEBGL = function (...a) { N.calls++; for (let i = 0; i < a[6]; i++) N.tris += a[1][a[2] + i] / 3; return was.apply(e, a); }; } return e; }; // prettier-ignore
  const ext = G.getExtension; G.getExtension = function (n) { const e = ext.call(this, n); return n === 'WEBGL_multi_draw' ? multi(e) : e; }; // prettier-ignore
  // memory: buffers by what is bound, textures by format and size, freed with them
  const bound = {}, put = (o, b) => { if (!o) return; N.bytes += b - (size.get(o) || 0); size.set(o, b); }, wrap = (f, g) => { const was = G[f]; G[f] = function (...a) { g(a, this); return was.apply(this, a); }; }; // prettier-ignore
  wrap('bindBuffer', (a) => (bound[a[0]] = a[1]));
  wrap('bufferData', (a) => put(bound[a[0]], typeof a[1] === 'number' ? a[1] : (a[1]?.byteLength ?? 0)));
  wrap('deleteBuffer', (a) => put(a[0], 0));
  let unit = 0; const tex = {}; // prettier-ignore
  wrap('activeTexture', (a) => (unit = a[0]));
  wrap('bindTexture', (a) => (tex[unit + ':' + a[0]] = a[1]));
  const per = (f) => ({ 34842: 8, 34836: 16, 35898: 4, 33321: 1, 33323: 2, 33325: 2, 33327: 4, 33326: 4, 33328: 8, 33190: 4, 36012: 4, 35056: 4, 37492: 0.5, 37496: 1, 37808: 1, 36492: 1, 36494: 1, 33776: 0.5, 33777: 0.5, 33778: 1, 33779: 1 })[f] ?? 4; // prettier-ignore
  const at = (a) => tex[unit + ':' + a[0]] ?? tex[unit + ':' + (a[0] >= 34069 && a[0] <= 34074 ? 34067 : a[0])];
  wrap('texStorage2D', (a) => put(at(a), a[3] * a[4] * per(a[2]) * (a[1] > 1 ? 4 / 3 : 1) * (a[0] === 34067 ? 6 : 1)));
  wrap('texStorage3D', (a) => put(at(a), a[3] * a[4] * a[5] * per(a[2]) * (a[1] > 1 ? 4 / 3 : 1)));
  wrap('deleteTexture', (a) => put(a[0], 0));
  const raf = window.requestAnimationFrame.bind(window), turn = () => { if (N.calls) { N.frames.push([Math.round(N.tris), N.calls]); if (N.frames.length > 40) N.frames.shift(); } N.tris = N.calls = 0; raf(turn); }; // prettier-ignore
  raf(turn);
};
(async () => {
  const { list } = await import(root + 'js/th/list.js'), { site } = await import(root + 'js/th/site.js');
  if (!(await fetch(new URL('th/half/g0.webp', url)).catch(() => ({}))).ok) console.log('no th/half: the MB are too high');
  console.log('| place | triangles | calls | card MB | page MB | highest | stands | all done |\n|---|---|---|---|---|---|---|---|');
  for (const id of ids) {
    const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), cdp = await b.newBrowserCDPSession(); // prettier-ignore
    const place = list.find((q) => q.id === id), go = place.arrive || { x: 0, z: 40, yaw: 0 }, [E, N] = site(place).toCountry(go.x, go.z), yaw = (((place.yaw || 0) + (go.yaw || 0)) * Math.PI) / 180; // prettier-ignore
    const p = await (await b.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined })).newPage(), wrong = new Set();
    p.setDefaultTimeout(300e3);
    p.on('pageerror', (e) => wrong.add(e.message.slice(0, 160)));
    let peak = 0, now = 0; // prettier-ignore
    const look = async () => { now = 0; for (const r of (await cdp.send('SystemInfo.getProcessInfo')).processInfo) if (r.type === 'renderer') try { now = Math.max(now, /VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${r.id}/status`, 'utf8'))[1] / 1024); } catch {} peak = Math.max(peak, now); }; // prettier-ignore
    await p.addInitScript(hooks);
    const eye = setInterval(() => look().catch(() => {}), 300);
    await p.goto(url);
    await p.waitForFunction(() => document.querySelector('#load')?.classList.contains('done'), null, { polling: 500 });
    await p.waitForTimeout(8000);
    const t0 = Date.now(), s = () => (Date.now() - t0) / 1000;
    await p.evaluate(([E, N, yaw, id, y]) => { const { play, toScene } = B.mods.play, [x, z] = toScene(E, N); window.HOUR && B.E.setHour(HOUR); play.enter('foot', { x, z, yaw, spot: { id, y } }); }, [E, N, yaw, id, (go.y || 0) + 0.1]); // prettier-ignore
    let stands = null, calm = 0, done = null; // prettier-ignore
    while (s() < 240 && calm < 4) {
      await p.waitForTimeout(700);
      const q = await p.evaluate((n) => { const Q = B.queue(), sum = (o, f) => Object.entries(o).filter(([k]) => k.startsWith(n)).reduce((a, [, v]) => a + f(v), 0); return { took: sum(Q.took, (v) => v[1] ?? 0), left: sum(Q.left, (v) => v), all: Object.entries(Q.left).filter(([k]) => /^th:/.test(k)).reduce((a, [, v]) => a + v, 0), veil: [...document.querySelectorAll('[role=status]')].some((e) => +e.style.opacity > 0) }; }, 'th:' + id); // prettier-ignore
      if (q.took && !q.left && !q.veil) stands ??= s(); else if (q.left) stands = null; // prettier-ignore
      const quiet = stands !== null && !q.all;
      if (quiet && !calm) done = s();
      calm = quiet ? calm + 1 : 0;
    }
    await p.waitForTimeout(8000);
    await look();
    const c = await p.evaluate(() => { const F = CARD.frames.slice(-9), mid = (i) => F.map((f) => f[i]).sort((a, b) => a - b)[F.length >> 1]; return { tris: mid(0), calls: mid(1), card: CARD.bytes / 1048576 }; }); // prettier-ignore
    clearInterval(eye);
    await p.screenshot({ path: `${out}-${id}.png` });
    console.log(`| ${id} | ${Math.round(c.tris / 1000)}k | ${c.calls} | ${Math.round(c.card)} | ${Math.round(now)} | ${Math.round(peak)} | ${stands?.toFixed(0) ?? '-'} s | ${done?.toFixed(0) ?? '-'} s |`, [...wrong].join(' ; '));
    await b.close();
  }
})().catch((e) => (console.log('FAIL', e.stack.slice(0, 400)), process.exit(1)));
