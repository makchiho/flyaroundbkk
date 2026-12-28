// What a frame paints: for every pass and layer how many dots, how often one over the other, and how many texture looks each of them takes.
// Counted, not timed: the shaders themselves add up. HOOK has to run before the page makes its first program (addInitScript), then
//   (await import('./painted.js')).run(E, draw)  E: js/engine.js, draw: draws one frame ; returns rows, the most looks first
// What a shader throws away (discard) is worked out as well but not counted here. A target of one channel shows no looks.
export const HOOK = `{
  const P = WebGL2RenderingContext.prototype, source = P.shaderSource, get = P.getExtension;
  const LOOK = /\\\\b(texture|texture2D|textureLod|textureGrad|textureOffset|textureLodOffset|textureProj|texelFetch|texture2DLodEXT)\\\\s*\\\\(/g;
  const count = (s) => {
    let o = '', at = 0, m;
    LOOK.lastIndex = 0;
    while ((m = LOOK.exec(s))) {
      const line = s.slice(s.lastIndexOf('\\\\n', m.index) + 1, m.index);
      if (/^\\\\s*#/.test(line) && /define\\\\s*$/.test(line)) continue;
      let k = LOOK.lastIndex, deep = 1;
      for (; deep && k < s.length; k++) deep += s[k] === '(' ? 1 : s[k] === ')' ? -1 : 0;
      o += s.slice(at, m.index) + '(LOOKS_ += 1., ' + m[1] + '(' + count(s.slice(LOOK.lastIndex, k - 1)) + '))';
      at = LOOK.lastIndex = k;
    }
    return o + s.slice(at);
  };
  P.shaderSource = function (sh, s) {
    if (this.getShaderParameter(sh, this.SHADER_TYPE) === this.FRAGMENT_SHADER && /void\\\\s+main\\\\s*\\\\(/.test(s) && /#version 300/.test(s)) {
      const out = /out\\\\s+(?:highp|mediump|lowp)?\\\\s*vec4\\\\s+(\\\\w+)/.exec(s)?.[1];
      if (out) {
        const i = s.search(/void\\\\s+main\\\\s*\\\\(/), last = s.slice(0, i).split('\\\\n').findLastIndex((l) => /^\\\\s*(precision|#extension|#version)/.test(l));
        let L = s.split('\\\\n');
        const head = L.slice(0, last + 1).join('\\\\n'), rest = L.slice(last + 1).join('\\\\n');
        s = head + '\\\\nuniform highp float COUNT_; highp float LOOKS_;\\\\n' + count(rest).replace(/void\\\\s+main\\\\s*\\\\(\\\\s*(void)?\\\\s*\\\\)/, 'void main_()') +
          '\\\\nvoid main() { LOOKS_ = 0.; main_(); if (COUNT_ > 0.) ' + out + ' = vec4(COUNT_, LOOKS_ * COUNT_, 0., 0.); }\\\\n';
      }
    }
    return source.call(this, sh, s);
  };
  const about = (gl, f) => (globalThis.PAINTED ? globalThis.PAINTED(f) : f());
  for (const k of ['drawElements', 'drawElementsInstanced', 'drawArrays', 'drawArraysInstanced']) {
    const f = P[k];
    P[k] = function (...a) { about(this, () => f.apply(this, a)); };
  }
  P.getExtension = function (name) {
    const x = get.call(this, name);
    if (name === 'WEBGL_multi_draw' && x && !x.told) {
      const f = x.multiDrawElementsWEBGL;
      x.told = true;
      x.multiDrawElementsWEBGL = (...a) => about(this, () => f.apply(x, a));
    }
    return x;
  };
}`.replace(/\\\\/g, '\\');
export async function run(E, draw) {
  const r = E.renderer,
    gl = r.getContext(),
    was = r.renderBufferDirect,
    rows = new Map(),
    places = new WeakMap();
  let key = '',
    n = 0;
  r.renderBufferDirect = function (cam, sc, geo, m, o, g) {
    const T = r.getRenderTarget(),
      text =
        '"' +
        (m.fragmentShader || m.type)
          .split(/void main\(\) ?\{/)
          .pop()
          .replace(/\s+/g, ' ')
          .slice(1, 44) +
        '"';
    key = `${T ? T.width + 'x' + T.height : 'screen'} | ${m.name || o.name || o.parent?.name || text}`;
    was.call(r, cam, sc, geo, m, o, g);
  };
  draw();
  globalThis.PAINTED = (go) => {
    const p = gl.getParameter(gl.CURRENT_PROGRAM);
    if (!places.has(p)) places.set(p, gl.getUniformLocation(p, 'COUNT_'));
    const u = places.get(p),
      [x, y, w, h] = gl.getParameter(gl.VIEWPORT),
      mask = gl.getParameter(gl.COLOR_WRITEMASK),
      blend = gl.isEnabled(gl.BLEND),
      how = [gl.BLEND_SRC_RGB, gl.BLEND_DST_RGB, gl.BLEND_SRC_ALPHA, gl.BLEND_DST_ALPHA].map((k) => gl.getParameter(k)),
      sum = [gl.BLEND_EQUATION_RGB, gl.BLEND_EQUATION_ALPHA].map((k) => gl.getParameter(k)),
      cut = gl.isEnabled(gl.SCISSOR_TEST),
      q = rows.get(key) || rows.set(key, { draws: 0, dots: 0, over: 0, looks: 0, size: w * h, blind: 0 }).get(key);
    q.draws++;
    n++;
    const bytes =
      !gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING) || gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_TYPE) === gl.UNSIGNED_BYTE;
    if (!u || (gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING) && gl.getParameter(gl.DRAW_BUFFER0) === gl.NONE))
      return (q.blind++, go());
    gl.colorMask(true, true, true, true);
    gl.disable(gl.SCISSOR_TEST);
    gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]);
    if (cut) gl.enable(gl.SCISSOR_TEST);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.uniform1f(u, bytes ? 1 / 255 : 1);
    go();
    gl.uniform1f(u, 0);
    const a = new (bytes ? Uint8Array : Float32Array)(w * h * 4);
    gl.readPixels(x, y, w, h, gl.RGBA, bytes ? gl.UNSIGNED_BYTE : gl.FLOAT, a);
    for (let i = 0; i < a.length; i += 4) {
      if (!a[i]) continue;
      q.dots += a[i];
      q.over++;
      q.looks += a[i + 1];
    }
    if (!blend) gl.disable(gl.BLEND);
    gl.blendEquationSeparate(...sum);
    gl.blendFuncSeparate(...how);
    gl.colorMask(...mask);
  };
  draw();
  globalThis.PAINTED = null;
  r.renderBufferDirect = was;
  const all = [...rows].sort((a, b) => b[1].looks - a[1].looks || b[1].dots - a[1].dots),
    screen = r.domElement.width * r.domElement.height,
    line = (k, q) =>
      `${(q.looks / screen).toFixed(2)} looks a dot of the screen | ${(q.dots / screen).toFixed(2)} dots painted, ${(q.dots / (q.over || 1)).toFixed(2)} times over, ${(q.looks / (q.dots || 1)).toFixed(1)} looks each | ${q.draws} draws${q.blind ? `, ${q.blind} not counted` : ''} | ${k}`,
    add = (L) => L.reduce((s, [, q]) => (Object.keys(q).forEach((k) => (s[k] = (s[k] || 0) + q[k])), s), {}),
    by = {};
  for (const e of all) (by[e[0].split(' | ')[0]] ??= []).push(e);
  return [
    `glError ${gl.getError()}, ${n} draws, screen ${r.domElement.width}x${r.domElement.height}`,
    line('ALL', add(all)),
    ...Object.entries(by).map(([k, L]) => line('PASS ' + k, add(L))),
    ...all.slice(0, 40).map(([k, q]) => line(k, q)),
  ].join('\n');
}
