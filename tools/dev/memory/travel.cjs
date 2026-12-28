// node tools/dev/memory/travel.cjs URL NAME [rounds] [seconds a place] [map | fly | foot] [round in which the card is lost] : ten places of the country one after the
// other, again and again, on a phone's page. For each: where the page says it is, how far that is from where it was sent, and what it holds (MB, scripts + arrays).
// After every round it is in the first place again: that must not grow from round to round. Also counts lost shapes,
// those sent to the card after their arrays have gone, and everything the log calls an error
// TOUR=5: only five of them, those of the long journeys (siam, yaowarat, chiang mai, patong, khao yai). GROW=60: fails if the page's process holds so
// many MB more at the end of the last round than at the end of the one before. The process: MB it alone holds, after a cleaning
const fs = require("fs");
const { chromium, devices } = require("playwright");
const [url, name, rounds = 3, secs = 14, mode = "map", loss = 0] = process.argv.slice(2);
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
const FIVE = { siam: PLACES.siam, yaowarat: [100.5095, 13.7405], "chiang mai": PLACES["chiang mai"], patong: [98.2965, 7.8965], "khao yai": [101.372, 14.4386] },
  WAY = process.env.TOUR ? FIVE : PLACES,
  ends = [];
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const bs = await b.newBrowserCDPSession(),
    anon = async () => {
      const ids = (await bs.send("SystemInfo.getProcessInfo")).processInfo.filter((q) => q.type === "renderer").map((q) => q.id);
      return Math.round(Math.max(...ids.map((i) => +(/RssAnon:\s+(\d+)/.exec(fs.readFileSync(`/proc/${i}/status`, "utf8"))?.[1] || 0) / 1024)));
    };
  const c = await b.newContext({ ...devices["iPhone 15"], deviceScaleFactor: 1 }),
    p = await c.newPage(),
    base = new URL(".", url).pathname;
  let bad = 0,
    gone = false;
  const err = (t) => gone || (bad++ < 8 && console.log("error:", t.slice(0, 200)));
  p.on("pageerror", (e) => err(e.message));
  p.on("console", (m) => m.type() === "error" && err(m.text()));
  const up = async () => {
    await p.waitForFunction(() => window.B?.E && document.querySelector("#load")?.classList.contains("done"), null, { timeout: 500000 });
    // the first flight is handed over a little later, and holds the camera until something else begins
    await p.evaluate(async (base) => {
      const { play } = await import(base + "js/play/index.js"),
        { toCountry } = await import(base + "js/land/frame.js");
      for (let i = 0; i < 60 && play.mode === "map"; i++) await new Promise((r) => setTimeout(r, 500));
      window.__go = async (at, mode) => {
        const { C, ll, mods } = window.B;
        play.enter("map");
        let [x, z] = ll(...at);
        C.set({ x, z, y: 10, d: 300, yaw: 0.4, pit: 0.35 });
        if (mode === "map") return;
        // at once, as js/play/hud/panels.js does: a moment later the camera glides
        if (mode === "fly") return mods.bird.enter({ auto: false });
        await new Promise((r) => setTimeout(r, 1500));
        [x, z] = ll(...at); // the middle of the scene may have moved along
        play.enter("foot", { x, z, sudden: true });
      };
      window.__is = (at) => {
        const { C, ll, mods, E } = window.B,
          q = play.mode === "foot" ? play.me : play.mode === "fly" ? mods.bird.state.p : C.t,
          [x, z] = ll(...at),
          [e, n] = toCountry(q.x, q.z);
        return { mode: play.mode, e: Math.round(e), n: Math.round(n), off: Math.round(Math.hypot(q.x - x, q.z - z)), lost: window.__empty };
      };
    }, base);
  };
  // a shape that is wanted again after its arrays have gone reaches the card with nothing
  await p.addInitScript(() => {
    window.__empty = 0;
    const G = WebGL2RenderingContext.prototype;
    for (const [w, i] of [["bufferData", 1], ["bufferSubData", 2]]) {
      const was = G[w];
      G[w] = function (...a) {
        if (a[i] === null || a[i] === undefined) window.__empty++;
        return was.apply(this, a);
      };
    }
  });
  await p.goto(url);
  await up();
  const s = await c.newCDPSession(p);
  await s.send("HeapProfiler.enable");
  for (let r = 1; r <= +rounds; r++) {
    for (const [n, at] of [...Object.entries(WAY), ["siam again", PLACES.siam]]) {
      await p.evaluate(([at, mode]) => window.__go(at, mode), [at, mode]);
      await p.waitForTimeout(secs * 1000);
      let q = await p.evaluate((at) => window.__is(at), at);
      if (r === +loss && n === "sukhothai") {
        gone = true;
        const t = Date.now();
        await Promise.all([p.waitForEvent("load", { timeout: 60000 }), p.evaluate(() => document.querySelector("#c").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext())]);
        gone = false;
        await up();
        await p.waitForTimeout(25000);
        const o = q;
        q = await p.evaluate((at) => window.__is(at), at);
        console.log(name, `the card was lost at E ${o.e} N ${o.n} (${o.mode}); ${Math.round((Date.now() - t) / 1000)} s later: E ${q.e} N ${q.n} (${q.mode})`);
      }
      await s.send("HeapProfiler.collectGarbage");
      const h = await s.send("Runtime.getHeapUsage"),
        [js, ar] = [Math.round(h.usedSize / 1e6), Math.round(h.backingStorageSize / 1e6)],
        mb = await anon(),
        m = await p.evaluate(() => window.B.E.renderer?.info.memory);
      if (n === "siam again") ends.push(mb);
      console.log(name, "round", r, n.padEnd(12), q.mode, `E ${q.e} N ${q.n}, ${q.off} m from there:`, `${js}+${ar} = ${js + ar}, process ${mb}`, m ? `${m.geometries} shapes ${m.textures} pictures` : "", q.lost ? `LOST SHAPES ${q.lost}` : "");
      if (q.off > (mode === "fly" ? 4000 : 500) || q.mode !== mode) throw new Error(`not in ${n} but ${q.off} m away, ${q.mode}`);
    }
  }
  console.log(name, "errors", bad, "| back at the start, process after each round:", ends.join(" "));
  const more = ends.at(-1) - ends.at(-2);
  if (process.env.GROW && ends.length > 1 && more > +process.env.GROW) throw new Error(`the last round left ${more} MB behind`);
  await b.close();
})().catch((e) => (console.log(name, "FAIL", e.message.slice(0, 300)), process.exit(1)));
