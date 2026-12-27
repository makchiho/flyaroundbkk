// First come, first served for the two picture slots. One ticket per checkout; a job that gives up keeps its place for 5 minutes.
const fs = require('fs'), path = require('path'), os = require('os');
const L = path.join(__dirname, 'slots'), Q = path.join(L, 'q');
fs.mkdirSync(Q, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const alive = (p) => { try { process.kill(p, 0); return true; } catch { return false; } };
const read = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
let mine = null;
exports.free = () => { if (mine) try { fs.unlinkSync(mine); } catch {} mine = null; };
// light: a test page of its own (tools/page.js) has one slot apart, so it need not wait for pictures of whole cities
exports.slot = async (co, light = false) => {
  const key = path.join(Q, co.replace(/\W+/g, '_') + (light ? '.light' : '') + '.json'), late = 0;
  let said = 0, t0 = 0, first = 0;
  for (;;) {
    const now = Date.now(), old = read(key);
    if (old && old.pid !== process.pid && alive(old.pid) && now - old.beat < 5000) { await sleep(1500); continue; } // one ticket per checkout: a second job waits for the first
    t0 = old && now - old.beat < 3e5 ? old.t0 : t0 || now + late;
    fs.writeFileSync(key + process.pid, JSON.stringify({ t0, pid: process.pid, beat: now }));
    fs.renameSync(key + process.pid, key);
    const line = fs.readdirSync(Q).filter((f) => f.endsWith('.json') && f.endsWith('.light.json') === light).map((f) => read(path.join(Q, f))).filter((q) => q && now - q.beat < 5000 && alive(q.pid)).sort((a, b) => a.t0 - b.t0);
    const pos = line.findIndex((q) => q.pid === process.pid);
    if (now - said > 6e4) { said = now; console.log(`queue: place ${pos + 1} of ${line.length}. Waiting longer than 110 s is normal here (tools/dev/queue.js): run it in the background, up to 20 minutes, one job per checkout. First come, first served; your place is kept for 5 minutes if the job is cut off.`); }
    // enough memory left (MB)? A whole city takes about 3 GB; without it the system kills the browser. Who comes first waits at most 6 minutes for it.
    if (pos === 0 && !first) first = now;
    const room = +(/MemAvailable:\s+(\d+)/.exec(fs.readFileSync('/proc/meminfo', 'utf8')) || [0, 0])[1] / 1024 > (light ? 2600 : 4200) || (first && now - first > 36e4);
    if (pos < 2 && room)
      for (let i = light ? 8 : 0; i < (light ? 10 : 2); i++) {
        const f = path.join(L, 's' + i);
        try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); mine = f; try { fs.unlinkSync(key); } catch {} try { os.setPriority(-6); } catch {} return; } // pictures go before other work, so that the queue moves
        catch { const p = +(() => { try { return fs.readFileSync(f, 'utf8'); } catch { return 0; } })() || 0; if (p && !alive(p)) try { fs.unlinkSync(f); } catch {} }
      }
    await sleep(pos === 0 ? 250 : 700);
  }
};
