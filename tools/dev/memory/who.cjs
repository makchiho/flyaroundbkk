// node tools/dev/memory/who.cjs URL [seconds] : who holds what beside the page itself: every worker with its scripts and arrays (MB), and every 2D canvas that is still
// kept, with its size and the line that made it. As a phone's page in the first flight
const { chromium, devices } = require("playwright");
const [url, secs = 95] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ["--js-flags=--expose-gc", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const c = await b.newContext({ ...devices["iPhone 15"], deviceScaleFactor: 1 }),
    p = await c.newPage();
  await p.addInitScript(() => {
    const all = (window.__canvas = []);
    for (const K of [HTMLCanvasElement, OffscreenCanvas]) {
      const was = K.prototype.getContext;
      K.prototype.getContext = function (kind, ...a) {
        if (kind === "2d" && !this.__at) {
          this.__at = 1;
          const at = new Error().stack.split("\n").slice(2, 5).map((l) => l.trim().replace(/^at /, "").replace(location.origin, "")).join(" < ");
          all.push([new WeakRef(this), at]);
        }
        return was.call(this, kind, ...a);
      };
    }
  });
  const s = await c.newCDPSession(p),
    workers = new Map();
  let id = 0;
  const asked = new Map();
  s.on("Target.attachedToTarget", (e) => workers.set(e.sessionId, e.targetInfo.url));
  s.on("Target.detachedFromTarget", (e) => workers.delete(e.sessionId));
  s.on("Target.receivedMessageFromTarget", (e) => {
    const m = JSON.parse(e.message);
    asked.get(e.sessionId + m.id)?.(m.result);
  });
  const ask = (sessionId, method) =>
    new Promise((r) => {
      const n = ++id;
      asked.set(sessionId + n, r);
      setTimeout(() => r(null), 8000);
      s.send("Target.sendMessageToTarget", { sessionId, message: JSON.stringify({ id: n, method, params: {} }) }).catch(() => r(null));
    });
  await s.send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: false, flatten: false });
  await p.goto(url);
  await p.waitForFunction(() => document.querySelector("#load")?.classList.contains("done") ?? true, null, { timeout: 500000 });
  await p.waitForTimeout(+secs * 1000);
  const rows = [];
  for (const [k, u] of workers) {
    await ask(k, "HeapProfiler.enable");
    const before = await ask(k, "Runtime.getHeapUsage");
    await ask(k, "HeapProfiler.collectGarbage");
    const h = await ask(k, "Runtime.getHeapUsage");
    rows.push([u.replace(/^https?:\/\/[^/]+/, ""), h ? h.usedSize / 1e6 : -1, h ? h.backingStorageSize / 1e6 : -1, before ? (before.usedSize + before.backingStorageSize) / 1e6 : -1]);
  }
  rows.sort((a, b) => b[3] - a[3]);
  for (const [u, a, d, w] of rows) console.log(`${a.toFixed(1)} + ${d.toFixed(1)} (before cleaning up ${w.toFixed(1)})`.padEnd(48), u);
  const sum = (i) => rows.reduce((n, r) => n + Math.max(0, r[i]), 0).toFixed(0);
  console.log("workers", rows.length, "scripts", sum(1), "arrays", sum(2), "all before cleaning up", sum(3));
  await s.send("HeapProfiler.collectGarbage");
  const kept = await p.evaluate(() => {
    const by = {};
    for (const [r, at] of window.__canvas) {
      const c = r.deref();
      if (!c) continue;
      const q = (by[at] ||= { n: 0, mb: 0, first: `${c.width}x${c.height}` });
      q.n++;
      q.mb += (c.width * c.height * 4) / 1e6;
    }
    return Object.entries(by).sort((a, b) => b[1].mb - a[1].mb);
  });
  console.log("canvases", kept.reduce((n, [, q]) => n + q.mb, 0).toFixed(0), "MB");
  for (const [at, q] of kept.slice(0, 40)) console.log(q.mb.toFixed(1).padStart(7), `${q.n} x ${q.first}`, at);
  await b.close();
})().catch((e) => (console.log("FAIL", e.message.slice(0, 300)), process.exit(1)));
