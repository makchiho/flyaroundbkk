// node tools/dev/memory/trap.cjs URL DIR [from] [to] : goes to all places of js/th/list.js and to the well-known ones of Bangkok, looks from above and then stands there on foot.
// Every array and every picture that the page has let go of carries a trap: whoever reads one is named, with the line. Also says what the log calls an error. Pictures go to DIR
const { chromium, devices } = require("playwright");
const [url, dir, from = 0, to = 999] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const c = await b.newContext({ ...devices["iPhone 15"], viewport: { width: 393, height: 400 }, deviceScaleFactor: 1 }),
    p = await c.newPage(),
    base = new URL(".", url).pathname,
    errors = [],
    late = [];
  p.on("pageerror", (e) => errors.push("thrown: " + e.message.slice(0, 200)));
  p.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 200)));
  await p.goto(url);
  await p.waitForFunction(() => document.querySelector("#load")?.classList.contains("done") ?? true, null, { timeout: 400000 });
  // the opening flight is handed over a little later, and would take the camera back
  await p.waitForTimeout(15000);
  const places = await p.evaluate(async (base) => {
    const { list } = await import(base + "js/th/list.js"),
      { play } = await import(base + "js/play/index.js"),
      { SPOTS, ll } = window.B,
      { O, toScene } = await import(base + "js/land/frame.js");
    const T = (window.__trap = { set: 0, read: {}, asked: {}, skip: 1 });
    const lay = (o, key, what) => {
      T.set++;
      let v = null;
      Object.defineProperty(o, key, {
        configurable: true,
        enumerable: true,
        get() {
          // (whoever really reads finds nothing and throws, which the log shows; this is for those who ask and go on in silence: a sample of them will do)
          if (v || --T.skip > 0) return v;
          T.skip = 1 + Math.random() * 400;
          // who asks whether it is still there may do so: js/doze.js, and what sends shapes ahead in js/engine.js. (Only its name is looked up at first:
          // thousands ask in every picture)
          const [limit, way] = [Error.stackTraceLimit, Error.prepareStackTrace];
          Error.stackTraceLimit = 3;
          Error.prepareStackTrace = (e, f) => f.map((q) => q.getFunctionName());
          const by = new Error().stack;
          Error.stackTraceLimit = limit;
          Error.prepareStackTrace = way;
          if (/^(work|sent|sendAhead|holders|open)$/.test(by[1])) return v;
          T.asked[by[1]] = (T.asked[by[1]] || 0) + 1;
          const at = new Error().stack.split("\n").slice(2, 5).join(" < ").replaceAll(location.origin + base, "");
          T.read[what + " " + at] = (T.read[what + " " + at] || 0) + 1;
          return v;
        },
        set: (n) => (v = n),
      });
    };
    const done = new WeakSet();
    window.__lay = () => {
      for (const o of window.B.E.scene.children) {
        const g = o.geometry;
        if (!g) continue;
        for (const a of [g.index, ...Object.values(g.attributes)]) {
          const d = a?.isInterleavedBufferAttribute ? a.data : a;
          if (d && !done.has(d) && Object.hasOwn(d, "array") && d.array === null) (done.add(d), lay(d, "array", o.name || "?"));
        }
      }
    };
    setInterval(window.__lay, 2000);
    window.__go = async (q, foot) => {
      const [x, z] = q.bkk ? toScene(q.E, q.N) : ll(q.lon, q.lat);
      if (foot) return play.enter("foot", { x, z, sudden: true });
      play.enter("map");
      window.B.C.set({ x, z, y: 8, d: 260, yaw: 0.6, pit: 0.4 });
    };
    const { standing } = await import(base + "js/th/index.js");
    window.__stands = (q) => {
      const o = standing.get(q.id);
      return (q.bkk || (o?.state === "on" && !o.rough)) && window.B.E.stands(window.B.C.t) > 0.97;
    };
    window.__at = () => {
      const q = play.mode === "foot" ? play.me : window.B.C.t;
      return [Math.round(q.x + O.x), Math.round(-q.z - O.z)];
    };
    return [...list.map((q) => ({ id: q.id, lon: q.lon, lat: q.lat })), ...SPOTS.map((s) => ({ id: "bkk-" + s[0], bkk: true, E: s[3], N: s[4] }))];
  }, base);
  const some = places.slice(+from, +to);
  for (const q of some) {
    const before = errors.length;
    await p.evaluate((q) => window.__go(q), q);
    // until what is made by hand there stands, and then until the card has had it
    const t = Date.now();
    let there = false;
    while (!there && Date.now() - t < 60000) {
      await p.waitForTimeout(1000);
      there = await p.evaluate((q) => window.__stands(q), q);
    }
    const took = Math.round((Date.now() - t) / 1000);
    if (!there) late.push(q.id);
    await p.waitForTimeout(4000);
    await p.screenshot({ path: `${dir}/${q.id}.png` });
    await p.evaluate((q) => window.__go(q, true), q);
    await p.waitForTimeout(6000);
    const { at, trap } = await p.evaluate(() => ({ at: window.__at(), trap: window.__trap }));
    console.log(q.id, "at", at.join(), there ? `stood after ${took} s` : "NEVER STOOD", "trapped", trap.set, "readers", Object.keys(trap.read).length, "errors", errors.slice(before, before + 3).join(" | ") || "none");
  }
  console.log(JSON.stringify((await p.evaluate(() => window.__trap)).read, null, 1));
  console.log("places", some.length, "errors", errors.length, "never stood:", late.join(" ") || "none");
  await b.close();
})().catch((e) => (console.log("FAIL", e.message.slice(0, 300)), process.exit(1)));
