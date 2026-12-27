// node tools/dev/ground/parcels.cjs : does the graphics card (js/shade/parcels.js) draw the same fields as js/land/fields.js? 4096 places round Bangkok
const { chromium } = require('playwright'),
  fs = require('fs'),
  path = require('path'),
  root = path.join(__dirname, '../../..');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }),
    p = await b.newPage();
  await p.route('http://land.test/**', (r) => {
    const f = path.join(root, new URL(r.request().url()).pathname);
    if (!f.endsWith('.js')) return r.fulfill({ contentType: 'text/html', body: '<!doctype html>' });
    r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(f) });
  });
  await p.goto('http://land.test/');
  const bad = await p.evaluate(async () => {
    const { PARCEL_GLSL } = await import('/js/shade/parcels.js'),
      { field } = await import('/js/land/fields.js'),
      c = document.createElement('canvas'),
      g = c.getContext('webgl2');
    c.width = c.height = 64;
    g.getExtension('EXT_color_buffer_float');
    const P = g.createProgram();
    for (const [t, s] of [
      [g.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,0.,1.);}'],
      [g.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;precision highp int;\nout vec4 o;int turns(int n){return n;}' + PARCEL_GLSL + 'void main(){vec2 i=floor(gl_FragCoord.xy);Parcel f=parcel(vec2(20000.+i.x*397.3,-29000.+i.y*853.7));o=vec4(f.seed,f.edge,f.lane,f.turn);}'], // prettier-ignore
    ]) {
      const S = g.createShader(t);
      g.shaderSource(S, s);
      g.compileShader(S);
      if (!g.getShaderParameter(S, g.COMPILE_STATUS)) throw g.getShaderInfoLog(S);
      g.attachShader(P, S);
    }
    g.linkProgram(P);
    g.useProgram(P);
    const T = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, T);
    g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA32F, 64, 64);
    g.bindFramebuffer(g.FRAMEBUFFER, g.createFramebuffer());
    g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, T, 0);
    g.viewport(0, 0, 64, 64);
    g.drawArrays(g.TRIANGLES, 0, 3);
    const o = new Float32Array(64 * 64 * 4);
    g.readPixels(0, 0, 64, 64, g.RGBA, g.FLOAT, o);
    const bad = [];
    for (let j = 0, q = 0; j < 64; j++)
      for (let i = 0; i < 64; i++, q += 4) {
        const f = field(20000 + i * 397.3, -29000 + j * 853.7);
        // right on a line either side is right
        if (Math.abs(f.edge - o[q + 1]) > 0.1 || Math.abs(f.turn - o[q + 3]) > 0.01 || (f.edge > 0.1 && Math.abs(f.seed - o[q]) > 1e-4)) bad.push([i, j, f.seed, o[q], f.edge, o[q + 1], f.turn, o[q + 3]]); // prettier-ignore
      }
    return bad;
  });
  console.log(bad.length, 'of 4096 places differ', bad.slice(0, 4));
  await b.close();
  process.exit(bad.length > 4 ? 1 : 0);
})();
