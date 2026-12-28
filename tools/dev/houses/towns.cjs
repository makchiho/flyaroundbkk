// NODE_PATH=$(npm root -g) node tools/dev/houses/towns.cjs URL WAYS.json OUT.json [--phone] [--only name,name] [--profile] [--speed 60] [--metres 800]
// What the houses close by cost in four towns, measured on the page as it runs: a car goes along a way (ways.mjs) at so many km/h. The draw calls are counted but not
// carried out, for this machine has no graphics card and would be busy with nothing else; everything else is the page's own work, uploads and all.
// One line each: standing at the beginning, triangles and calls of a frame, of them the near houses' in the picture and in the shadow maps; then on the way the page's own
// milliseconds a frame (middle, slowest hundredth, longest), tasks over 50 ms, and with --profile (unpacked page: js/ files by name) who took the time in those.
const { chromium, devices } = require('playwright'),
  fs = require('node:fs'),
  a = process.argv.slice(2),
  opt = (k, d) => (a.includes('--' + k) ? a[a.indexOf('--' + k) + 1] : d),
  [url, ways, out] = a,
  phone = a.includes('--phone'),
  profile = a.includes('--profile'),
  only = opt('only', '').split(',').filter(Boolean),
  speed = +opt('speed', 60) / 3.6,
  metres = +opt('metres', 800);
const hook = () => {
  const P = WebGL2RenderingContext.prototype;
  window.__draw = false;
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) {
    const was = P[k];
    P[k] = function (...a) {
      if (window.__draw) was.apply(this, a);
    };
  }
  const fences = P.clientWaitSync;
  P.clientWaitSync = function (...a) { return fences.apply(this, a); }; // prettier-ignore
  window.__sent = 0;
  window.__by = new Map(); // array -> bytes it has sent
  for (const k of ['bufferData', 'bufferSubData']) {
    const was = P[k];
    P[k] = function (...a) {
      const d = a.find((x) => x?.byteLength),
        bytes = a[4] ? a[4] * d.BYTES_PER_ELEMENT : d?.byteLength; // three.js hands over the whole array, and how much of it is meant
      if (d) {
        window.__sent += bytes;
        const key = d.buffer;
        window.__by.set(key, (window.__by.get(key) || 0) + bytes);
      }
      return was.apply(this, a);
    };
  }
  window.__long = [];
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push([e.startTime, e.duration]); }).observe({ entryTypes: ['longtask'] }); // prettier-ignore
  const raf = window.requestAnimationFrame.bind(window);
  window.__ms = [];
  let sum = 0, at = -1; // prettier-ignore
  window.requestAnimationFrame = (f) =>
    raf((t) => {
      const b = performance.now();
      f(t);
      if (t !== at) (at >= 0 && window.__ms.push(sum), (sum = 0), (at = t));
      sum += performance.now() - b;
    });
};
(async () => {
  const W = JSON.parse(fs.readFileSync(ways)), all = {}; // prettier-ignore
  for (const [name, way] of Object.entries(W)) {
    if (only.length && !only.includes(name)) continue;
    const b = await chromium.launch({
        args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
      }),
      c = await b.newContext(
        phone ? { ...devices['iPhone 14'], defaultBrowserType: undefined } : { viewport: { width: 1440, height: 810 } },
      ),
      p = await c.newPage(),
      wrong = new Set();
    p.setDefaultTimeout(300e3);
    p.on('pageerror', (e) => wrong.add(e.message.slice(0, 200)));
    await p.addInitScript(hook);
    await p.addInitScript((n) => sessionStorage.setItem('city-back', n), JSON.stringify({ mode: 'foot', E: way[0][0], N: way[0][1], up: 0, yaw: 0, pit: 0.1, d: 100, v: 0, hour: 10, tries: 0 })); // prettier-ignore
    try {
      await p.goto(url);
      await p.waitForFunction(
        () => document.querySelector('#load')?.classList.contains('done') && window.B?.mods?.play?.play?.jump,
        null,
        { polling: 500 },
      );
      const cdp = await p.context().newCDPSession(p);
      const rest = () =>
        p.evaluate(async () => {
          const t0 = performance.now();
          for (let calm = 0; calm < 8 && performance.now() - t0 < 60000;) {
            await new Promise((r) => setTimeout(r, 400));
            const q = window.B.queue().left,
              n = Object.values(q).reduce((a, b) => a + (+b || 0), 0);
            calm = !window.B.E.stat.want && window.B.E.idle() && !n ? calm + 1 : 0;
          }
          return performance.now() - t0;
        });
      // into a car at the beginning of the way
      await p.evaluate(([[E, N], [E1, N1]]) => {
        const { play, O } = window.B.mods.play;
        window.__O = O;
        play.enter('drive', { ride: 'taxi', x: E - O.x, z: -(N - 0) - O.z, yaw: Math.atan2(N1 - N, E1 - E), sudden: true });
      }, way);
      await p.waitForFunction(() => window.B.mods.play.play.ride, null, { polling: 200 });
      const calm = await rest();
      // who draws how much
      const cost = await p.evaluate(async () => {
        const { E, gov } = window.B;
        gov.frame = () => {}; // the sharpness stays
        const R = E.renderer, was = R.renderBufferDirect, frames = []; // prettier-ignore
        let now;
        R.renderBufferDirect = function (cam, scene, g, m, o, group) {
          const near = o.name === 'near houses', dark = R.getRenderTarget() && cam.isOrthographicCamera, i = R.info.render, t = i.triangles, k = i.calls; // prettier-ignore
          was.call(this, cam, scene, g, m, o, group);
          if (now) {
            const w = (dark ? 'shadow: ' : '') + (o.name || o.parent?.name || 'Mesh ' + Object.keys(m.uniforms || {}).filter((u) => /^u|^t/.test(u)).slice(-3)), e = (now.by[w] ||= [0, 0]); // prettier-ignore
            e[0] += (i.triangles - t) / 2;
            e[1] += (i.calls - k) / 2;
          }
          const s = now && near ? (dark ? now.shade : now.near) : null;
          if (s) ((s[0] += i.triangles - t), (s[1] += i.calls - k));
        };
        for (let i = 0; i < 16; i++) {
          now = { near: [0, 0], shade: [0, 0], by: {} };
          await new Promise((r) => requestAnimationFrame(r));
          await new Promise((r) => requestAnimationFrame(r));
          frames.push({ ...now, all: [E.stat.tris, E.stat.calls] });
        }
        R.renderBufferDirect = was;
        const most = (f) => Math.max(...frames.map(f));
        let there = 0, n = 0; // prettier-ignore
        E.scene.traverse((o) => { if (o.name === 'near houses' && o.visible) ((there += (o.geometry.index?.count || 0) / 3), n++); }); // prettier-ignore
        const by = Object.entries(frames.at(-1).by).sort((x, y) => y[1][0] - x[1][0]).slice(0, 26).map(([w, [t, c]]) => `${w} ${(t / 1e3).toFixed(0)}k/${c.toFixed(0)}`).join(', '); // prettier-ignore
        const cells = [];
        for (const c of E.cells.values()) {
          const v = c.tiles?.sets?.[0].filter((m) => m.visible) || [];
          if (v.length) cells.push(`${Math.round(c.d)} m of ${c.n[c.rank]}: ${v.map((m) => m.houses).join('+')}`);
        }
        return {
          cells: cells.join(', '),
          by,
          all: [most((q) => q.all[0]), most((q) => q.all[1])],
          near: [most((q) => q.near[0]) / 2, most((q) => q.near[1]) / 2],
          shade: [most((q) => q.shade[0]), most((q) => q.shade[1])],
          there: [there, n],
        };
      });
      if (profile) {
        await cdp.send('Profiler.enable');
        await cdp.send('Profiler.setSamplingInterval', { interval: 400 });
        await cdp.send('Profiler.start');
      }
      const run = await p.evaluate(
        async ([way, speed, metres]) => {
          const { play, O } = window.B.mods.play, at = [0]; // prettier-ignore
          for (let i = 1; i < way.length; i++)
            at.push(at[i - 1] + Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]));
          const L = at.at(-1), t0 = performance.now(), end = Math.min(metres, L * 1); // prettier-ignore
          const diff = (R, p, m) => {
            const mine = p.cacheKey.split(','),
              o = [];
            for (const q of R.info.programs) {
              if (q === p) continue;
              const k = q.cacheKey.split(',');
              if (k.length === mine.length && k[1] === mine[1]) o.push(k.map((v, i) => (v === mine[i] ? '' : `${i}: ${v} not ${mine[i]}`)).filter(Boolean).join(' ')); // prettier-ignore
            }
            return `${o.length} with its shader [${o.join(' | ').slice(0, 300)}] ${m.uuid === window.__u ? 'same' : ''}`;
          };
          // draws that hold everything up: a program made only now
          const { E: { renderer: R } } = window.B, was = R.renderBufferDirect, slow = [], shade = [0, 0], known = new Set(R.info.programs); // prettier-ignore
          R.renderBufferDirect = function (cam, scene, g, m, o, group) {
            const b = performance.now(), i = R.info.render, t = i.triangles, had = new Set(R.info.programs); // prettier-ignore
            was.call(this, cam, scene, g, m, o, group);
            const d = performance.now() - b;
            const made = R.info.programs.filter((q) => !had.has(q)), p = R.properties.get(m).currentProgram; // prettier-ignore
            if (d > 25)
              slow.push(
                `${made.length ? 'MADE NOW' : ''} ${known.has(p) ? 'known' : 'first use'} at ${((performance.now() - t0) / 1000).toFixed(1)} s ${p.name} used by ${p.usedTimes}${made.length ? ' differs from others: ' + diff(R, made[0], m) : ''} ${d.toFixed(0)} ms ${o.name || o.parent?.name || o.type} / ${m.name || m.type} ${Object.keys(m.uniforms || {}).slice(-5)}`,
              );
            if (o.name === 'near houses' && cam.isOrthographicCamera) ((shade[0] += i.triangles - t), shade[1]++);
          };
          window.__long.length = window.__ms.length = window.__sent = 0;
          window.__by.clear();
          for (;;) {
            await new Promise((r) => requestAnimationFrame(r));
            const s = ((performance.now() - t0) / 1000) * speed;
            if (s >= end) break;
            let i = 1;
            while (at[i] < s) i++;
            const k = (s - at[i - 1]) / (at[i] - at[i - 1]), [E, N] = [0, 1].map((c) => way[i - 1][c] * (1 - k) + way[i][c] * k), x = E - O.x, z = -N - O.z; // prettier-ignore
            play.ride?.put(x, play.me.y, z, Math.atan2(way[i][1] - way[i - 1][1], way[i][0] - way[i - 1][0]));
          }
          R.renderBufferDirect = was;
          // whose arrays went to the card
          const owner = new Map(), sum = new Map(); // prettier-ignore
          for (const S of [window.B.E.scene, window.B.E.shadowScene].filter(Boolean)) S.traverse((o) => { for (const a of [o.instanceMatrix, o.geometry?.index, ...Object.values(o.geometry?.attributes || {})]) { const A = a?.array ?? a?.data?.array; if (A) owner.set(A.buffer, o.name || o.parent?.name || o.type); } }); // prettier-ignore
          for (const [k, n] of window.__by) { const w = owner.get(k) || 'gone or unknown'; sum.set(w, (sum.get(w) || 0) + n); } // prettier-ignore
          const sent = [...sum]
            .sort((x, y) => y[1] - x[1])
            .slice(0, 14)
            .map(([w, n]) => `${w} ${(n / 1e6).toFixed(0)}`)
            .join(', ');
          return {
            whose: sent,
            slow,
            shade,
            ms: window.__ms.slice(),
            long: window.__long.slice(),
            sent: window.__sent,
            y: play.me.y,
            end,
            t0,
            secs: (performance.now() - t0) / 1000,
          };
        },
        [way, speed, metres],
      );
      let who = null;
      if (profile) {
        const { profile: q } = await cdp.send('Profiler.stop');
        who = blame(q, run);
      }
      const ms = run.ms.sort((x, y) => x - y), q = (k) => ms[Math.min(ms.length - 1, Math.floor(ms.length * k))]; // prettier-ignore
      const k = (n) => (n / 1e3).toFixed(0) + 'k', long = run.long.map((l) => l[1]).sort((x, y) => y - x); // prettier-ignore
      all[name] = { cost, ms: [q(0.5), q(0.99), q(1)], long, sent: run.sent, who };
      console.log(
        `| ${name} ${phone ? 'phone' : 'computer'} | ${k(cost.all[0])}, ${cost.all[1]} | ${k(cost.near[0])}, ${cost.near[1]} | ${k(cost.shade[0])}, ${cost.shade[1]} | ${k(cost.there[0])}, ${cost.there[1]} | ${q(0.5).toFixed(1)} | ${q(0.99).toFixed(1)} | ${q(1).toFixed(0)} | ${long.length}: ${long.slice(0, 5).join(' ')} | ${(run.sent / 1e6).toFixed(0)} MB |  (${ms.length} frames, ${run.end.toFixed(0)} m, rest after ${(calm / 1000).toFixed(0)} s)`,
      );
      console.log(`   painted houses: ${cost.cells}`);
      console.log(`   a frame: ${cost.by}`);
      console.log(
        `   shadow maps on the way: ${k(run.shade[0] / ms.length)} triangles and ${(run.shade[1] / ms.length).toFixed(1)} calls of near houses a frame`,
      );
      console.log(`   sent to the card, MB: ${run.whose}`);
      for (const l of run.slow.slice(0, 12)) console.log('   slow draw: ' + l);
      if (who) console.log(who.map(([n, t]) => `   ${t.toFixed(0).padStart(5)} ms  ${n}`).join('\n'));
      if (a.includes('--picture')) {
        await p.evaluate(() => (window.__draw = true));
        await p.waitForTimeout(3000);
        await p.screenshot({ path: `${out}-${name}.png`, timeout: 200e3 });
      }
    } catch (e) {
      console.log('| ' + name, 'FAIL', e.message.slice(0, 300));
    }
    if (wrong.size) console.log('ERRORS', name, [...wrong].join(' / '));
    await b.close();
  }
  fs.writeFileSync(out, JSON.stringify(all));
})();
// of the time inside long tasks: every function's own share with those it calls, by the outermost of a file
function blame(q, run) {
  const node = new Map(q.nodes.map((n) => [n.id, n]));
  for (const n of q.nodes) for (const c of n.children || []) node.get(c).up = n;
  const label = (n) =>
    `${n.callFrame.url.replace(/^.*?\/(js|lib)\//, '$1/')}:${n.callFrame.lineNumber + 1} ${n.callFrame.functionName}`;
  const sum = new Map(), mine = new Map(); // prettier-ignore
  let t = q.startTime;
  // stretches without idle longer than 50 ms
  let part = [], len = 0; // prettier-ignore
  const flush = () => {
    if (len > 40000)
      for (const [id, d] of part) {
        const seen = new Set();
        for (let n = node.get(id); n; n = n.up) {
          const l = label(n);
          if (!seen.has(l) && n.callFrame.url) sum.set(l, (sum.get(l) || 0) + d / 1000);
          seen.add(l);
        }
        if (!node.get(id).callFrame.url) { const l = node.get(id).callFrame.functionName + ' < ' + label(node.get(id).up || node.get(id)); sum.set(l, (sum.get(l) || 0) + d / 1000); } // prettier-ignore
      }
    part = [];
    len = 0;
  };
  q.samples.forEach((id, i) => {
    const d = q.timeDeltas[i + 1] || 0, n = node.get(id).callFrame.functionName; // prettier-ignore
    if (n === '(idle)' || n === '(program)') return flush();
    part.push([id, d]);
    for (let n = node.get(id), seen = new Set(); n; n = n.up)
      if (/th\/houses|solid\.js:.*homes|uploadTex/.test(label(n)) && !seen.has(label(n)))
        (seen.add(label(n)), mine.set(label(n), (mine.get(label(n)) || 0) + d / 1000));
    len += d;
  });
  flush();
  return [...sum]
    .sort((x, y) => y[1] - x[1])
    .slice(0, 25)
    .concat([['---- all the way, near houses:', 0]], [...mine].sort((x, y) => y[1] - x[1]).slice(0, 25));
}
