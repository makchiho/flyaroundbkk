// A minute on foot at 60 frames a second, by function: what the page's own scripts cost a frame (without three.js drawing), and what they leave behind to be swept up.
//   for P in 100.5345,13.7460 100.5095,13.7405 98.9867,18.7883; do node --expose-gc tools/dev/walk/ingame.mjs $P "$(cat tools/dev/walk/minute.js)"; done
// The player jogs, turns off when something is in the way, looks round. FILES=1 before the command: by file only. SECONDS=20: shorter. SAVE=file: the profile itself
const { Session } = await import('node:inspector/promises'),
  { writeFileSync } = await import('node:fs'),
  s = new Session(),
  secs = +process.env.SECONDS || 60,
  me = play.me,
  held = { move: [0, 1], run: false },
  own = [],
  R = Math.PI / 180;
s.connect();
let turn = 0,
  stuck = 0,
  far = 0,
  px = me.x,
  pz = me.z;
const minute = async (n, ms) => {
  for (let k = 0; k < n; k++) {
    for (const q in hand) delete hand[q];
    if (k % 30 === 29) {
      const l = Math.hypot(me.x - px, me.z - pz);
      far += l;
      stuck = l < 0.6 ? stuck + 1 : 0;
      if (stuck) turn = 70 * R;
      px = me.x;
      pz = me.z;
    }
    const by = Math.sign(turn) * Math.min(Math.abs(turn), 0.06);
    turn -= by;
    Object.assign(hand, held, { look: [by + Math.sin(k / 90) * 0.004, 0] });
    const t = performance.now();
    step(1 / 60);
    ms?.push(performance.now() - t);
    if (k % 8 === 7) await wait(0);
  }
};
await settle();
await minute(600);
await settle();
globalThis.gc?.();
// first without a profile: the times
far = 0;
await minute(secs * 60, own);
const line = (a) => {
  const o = [...a].sort((p, q) => p - q),
    f = (k) => o[Math.min(o.length - 1, Math.floor(o.length * k))].toFixed(2);
  return `middle ${f(0.5)} ms, one in twenty ${f(0.95)}, one in a hundred ${f(0.99)}, worst ${f(1)}, over 50 ms: ${o.filter((v) => v > 50).length}`;
};
const out = [`${secs} s, ${far.toFixed(0)} m, ${play.mode}: ${line(own)}`];
const kids = new Map(),
  name = (f) => {
    const u = f.url.replace(/^.*?flyaroundbkk\/|^.*\/thai\/[^/]+\//, '');
    return process.env.FILES ? u || '(' + f.functionName + ')' : `${f.functionName || '(nameless)'} ${u}:${f.lineNumber + 1}`;
  },
  table = (sums, unit, n = 32) =>
    [...sums]
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([k, v]) => `${unit(v).padStart(9)}  ${k}`)
      .join('\n');
await s.post('Profiler.enable');
await s.post('Profiler.setSamplingInterval', { interval: 200 });
await s.post('Profiler.start');
await minute(secs * 60);
const { profile } = await s.post('Profiler.stop');
if (process.env.SAVE) writeFileSync(process.env.SAVE, JSON.stringify(profile));
const self = new Map(),
  total = new Map(),
  node = new Map(profile.nodes.map((n) => [n.id, n])),
  frames = secs * 60;
for (const n of profile.nodes) for (const c of n.children || []) kids.set(c, n.id);
profile.samples.forEach((id, k) => {
  const dt = profile.timeDeltas[k] / 1000 / frames,
    seen = new Set();
  self.set(name(node.get(id).callFrame), (self.get(name(node.get(id).callFrame)) || 0) + dt);
  for (let q = id; q !== undefined; q = kids.get(q)) {
    const m = name(node.get(q).callFrame);
    if (!seen.has(m)) (seen.add(m), total.set(m, (total.get(m) || 0) + dt));
  }
});
for (const m of [self, total]) for (const k of m.keys()) if (/^\((idle|root|program)|^\(nameless\) \[?eval/.test(k)) m.delete(k);
const ms = (v) => v.toFixed(3) + ' ms';
out.push('-- itself, ms a frame', table(self, ms), '-- with all it calls', table(total, ms, 45));
await s.post('HeapProfiler.enable');
await s.post('HeapProfiler.startSampling', {
  samplingInterval: 8192,
  includeObjectsCollectedByMajorGC: true,
  includeObjectsCollectedByMinorGC: true,
});
await minute(600);
const { profile: heap } = await s.post('HeapProfiler.stopSampling'),
  left = new Map();
let all = 0;
(function down(n) {
  const k = name(n.callFrame);
  left.set(k, (left.get(k) || 0) + n.selfSize / 600);
  all += n.selfSize / 600;
  n.children.forEach(down);
})(heap.head);
out.push(
  `-- made and thrown away a frame: ${(all / 1024).toFixed(0)} KB, of it`,
  table(left, (v) => (v / 1024).toFixed(1) + ' KB', 26),
);
return '\n' + out.join('\n');
