// node tools/dev/memory/owners.cjs URL [seconds] : whose arrays the page holds, on a computer over Bangkok (PHONE=1 in front: a phone's page). Every array over 1 KB is
// remembered with the file that made it, or the helper that sent it; so many seconds after the start all garbage is collected and what is left is summed by file and by
// line. Then every helper with its scripts and arrays. URL of an unpacked checkout, or the files are those of the packer. The country's helpers wait for work with what
// they keep, so all is measured only when nothing has been asked of them for four seconds (or it says so).
const { chromium, devices } = require("playwright");
const [url, secs = 45] = process.argv.slice(2);
const before = () => {
  const all = (window.__arrays = []),
    seen = new WeakSet(),
    { construct } = Reflect;
  Error.stackTraceLimit = 14;
  const at = () => {
    const L = new Error().stack.split("\n").slice(3).map((l) => /\/((?:js|lib)\/[^?:)]+)[^:)]*:(\d+)/.exec(l)).filter(Boolean); // prettier-ignore
    const own = L.find((m) => !m[1].startsWith("lib/")) || L[0];
    return own ? own[1] + ":" + own[2] : "?";
  };
  const note = (b, who) => {
    if (!b || b.byteLength < 1024 || seen.has(b)) return;
    seen.add(b);
    all.push([new WeakRef(b), b.byteLength, who || at()]);
  };
  for (const k of ["Float32Array", "Float64Array", "Uint8Array", "Uint8ClampedArray", "Uint16Array", "Uint32Array", "Int8Array", "Int16Array", "Int32Array", "ArrayBuffer"]) {
    const was = window[k];
    const now = new Proxy(was, {
      construct(t, a, n) {
        const r = construct(t, a, n === now ? was : n);
        note(r.buffer || r);
        return r;
      },
    });
    window[k] = now;
    const s = was.prototype.slice;
    was.prototype.slice = function (...a) {
      const r = s.apply(this, a);
      note(r.buffer || r);
      return r;
    };
    if (was.from) {
      const { from, of } = was;
      now.from = (...a) => { const r = from.apply(was, a); note(r.buffer); return r; }; // prettier-ignore
      now.of = (...a) => of.apply(was, a);
    }
  }
  const ab = Response.prototype.arrayBuffer;
  Response.prototype.arrayBuffer = async function () {
    const r = await ab.call(this);
    note(r, "fetched: " + this.url.replace(/^.*\/\/[^/]+\/[^/]+\//, "").replace(/[-\d_.]+/g, "#"));
    return r;
  };
  const walk = (o, who, deep) => {
    if (!o || typeof o !== "object" || deep > 7) return;
    if (ArrayBuffer.isView(o)) return note(o.buffer, who);
    if (Object.prototype.toString.call(o) === "[object ArrayBuffer]") return note(o, who);
    if (o instanceof Map) o = [...o.values()];
    const list = Array.isArray(o);
    for (const k in o) if (o[k] && typeof o[k] === "object") walk(o[k], list || /\d/.test(k) ? who : who + (who.includes(" .") ? "." : " .") + k, deep + 1); // the way to it as well
  };
  const W = window.Worker;
  window.Worker = class extends W {
    constructor(u, o) {
      super(u, o);
      const who = "sent by " + String(u).replace(/^.*?\/js\//, "js/").replace(/\?.*/, "");
      this.addEventListener("message", (e) => walk(e.data, who, 0));
    }
  };
};
(async () => {
  const b = await chromium.launch({ args: ["--js-flags=--expose-gc", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const c = await b.newContext(process.env.PHONE ? { ...devices["iPhone 15"], deviceScaleFactor: 1 } : { viewport: { width: 1600, height: 900 } }),
    p = await c.newPage();
  await p.addInitScript(before);
  // nothing is drawn, from the beginning: what the page holds does not depend on it, and a card made of software keeps it waiting for minutes
  await p.addInitScript(() => {
    const G = WebGL2RenderingContext.prototype;
    for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "drawRangeElements", "blitFramebuffer", "generateMipmap", "clear"]) G[n] = () => {};
  });
  const s = await c.newCDPSession(p),
    workers = new Map(),
    asked = new Map();
  let id = 0;
  s.on("Target.attachedToTarget", (e) => workers.set(e.sessionId, e.targetInfo));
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
  await p.goto(url, { waitUntil: "commit" });
  await p.waitForFunction(() => document.querySelector("#load")?.classList.contains("done"), null, { polling: 500, timeout: 900000 });
  await p.waitForTimeout(+secs * 1000);
  const calm = await p.evaluate(async () => {
    const { E } = window.B,
      t = performance.now();
    let n = 0;
    while (n < 16 && performance.now() - t < 90000) {
      await new Promise((r) => setTimeout(r, 250));
      n = E.stat.want === 0 ? n + 1 : 0;
    }
    for (let i = 0; i < 3; i++) (gc(), await new Promise((r) => setTimeout(r, 300)));
    return n >= 16 || 'want ' + E.stat.want + ', ' + JSON.stringify(E.stat).slice(0, 300);
  });
  const own = await s.send("Runtime.getHeapUsage"),
    { file, line, sum, n } = await p.evaluate(() => {
      const file = {},
        line = {};
      let sum = 0,
        n = 0;
      for (const [r, size, who] of window.__arrays) {
        const b = r.deref();
        if (!b || !b.byteLength) continue; // gone, or sent away
        sum += size;
        n++;
        const f = who.replace(/:\d+$| \..*$/, "");
        for (const [o, k] of [[file, f], [line, who]]) (o[k] ||= [0, 0]), (o[k][0] += size), o[k][1]++; // prettier-ignore
      }
      const up = (o, m) => Object.entries(o).sort((a, b) => b[1][0] - a[1][0]).slice(0, m); // prettier-ignore
      return { file: up(file, 45), line: up(line, 45), sum, n };
    });
  const mb = (v) => (v / 1e6).toFixed(1).padStart(7);
  console.log(calm === true ? "calm" : "NOT CALM (" + calm + ")", "page: scripts", mb(own.usedSize), "arrays", mb(own.backingStorageSize ?? 0), "of them known by name", mb(sum), "in", n);
  for (const [t, L] of [["by file", file], ["by line", line]]) {
    console.log(t);
    for (const [k, [v, m]] of L) if (v > 4e5) console.log(mb(v), String(m).padStart(6), k);
  }
  const rows = [];
  for (const [k, u] of workers) {
    await ask(k, "HeapProfiler.enable");
    await ask(k, "HeapProfiler.collectGarbage");
    const h = await ask(k, "Runtime.getHeapUsage");
    rows.push([(u.title && u.title !== u.url ? u.title + " " : "") + u.url.replace(/^https?:\/\/[^/]+\/[^/]+/, ""), h?.usedSize ?? 0, h?.backingStorageSize ?? 0, !h]);
  }
  rows.sort((a, b) => b[1] + b[2] - a[1] - a[2]);
  console.log("helpers", rows.length, "scripts", mb(rows.reduce((a, r) => a + r[1], 0)), "arrays", mb(rows.reduce((a, r) => a + r[2], 0)));
  for (const [u, a, d, dumb] of rows) console.log(mb(a), mb(d), u.slice(0, 110), dumb ? "(no answer)" : "");
  await b.close();
})().catch((e) => (console.log("FAIL", e.message.slice(0, 300)), process.exit(1)));
