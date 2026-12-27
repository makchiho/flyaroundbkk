// node tools/dev/memory/heap.cjs URL NAME : what the page holds while it flies, on a page as big as a phone's: scripts, arrays, buffers on the graphics card (MB), and what
// the browser's two processes take
const { chromium, devices } = require("playwright");
const { execSync } = require("child_process");
const [url, name] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({
    args: [
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--ignore-gpu-blocklist",
      "--js-flags=--expose-gc",
    ],
  });
  const c = await b.newContext({
    ...devices["iPhone 15"],
    deviceScaleFactor: 1,
  });
  const p = await c.newPage();
  await p.addInitScript(() => {
    const A = (window.__m = { buf: 0, tex: 0, big: [] }),
      G = WebGL2RenderingContext.prototype;
    const size = new WeakMap(),
      cur = new Map();
    const bb = G.bindBuffer;
    G.bindBuffer = function (t, x) {
      cur.set(t, x);
      return bb.call(this, t, x);
    };
    const bd = G.bufferData;
    G.bufferData = function (t, d, ...r) {
      const n = typeof d === "number" ? d : d ? d.byteLength : 0,
        x = cur.get(t);
      if (x) {
        A.buf += n - (size.get(x) || 0);
        size.set(x, n);
      }
      return bd.call(this, t, d, ...r);
    };
    const db = G.deleteBuffer;
    G.deleteBuffer = function (x) {
      if (x) {
        A.buf -= size.get(x) || 0;
        size.delete(x);
      }
      return db.call(this, x);
    };
  });
  const t0 = Date.now(),
    sec = () => ((Date.now() - t0) / 1000).toFixed(0);
  await p.goto(url);
  await p.waitForFunction(
    () =>
      !document.querySelector("#load") ||
      document.querySelector("#load").classList.contains("done"),
    null,
    { timeout: 500000 },
  );
  const s = await c.newCDPSession(p);
  await s.send("HeapProfiler.enable");
  for (let i = 0; i < 4; i++) {
    await p.waitForTimeout(12000);
    await s.send("HeapProfiler.collectGarbage").catch(() => {});
    const h = await s.send("Runtime.getHeapUsage");
    const m = await p.evaluate(() => ({
      buf: (__m.buf / 1e6) | 0,
      geo: window.B?.E?.renderer?.info?.memory,
    }));
    const rss = execSync(
      'ps -eo rss,args | awk \'/--type=gpu-process/{g+=$1} /--type=renderer/{r+=$1} END{print "gpu " int(g/1024) " renderer " int(r/1024)}\'',
    )
      .toString()
      .trim();
    console.log(
      name,
      sec() + "s",
      "js",
      (h.usedSize / 1e6) | 0,
      "of",
      (h.totalSize / 1e6) | 0,
      "arrays",
      ((h.backingStorageSize || 0) / 1e6) | 0,
      "card",
      m.buf,
      JSON.stringify(m.geo),
      rss,
    );
  }
  await b.close();
})().catch(
  (e) => (console.log(name, "FAIL", e.message.slice(0, 300)), process.exit(1)),
);
