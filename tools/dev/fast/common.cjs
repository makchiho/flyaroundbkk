// What bench.cjs and scenes.cjs measure with: every picture's own milliseconds, triangles and calls, and whose work it was
// in the page, before anything else
const before = () => {
  const R = (window.__fast = { on: false, still: true, frames: [], long: [], steer: null, tris: 0, calls: 0, bits: 0 });
  // how fast this machine is just now: the same sum, the best of five. It is not alone here, and was twice as slow an hour later
  window.__pace = () => {
    let pace = 1e9;
    for (let k = 0; k < 5; k++) {
      const t = performance.now();
      let x = 0;
      for (let q = 0; q < 4e6; q++) x = (x * 1.0000001 + q) % 1e6;
      pace = Math.min(pace, performance.now() - t + (x < 0 ? 1 : 0));
    }
    return pace;
  };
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
    const own = L.filter((l) => !/three|fast|<anonymous>:|eval/.test(l)).slice(0, 3);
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
        bytes = size ? ((N.name = name), size(a)) : 0;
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
  // only the dots that go: a strip out of a larger array or canvas says how wide and high it is
  const CH = { 6408: 4, 36249: 4, 6407: 3, 33319: 2, 33320: 2, 6403: 1, 36244: 1, 6402: 1 },
    SZ = { 5121: 1, 5123: 2, 5131: 2, 5125: 4, 5126: 4, 36193: 2 };
  const data = (a) => {
    const i = a.findLastIndex((v) => v && typeof v === 'object');
    if (i < 0) return a[1]?.byteLength ?? 0;
    const v = a[i],
      whole = ArrayBuffer.isView(v) ? v.byteLength : (v.width || 0) * (v.height || 0) * 4,
      sub = N.name === 'texSubImage2D' ? 2 : N.name === 'texSubImage3D' ? 3 : 0,
      // (target, level, x, y, [z,] width, height, [depth,] format, type, data)
      k = 2 + 2 * sub;
    if (!sub || i < k + 2) return whole;
    return a[k - 1] * a[k - 2] * (sub === 3 ? a[k - 3] : 1) * (CH[a[k]] ?? 4) * (SZ[a[k + 1]] ?? 1);
  };
  for (const n of ['texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D', 'compressedTexImage2D', 'compressedTexSubImage2D', 'compressedTexSubImage3D']) watch(n, 'texture', data); // prettier-ignore
  watch('bufferData', 'buffer', (a) => a[1]?.byteLength ?? 0);
  watch('bufferSubData', 'buffer', (a) => (a[4] ? a[4] * (a[2].BYTES_PER_ELEMENT ?? 1) : (a[2]?.byteLength ?? 0)));
  watch('linkProgram', 'link');
  for (const n of ['getProgramParameter', 'getProgramInfoLog', 'getShaderInfoLog', 'getActiveUniform', 'getActiveAttrib', 'getUniformLocation', 'getAttribLocation', 'getShaderParameter']) watch(n, 'wait'); // prettier-ignore
};

/** A picture's own time: waiting for a shader is this browser's, which has no KHR_parallel_shader_compile. r: { frames, card } */
function owned(r) {
  for (const f of r.frames) {
    f.sent = r.card.filter((q) => q.t >= f.at && q.t < f.at + f.ms);
    f.wait = f.sent.reduce((a, q) => a + (q.kind === 'wait' ? q.ms : 0), 0);
    f.own = f.ms - f.wait;
  }
}
/** The n worst pictures over 16.7 ms, whose work they were and what went to the card in them. r: { a, frames }, a function __mark ran at a in the page */
function worst(profile, r, n) {
  const mark = new Set(profile.nodes.filter((n) => n.callFrame.functionName === '__mark').map((n) => n.id));
  let t = profile.startTime,
    zero = null;
  profile.samples.forEach((id, i) => ((t += profile.timeDeltas[i]), mark.has(id) && (zero ??= t)));
  const clock = (v) => zero + (v - r.a) * 1000;
  return r.frames
    .filter((f) => f.own > 16.7)
    .sort((a, b) => b.own - a.own)
    .slice(0, n)
    .map((f) => {
      const q = zero === null ? { all: [], own: [] } : told(profile, clock(f.at), clock(f.at + f.ms), 40),
        by = f.sent.filter((e) => e.by && (e.kind !== 'wait' || e.ms > 2)).sort((a, b) => b.ms + b.bytes / 1e6 - a.ms - a.bytes / 1e6).slice(0, 4); // prettier-ignore
      return { s: +((f.at - r.a) / 1000).toFixed(1), ms: +f.own.toFixed(0), cut: !!f.cut, all: q.all.filter(([, v]) => v > 0.18 * f.ms).map(([k, v]) => `${k} ${v.toFixed(0)}`), own: q.own.slice(0, 5).map(([k, v]) => `${k} ${v.toFixed(0)}`), sent: by.map((e) => `${e.kind} ${(e.bytes / 1e6).toFixed(1)} MB ${e.ms.toFixed(0)} ms ${e.by}`) }; // prettier-ignore
    });
}
function tell(list) {
  for (const w of list) {
    console.log(`      ${w.ms} ms at ${w.s} s${w.cut ? ' (cut)' : ''}: ${w.all.join(' > ')} | itself: ${w.own.join(', ')}`);
    for (const e of w.sent) console.log('         ' + e);
  }
}

module.exports = { before, card, told, owned, worst, tell };
