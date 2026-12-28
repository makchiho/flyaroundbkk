// Does a scene of the story stutter? Every one of them in the running page, as somebody comes to it who left the game there and goes on: into the
// dark, there, the curtain, and then as it is played.
//   node tools/dev/fast/scenes.cjs URL [phone|desk] [--only bkk/,isan/rocket#7] [--line 2.5] [--part 1/4] [--out rows.json] [--worst 3] [--rung N]
// URL: an unpacked checkout for the names of the functions, a packed page for the numbers. --line: nobody reads: the next line comes after so many
// seconds at the most (0: as long as in the game). --only: parts of a mission's id, with #step one scene.
// A row a scene: seconds in the dark, pictures, their middle and slowest at rest, the slowest at a cut (the picture that cuts and the two after it), how many over 16 and over
// 33 ms, tasks over 50, shaders linked and megabytes sent to the card while it ran. Below it the worst pictures and whose work they were.
// Nothing is drawn, see bench.cjs: these are the milliseconds of the page alone. Waiting for a shader to be ready (`wait`) is a fault of this browser, which has no
// KHR_parallel_shader_compile: it is taken off a picture's time and told apart.
const fs = require('fs'),
  { chromium, devices } = require('playwright'),
  { before, told } = require('./common.cjs');
const args = process.argv.slice(2),
  opt = (k, d) => {
    const i = args.indexOf('--' + k);
    return i < 0 ? d : args.splice(i, 2)[1];
  };
const ONLY = opt('only', '').split(',').filter(Boolean),
  LINE = +opt('line', 2.5),
  [PART, OF] = opt('part', '1/1').split('/').map(Number),
  OUT = opt('out', ''),
  WORST = +opt('worst', 3),
  RUNG = opt('rung', ''),
  [url, who = 'desk'] = args;
const up = (L) => [...L].sort((a, b) => a - b),
  at = (L, q) => (L.length ? L[Math.min(L.length - 1, Math.floor(L.length * q))] : 0);

// in the page, before anything else: what goes to the card, how long that took, and who sent it
const card = () => {
  const N = (window.__card = { on: false, all: [] }),
    G = WebGL2RenderingContext.prototype;
  // the first line of the way here that is not three.js itself
  const whose = () => {
    const was = Error.stackTraceLimit;
    Error.stackTraceLimit = 40;
    const L = new Error().stack.split('\n').slice(3);
    Error.stackTraceLimit = was;
    const own = L.filter((l) => !/three|scenes\.cjs|<anonymous>:|eval/.test(l)).slice(0, 3);
    return own.map((l) => l.trim().replace(/^at /, '').replace(/https?:\/\/[^/]+\/[^/]*\//, '').replace(/\?[^:]*/, '')).join(' < '); // prettier-ignore
  };
  const watch = (name, kind, size) => {
    const was = G[name];
    if (!was) return;
    G[name] = function (...a) {
      if (!N.on) return was.apply(this, a);
      const t = performance.now(),
        r = was.apply(this, a),
        ms = performance.now() - t,
        bytes = size ? size(a) : 0;
      if (kind !== 'wait' ? kind === 'link' || ms > 1 || bytes > 2e5 : ms > 0.3) {
        // of a picture: how large, and which of the drawing's uniforms it is, as far as one can tell
        const o = a.find((v) => v && typeof v === 'object' && v.width),
          n = o
            ? [o.width, o.height, o.constructor.name]
            : a.filter((v) => typeof v === 'number' && v > 7 && v < 5000).slice(0, 3);
        N.all.push({ t, kind, ms, bytes, by: (kind === 'texture' ? n.join('x') + ' ' : '') + whose() });
      } else N.all.push({ t, kind, ms, bytes });
      return r;
    };
  };
  const data = (a) => {
    for (let i = a.length - 1; i > 1; i--) {
      const v = a[i];
      if (ArrayBuffer.isView(v)) return v.byteLength;
      if (v && typeof v === 'object' && v.width) return v.width * v.height * 4;
    }
    return a[1]?.byteLength ?? (typeof a[1] === 'number' ? 0 : 0);
  };
  for (const n of ['texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D', 'compressedTexImage2D', 'compressedTexSubImage2D', 'compressedTexSubImage3D']) watch(n, 'texture', data); // prettier-ignore
  watch('bufferData', 'buffer', (a) => a[1]?.byteLength ?? 0);
  watch('bufferSubData', 'buffer', (a) => (a[4] ? a[4] * (a[2].BYTES_PER_ELEMENT ?? 1) : (a[2]?.byteLength ?? 0)));
  watch('linkProgram', 'link');
  for (const n of ['getProgramParameter', 'getProgramInfoLog', 'getShaderInfoLog', 'getActiveUniform', 'getActiveAttrib', 'getUniformLocation', 'getAttribLocation', 'getShaderParameter']) watch(n, 'wait'); // prettier-ignore
};

// in the page: one of them. -> { dark, frames: [{ at, ms, cut }], long, card, wrong }
const scene = async ({ id, i, line }) => {
  const { play } = window.B.mods.play,
    { story } = play,
    F = window.__fast,
    N = window.__card,
    now = () => performance.now(),
    nap = (ms) => new Promise((r) => setTimeout(r, ms)),
    curtain = () => +(document.querySelector('#curtain')?.style.opacity || 0) > 0;
  if (story.run) story.quit();
  await nap(300);
  const { book } = story;
  book.open = () => true;
  // who goes along by then
  const S = window.__steps[id],
    along = new Set();
  for (const s of S.slice(0, i)) {
    for (const w of [s.with ?? []].flat()) along.add(w);
    for (const w of [s.without ?? []].flat()) along.delete(w);
  }
  book.s.at = i ? { id, i, v: {}, a: [...along], t: 0, r: 0 } : null; // the first step begins as from the list
  const t0 = now();
  if (!story.start(id)) return { wrong: 'does not begin' };
  const run = story.run;
  // one that only goes on with other shots is begun where its stage was set, and that one is played
  if (run.i < i && S[i].spec?.keep) i = run.i;
  if (run.i !== i) return { wrong: `is at step ${run.i} instead` };
  // to whom one has to go: there
  if (S[i].do === 'meet' && S[i].at) {
    run.W.move(S[i].at, { ride: null, leap: true });
    for (let k = 0; k < 400 && !run.W.settled(); k++) await nap(50);
  }
  // the curtain: up when the scene stands and nothing is dark
  while (now() - t0 < 90e3 && (run.t === 0 || curtain() || !run.W.stage)) await nap(20);
  if (!run.W.stage) return { wrong: 'no stage after 90 s' };
  const dark = (now() - t0) / 1000;
  F.frames.length = F.long.length = 0;
  N.all.length = 0;
  let shot = run.W.stage?.shot,
    said = null,
    since = now();
  const marks = [];
  F.steer = () => {
    const f = F.frames.at(-1),
      s = run.W.stage?.shot;
    if (f && s !== shot) ((shot = s), marks.push(f.at));
    const n = run.talk?.n;
    if (n !== said) ((said = n), (since = now()));
    else if (line && now() - since > line * 1000) ((since = now()), run.say());
  };
  // how fast this machine is just now: the same sum, the best of five. It is not alone here, and was twice as slow an hour later
  let pace = 1e9;
  for (let k = 0; k < 5; k++) {
    const t = now();
    let x = 0;
    for (let q = 0; q < 4e6; q++) x = (x * 1.0000001 + q) % 1e6;
    pace = Math.min(pace, now() - t + (x < 0 ? 1 : 0));
  }
  const a = now();
  (function __mark() {
    while (performance.now() - a < 8);
  })();
  F.on = N.on = true;
  const step = run.step_;
  while (now() - a < 150e3 && run.step_ === step && !run.over && story.run === run) await nap(50);
  const end = now();
  // the way back into the game belongs to it
  await nap(700);
  F.on = N.on = false;
  F.steer = null;
  const frames = F.frames.map(({ at, ms, tris, calls }) => ({ at, ms, tris, calls }));
  for (const t of [...marks, end]) {
    const k = frames.findIndex((f) => f.at >= t - 0.01);
    for (let q = Math.max(0, k); k >= 0 && q < k + 3 && q < frames.length; q++) frames[q].cut = true;
  }
  if (story.run) story.quit();
  return { dark, pace, a, end, cuts: marks.length, frames, long: F.long.slice(), card: N.all.slice(), late: end - a > 149e3 };
};

(async () => {
  // which steps are scenes, from the book itself
  const { MISSIONS } = await import('../../../js/play/missions/book.js'),
    { flatten } = await import('../../../js/play/missions/steps.js');
  const steps = {},
    all = [];
  for (const m of MISSIONS) {
    const S = flatten(m.steps).steps;
    steps[m.id] = S.map((s) => ({ do: s.do, at: s.at, with: s.with, without: s.without }));
    S.forEach(
      (s, i) =>
        (s.do === 'scene' || s.do === 'meet') && all.push({ id: m.id, i, do: s.do, at: s.spec?.at ?? s.scene?.at ?? s.at }),
    );
  }
  const mine = all.filter((s) => !ONLY.length || ONLY.some((q) => (q.includes('#') ? q === `${s.id}#${s.i}` : s.id.includes(q)))).filter((_, k) => k % OF === PART - 1); // prettier-ignore
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
    c = await b.newContext(who === 'phone' ? { ...devices['iPhone 14'], defaultBrowserType: undefined } : { viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 }), // prettier-ignore
    p = await c.newPage(),
    wrong = [],
    rows = [];
  p.setDefaultTimeout(400e3);
  p.on('pageerror', (e) => wrong.push((e.stack || e.message).slice(0, 700)));
  p.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && wrong.push(m.text().slice(0, 700)));
  await p.addInitScript(before);
  await p.addInitScript(card);
  await p.goto(url, { waitUntil: 'commit' });
  await p.waitForFunction(() => window.B?.mods?.play?.play?.missions && document.querySelector('#load')?.classList.contains('done'), null, { polling: 500 }); // prettier-ignore
  await p.evaluate(
    ([s, n]) => {
      window.__steps = s;
      const g = window.B.gov;
      if (n !== '' && g) ((g.frame = () => {}), g.go(+n));
    },
    [steps, RUNG],
  );
  const cdp = await c.newCDPSession(p);
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
  console.log(`${mine.length} scenes, ${who}: dark s | pictures | at rest middle / slowest | at a cut slowest | over 16, over 33 | tasks over 50 | shaders | MB sent | this machine's ms for a fixed sum`); // prettier-ignore
  for (const s of mine) {
    wrong.length = 0;
    await cdp.send('Profiler.start');
    const r = await Promise.race([
      p.evaluate(scene, { ...s, line: LINE }).catch((e) => ({ wrong: e.message.slice(0, 200) })),
      new Promise((ok) => setTimeout(() => ok({ wrong: 'no answer in 300 s' }), 300e3)),
    ]);
    const { profile } = await cdp.send('Profiler.stop'),
      name = `${s.id}#${s.i}`,
      row = { name, do: s.do, at: s.at };
    rows.push(row);
    if (r.wrong) {
      row.wrong = r.wrong;
      console.log(`${name.padEnd(24)} NOT PLAYED: ${r.wrong}`);
      continue;
    }
    // waiting for a shader is this browser's own
    for (const f of r.frames) {
      f.sent = r.card.filter((q) => q.t >= f.at && q.t < f.at + f.ms);
      f.wait = f.sent.reduce((a, q) => a + (q.kind === 'wait' ? q.ms : 0), 0);
      f.own = f.ms - f.wait;
    }
    const still = up(r.frames.filter((f) => !f.cut).map((f) => f.own)),
      cut = up(r.frames.filter((f) => f.cut).map((f) => f.own)),
      sum = (k, v) => r.card.reduce((a, q) => a + (q.kind === k ? v(q) : 0), 0),
      long = r.long.filter((q) => q[1] >= 50);
    Object.assign(row, { dark: +r.dark.toFixed(1), pace: +r.pace.toFixed(1), long_: +((r.end - r.a) / 1000).toFixed(1), n: r.frames.length, mid: +at(still, 0.5).toFixed(1), slow: +at(still, 1).toFixed(1), cut: +at(cut, 1).toFixed(1), cuts: r.cuts, over16: r.frames.filter((f) => f.own > 16.7).length, over33: r.frames.filter((f) => f.own > 33.4).length, tasks: long.map((q) => Math.round(q[1])), links: sum('link', () => 1), textures: +(sum('texture', (q) => q.bytes) / 1e6).toFixed(1), buffers: +(sum('buffer', (q) => q.bytes) / 1e6).toFixed(1), wait: +sum('wait', (q) => q.ms).toFixed(0), late: r.late, wrong_: [...new Set(wrong)] }); // prettier-ignore
    console.log(`${name.padEnd(24)} ${String(row.dark).padStart(5)} | ${String(row.n).padStart(4)} | ${row.mid} / ${row.slow} | ${row.cut} | ${row.over16}, ${row.over33} | ${row.tasks.length ? row.tasks.length + ' (' + Math.max(...row.tasks) + ')' : 0} | ${row.links} (${row.wait} ms) | ${row.textures} + ${row.buffers} | ${row.pace}${row.late ? ' | DID NOT END' : ''}`); // prettier-ignore
    for (const w of row.wrong_.slice(0, 5)) console.log('      ! ' + w);
    // whose work
    const mark = new Set(profile.nodes.filter((n) => n.callFrame.functionName === '__mark').map((n) => n.id));
    let t = profile.startTime,
      zero = null;
    profile.samples.forEach((id, i) => ((t += profile.timeDeltas[i]), mark.has(id) && (zero ??= t)));
    const clock = (v) => zero + (v - r.a) * 1000;
    row.worst = r.frames
      .filter((f) => f.own > 16.7)
      .sort((a, b) => b.own - a.own)
      .slice(0, WORST)
      .map((f) => {
        const q = zero === null ? { all: [], own: [] } : told(profile, clock(f.at), clock(f.at + f.ms), 40),
          by = f.sent.filter((e) => e.by && (e.kind !== 'wait' || e.ms > 2)).sort((a, b) => b.ms + b.bytes / 1e6 - a.ms - a.bytes / 1e6).slice(0, 4); // prettier-ignore
        return { s: +((f.at - r.a) / 1000).toFixed(1), ms: +f.own.toFixed(0), cut: !!f.cut, all: q.all.filter(([, v]) => v > 0.18 * f.ms).map(([k, v]) => `${k} ${v.toFixed(0)}`), own: q.own.slice(0, 5).map(([k, v]) => `${k} ${v.toFixed(0)}`), sent: by.map((e) => `${e.kind} ${(e.bytes / 1e6).toFixed(1)} MB ${e.ms.toFixed(0)} ms ${e.by}`) }; // prettier-ignore
      });
    for (const w of row.worst) {
      console.log(`      ${w.ms} ms at ${w.s} s${w.cut ? ' (cut)' : ''}: ${w.all.join(' > ')} | itself: ${w.own.join(', ')}`);
      for (const e of w.sent) console.log('         ' + e);
    }
    row.linked = r.card.filter((q) => q.kind === 'link').map((q) => q.by);
    if (OUT) fs.writeFileSync(OUT, JSON.stringify(rows));
  }
  const ok = rows.filter((r) => !r.wrong);
  console.log(`played ${ok.length} of ${rows.length}; without a picture over 16 ms: ${ok.filter((r) => !r.over16).length}, over 33 ms: ${ok.filter((r) => !r.over33).length}`); // prettier-ignore
  await b.close();
  process.exit(0);
})().catch((e) => (console.log('FAIL', e.message.slice(0, 400)), process.exit(1)));
