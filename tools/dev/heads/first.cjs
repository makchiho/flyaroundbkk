// The one picture in which the buffer of the detailed people is made, as the first of them comes near: node tools/dev/heads/first.cjs CHECKOUT[,CHECKOUT] [--runs 3]
// On the small stage of js/th/folk/test.html, with the places of a phone and of a computer. Megabytes handed over for buffers in the heaviest picture, the
// milliseconds the page spent on that (in js/th/folk/close.js's making and in the calls to the card), and what the page's own memory holds of it.
const { chromium } = require('playwright');
const args = process.argv.slice(2),
  k = args.indexOf('--runs'),
  runs = k < 0 ? 3 : +args.splice(k, 2)[1];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); // prettier-ignore
  for (const [who, near] of [
    ['phone', 1100],
    ['desk', 3200],
  ])
    // prettier-ignore
    for (let run = 0; run < runs; run++)
      for (const co of args[0].split(',')) {
        const p = await b.newPage({ viewport: { width: 320, height: 200 } });
        p.setDefaultTimeout(400e3);
        p.on('pageerror', (e) => console.log('ERROR', co, e.message.slice(0, 200)));
        await p.addInitScript(() => {
          const T = (window.__t = { mb: 0, ms: 0 }),
            G = WebGL2RenderingContext.prototype;
          for (const n of ['bufferData', 'bufferSubData']) {
            const was = G[n];
            G[n] = function (...a) {
              const d = a.find((q) => ArrayBuffer.isView(q)),
                t = performance.now(),
                r = was.apply(this, a);
              T.ms += performance.now() - t;
              if (d) T.mb += (n === 'bufferSubData' && a[4] ? a[4] * d.BYTES_PER_ELEMENT : d.byteLength) / 1e6;
              return r;
            };
          }
        });
        await p.goto(`http://localhost:8800/${co}/js/th/folk/test.html`);
        await p.waitForFunction(() => document.title === 'ready');
        const r = await p.evaluate(async (near) => {
          const { S, E, __t: T } = window,
            { Close } = await import(new URL('js/th/folk/close.js', document.baseURI).href),
            { toCountry } = await import(new URL('js/land/frame.js', document.baseURI).href),
            { start } = await import(new URL('js/th/folk/index.js', document.baseURI).href),
            [e, n] = toCountry(0, 0),
            at = new S.THREE.Vector3(0, 1, 0);
          E.Q.near = near;
          S.look(0, 1, 0, 4);
          start();
          S.folk.put({ id: 'first', role: 'office', seed: 0.3, yaw: Math.PI, y: 0, E: e, N: n });
          let most = { mb: 0 },
            making = null;
          for (let i = 0; i < 1500 && !(S.folk.stats().people > 0 && i > 60); i++) {
            const t = { ...T },
              a = performance.now();
            S.step(1 / 30);
            const made = performance.now() - a;
            E.frame(1 / 30, at, 4);
            const now = { mb: +(T.mb - t.mb).toFixed(2), 'ms in the calls': +(T.ms - t.ms).toFixed(1), 'ms of the step': +made.toFixed(1) };
            if (S.folk.close) making ??= now;
            if (now.mb > most.mb) most = now;
            await new Promise((f) => setTimeout(f, 20));
          }
          const C = S.folk.close,
            kept = [...Object.values(C.at), C.g.index, C.g.attributes.aRow].reduce((s, q) => s + (q.array?.byteLength ?? 0), 0) / 1e6;
          return { places: C.most, people: S.folk.stats().people, 'the picture that makes it': making, 'heaviest picture': most, 'MB kept in the page': +kept.toFixed(1), error: E.renderer.getContext().getError() }; // prettier-ignore
        }, near);
        console.log(co, who, JSON.stringify(r));
        await p.close();
      }
  await b.close();
})().catch((e) => (console.log('FAIL', e.message.slice(0, 400)), process.exit(1)));
