// node tools/dev/memory/travel.cjs URL NAME [rounds] [seconds a place] : ten places of the country one after the other, again and again, on a phone's page. What it holds
// (MB) at each, and after every round in the first place: that must not grow from round to round
const { chromium, devices } = require("playwright");
const [url, name, rounds = 3, secs = 14] = process.argv.slice(2);
const PLACES = {
  siam: [100.5345, 13.7462],
  ayutthaya: [100.5587, 14.3569],
  "chiang mai": [98.9867, 18.7883],
  "mae hong son": [97.964, 19.3],
  sukhothai: [99.7036, 17.0169],
  "nong khai": [102.743, 17.8783],
  phimai: [102.4937, 15.2209],
  pattaya: [100.8722, 12.929],
  phuket: [98.2965, 7.8965],
  samui: [100.0136, 9.512],
};
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const c = await b.newContext({ ...devices["iPhone 15"], deviceScaleFactor: 1 }),
    p = await c.newPage();
  let bad = 0;
  p.on("pageerror", (e) => bad++ < 5 && console.log("error:", e.message.slice(0, 200)));
  p.on("console", (m) => m.type() === "error" && bad++ < 5 && console.log("error:", m.text().slice(0, 200)));
  await p.goto(url);
  await p.waitForFunction(() => document.querySelector("#load")?.classList.contains("done") ?? true, null, { timeout: 500000 });
  const s = await c.newCDPSession(p);
  await s.send("HeapProfiler.enable");
  await p.waitForTimeout(15000);
  // the first flight holds the camera: only the map lets go of it
  const base = new URL(".", url).pathname;
  await p.evaluate(async (base) => (await import(base + "js/play/index.js")).play.enter("map"), base);
  await p.waitForTimeout(4000);
  const off = (at) =>
    p.evaluate(
      ([lon, lat]) => {
        const [x, z] = window.B.ll(lon, lat),
          c = window.B.E.camera.position;
        return Math.round(Math.hypot(c.x - x, c.z - z));
      },
      at,
    );
  for (let r = 1; r <= +rounds; r++) {
    const row = [];
    for (const [n, at] of [...Object.entries(PLACES), ["siam again", PLACES.siam]]) {
      await p.evaluate(([lon, lat]) => {
        const { C, ll } = window.B,
          [x, z] = ll(lon, lat);
        C.set({ x, z, y: 10, d: 300, yaw: 0.4, pit: 0.35 });
      }, at);
      await p.waitForTimeout(secs * 1000);
      const far = await off(at);
      if (far > 2000) throw new Error(`not in ${n} but ${far} m away`);
      await s.send("HeapProfiler.collectGarbage");
      const h = await s.send("Runtime.getHeapUsage");
      row.push(`${n} ${(h.usedSize / 1e6) | 0}+${(h.backingStorageSize / 1e6) | 0}`);
    }
    console.log(name, "round", r, row.join(", "));
  }
  console.log(name, "errors", bad);
  await b.close();
})().catch((e) => (console.log(name, "FAIL", e.message.slice(0, 300)), process.exit(1)));
