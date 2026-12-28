// node tools/dev/memory/phone.cjs URL [start MB] [on foot MB] : a phone's page (iPhone 14, drawn by the processor) must not need more memory than
// that at any moment, and when the system has closed it all the same it begins once more, lighter, says why, and gives up after the third time.
// The memory is what the page's own process holds, the graphics side not counted. The live Bangkok needs 1092 MB, and phones carry that.
const fs = require("fs");
const { chromium, devices } = require("playwright");
const [url, most = 1110, foot = 1150] = process.argv.slice(2);
const ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
const phone = { ...devices["iPhone 14"], defaultBrowserType: undefined };
const bad = [];
const check = (ok, what) => (console.log(ok ? "ok  " : "BAD ", what), ok || bad.push(what));
async function again() {
  const b = await chromium.launch({ args: ARGS });
  const c = await b.newContext(phone);
  for (const [light, last] of [
    [0, "was closed after 41 s (walking)"],
    [1, "lost the graphics card after 12 s (while loading 60%)"],
    [2, "was closed after 9 s (while loading 20%)"],
  ]) {
    const p = await c.newPage();
    let loads = 0;
    p.on("load", () => loads++);
    await p.addInitScript(
      ([light, last]) => {
        if (sessionStorage.getItem("tried")) return;
        for (const [k, v] of Object.entries({ tried: 1, "city-up": 1, "city-light": light, "city-when": Date.now(), "city-step": last })) sessionStorage.setItem(k, v);
      },
      [light, last],
    );
    await p.goto(url);
    await p.waitForTimeout(6000);
    const r = await p.evaluate(() => ({
      light: sessionStorage.getItem("city-light"),
      why: document.querySelector("#loadWhy").textContent,
      text: document.querySelector("#loadText").textContent,
      begun: !!window.B,
    }));
    if (light < 2) check(loads === 1 && +r.light === light + 1 && r.why.includes(last), `closed with light ${light}: ${loads} start, "${r.why}"`);
    else check(loads === 1 && !r.begun && /cannot hold/.test(r.text), `closed for the third time: ${loads} start, "${r.text}"`);
    await p.close();
  }
  await b.close();
}
async function memory() {
  const b = await chromium.launch({ args: ARGS });
  const p = await (await b.newContext(phone)).newPage();
  const mine = (await (await b.newBrowserCDPSession()).send("SystemInfo.getProcessInfo")).processInfo.filter((q) => q.type === "renderer").map((q) => q.id);
  const now = () => Math.max(...mine.map((id) => +(/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${id}/status`, "utf8"))?.[1] || 0) / 1024));
  let peak = 0;
  const watch = setInterval(() => (peak = Math.max(peak, now())), 100);
  await p.goto(url, { waitUntil: "commit" });
  await p.waitForFunction(() => document.querySelector("#load")?.classList.contains("done"), null, { timeout: 100000, polling: 500 });
  await p.waitForTimeout(3000);
  check(peak <= most, `start: ${Math.round(peak)} MB, no more than ${most}`);
  peak = 0;
  await p.evaluate(() => document.querySelector("#go button[data-t=walk]").click());
  await p.waitForTimeout(70000); // the surroundings are built between 20 and 60 s, and that is the highest moment
  check(peak <= foot, `on foot: ${Math.round(peak)} MB, no more than ${foot}`);
  clearInterval(watch);
  await b.close();
}
again()
  .then(memory)
  .catch((e) => bad.push(e.message.slice(0, 300)))
  .then(() => {
    console.log(bad.length ? "FAIL " + bad.join("; ") : "phone ok");
    process.exit(bad.length ? 1 : 0);
  });
