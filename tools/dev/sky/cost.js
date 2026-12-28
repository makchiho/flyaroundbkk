// What each thing in a frame costs: every draw is waited for and timed by itself (in the page: see phone.sh beside this file).
//   (await import('./cost.js')).run(E, draw)  E: js/engine.js, draw: draws one frame ; returns rows "ms share name @ size of the target +ms for its corners"
export async function run(E, draw, n = 5) {
  const r = E.renderer,
    gl = r.getContext(),
    was = r.renderBufferDirect,
    rows = new Map(),
    fb = gl.createFramebuffer(),
    tx = gl.createTexture(),
    px = new Uint8Array(4),
    bound = gl.getParameter(gl.FRAMEBUFFER_BINDING);
  gl.activeTexture(gl.TEXTURE15);
  const had = gl.getParameter(gl.TEXTURE_BINDING_2D);
  gl.bindTexture(gl.TEXTURE_2D, tx);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 1, 1);
  gl.bindTexture(gl.TEXTURE_2D, had);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, bound);
  r.resetState();
  let on = false,
    bare = false, // nothing but one dot is let through: what is left is the work on corners and triangles
    c = 0;
  // gl.finish() does not wait in Chrome. A pixel that is cleared and read back does: all that was asked before it must be done first
  const wait = () => {
    const f = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),
      m = gl.getParameter(gl.COLOR_WRITEMASK),
      s = gl.isEnabled(gl.SCISSOR_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.colorMask(true, true, true, true);
    if (s) gl.disable(gl.SCISSOR_TEST);
    gl.clearBufferfv(gl.COLOR, 0, [(c = (c + 0.1) % 1), 0, 0, 1]);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.colorMask(...m);
    if (s) gl.enable(gl.SCISSOR_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  };
  const name = (m, o) =>
    m.name ||
    o.name ||
    o.parent?.name ||
    '"' +
      (m.fragmentShader || m.type).split('void main() {').pop().replace(/\s+/g, ' ').slice(1, 48) +
      '"' +
      (o.renderOrder < 0 ? ' order ' + +o.renderOrder.toFixed(2) : '');
  r.renderBufferDirect = function (cam, sc, geo, m, o, g) {
    if (!on) return was.call(r, cam, sc, geo, m, o, g);
    wait();
    const t0 = performance.now();
    wait();
    const t = performance.now();
    if (bare) (gl.enable(gl.SCISSOR_TEST), gl.scissor(0, 0, 1, 1));
    was.call(r, cam, sc, geo, m, o, g);
    if (bare) gl.disable(gl.SCISSOR_TEST);
    wait();
    const d = Math.max(performance.now() - t - (t - t0), 0), // without what the waiting itself takes
      T = r.getRenderTarget(),
      k = `${name(m, o)} ${gl.isEnabled(gl.STENCIL_TEST) ? 'stencil ' + gl.getParameter(gl.STENCIL_REF) + '/' + gl.getParameter(gl.STENCIL_VALUE_MASK) + '/' + gl.getParameter(gl.STENCIL_WRITEMASK) + ' ' : ''}@ ${T ? T.width + 'x' + T.height + (T.texture.type === 1009 ? ' 8bit' : '') : 'screen'}`,
      q = rows.get(k) || rows.set(k, { ms: 0, calls: 0, corners: 0 }).get(k);
    if (bare) return void (q.corners += d);
    q.ms += d;
    q.calls++;
  };
  draw();
  draw();
  on = true;
  for (let i = 0; i < n; i++) draw();
  bare = true;
  for (let i = 0; i < n; i++) draw();
  on = false;
  r.renderBufferDirect = was;
  const all = [...rows].map(([k, q]) => [k, Math.max(q.ms - q.corners, 0) / n, q.calls / n, q.corners / n]).sort((a, b) => b[1] - a[1]),
    sum = all.reduce((s, q) => s + q[1], 0);
  const corners = all.reduce((s, q) => s + q[3], 0);
  return [
    `dots ${sum.toFixed(1)} corners ${corners.toFixed(1)}`,
    ...all.slice(0, 45).map(([k, t, c, v]) => `${t.toFixed(1)} ${((100 * t) / sum).toFixed(1)}% ${k} (${c}) +${v.toFixed(0)}`),
  ].join('\n');
}
