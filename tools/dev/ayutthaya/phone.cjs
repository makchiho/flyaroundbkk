// NODE_PATH=$(npm root -g) node tools/dev/ayutthaya/phone.cjs URL id ... : one opens the page as a phone at the gate of a place: when is the page fullest, and with what?
// Needs the packed page for the first figures (tools/build.mjs). PLACE=1 with the unpacked one: what the place itself has on the card and still on the page
const fs = require("fs"), { chromium, devices } = require("playwright"); // prettier-ignore
const [url, ...ids] = process.argv.slice(2);
(async () => {
  const root = new URL("../../../", require("url").pathToFileURL(__filename)).href,
    { list } = await import(root + "js/th/list.js"), { site } = await import(root + "js/th/site.js"); // prettier-ignore
  for (const id of ids) {
    const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }),
      cdp = await b.newBrowserCDPSession(), c = await b.newContext({ ...devices["iPhone 14"], defaultBrowserType: undefined }), p = await c.newPage(); // prettier-ignore
    p.setDefaultTimeout(200e3);
    const place = id === "-" ? null : list.find((q) => q.id === id), go = place?.arrive || { x: 0, z: 40, yaw: 0 }; // prettier-ignore
    const [E, N] = place ? site(place).toCountry(go.x, go.z) : (process.env.AT || "2600,60000").split(",").map(Number);
    await p.addInitScript((n) => {
      sessionStorage.setItem("city-back", n);
      const A = (window.__m = { buf: 0, tex: 0 }), G = WebGL2RenderingContext.prototype, size = new WeakMap(), cur = new Map(); // prettier-ignore
      const wrap = (k, f) => { const o = G[k]; G[k] = function (...a) { f.call(this, ...a); return o.apply(this, a); }; }; // prettier-ignore
      wrap("bindBuffer", (t, x) => cur.set(t, x));
      wrap("bufferData", (t, d) => { const n = typeof d === "number" ? d : d?.byteLength || 0, x = cur.get(t); if (x) ((A.buf += n - (size.get(x) || 0)), size.set(x, n)); }); // prettier-ignore
      wrap("deleteBuffer", (x) => { if (x) ((A.buf -= size.get(x) || 0), size.delete(x)); }); // prettier-ignore
    }, JSON.stringify({ mode: "foot", E, N, up: 0, yaw: (((place?.yaw || 0) + (go.yaw || 0)) * Math.PI) / 180, pit: 0.1, d: 100, v: 0, hour: 10, tries: 0 })); // prettier-ignore
    const t0 = Date.now(), L = [], rss = (n, k) => +(new RegExp(k + ":\\s+(\\d+)").exec(fs.readFileSync(`/proc/${n}/status`, "utf8"))?.[1] || 0) / 1024; // prettier-ignore
    const watch = setInterval(async () => {
      const q = (await cdp.send("SystemInfo.getProcessInfo")).processInfo, m = { t: (Date.now() - t0) / 1000, page: 0, card: 0 }; // prettier-ignore
      for (const r of q) try { if (r.type === "renderer") m.page = Math.max(m.page, rss(r.id, "VmRSS")); if (r.type === "GPU") m.card = rss(r.id, "VmRSS"); } catch {} // prettier-ignore
      L.push(m);
    }, 250);
    const s = await c.newCDPSession(p), at = () => ((Date.now() - t0) / 1000).toFixed(0); // prettier-ignore
    const say = async (what) => {
      const h = await s.send("Runtime.getHeapUsage"), m = await p.evaluate(() => ({ buf: __m.buf / 1e6, tex: window.B?.E?.renderer?.info?.memory?.textures })); // prettier-ignore
      console.log(`  ${what} ${at()} s: scripts ${(h.usedSize / 1e6) | 0} arrays ${((h.backingStorageSize || 0) / 1e6) | 0} buffers on the card ${m.buf | 0} pictures ${m.tex} page ${L.at(-1)?.page | 0} card ${L.at(-1)?.card | 0}`);
    };
    await p.goto(url);
    await p.waitForFunction(() => document.querySelector("#load")?.classList.contains("done"), null, { polling: 300 });
    console.log(id, "up after", at(), "s");
    for (let i = 0; i < 6; i++) (await p.waitForTimeout(+process.env.STEP || 9000), await say("at"));
    if (process.env.PLACE)
      console.log("  places:", await p.evaluate(async () => {
        const { standing } = await import(new URL("js/th/index.js", location.href.replace(/[^/]*$/, "")).href), out = []; // prettier-ignore
        for (const [id, o] of standing) {
          const seen = new Set(), by = {}; let card = 0, page = 0; // prettier-ignore
          for (const m of o.meshes) { const g = m.geometry; if (!g || seen.has(g)) continue; seen.add(g); let n = 0; for (const a of [...Object.values(g.attributes), g.index]) if (a) { n += a.count * a.itemSize * ({ Float32Array: 4, Uint32Array: 4, Int16Array: 2, Uint16Array: 2 }[a.array?.constructor.name] || 1); page += a.array?.byteLength || 0; } card += n; by[m.name || g.name || "?"] = (by[m.name || g.name || "?"] || 0) + n; } // prettier-ignore
          out.push([id, "card " + (card / 1e6).toFixed(1), "page " + (page / 1e6).toFixed(1), Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => k + " " + (v / 1e6).toFixed(1)).join(", ")].join(" "));
        }
        return "\n    " + out.join("\n    ");
      })); // prettier-ignore
    clearInterval(watch);
    const top = L.reduce((a, q) => (q.page > a.page ? q : a), L[0]);
    console.log(`  fullest ${top.page | 0} MB at ${top.t | 0} s; ` + L.filter((_, i) => i % 16 === 0).map((q) => `${q.t | 0}:${q.page | 0}`).join(" "));
    await b.close();
  }
})().catch((e) => (console.log("FAIL", e.message.slice(0, 400)), process.exit(1)));
