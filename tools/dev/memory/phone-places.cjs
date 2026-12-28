// NODE_PATH=$(npm root -g) node tools/dev/memory/phone-places.cjs URL OUT [id ...] : famous places all over the country as a phone (iPhone 14, drawn by
// the processor) sees them: does each get made, how long does that take, and how much does the page hold? Pictures: OUT-id.png
// HOUR=19 DAY=0: the hour, and the weekday (0 = Sunday), for the markets; WITH=id: waits until that place stands as well; WALK=20: then walks
// AT=x,z,yaw[,y]: stands there instead of at the gate; WHAT=30: the thirty dearest things of one frame, and scripts and arrays after a clean-up
// ahead for so many seconds, says how far that went, and takes OUT-id-walk.png; TURN=90: turned so many degrees to the right first
// WIDE=1: a computer, 1600 x 900, instead of the phone
const fs = require("fs");
const { chromium, devices } = require("playwright");
const [url, out, ...ids] = process.argv.slice(2);
const want = ids.length ? ids : ["phumin", "si-sanphet", "phuket-old-town"];
(async () => {
  const root = new URL("../../../", require("url").pathToFileURL(__filename)).href;
  const { list } = await import(root + "js/th/list.js");
  const { site } = await import(root + "js/th/site.js");
  const b = await chromium.launch({
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
  });
  const cdp = await b.newBrowserCDPSession();
  let bad = 0;
  // without the photographs at half their size a phone's page loads the large ones, and every number here comes out too high
  if (!(await fetch(new URL("th/half/g0.webp", url)).catch(() => ({}))).ok)
    console.log("no th/half: run tools/half.py first, else the MB are too high");
  for (const id of want) {
    const place = list.find((p) => p.id === id);
    if (!place) throw new Error("no such place: " + id);
    const c = await b.newContext(process.env.WIDE ? { viewport: { width: 1600, height: 900 } } : { ...devices["iPhone 14"], defaultBrowserType: undefined });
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
    const at = (process.env.AT || "").split(",").map(Number),
      go = at.length > 2 ? { x: at[0], z: at[1], yaw: at[2], y: at[3] } : place.arrive || { x: 0, z: 40, yaw: 0 };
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
    const left = () =>
      p.evaluate(
        (n) =>
          Object.entries(window.B.queue().left)
            .filter(([k]) => k.startsWith(n))
            .reduce((a, [, v]) => a + v, 0),
        "th:" + id,
      );
    const took = () =>
      p.evaluate(
        (n) =>
          Object.entries(window.B.queue().took)
            .filter(([k]) => k.startsWith(n))
            .reduce((a, [, v]) => a + v[1], 0),
        "th:" + id,
      );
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
        .waitForFunction(
          async (id) => (await import(new URL("js/th/index.js", location.href).href)).standing.has(id),
          process.env.WITH,
          { polling: 2000, timeout: 200e3 },
        )
        .then(
          () => p.waitForTimeout(25e3),
          () => wrong.add(process.env.WITH + " does not stand"),
        );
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
    await p
      .waitForFunction(() => ![...document.querySelectorAll("[role=status]")].some((e) => +e.style.opacity > 0), null, {
        polling: 1000,
        timeout: 120e3,
      })
      .catch(() => wrong.add("still waiting after two minutes more"));
    await p.waitForTimeout(4000);
    // and do they stand at the gate, or was that spot taken?
    const from = await p.evaluate(
      async ([E, N]) => {
        const { play, O } = window.B.mods.play;
        return Math.hypot(play.me.x + O.x - E, -(play.me.z + O.z) - N);
      },
      [E, N],
    );
    const now = await p.evaluate((n) => { const { calls, tris } = window.B.E.stat, t = Object.entries(window.B.queue().took).filter(([k]) => k.startsWith(n)); return [calls, tris, t.reduce((a, [, v]) => a + v[0], 0)]; }, "th:" + id); // prettier-ignore
    const rest_ = async () => { let m = 0; for (const r of (await cdp.send("SystemInfo.getProcessInfo")).processInfo) if (r.type === "renderer") try { m = Math.max(m, +(/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${r.id}/status`, "utf8"))?.[1] || 0) / 1024); } catch {} return m; }; // prettier-ignore
    const card = `frame ${now[0]} calls ${(now[1] / 1e6).toFixed(2)} M triangles, its own work ${Math.round(now[2])} ms, page now ${Math.round(await rest_())} MB`;
    {
      // who draws the triangles of one frame (every pass of it), and what is left after a clean-up
      const F = await p.evaluate(async (most) => {
        const { renderer } = window.B.E, R = renderer.info.render, was = renderer.renderBufferDirect, sum = new Map();
        const name = (o) => { const way = []; for (let q = o; q && way.length < 3; q = q.parent) if (q.name) way.unshift(q.name); return way.join(" / ") || `${o.type} ${o.material?.name || o.material?.type || ""}`; };
        renderer.renderBufferDirect = function (cam, sc, geo, mat, o, group) {
          const n = R.triangles, c = R.calls;
          was.call(this, cam, sc, geo, mat, o, group);
          const k = `${cam.isOrthographicCamera ? "SHADOW " : ""}${name(o)}`, v = sum.get(k) || [0, 0];
          v[0] += R.triangles - n; v[1] += R.calls - c; sum.set(k, v);
        };
        const f0 = R.frame;
        for (let i = 0; i < 400 && R.frame === f0; i++) await new Promise((r) => setTimeout(r, 25));
        sum.clear();
        const each = []; let last = window.B.E.stat.drawn, dear = [0, null]; // prettier-ignore
        const copy = () => new Map([...sum].map(([k, v]) => [k, [...v]])); let before = copy(); // prettier-ignore
        const d0 = window.B.E.stat.drawn;
        for (let i = 0; i < 6000 && last < d0 + 30; i++) {
          await new Promise((r) => setTimeout(r, 5));
          if (window.B.E.stat.drawn === last) continue;
          const k = window.B.E.stat.drawn - last, now = copy(); // prettier-ignore
          let t = 0, c = 0; // prettier-ignore
          for (const [q, v] of now) { const w = before.get(q) || [0, 0]; t += v[0] - w[0]; c += v[1] - w[1]; } // prettier-ignore
          last += k; before = now; each.push([t / k, c / k]); // prettier-ignore
        }
        const n = last - d0, by = (i) => each.map((e) => e[i]).sort((a, b) => a - b);
        renderer.renderBufferDirect = was;
        const [T, K] = [by(0), by(1)], own = [...sum].filter(([k]) => k.includes('th:')).reduce((a, [, v]) => a + v[0], 0) / n;
        return { n, mid: [T[T.length >> 1], K[K.length >> 1]], most: [T.at(-1), K.at(-1)], own, rows: [...sum].map(([k, [t, c]]) => [k, t / n, c / n]).sort((a, b) => b[1] - a[1]).slice(0, most) };
      }, +(process.env.WHAT || 0)); // prettier-ignore
      for (const [k, t, c] of F.rows)
        console.log(`    ${(t / 1e3).toFixed(0).padStart(5)}k ${c.toFixed(1).padStart(5)} calls  ${k}`);
      const s = await c.newCDPSession(p);
      await s.send("HeapProfiler.collectGarbage");
      const h = await s.send("Runtime.getHeapUsage");
      const M = (n) => (n / 1e6).toFixed(2);
      console.log(
        `    ${id}: ${F.n} frames, middle ${M(F.mid[0])} M ${F.mid[1].toFixed(0)} calls, dearest ${M(F.most[0])} M ${F.most[1].toFixed(0)} calls, the place's own ${(F.own / 1e3).toFixed(0)}k; after a clean-up: scripts ${(h.usedSize / 1e6).toFixed(0)} MB, arrays ${((h.backingStorageSize || 0) / 1e6).toFixed(0)} MB, page ${Math.round(await rest_())} MB`,
      );
    }
    await p.screenshot({ path: `${out}-${id}.png`, timeout: 200e3 });
    let far = "";
    if (process.env.WALK) {
      const at = () =>
        p.evaluate(async () => {
          const { me } = window.B.mods.play.play;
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
    console.log(
      ok ? "ok  " : "BAD ",
      id,
      `up after ${up} s, made after ${s()} s, ${jobs[0]} pieces of work done, ${jobs[1]} left, page ${Math.round(peak)} MB at most, ${card}, stands ${from.toFixed(1)} m from the gate${far}`,
      [...wrong].join(" | "),
    );
    await c.close();
  }
  await b.close();
  console.log(bad ? `${bad} places missing or with faults` : "all places come on a phone");
  process.exit(bad ? 1 : 0);
})().catch((e) => (console.log("FAIL", e.message.slice(0, 300)), process.exit(1)));
