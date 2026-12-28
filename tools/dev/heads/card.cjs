// Whether the graphics card holds what js/th/folk/close.js believes it holds: node tools/dev/heads/card.cjs CHECKOUT
// People come and go at random; after every picture both tables are read back from the card and compared with those in memory, for everybody who is there,
// and the last picture's bones with what was really drawn then. Every number must be the same.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
    p = await b.newPage({ viewport: { width: 320, height: 200 } });
  p.setDefaultTimeout(600e3);
  p.on('pageerror', (e) => console.log('ERROR', e.message.slice(0, 200)));
  await p.goto(`http://localhost:8800/${process.argv[2]}/js/th/folk/test.html`);
  await p.waitForFunction(() => document.title === 'ready');
  const r = await p.evaluate(async () => {
    const { S, E } = window,
      { toCountry } = await import(new URL('js/land/frame.js', document.baseURI).href),
      T = new S.THREE.Vector3(0, 1, 0),
      gl = E.renderer.getContext(),
      roles = ['walker', 'office', 'market', 'monk', 'student', 'walker', 'office', 'market'],
      who = roles.map((role, i) => ({ role, seed: 0.11 * i + 0.05 })),
      put = (i, n) => {
        const [e, no] = toCountry((i - 3.5) * 0.95, 0);
        return S.folk.put({ id: 'c' + n, yaw: Math.PI, y: 0, role: roles[n % 8], seed: (0.05 + n * 0.137) % 1, E: e, N: no });
      };
    S.look(0, 1, 0, 6);
    await S.cast(who);
    S.P.forEach((q) => q.remove());
    const C = S.folk.close,
      OWN = 3 * ((C.table.image.width - 42) / 3),
      W = C.table.image.width,
      fb = gl.createFramebuffer(),
      got = new Float32Array(W * C.places.length * 4),
      read = (t) => {
        E.renderer.state.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(
          gl.FRAMEBUFFER,
          gl.COLOR_ATTACHMENT0,
          gl.TEXTURE_2D,
          E.renderer.properties.get(t).__webglTexture,
          0,
        );
        gl.readPixels(0, 0, W, C.places.length, gl.RGBA, gl.FLOAT, got);
        E.renderer.state.bindFramebuffer(gl.FRAMEBUFFER, null);
        E.renderer.setRenderTarget(null);
        return got;
      },
      out = { pictures: 0, rows: 0, wrong: 0, last: 0, wrongLast: 0, loads: 0, came: 0 },
      on = Array(8).fill(null);
    if (gl.checkFramebufferStatus) gl.getExtension('EXT_color_buffer_float');
    const load = C.load;
    C.load = (...a) => (out.loads++, load.apply(C, a));
    let drawn = null;
    for (let i = 0; i < 400; i++) {
      const k = Math.floor(Math.random() * 8);
      if (i % 5 === 0) {
        if (on[k]) (on[k].remove(), (on[k] = null));
        else ((on[k] = put(k, (i / 5) % 30)), out.came++);
      }
      await new Promise((f) => setTimeout(f, 20)); // or the tailor's answers never arrive
      S.step(1 / 30);
      E.frame(1 / 30, T, 6);
      const there = C.places.filter((q) => q.who && q.t > 0);
      if (!there.length) {
        drawn = null;
        continue;
      }
      out.pictures++;
      const same = (g, want, q, n) => {
        for (let j = 0; j < n * 4; j++) if (g[q.row * W * 4 + j] !== want[q.row * W * 4 + j]) return false;
        return true;
      };
      let g = read(C.table);
      for (const q of there) (out.rows++, (out.wrong += !same(g, C.table.image.data, q, W)));
      g = read(C.was);
      for (const q of there)
        // who stood here in the last picture is where they were drawn then
        if (drawn?.who.get(q.row) === q.who) (out.last++, (out.wrongLast += !same(g, drawn.data, q, OWN)));
      drawn = { data: C.table.image.data.slice(), who: new Map(there.map((q) => [q.row, q.who])) };
    }
    if (!out.last) throw new Error('nobody was there: this proves nothing');
    return { ...out, error: gl.getError() };
  });
  console.log(process.argv[2], JSON.stringify(r));
  await b.close();
})().catch((e) => (console.log('FAIL', e.message.slice(0, 400)), process.exit(1)));
