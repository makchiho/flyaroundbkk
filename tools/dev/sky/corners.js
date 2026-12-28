// Where the triangles of a frame go: outside the picture, too small to meet the middle of any dot, turned away, or seen. Every corner is worked out
// by the shader itself and read back. HOOK has to run before the page makes its first program (addInitScript), then
//   (await import('./corners.js')).run(E, draw)  E: js/engine.js, draw: draws one frame ; returns rows, the most triangles first
export const HOOK = `{
  const P = WebGL2RenderingContext.prototype, link = P.linkProgram, get = P.getExtension, told = (...a) => globalThis.CORNERS?.(...a);
  P.linkProgram = function (p) {
    this.transformFeedbackVaryings(p, ['gl_Position'], this.INTERLEAVED_ATTRIBS);
    return link.call(this, p);
  };
  for (const k of ['drawElements', 'drawElementsInstanced', 'drawArrays', 'drawArraysInstanced']) {
    const f = P[k];
    P[k] = function (...a) { f.apply(this, a); told(k, a); };
  }
  P.getExtension = function (name) {
    const x = get.call(this, name);
    if (name === 'WEBGL_multi_draw' && x && !x.told) {
      const f = x.multiDrawElementsWEBGL;
      x.told = true;
      x.multiDrawElementsWEBGL = function (m, many, i, t, from, j, n) {
        f.call(x, m, many, i, t, from, j, n);
        told('several', [m, many, i, t, from, j, n]);
      };
    }
    return x;
  };
}`;
const MOST = 6e6; // corners read back at a time
/** the same frozen frame with and without the stretches left out (js/stretch.js): what is seen of each layer has to be the same. draw: draws one
 *  frame in which nothing moves ; -> rows */
export async function proof(E, draw, { stretches }) {
  const of = async (on) => {
    stretches.on = on;
    E.shadowsDirty();
    return run(E, draw, true);
  };
  const taa = E.Q.taa;
  E.Q.taa = false; // it shakes the picture by part of a dot
  await of(true);
  const a = await of(false),
    b = await of(true),
    bad = [];
  E.Q.taa = taa;
  let was = 0,
    is = 0;
  for (const [k, q] of a) {
    const o = b.get(k) || { all: 0, out: 0 };
    was += q.all;
    is += o.all;
    const [x, y] = [q, o].map((p) => p.all && p.all - p.out);
    if (x !== y) bad.push(`${k}: inside the picture ${x} > ${y}`);
  }
  const top = [...a].filter(([k, q]) => q.all !== b.get(k)?.all).sort((x, y) => y[1].all - x[1].all);
  return [
    `${bad.length ? 'DIFFERENT' : 'same'}: ${(was / 1e3).toFixed(0)}k > ${(is / 1e3).toFixed(0)}k triangles`,
    ...bad,
    ...top.slice(0, 14).map(([k, q]) => `  ${(q.all / 1e3).toFixed(1)}k > ${((b.get(k)?.all || 0) / 1e3).toFixed(1)}k ${k}`),
  ].join('\n');
}
export async function run(E, draw, raw = false) {
  const r = E.renderer,
    gl = r.getContext(),
    was = r.renderBufferDirect,
    rows = new Map(),
    tf = gl.createTransformFeedback(),
    out = gl.createBuffer(),
    size = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array };
  let on = false,
    calls = 0,
    key = '',
    material = null,
    room = 0;
  const corners = (first, n, copies) => {
    const bytes = n * copies * 16;
    gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, out);
    if (bytes > room) gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER, (room = bytes), gl.STREAM_READ);
    gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, null);
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, tf);
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, out);
    gl.enable(gl.RASTERIZER_DISCARD);
    gl.beginTransformFeedback(gl.POINTS);
    gl.drawArraysInstanced(gl.POINTS, first, n, copies);
    gl.endTransformFeedback();
    gl.disable(gl.RASTERIZER_DISCARD);
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
    const a = new Float32Array(n * copies * 4);
    gl.bindBuffer(gl.COPY_READ_BUFFER, out);
    gl.getBufferSubData(gl.COPY_READ_BUFFER, 0, a);
    gl.bindBuffer(gl.COPY_READ_BUFFER, null);
    return a;
  };
  const count = (mode, n, index, first, copies) => {
    const q =
        rows.get(key) ||
        rows.set(key, { draws: 0, copies: 0, away: 0, all: 0, out: 0, tiny: 0, back: 0, seen: 0, left: 0 }).get(key),
      tris = Math.floor(n / 3);
    q.draws++;
    if (mode !== gl.TRIANGLES || !tris || !copies) return;
    q.copies += copies;
    q.all += tris * copies;
    let lo = first,
      hi = first + n - 1;
    if (index) {
      lo = Infinity;
      hi = 0;
      for (const i of index) ((lo = Math.min(lo, i)), (hi = Math.max(hi, i)));
    }
    const span = hi - lo + 1;
    if (span > MOST) return void (q.left += tris * copies);
    const v = gl.getParameter(gl.VIEWPORT),
      cull = material.side === 0,
      step = Math.max(1, Math.floor(MOST / span));
    if (copies > step) return void (q.left += tris * copies);
    const a = corners(lo, span, copies),
      X = new Float32Array(3),
      Y = new Float32Array(3);
    for (let c = 0; c < copies; c++) {
      let gone = 0;
      for (let t = 0; t < tris; t++) {
        let past = 63,
          safe = true;
        for (let k = 0; k < 3; k++) {
          const i = ((index ? index[t * 3 + k] : first + t * 3 + k) - lo + c * span) * 4,
            x = a[i],
            y = a[i + 1],
            z = a[i + 2],
            w = a[i + 3];
          past &= (x < -w) | ((x > w) << 1) | ((y < -w) << 2) | ((y > w) << 3) | ((z < -w) << 4) | ((z > w) << 5);
          if (!(w > 1e-6)) safe = false;
          X[k] = ((x / w) * 0.5 + 0.5) * v[2];
          Y[k] = ((y / w) * 0.5 + 0.5) * v[3];
        }
        if (past) {
          q.out++;
          gone++;
          continue;
        }
        if (safe) {
          const turn = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]),
            none = (A) => Math.floor(Math.max(...A) - 0.5) === Math.floor(Math.min(...A) - 0.5);
          if (turn === 0 || none(X) || none(Y)) {
            q.tiny++;
            continue;
          }
          if (cull && turn < 0) {
            q.back++;
            continue;
          }
        }
        q.seen++;
      }
      if (gone === tris) q.away++;
    }
  };
  const indexOf = (n, type, offset) => {
    const a = new size[type](n);
    gl.getBufferSubData(gl.ELEMENT_ARRAY_BUFFER, offset, a);
    return a;
  };
  const by = {
    drawElements: (m, n, t, o) => count(m, n, indexOf(n, t, o), 0, 1),
    drawElementsInstanced: (m, n, t, o, c) => count(m, n, indexOf(n, t, o), 0, c),
    drawArrays: (m, first, n) => count(m, n, null, first, 1),
    drawArraysInstanced: (m, first, n, c) => count(m, n, null, first, c),
    several: (m, many, i, t, from, j, n) => {
      for (let k = 0; k < n; k++) by.drawElements(m, many[i + k], t, from[j + k]);
    },
  };
  globalThis.CORNERS = (k, a) => {
    if (!on) return;
    on = false; // reading back draws too
    calls++;
    by[k](...a);
    on = true;
  };
  r.renderBufferDirect = function (cam, sc, geo, m, o, g) {
    const T = r.getRenderTarget(),
      text = '"' + (m.fragmentShader || m.type).split('void main() {').pop().replace(/\s+/g, ' ').slice(1, 40) + '"';
    key = `${m.name || o.name || o.parent?.name || text} @ ${T ? T.width + 'x' + T.height : 'screen'}`;
    material = m;
    was.call(r, cam, sc, geo, m, o, g);
  };
  draw();
  on = true;
  draw();
  on = false;
  r.renderBufferDirect = was;
  globalThis.CORNERS = null;
  gl.deleteBuffer(out);
  gl.deleteTransformFeedback(tf);
  if (raw) return rows;
  const all = [...rows].sort((a, b) => b[1].all - a[1].all),
    sum = {};
  for (const [, q] of all) for (const k in q) sum[k] = (sum[k] || 0) + q[k];
  const line = (k, q) =>
    `${(q.all / 1e3).toFixed(1)}k: out ${pc(q.out, q)} tiny ${pc(q.tiny, q)} back ${pc(q.back, q)} seen ${pc(q.seen, q)}${q.left ? ' uncounted ' + pc(q.left, q) : ''} | ${q.draws} stretches, ${q.copies} copies, ${q.away} of them wholly out | ${k}`;
  return [`glError ${gl.getError()}, ${calls} calls`, line('ALL', sum), ...all.slice(0, 45).map(([k, q]) => line(k, q))].join(
    '\n',
  );
}
const pc = (n, q) => ((100 * n) / (q.all || 1)).toFixed(0) + '%';
