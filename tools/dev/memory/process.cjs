// node tools/dev/memory/process.cjs URL [seconds] : what the process of the page consists of beyond its scripts and arrays, by the browser's own account (memory-infra), in MB,
// as a phone's page in the first flight. Every worker with its name, what the allocators hold, and what the system says the process takes up
const { chromium, devices } = require("playwright");
const fs = require("fs");
const [url, secs = 95] = process.argv.slice(2);
const mb = (n) => (n / 1048576).toFixed(1);
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const c = await b.newContext({ ...devices["iPhone 15"], deviceScaleFactor: 1 }),
    p = await c.newPage(),
    names = [];
  p.on("worker", (w) => names.push(w.url().split("/").slice(-2).join("/").slice(0, 60)));
  await p.goto(url);
  await p.waitForFunction(() => document.querySelector("#load")?.classList.contains("done") ?? true, null, { timeout: 500000 });
  await p.waitForTimeout(+secs * 1000);
  const s = await b.newBrowserCDPSession(),
    events = [];
  s.on("Tracing.dataCollected", (e) => events.push(...e.value));
  const over = new Promise((r) => s.once("Tracing.tracingComplete", r));
  await s.send("Tracing.start", { transferMode: "ReportEvents", traceConfig: { includedCategories: ["disabled-by-default-memory-infra"], excludedCategories: ["*"], memoryDumpConfig: { triggers: [] } } });
  const { success } = await s.send("Tracing.requestMemoryDump", { deterministic: true, levelOfDetail: "detailed" });
  await s.send("Tracing.end");
  await over;
  const { processInfo } = await s.send("SystemInfo.getProcessInfo"),
    big = processInfo.filter((q) => q.type === "renderer").map((q) => [q.id, +/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${q.id}/status`, "utf8"))[1]]).sort((a, b) => b[1] - a[1])[0][0];
  // what kind of pages
  const kinds = {};
  let kind = "";
  for (const l of fs.readFileSync(`/proc/${big}/smaps`, "utf8").split("\n")) {
    const m = /^[0-9a-f]+-[0-9a-f]+ (\S+) \S+ \S+ \S+\s*(.*)$/.exec(l);
    if (m) kind = m[2] ? m[2].replace(/^.*\//, "").replace(/[:.]?[0-9a-f]{6,}.*$/, "").slice(0, 50) : m[1].includes("x") ? "(no name, code)" : "(no name)";
    const q = /^Pss:\s+(\d+)/.exec(l);
    if (q) kinds[kind] = (kinds[kind] || 0) + +q[1] / 1024;
  }
  console.log("dump", success, "process", big, "\npages (shared ones by share):", Object.entries(kinds).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(", "));
  const all = {};
  for (const e of events) if (e.ph === "v" && e.pid === big) Object.assign(all, e.args.dumps?.allocators || {}), e.args.dumps?.process_totals && console.log("resident", mb(parseInt(e.args.dumps.process_totals.resident_set_bytes || "0", 16)));
  const size = (k) => { const a = all[k]?.attrs, v = a?.effective_size || a?.size; return v ? parseInt(v.value, 16) : 0; };
  console.log("workers started", names.length);
  const rows = Object.keys(all).map((k) => [k, size(k)]).filter(([, v]) => v > 1.5e6).sort((a, b) => b[1] - a[1]);
  for (const [k, v] of rows.filter(([k]) => k.split("/").length <= 5).slice(0, 90)) console.log(mb(v).padStart(8), k);
  await b.close();
})().catch((e) => (console.log("FAIL", e.message.slice(0, 300)), process.exit(1)));
