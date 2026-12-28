// NODE_PATH=$(npm root -g) node tools/dev/memory/phone-places.cjs URL OUT [id ...] : famous places all over the country as a phone (iPhone 14, drawn by
// the processor) sees them: does each get made, how long does that take, and how much does the page hold? Pictures: OUT-id.png
// HOUR=19 DAY=0: the hour, and the weekday (0 = Sunday), for the markets; WITH=id: waits until that place stands as well; WALK=20: then walks
// ahead for so many seconds, says how far that went, and takes OUT-id-walk.png; TURN=90: turned so many degrees to the right first
const fs = require("fs");
const { chromium, devices } = require("playwright");
const [url, out, ...ids] = process.argv.slice(2);
const want = ids.length ? ids : ["phumin", "si-sanphet", "phuket-old-town"];
(async () => {
  const root = new URL("../../../", require("url").pathToFileURL(__filename)).href;
  const { list } = await import(root + "js/th/list.js");
  const { site } = await import(root + "js/th/site.js");
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const cdp = await b.newBrowserCDPSession();
  let bad = 0;
  // without the photographs at half their size a phone's page loads the large ones, and every number here comes out too high
  if (!(await fetch(new URL('th/half/g0.webp', url)).catch(() => ({}))).ok) console.log('no th/half: run tools/half.py first, else the MB are too high');
  for (const id of want) {
    const place = list.find((p) => p.id === id);
    if (!place) throw new Error("no such place: " + id);
    const c = await b.newContext({ ...devices["iPhone 14"], defaultBrowserType: undefined });
    const p = await c.newPage();
    p.setDefaultTimeout(200e3);
    const wrong = new Set();
    p.on("pageerror", (e) => wrong.add(e.message.slice(0, 200)));
    p.on("console", (m) => m.type() === "error" && wrong.add(m.text().slice(0, 200)));
    const t0 = Date.now();
    const s = () => Math.round((Date.now() - t0) / 1000);
    let peak = 0;
    const mine = async () => {
      const q = (await cdp.send("SystemInfo.getProcessInfo")).processInfo.filter((r) => r.type === "renderer").map((r) => r.id);
      for (const n of q)
        try {
          peak = Math.max(peak, +(/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${n}/status`, "utf8"))?.[1] || 0) / 1024);
        } catch {}
    };
    const watch = setInterval(mine, 300);
    // the page opens in Bangkok, but for somebody it had to begin anew for (js/again.js): that one stands where they were, here at the place's gate
    const go = place.arrive || { x: 0, z: 40, yaw: 0 };
    const [E, N] = site(place).toCountry(go.x, go.z);
    const yaw = (((place.yaw || 0) + (go.yaw || 0) + +(process.env.TURN || 0)) * Math.PI) / 180;
    await p.addInitScript(
      (n) => sessionStorage.setItem("city-back", n),
      JSON.stringify({ mode: "foot", E, N, up: 0, yaw, pit: 0.1, d: 100, v: 0, hour: +(process.env.HOUR || 10), tries: 0 }),
    );
    if (process.env.DAY)
      await p.addInitScript((day) => {
        const was = Date.prototype.getUTCDay,
          more = day - was.call(new Date(Date.now() + 7 * 3600e3)) + 7;
        Date.prototype.getUTCDay = function () {
          return (was.call(this) + more) % 7;
        };
      }, +process.env.DAY);
    await p.goto(url);
    await p.waitForFunction(() => document.querySelector("#load")?.classList.contains("done"), null, { polling: 500 });
    const up = s();
    // its work has come and is done; a place that never gets a turn keeps its work in the queue
    const left = () => p.evaluate((n) => Object.entries(window.B.queue().left).filter(([k]) => k.startsWith(n)).reduce((a, [, v]) => a + v, 0), "th:" + id);
    const took = () => p.evaluate((n) => Object.entries(window.B.queue().took).filter(([k]) => k.startsWith(n)).reduce((a, [, v]) => a + v[1], 0), "th:" + id);
    let rest = 0;
    while (rest < 3 && s() < 190) {
      await p.waitForTimeout(3000);
      const [done, more] = [await took(), await left()];
      rest = done && !more ? rest + 1 : 0;
      if (process.env.LOUD) console.log(`  ${s()} s: ${done} done, ${more} left`);
    }
    const jobs = [await took(), await left()];
    if (process.env.WITH)
      await p
        .waitForFunction(async (id) => (await import(new URL("js/th/index.js", location.href).href)).standing.has(id), process.env.WITH, { polling: 2000, timeout: 200e3 })
        .then(() => p.waitForTimeout(25e3), () => wrong.add(process.env.WITH + " does not stand"));
    // that beginning knows no height, and may have looked for a spot of its own beside the road: once more, the way visitors of a place arrive
    await p.evaluate(
      async ([E, N, yaw, id, y]) => {
        const { play, toScene } = window.B.mods.play; // not by its file: the packed page has none of that name
        const [x, z] = toScene(E, N);
        play.enter("foot", { x, z, yaw, spot: { id, y } });
      },
      [E, N, yaw, id, (go.y || 0) + 0.1],
    );
    await p.waitForTimeout(3000);
    // whoever has just arrived stands behind a veil until the houses round them are there: no picture of that
    await p.waitForFunction(() => ![...document.querySelectorAll("[role=status]")].some((e) => +e.style.opacity > 0), null, { polling: 1000, timeout: 120e3 }).catch(() => wrong.add("still waiting after two minutes more"));
    await p.waitForTimeout(4000);
    // and do they stand at the gate, or was that spot taken?
    const from = await p.evaluate(
      async ([E, N]) => {
        const { play, O } = window.B.mods.play;
        return Math.hypot(play.me.x + O.x - E, -(play.me.z + O.z) - N);
      },
      [E, N],
    );
    await p.screenshot({ path: `${out}-${id}.png`, timeout: 200e3 });
    let far = "";
    if (process.env.WALK) {
      const at = () => p.evaluate(async () => {
        const { me } = (await import(new URL("js/play/index.js", location.href).href)).play;
        return [me.x, me.z];
      });
      const a = await at(), way = []; // prettier-ignore
      await p.keyboard.down("w");
      for (let i = 0; i < +process.env.WALK; i++) {
        await p.waitForTimeout(1000);
        const b = await at();
        way.push(Math.round(Math.hypot(b[0] - a[0], b[1] - a[1])));
      }
      await p.keyboard.up("w");
      far = `, walked ${way.join(" ")} m`;
      await p.screenshot({ path: `${out}-${id}-walk.png`, timeout: 200e3 });
    }
    clearInterval(watch);
    const ok = rest >= 3 && !wrong.size;
    if (!ok) bad++;
    console.log(ok ? "ok  " : "BAD ", id, `up after ${up} s, made after ${s()} s, ${jobs[0]} pieces of work done, ${jobs[1]} left, page ${Math.round(peak)} MB at most, stands ${from.toFixed(1)} m from the gate${far}`, [...wrong].join(" | "));
    await c.close();
  }
  await b.close();
  console.log(bad ? `${bad} places missing or with faults` : "all places come on a phone");
  process.exit(bad ? 1 : 0);
})().catch((e) => (console.log("FAIL", e.message.slice(0, 300)), process.exit(1)));
