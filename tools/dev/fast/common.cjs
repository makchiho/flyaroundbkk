// What bench.cjs and scenes.cjs measure with: every picture's own milliseconds, triangles and calls, and whose work it was
// in the page, before anything else
const before = () => {
  const R = (window.__fast = { on: false, still: true, frames: [], long: [], steer: null, tris: 0, calls: 0, bits: 0 });
  const count = (n, mode, times = 1) => {
    R.tris += (mode === 4 ? n / 3 : mode === 5 || mode === 6 ? n - 2 : 0) * times;
    R.calls++;
  };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) =>
    raf((t) => {
      const last = R.frames.at(-1);
      if (R.on && last?.t !== t)
        try {
          R.steer?.(t); // whoever holds the wheel is not counted, and does not stop the page either
        } catch (e) {
          console.error('steer', e.message);
        }
      if (R.on && last?.t !== t) R.tris = R.calls = R.bits = 0;
      const a = performance.now();
      f(t);
      if (!R.on) return;
      const ms = performance.now() - a,
        { tris, calls, bits } = R;
      if (last?.t === t) Object.assign(last, { ms: last.ms + ms, tris, calls, bits });
      else R.frames.push({ t, at: a, ms, tris, calls, bits });
    });
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) if (R.on) R.long.push([e.startTime, e.duration]);
  }).observe({ type: 'longtask', buffered: false });
  const G = WebGL2RenderingContext.prototype;
  // which argument is the number of corners, and which the number of copies
  const DRAW = {
    drawElements: [1],
    drawArrays: [2],
    drawElementsInstanced: [1, 4],
    drawArraysInstanced: [2, 3],
    drawRangeElements: [3],
  };
  for (const n in DRAW) {
    const was = G[n],
      [c, i] = DRAW[n];
    G[n] = function (...a) {
      count(a[c], a[0], i ? a[i] : 1);
      if (!R.still) was.apply(this, a);
    };
  }
  // Work of the card alone: a real one does it beside the page. The one made of software here needs 12 to 20 ms for the copy of the flying tuk-tuk's
  // smoothed picture, falls behind a little with every frame, and at some moment the page stood still for seconds until its queue was empty
  for (const n of [
    'blitFramebuffer',
    'generateMipmap',
    'clear',
    'clearBufferfv',
    'clearBufferiv',
    'clearBufferuiv',
    'clearBufferfi',
  ]) {
    const was = G[n];
    G[n] = function (...a) {
      if (!R.still) was.apply(this, a);
    };
  }
  // What the page reads back would be empty, and to the bird (js/bird/solid.js) empty means walls as high as the sky: far away and white, then
  const back = G.getBufferSubData;
  G.getBufferSubData = function (...a) {
    if (!R.still) return back.apply(this, a);
    new Uint8Array(a[2].buffer, a[2].byteOffset, a[2].byteLength).fill(255);
  };
  const ext = G.getExtension;
  G.getExtension = function (n) {
    const x = ext.call(this, n);
    if (n === 'WEBGL_multi_draw' && x && !x.__fast) {
      const P = Object.getPrototypeOf(x);
      if (!P.__fast)
        // corners and copies are lists there, each with where it begins; and how many entries
        for (const [k, c, i, n] of [
          ['multiDrawArraysWEBGL', 3, 0, 5],
          ['multiDrawElementsWEBGL', 1, 0, 6],
          ['multiDrawArraysInstancedWEBGL', 3, 5, 7],
          ['multiDrawElementsInstancedWEBGL', 1, 6, 8],
        ]) {
          const was = P[k];
          P[k] = function (...a) {
            const one = R.calls + 1;
            for (let q = 0; q < a[n]; q++) count(a[c][a[c + 1] + q], a[0], i ? a[i][a[i + 1] + q] : 1);
            R.calls = one;
            R.bits += a[n];
            if (!R.still) was.apply(this, a);
          };
        }
      P.__fast = true;
    }
    return x;
  };
};

/** Which functions the time went to: time in each and in what it calls, a function counted once a sample */
function told(profile, from, to, most) {
  const node = new Map(profile.nodes.map((n) => [n.id, n])),
    above = new Map();
  for (const n of profile.nodes) for (const c of n.children || []) above.set(c, n.id);
  const name = (n) => {
      const { functionName: f, url, lineNumber: l } = n.callFrame,
        file = url.replace(/^https?:\/\/[^/]+\/[^/]*\//, '').replace(/\?.*/, '');
      return url ? `${f || '-'} ${file}:${l + 1}` : `(${(f || '-').replace(/[()]/g, '')})`;
    },
    own = {},
    all = {};
  let t = profile.startTime,
    sum = 0;
  profile.samples.forEach((id, i) => {
    t += profile.timeDeltas[i];
    if (t < from || t > to) return;
    const d = (profile.timeDeltas[i + 1] ?? 0) / 1000,
      first = name(node.get(id));
    if (first === '(idle)' || first === '(program)') return;
    sum += d;
    own[first] = (own[first] || 0) + d;
    const seen = new Set();
    for (let k = id; k !== undefined; k = above.get(k)) {
      const q = name(node.get(k));
      if (q[0] !== '(' && !seen.has(q)) (seen.add(q), (all[q] = (all[q] || 0) + d));
    }
  });
  const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, most); // prettier-ignore
  return { sum, own: top(own), all: top(all) };
}

module.exports = { before, told };
