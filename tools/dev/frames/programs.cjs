// What each shader program of the first picture costs when it is used for the first time, timed alone, the longest first.
//   node tools/dev/frames/programs.cjs CHECKOUT [--at query] [--phone] [--lines 20] [--win (as Windows gets them)]        (a checkout or packed page under ~/thai)
// There is no real graphics card here: compare two states of the page with it, do not read the seconds as those of a visitor.
const S = process.env.THAI || process.env.HOME + '/thai',
  { chromium } = require('playwright'),
  { slot, free } = require(S + '/tools/queue.js'),
  fs = require('fs'),
  path = require('path'),
  a = process.argv.slice(2),
  opt = (k, d) => (a.includes('--' + k) ? a[a.indexOf('--' + k) + 1] : d),
  root = fs.realpathSync(path.join(S, a[0])),
  TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml' }; // prettier-ignore
process.on('exit', free);
const server = require('http').createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': TYPE[f.split('.').pop()] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(r);
});
// in the page: notes the text of every program that draws something
const note = () => {
  const P = WebGL2RenderingContext.prototype,
    seen = (window.programs = new Map()),
    use = P.useProgram;
  let now = null;
  P.useProgram = function (p) {
    now = p;
    return use.call(this, p);
  };
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
    const draw = P[k];
    P[k] = function (...q) {
      if (now && !now.noted) {
        now.noted = true;
        const [v, f] = this.getAttachedShaders(now).map((s) => this.getShaderSource(s));
        const own = [...(v + f).matchAll(/uniform \w+ (\w+)/g)].map((m) => m[1]);
        seen.set(v + '\0' + f, `${f.match(/#define SHADER_NAME (.*)/)?.[1] || ''} ${f.length} ${[...new Set(own)].slice(-6)}`);
      }
      return draw.apply(this, q);
    };
  }
};
// in an empty page: one small triangle with it
const time = (text) => {
  const gl = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }).getContext('webgl2'),
    p = gl.createProgram(),
    t = performance.now();
  gl.getExtension('EXT_color_buffer_float');
  text.split('\0').forEach((s, i) => {
    const h = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
    gl.shaderSource(h, s);
    gl.compileShader(h);
    gl.attachShader(p, h);
  });
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return { fault: gl.getProgramInfoLog(p) };
  gl.useProgram(p);
  // pictures of different kinds may not share a place
  let unit = 0;
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const { type, name, size } = gl.getActiveUniform(p, i);
    if ((type >= 0x8b5e && type <= 0x8b62) || (type >= 0x8dc1 && type <= 0x8dd7))
      gl.uniform1iv(gl.getUniformLocation(p, name), Array.from({ length: size }, () => unit++)); // prettier-ignore
  }
  const linked = performance.now();
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.finish();
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  const done = performance.now();
  gl.getExtension('WEBGL_lose_context').loseContext();
  return { link: linked - t, use: done - linked };
};
(async () => {
  await slot(a[0]);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    }),
    phone = a.includes('--phone'),
    p = await b.newPage({ viewport: phone ? { width: 390, height: 780 } : { width: 800, height: 450 }, isMobile: phone, hasTouch: phone }); // prettier-ignore
  await p.addInitScript(note);
  if (a.includes('--win')) await p.addInitScript(() => (window.FORCE_WIN = true));
  await p.goto(`http://127.0.0.1:${server.address().port}/index.html?${opt('at', '')}`, { waitUntil: 'commit' });
  await p.waitForFunction(() => document.querySelector('#load')?.classList.contains('done'), null, { timeout: 500000 });
  const all = await p.evaluate(() => [...window.programs]);
  await p.goto('about:blank');
  const out = [];
  for (const [text, name] of all) out.push({ name, ...(await p.evaluate(time, text)) });
  const s = (k) => (out.reduce((n, q) => n + (q[k] || 0), 0) / 1000).toFixed(1);
  console.log(`${out.length} programs before the city is on show: link ${s('link')} s, first use ${s('use')} s`);
  out.sort((x, y) => (y.use || 0) - (x.use || 0));
  for (const q of out.filter((q) => q.fault)) console.log('FAULT', q.name, q.fault.slice(0, 200));
  for (const q of out.slice(0, +opt('lines', 20))) console.log(String(Math.round(q.use)).padStart(7), 'ms ', q.name);
  await b.close();
  process.exit(0);
})();
