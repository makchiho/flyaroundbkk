// node tools/dev/sukhothai/phone.cjs URL [id ...] : what single places hold on a phone's page, on foot where one arrives there. MB: scripts + arrays of
// the whole page, buffers and pictures on the card, and the arrays that can be reached from the place itself, by who holds them
const { chromium, devices } = require('playwright');
const [url, ...ids] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const c = await b.newContext({ ...devices['iPhone 15'], viewport: { width: 170, height: 96 }, deviceScaleFactor: 1 }),
    p = await c.newPage(),
    base = new URL('.', url).pathname;
  let bad = 0;
  const err = (t) => !/404|net::/.test(t) && bad++ < 8 && console.log('error:', t.slice(0, 200));
  p.on('pageerror', (e) => err(e.message));
  p.on('console', (m) => m.type() === 'error' && err(m.text()));
  await p.addInitScript(() => {
    const G = WebGL2RenderingContext.prototype, size = new Map(), bound = {}; // prettier-ignore
    window.__card = () => [...size.values()].reduce((a, b) => a + b, 0);
    const wrap = (k, f) => { const was = G[k]; G[k] = function (...a) { f.call(this, a); return was.apply(this, a); }; }; // prettier-ignore
    wrap('bindBuffer', ([t, q]) => (bound[t] = q));
    wrap('deleteBuffer', ([q]) => size.delete(q));
    wrap(
      'bufferData',
      ([t, d, , , n]) =>
        bound[t] && size.set(bound[t], typeof d === 'number' ? d : n ? n * (d.BYTES_PER_ELEMENT || 1) : (d?.byteLength ?? 0)),
    );
  });
  await p.goto(url);
  await p.waitForFunction(() => window.B?.E && document.querySelector('#load')?.classList.contains('done'), null, {
    timeout: 500000,
  });
  await p.evaluate(async (base) => {
    const { play } = await import(base + 'js/play/index.js'),
      T = await import(base + 'js/th/index.js'),
      H = await import(base + 'js/hooks.js'),
      { site } = await import(base + 'js/th/site.js'),
      { toScene } = await import(base + 'js/land/frame.js'),
      wait = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let i = 0; i < 60 && play.mode === 'map'; i++) await wait(500);
    // without a graphics card there are three pictures a second, and each does only a few milliseconds of the work: do it between them
    setInterval(() => H.runJobs(60, window.B.E.camera.position), 80);
    const weigh = (o, seen, depth = 0) => {
      if (!o || typeof o !== 'object' || seen.has(o) || depth > 14) return 0;
      seen.add(o);
      if (ArrayBuffer.isView(o)) return seen.has(o.buffer) ? 0 : (seen.add(o.buffer), o.buffer.byteLength);
      if (o instanceof ArrayBuffer) return o.byteLength;
      if (o.isScene || o.isWebGLRenderer || o.isCamera || o instanceof Node) return 0;
      let n = 0;
      if (o instanceof Map || o instanceof Set) for (const v of o.values()) n += weigh(v, seen, depth + 1);
      else for (const k of Object.keys(o)) if (k !== 'parent') n += weigh(o[k], seen, depth + 1);
      return n;
    };
    window.__at = async (id) => {
      const s = site(T.places.find((q) => q.id === id)), a = T.places.find((q) => q.id === id).arrive ?? { x: 0, z: 30, yaw: 0 }; // prettier-ignore
      const go = () => toScene(...s.toCountry(a.x, a.z));
      play.enter('map');
      let [x, z] = go();
      window.B.C.set({ x, z, y: 10, d: 300, yaw: 0.4, pit: 0.35 });
      await wait(1500);
      [x, z] = go();
      play.enter('foot', { x, z, yaw: (a.yaw * Math.PI) / 180 - s.turn, sudden: true });
      const t = performance.now(), on = () => { const P = T.standing.get(id); return P && !P.rough && P.state === 'on'; }; // prettier-ignore
      while (performance.now() - t < 400000 && !on()) await wait(500);
      const took = Math.round((performance.now() - t) / 1000);
      await wait(22000);
      return [took, on()];
    };
    window.__holds = async (id) => {
      const P = T.standing.get(id), seen = new Set([P?.site, P?.spec]), by = {}, mb = (n) => +(n / 1e6).toFixed(2); // prettier-ignore
      if (P) for (const k of Object.keys(P)) { const n = mb(weigh(P[k], seen)); if (n >= 0.1) by[k] = n; } // prettier-ignore
      // what the card holds for this place alone: shapes, and the pictures of its look
      const own = new Set(), map = new Set(); // prettier-ignore
      let shapes = 0, pictures = 0; // prettier-ignore
      for (const m of P?.meshes ?? []) {
        for (const a of [...Object.values(m.geometry.attributes), m.geometry.index]) { const q = a?.isInterleavedBufferAttribute ? a.data : a; if (q && !own.has(q)) (own.add(q), (shapes += q.count * (q.stride ?? q.itemSize) * (q.elementSize ?? q.array?.BYTES_PER_ELEMENT ?? 4))); } // prettier-ignore
        for (const u of [m.material].flat().flatMap((q) => Object.values(q?.uniforms ?? {}))) { const t = u?.value; if (t?.isTexture && !map.has(t)) (map.add(t), (pictures += (t.image?.width ?? 0) * (t.image?.height ?? 0) * (t.image?.depth ?? 1) * 4)); } // prettier-ignore
      }
      by.shapes = mb(shapes);
      by.pictures = mb(pictures);
      // which parts and rows of copies have the most triangles there now, and how full the pages of the pool are
      const T3 = {}; // prettier-ignore
      let used = 0, room = 0; // prettier-ignore
      for (const g of P?.pool?.pages ?? []) {
        for (const e of [...g.near, ...g.far]) { const n = (e.set?.name ?? P.parts[e.k]?.name) + ' ' + e.level; T3[n] = (T3[n] ?? 0) + e.count / 3; } // prettier-ignore
        const all = g.q.attributes.position.count;
        room += all;
        used += all - g.corners.free.reduce((a, f) => a + f[1], 0);
      }
      // all triangles that stand now: the parts at their levels, and every copy at its own
      let sum = 0; // prettier-ignore
      for (const g of P?.pool?.pages ?? []) for (const e of [...g.near, ...g.far]) if (!e.set) sum += e.count / 3; // prettier-ignore
      for (const c of P?.sets ?? []) (c.count ?? []).forEach((n, i) => (sum += n * (c.lists[i]?.tris | 0)));
      by.triangles = Math.round(sum / 1000) + 'k';
      by.full = +(used / room).toFixed(2);
      by.top = Object.entries(T3).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([k, n]) => `${k}: ${(n / 1000).toFixed(1)}k`).join(', '); // prettier-ignore
      // a whole frame, everything in it: the most out of forty
      const E = window.B.E, frame = [0, 0]; // prettier-ignore
      for (let i = 0; i < 40; i++) {
        await new Promise((r) => setTimeout(r, 250));
        frame[0] = Math.max(frame[0], E.stat.calls);
        frame[1] = Math.max(frame[1], E.stat.tris);
      }
      by.frame = `${frame[0]} calls ${(frame[1] / 1e6).toFixed(2)}M`;
      return {
        card: mb(window.__card()),
        slim: window.B.E.Q.slim,
        by,
        stand: [...T.standing.values()].map((o) => o.id + ' ' + o.state + (o.rough ? ' rough' : '')).join(', '),
      };
    };
  }, base);
  const s = await c.newCDPSession(p);
  await s.send('HeapProfiler.enable');
  for (const id of ids) {
    const [took, on] = await p.evaluate((id) => window.__at(id), id);
    await s.send('HeapProfiler.collectGarbage');
    const h = await s.send('Runtime.getHeapUsage'), q = await p.evaluate((id) => window.__holds(id), id); // prettier-ignore
    console.log(id.padEnd(15), on ? `stands after ${took} s` : 'DOES NOT STAND', `${Math.round(h.usedSize / 1e6)}+${Math.round(h.backingStorageSize / 1e6)} card ${q.card}`, q.slim ? 'slim' : 'NOT SLIM', JSON.stringify(q.by), q.stand); // prettier-ignore
  }
  console.log('errors', bad);
  await b.close();
})().catch((e) => (console.log('FAIL', e.message.slice(0, 300)), process.exit(1)));
