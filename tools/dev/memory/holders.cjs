// node tools/dev/memory/holders.cjs URL NAME [walk] : which arrays hold the page's memory. Takes a heap snapshot and prints, for every array over 200 KB, the way to it, summed by way.
// BACK=1 in front: first from Siam to Mae Hong Son by the map and home again.
// DESK=1 in front: the computer's page instead of the phone's.
// WAIT=100 in front: seconds from the first picture. OVER=20000 in front: arrays from so many bytes on.
// PLACE=id in front: on foot at that place's gate from the beginning, 60 s after it is up.
const { chromium, devices } = require("playwright");
const fs = require("fs");
const [url, name, walk] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({
    args: [
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--ignore-gpu-blocklist",
    ],
  });
  const c = await b.newContext(
    process.env.DESK ? { viewport: { width: 1600, height: 900 } } : { ...devices["iPhone 15"], deviceScaleFactor: 1 },
  );
  const p = await c.newPage();
  // nothing is drawn, from the beginning: what the page holds does not depend on it, and a card made of software keeps it waiting for minutes
  await p.addInitScript(() => {
    const G = WebGL2RenderingContext.prototype;
    for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "drawRangeElements", "blitFramebuffer", "generateMipmap", "clear"]) G[n] = () => {};
  });
  if (process.env.PLACE) {
    const root = new URL("../../../", require("url").pathToFileURL(__filename)).href;
    const { list } = await import(root + "js/th/list.js");
    const { site } = await import(root + "js/th/site.js");
    const place = list.find((q) => q.id === process.env.PLACE);
    const go = place.arrive || { x: 0, z: 40, yaw: 0 };
    const [E, N] = site(place).toCountry(go.x, go.z);
    const yaw = (((place.yaw || 0) + (go.yaw || 0)) * Math.PI) / 180;
    await p.addInitScript(
      (n) => sessionStorage.setItem("city-back", n),
      JSON.stringify({ mode: "foot", E, N, up: 0, yaw, pit: 0.1, d: 100, v: 0, hour: 10, tries: 0 }),
    );
  }
  await p.goto(url);
  await p.waitForFunction(
    () => document.querySelector("#load")?.classList.contains("done") ?? true,
    null,
    { timeout: 500000 },
  );
  await p.waitForTimeout(+process.env.WAIT * 1000 || (process.env.PLACE ? 60000 : 30000));
  if (walk) {
    await p.evaluate(() =>
      document.querySelector("#go button[data-t=walk]").click(),
    );
    await p.waitForTimeout(70000);
  }
  if (process.env.BACK)
    for (const [lon, lat] of [[97.964, 19.3], [100.5345, 13.7462]]) {
      await p.evaluate(async ([lon, lat]) => {
        const u = (f) => import(new URL("js/" + f, document.baseURI).href),
          { play } = await u("play/index.js"),
          { geo } = await u("land/frame.js");
        await play.dive(...geo(lon, lat), { mode: "foot", yaw: 0.5, found: true });
      }, [lon, lat]);
      await p.waitForTimeout(30000);
    }
  const s = await c.newCDPSession(p);
  const parts = [];
  s.on("HeapProfiler.addHeapSnapshotChunk", (e) => parts.push(e.chunk));
  await s.send("HeapProfiler.collectGarbage");
  await s.send("HeapProfiler.takeHeapSnapshot", { reportProgress: false });
  await b.close();
  const H = JSON.parse(parts.join(""));
  parts.length = 0;
  const {
      node_fields: nf,
      node_types: nt,
      edge_fields: ef,
      edge_types: et,
    } = H.snapshot.meta,
    N = H.nodes,
    E = H.edges,
    S = H.strings,
    F = nf.length,
    G = ef.length,
    n = N.length / F;
  const iT = nf.indexOf("type"),
    iN = nf.indexOf("name"),
    iS = nf.indexOf("self_size"),
    iE = nf.indexOf("edge_count");
  const first = new Uint32Array(n + 1);
  for (let i = 0, e = 0; i < n; i++) {
    first[i] = e;
    e += N[i * F + iE];
    first[i + 1] = e;
  }
  // breadth first from the root, strong edges only
  const from = new Int32Array(n).fill(-1),
    by = new Int32Array(n),
    q = [0];
  from[0] = 0;
  for (let h = 0; h < q.length; h++) {
    const i = q[h];
    for (let e = first[i]; e < first[i + 1]; e++) {
      const t = et[0][E[e * G]];
      if (t === "weak") continue;
      const to = E[e * G + 2] / F;
      if (from[to] < 0) {
        from[to] = i;
        by[to] = e;
        q.push(to);
      }
    }
  }
  const label = (e) => {
    const t = et[0][E[e * G]],
      v = E[e * G + 1];
    return t === "element" || t === "hidden" ? "[]" : S[v];
  };
  const sum = new Map();
  let all = 0,
    count = 0;
  for (let i = 0; i < n; i++) {
    const size = N[i * F + iS];
    if (S[N[i * F + iN]] !== "system / JSArrayBufferData") continue;
    all += size;
    count++;
    if (size < (+process.env.OVER || 2e5) || from[i] < 0) continue;
    const way = [];
    for (let k = i, z = 0; k && z < 14; z++) {
      way.unshift(label(by[k]));
      k = from[k];
      if (k) {
        const nm = S[N[k * F + iN]];
        if (nm && nm.length < 26 && !/^(Array|Object|system.*|)$/.test(nm))
          way.unshift("<" + nm + ">");
      }
    }
    const w = way
      .filter(
        (x) =>
          !/^(\[\]|buffer|backing_store|elements|properties|table|context|map|<Map>|<Set>|<.*Array>|<ArrayBuffer>|previous|extension|scope_info)$/.test(
            x,
          ),
      )
      .slice(-9)
      .join(".");
    const o = sum.get(w) || [0, 0];
    o[0] += size;
    o[1]++;
    sum.set(w, o);
  }
  console.log(name, "arrays", (all / 1e6) | 0, "MB in", count);
  [...sum]
    .sort((a, b) => b[1][0] - a[1][0])
    .slice(0, 45)
    .forEach(([w, [a, k]]) =>
      console.log(
        (a / 1e6).toFixed(1).padStart(7),
        String(k).padStart(5),
        w.slice(-170),
      ),
    );
})().catch(
  (e) => (console.log(name, "FAIL", e.message.slice(0, 300)), process.exit(1)),
);
