// NODE_PATH=$(npm root -g) node tools/dev/gulf/phone-table.cjs URL OUT id[@hour] ... : what places made by hand cost a phone (iPhone 14, emulated).
// The page opens a kilometre away on foot, then jumps to the place's gate as a visitor does. One line each: seconds until the place stands and until its work is
// done, triangles and draw calls of a frame at the gate (all passes; the middle of 40 frames, and the largest), MB on the card (buffers, textures, targets, as handed to WebGL),
// the page's process. Pictures: OUT-id.png. LOOK=1: also the largest of eight directions. URL best the packed page (node tools/build.mjs --link).
const { chromium, devices } = require('playwright'),
  fs = require('node:fs'),
  path = require('node:path');
const [, , url, out, ...ids] = process.argv;
// keeps the books of the card: what each buffer, texture and target takes
const books = () => {
  const P = WebGL2RenderingContext.prototype, size = new WeakMap(), B = (window.__card = { buffers: 0, textures: 0, targets: 0 }), at = new WeakMap(); // prettier-ignore
  const put = (kind, o, n) => o && ((B[kind] += n - (size.get(o) || 0)), size.set(o, n));
  const wrap = (name, f) => {
    const was = P[name];
    P[name] = function (...a) {
      const r = was.apply(this, a);
      try {
        f(this, a);
      } catch {}
      return r;
    };
  };
  const bound = (gl) => at.get(gl) || at.set(gl, { b: {}, t: {}, u: 0, r: null }).get(gl);
  const texel = { 0x8058: 4, 0x8c43: 4, 0x881a: 8, 0x8814: 16, 0x8229: 1, 0x822b: 2, 0x822d: 2, 0x822e: 4, 0x822f: 4, 0x8230: 8, 0x8c3a: 4, 0x8059: 4, 0x81a6: 4, 0x8cac: 4, 0x88f0: 4, 0x81a5: 2, 0x8051: 3, 0x8c41: 3, 0x8d62: 2, 0x8056: 2, 0x8057: 2, 0x8d70: 16, 0x8d7c: 4, 0x8232: 1, 0x8238: 2 }; // prettier-ignore
  const layers = (w, h, d, n, f) => { let s = 0; for (let l = 0; l < n; l++) s += Math.max(1, w >> l) * Math.max(1, h >> l) * d * f; return s; }; // prettier-ignore
  wrap('bindBuffer', (gl, [t, o]) => (bound(gl).b[t] = o));
  wrap('bufferData', (gl, [t, d]) => put('buffers', bound(gl).b[t], typeof d === 'number' ? d : d.byteLength));
  wrap('deleteBuffer', (gl, [o]) => put('buffers', o, 0));
  wrap('activeTexture', (gl, [u]) => (bound(gl).u = u));
  wrap('bindTexture', (gl, [t, o]) => (bound(gl).t[bound(gl).u + ':' + t] = o));
  const tex = (gl, t) => bound(gl).t[bound(gl).u + ':' + (t >= 0x8515 && t <= 0x851a ? 0x8513 : t)];
  wrap('texStorage2D', (gl, [t, n, f, w, h]) => put('textures', tex(gl, t), layers(w, h, t === 0x8513 ? 6 : 1, n, texel[f] ?? 1)));
  wrap('texStorage3D', (gl, [t, n, f, w, h, d]) => put('textures', tex(gl, t), layers(w, h, d, n, texel[f] ?? 1)));
  wrap('texImage2D', (gl, a) => {
    const o = tex(gl, a[0]), [w, h] = a.length > 6 ? [a[3], a[4]] : [a[5].width, a[5].height]; // prettier-ignore
    if (a[1] === 0) put('textures', o, w * h * (texel[a[2]] ?? 4));
  });
  wrap('deleteTexture', (gl, [o]) => put('textures', o, 0));
  wrap('bindRenderbuffer', (gl, [, o]) => (bound(gl).r = o));
  wrap('renderbufferStorage', (gl, [, f, w, h]) => put('targets', bound(gl).r, w * h * (texel[f] ?? 4)));
  wrap('renderbufferStorageMultisample', (gl, [, n, f, w, h]) => put('targets', bound(gl).r, w * h * n * (texel[f] ?? 4)));
  wrap('deleteRenderbuffer', (gl, [o]) => put('targets', o, 0));
};
(async () => {
  const root = path.resolve(__dirname, '../../..'),
    { list } = await import(root + '/js/th/list.js'),
    { site } = await import(root + '/js/th/site.js'),
    b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
    cdp = await b.newBrowserCDPSession();
  console.log('| place | stands after | all done | triangles | calls | card: buffers + textures + targets | page |\n| --- | --- | --- | --- | --- | --- | --- |');
  for (const q of ids) {
    const [id, hour = 10] = q.split('@'),
      place = list.find((p) => p.id === id),
      S = site(place),
      go = place.arrive || { x: 0, z: 40 },
      [E, N] = S.toCountry(go.x, go.z),
      c = await b.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined }),
      p = await c.newPage(),
      wrong = new Set();
    p.setDefaultTimeout(240e3);
    p.on('pageerror', (e) => wrong.add(e.message.slice(0, 160)));
    await p.addInitScript(books);
    await p.addInitScript((n) => sessionStorage.setItem('city-back', n), JSON.stringify({ mode: 'foot', E: E + 1500, N, up: 0, yaw: 0, pit: 0.1, d: 100, v: 0, hour: +hour, tries: 0 })); // prettier-ignore
    try {
      await p.goto(url);
      await p.waitForFunction(() => document.querySelector('#load')?.classList.contains('done') && window.B?.mods?.play?.play?.jump, null, { polling: 500 });
      await p.waitForTimeout(4000);
      await p.evaluate(([E, N]) => void window.B.mods.play.play.jump(E, N), [S.E, S.N]);
      const t0 = Date.now(), s = () => (Date.now() - t0) / 1000; // prettier-ignore
      let stands = 0, rest = 0; // prettier-ignore
      while (rest < 5 && s() < 200) {
        await p.waitForTimeout(500);
        const [there, left] = await p.evaluate((id) => {
          const q = window.B.queue(), n = 'th:' + id, sum = (o, f) => Object.entries(o).filter(([k]) => k.startsWith(n)).reduce((a, [, v]) => a + f(v), 0); // prettier-ignore
          return [sum(q.took, (v) => v[1]), sum(q.left, (v) => v)];
        }, id);
        const veil = await p.evaluate(() => [...document.querySelectorAll('[role=status]')].some((e) => +e.style.opacity > 0) || window.B.mods.play.play.mode !== 'foot');
        if (!stands && there && !veil) stands = s();
        rest = there && !left && !veil ? rest + 1 : 0;
      }
      const done = s() - 2.5;
      await p.waitForTimeout(6000);
      // the middle of forty frames and the dearest: shadow maps and mirrors are not drawn anew in every one
      const cost = () => p.evaluate(async () => { const A = [], B = []; for (let i = 0; i < 40; i++) { await new Promise((r) => requestAnimationFrame(r)); const { stat } = window.B.E; A.push(stat.tris); B.push(stat.calls); } const f = (l) => (l.sort((a, b) => a - b), [l[20], l[39]]); return [f(A), f(B)]; }); // prettier-ignore
      const [tris, calls] = await cost(),
        card = await p.evaluate(() => window.__card);
      const at = await p.evaluate(() => { const { play, O } = window.B.mods.play; return [play.me.x + O.x, -(play.me.z + O.z)]; }); // prettier-ignore
      await p.screenshot({ path: `${out}-${id}${hour == 10 ? '' : '-' + hour}.png`, timeout: 240e3 });
      const procs = (await cdp.send('SystemInfo.getProcessInfo')).processInfo.filter((r) => r.type === 'renderer').map((r) => +(/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${r.id}/status`, 'utf8'))?.[1] || 0) / 1024); // prettier-ignore
      const mb = (n) => (n / 1048576).toFixed(0);
      console.log(`| ${q} | ${stands.toFixed(0)} s | ${done.toFixed(0)} s | ${(tris[0] / 1e3).toFixed(0)}k, ${(tris[1] / 1e3).toFixed(0)}k | ${calls.join(', ')} | ${mb(card.buffers + card.textures + card.targets)} = ${mb(card.buffers)} + ${mb(card.textures)} + ${mb(card.targets)} MB | ${Math.max(...procs).toFixed(0)} MB |${Math.hypot(at[0] - E, at[1] - N) > 4 ? ' NOT AT THE GATE' : ''} ${[...wrong].join(' / ')}`); // prettier-ignore
    } catch (e) {
      console.log(`| ${q} | FAIL ${e.message.slice(0, 200).replace(/\n/g, ' ')} |`);
    }
    await c.close();
  }
  await b.close();
})();
