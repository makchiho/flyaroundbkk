// node tools/dev/memory/lost.cjs URL DIR [mode ...] : takes the graphics card away from a phone's page (WEBGL_lose_context) in flight, on foot, at the wheel and over the map,
// each somewhere else in the country, and says where the page goes on after it has begun anew. `hidden`: while nobody looks; `killed`: the
// system closes the whole page without a word and the browser loads it again; `left`: an ordinary reload, which begins
// at the beginning. Pictures go to DIR
const { chromium, devices } = require("playwright");
const [url, dir, ...only] = process.argv.slice(2);
const RUNS = {
  fly: [98.9867, 18.7883, 9.5],
  foot: [98.3862, 7.8848, 11],
  drive: [102.8359, 16.4322, 16.5],
  map: [100.5587, 14.3569, 8],
  hidden: [98.9867, 18.7883, 15],
  killed: [98.9867, 18.7883, 15],
  left: [98.9867, 18.7883, 15],
};
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const base = new URL(".", url).pathname;
  let faults = 0;
  for (const [name, [lon, lat, hour]] of Object.entries(RUNS)) {
    if (only.length && !only.includes(name)) continue;
    const c = await b.newContext({ ...devices["iPhone 15"], deviceScaleFactor: 1 }),
      p = await c.newPage(),
      bad = [];
    let loads = 0,
      n = -1; // loads before the card went
    p.on("load", () => loads++);
    // (between the loss and the reload three.js still asks the card that has gone for its words)
    p.on("pageerror", (e) => loads === n || bad.push(e.message.slice(0, 160) + " " + (e.stack || "").split("\n").slice(1, 4).join(" < ")));
    p.on("console", (m) => m.type() === "error" && !/CONTEXT_LOST|context lost/i.test(m.text()) && bad.push(m.text().slice(0, 160)));
    const up = () => p.waitForFunction(() => window.B?.E && document.querySelector("#load")?.classList.contains("done"), null, { timeout: 400000 });
    const where = () =>
      p.evaluate(async (base) => {
        const { play } = await import(base + "js/play/index.js"),
          { O } = await import(base + "js/land/frame.js"),
          { E, mods } = window.B,
          q = play.mode === "foot" || play.mode === "drive" ? play.me : play.mode === "fly" ? mods.bird.state.p : window.B.C.t;
        return { mode: play.mode, ride: play.ride?.id, E: Math.round(q.x + O.x), N: Math.round(-q.z - O.z), up: Math.round(q.y), hour: +E.hour.toFixed(2), auto: mods.bird.flying() && mods.bird.state.auto, light: sessionStorage.getItem("city-light"), words: document.querySelector("#go")?.offsetParent !== null, cells: E.cells.size };
      }, base);
    const mode = /hidden|killed|left/.test(name) ? "foot" : name;
    // a page that is closed so does not hear of it
    await p.addInitScript(() => ["pagehide", "visibilitychange"].forEach((w) => addEventListener(w, (e) => window.__killed && e.stopImmediatePropagation(), true)));
    await p.goto(url);
    await up();
    await p.waitForTimeout(15000);
    await p.evaluate(
      async ([base, mode, lon, lat, hour]) => {
        const { play } = await import(base + "js/play/index.js"),
          { E, C, ll, mods } = window.B;
        // the opening flight is handed over a little after the city stands
        for (let i = 0; i < 60 && play.mode !== "fly"; i++) await new Promise((r) => setTimeout(r, 500));
        play.enter("map");
        const [x, z] = ll(lon, lat);
        C.set({ x, z, y: 10, d: 500, yaw: 0.8, pit: 0.45 });
        await new Promise((r) => setTimeout(r, 12000));
        E.setHour(hour);
        const [X, Z] = ll(lon, lat);
        if (mode === "fly") mods.bird.enter({ auto: false });
        if (mode === "foot" || mode === "drive") play.enter(mode, { x: X, z: Z, sudden: true, ride: "tuktuk" });
      },
      [base, mode, lon, lat, hour],
    );
    await p.waitForTimeout(20000);
    const was = await where();
    await p.screenshot({ path: `${dir}/${name}-0.png` });
    n = loads;
    if (name === "killed") await p.evaluate(() => ((window.__killed = true), location.reload()));
    else if (name === "left") await p.reload();
    else
    await p.evaluate((hidden) => {
      const look = (h) => (Object.defineProperty(document, "hidden", { configurable: true, get: () => h }), document.dispatchEvent(new Event("visibilitychange")));
      const card = document.querySelector("#c").getContext("webgl2").getExtension("WEBGL_lose_context");
      if (hidden) look(true);
      card.loseContext();
      if (hidden) setTimeout(() => look(false), 3000);
    }, name === "hidden");
    await p.waitForTimeout(400);
    const t = Date.now();
    while (loads === n && Date.now() - t < 30000) await p.waitForTimeout(100);
    await up();
    await p.waitForTimeout(45000);
    const now = await where();
    await p.screenshot({ path: `${dir}/${name}-1.png` });
    const off = Math.round(Math.hypot(was.E - now.E, was.N - now.N)),
      // what must hold; a tuk-tuk in the air has flown on meanwhile, whoever walks stands exactly where they stood
      must = name === "left" ? { "the opening flight": now.mode === "fly" && now.auto } : {
        "loaded once": loads === n + 1,
        "the same mode": now.mode === was.mode,
        "the same place": off < (mode === "fly" ? 3000 : mode === "foot" ? 3 : 60),
        "the same hour": Math.abs(now.hour - was.hour) < 0.2,
        "no error": !bad.length,
      },
      broken = Object.keys(must).filter((k) => !must[k]),
      ok = !broken.length;
    if (!ok) faults++;
    console.log(name, ok ? "ok" : "FAULT, not " + broken.join(", not "), `${off} m off, loaded ${loads - n} time(s)`, "\n  was", JSON.stringify(was), "\n  now", JSON.stringify(now), bad.slice(0, 3).join(" | "));
    await c.close();
  }
  await b.close();
  console.log(faults ? `lost: ${faults} FAULTS` : "lost ok");
})().catch((e) => (console.log("FAIL", e.message.slice(0, 300)), process.exit(1)));
