// NODE_PATH=$(npm root -g) node tools/dev/hero/hidden.cjs URL [--desk] : the solids and walls of Siam as somebody sees them who walks along Rama I Road, by how far
// away they are, and which of them nobody sees. URL: an unpacked checkout. Every triangle is drawn once in a colour of its own, at the size the page has, and
// the picture is read: what is not in it was behind something else of the blocks (houses of the city and trees are left out, so more is hidden in truth)
// or smaller than a dot. Thousands of triangles, full detail; "drawn": what the page chooses from its lighter copies (thin() in js/engine.js) is less.
const { chromium, devices } = require('playwright'),
  url = process.argv[2],
  desk = process.argv.includes('--desk');
// where, and which way (metres east and north of Siam, degrees from north to the east)
const SPOTS = [
  ['Rama I west', -29, 199, 97],
  ['Siam Square', 247, 144, 98],
  ['below Siam', 460, 106, 98],
  ['Henri Dunant', 591, 76, 278],
  ['Ratchaprasong', 918, 19, 98],
];
(async () => {
  const b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    }),
    o = desk
      ? { viewport: { width: 1280, height: 720 } }
      : { ...devices['iPhone 14'], defaultBrowserType: undefined, deviceScaleFactor: 1 },
    p = await (await b.newContext(o)).newPage();
  p.setDefaultTimeout(400000);
  await p.route('**/js/hero/kit.js', async (r) => {
    const q = await r.fetch(),
      s = await q.text(),
      mark = '    if (this.screens) this.screenMesh';
    if (!s.includes('    if (walls) this.wallMesh') || !s.includes(mark))
      throw new Error('finish() of kit.js looks different now');
    r.fulfill({
      response: q,
      body: s.replace(
        '    if (walls) this.wallMesh',
        `    { const flat = (g) => { const P = g.attributes.position.array, I = g.index?.array; if (!I) return P.slice(); const o = new Float32Array(I.length * 3);
          for (let i = 0; i < I.length; i++) for (let k = 0; k < 3; k++) o[i * 3 + k] = P[I[i] * 3 + k]; return o; };
        (self.__shapes ??= []).push(...[['solids', g], ['walls', walls]].filter((q) => q[1]).map(([kind, g]) => ({ kind, block: this.name, P: flat(g) }))); }
    if (walls) this.wallMesh`,
      ),
    });
  });
  await p.goto(url);
  await p.waitForFunction(() => window.B?.load && Object.values(B.mods.hero.hero.kits).every((k) => k.stat), null, {
    polling: 500,
  });
  const rows = await p.evaluate(
    ([SPOTS, W, H]) => {
      const c = Object.assign(document.createElement('canvas'), { width: W, height: H }),
        gl = c.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true }),
        sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, // prettier-ignore
        pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, `#version 300 es
        in vec3 p; uniform mat4 M; uniform int from; flat out int id; void main() { id = from + gl_VertexID / 3; gl_Position = M * vec4(p, 1.); }`)); // prettier-ignore
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `#version 300 es
        precision highp float; precision highp int; flat in int id; out vec4 c;
        void main() { c = vec4(float(id & 255), float((id >> 8) & 255), float((id >> 16) & 255), 255.) / 255.; }`)); // prettier-ignore
      gl.linkProgram(pr);
      gl.useProgram(pr);
      gl.enable(gl.DEPTH_TEST);
      gl.clearColor(1, 1, 1, 1);
      const L = self.__shapes;
      let all = 0;
      for (const s of L) {
        s.from = all;
        all += s.n = s.P.length / 9;
        gl.bindVertexArray((s.va = gl.createVertexArray()));
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, s.P, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      }
      const { THREE } = B,
        cam = new THREE.PerspectiveCamera(H > W ? 66 : 52, W / H, 0.2, 6000),
        M = new THREE.Matrix4(),
        px = new Uint8Array(W * H * 4),
        out = [];
      for (const [name, E, N, way] of SPOTS) {
        const a = (way * Math.PI) / 180;
        cam.position.set(E - Math.sin(a) * 3, 2.2, -N + Math.cos(a) * 3);
        cam.lookAt(E + Math.sin(a) * 9, 1.7, -N - Math.cos(a) * 9);
        cam.updateMatrixWorld();
        M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
        gl.uniformMatrix4fv(gl.getUniformLocation(pr, 'M'), false, M.elements);
        gl.viewport(0, 0, W, H);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        for (const s of L) {
          gl.uniform1i(gl.getUniformLocation(pr, 'from'), s.from);
          gl.bindVertexArray(s.va);
          gl.drawArrays(gl.TRIANGLES, 0, s.n * 3);
        }
        gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
        const seen = new Uint8Array(all + 1);
        for (let i = 0; i < px.length; i += 4) {
          const id = px[i] | (px[i + 1] << 8) | (px[i + 2] << 16);
          if (id < all) seen[id] = 1;
        }
        const e = M.elements,
          tab = {};
        for (const s of L) {
          const some = new Uint8Array(Math.ceil(s.n / 128)); // stretches (js/stretch.js) of which anything is seen
          for (let t = 0; t < s.n; t++) if (seen[s.from + t]) some[t >> 7] = 1;
          for (let t = 0; t < s.n; t++) {
            let x0 = 9, x1 = -9, y0 = 9, y1 = -9, back = 0, d = 1e9; // prettier-ignore
            for (let k = 0; k < 3; k++) {
              const i = t * 9 + k * 3,
                [x, y, z] = [s.P[i], s.P[i + 1], s.P[i + 2]],
                w = e[3] * x + e[7] * y + e[11] * z + e[15];
              d = Math.min(d, Math.hypot(x - cam.position.x, y - cam.position.y, z - cam.position.z));
              if (w <= 0.2) { back++; continue; } // prettier-ignore
              const X = (e[0] * x + e[4] * y + e[8] * z + e[12]) / w,
                Y = (e[1] * x + e[5] * y + e[9] * z + e[13]) / w;
              ((x0 = Math.min(x0, X)), (x1 = Math.max(x1, X)), (y0 = Math.min(y0, Y)), (y1 = Math.max(y1, Y)));
            }
            if (back === 3 || (!back && (x1 < -1 || x0 > 1 || y1 < -1 || y0 > 1))) continue;
            const far = d < 60 ? '0-60' : d < 200 ? '60-200' : d < 600 ? '200-600' : '600+',
              q = (tab[s.kind + ' ' + far] ??= [0, 0, 0, 0]);
            q[0]++;
            if (seen[s.from + t]) q[1]++;
            if (!back && Math.max((x1 - x0) * W, (y1 - y0) * H) / 2 < 2) q[2]++;
            if (!some[t >> 7]) q[3]++;
          }
        }
        out.push([name, tab]);
      }
      return out;
    },
    [SPOTS, o.viewport.width, o.viewport.height],
  );
  const k = (n) => (n / 1000).toFixed(1).padStart(8);
  console.log(
    'thousands of triangles'.padEnd(30),
    'in view'.padStart(8),
    'seen'.padStart(8),
    '<2 dots',
    'in stretches wholly hidden',
  );
  for (const [name, tab] of rows)
    for (const q of ['solids', 'walls'])
      for (const far of ['0-60', '60-200', '200-600', '600+']) if (tab[q + ' ' + far]) console.log((name + ', ' + q + ' ' + far).padEnd(30), ...tab[q + ' ' + far].map(k)); // prettier-ignore
  await b.close();
})();
