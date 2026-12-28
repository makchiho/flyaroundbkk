// Whose triangles reach the card, and which of them is in the picture at all? Stations along the walk of ways.json, looking the way one walks.
//   NODE_PATH=$(npm root -g) node tools/dev/fast/hidden.cjs URL [--way bangkok] [--at e,n,yaw/e,n,yaw] [--n 4 stations] [--hour 13] [--desk] [--shot DIR/name]
// 1. Thirty pictures: triangles by pass and thing, counted at the card's door: of large shapes only the stretches that js/stretch.js sends. (three.js's
//    own count, renderer.info, takes such shapes whole.)
// 2. The finished picture's depth stays, all is drawn once more and writes nothing, in stretches of 128 triangles, or whole where there are copies; the
//    card says of each whether one dot of it is in front. (js/behind.js leaves out nothing here, but is asked: "wrongly" are those it would have
//    left out although a dot of them is seen. That has to be nought.) Of copies one in sight counts for all: "seen" is at most too high there.
const { chromium, devices } = require('playwright'),
  ways = require('./ways.json');
const args = process.argv.slice(2),
  opt = (k, d) => (args.includes('--' + k) ? args.splice(args.indexOf('--' + k), 2)[1] : d),
  AT = opt('at', ''),
  WAY = opt('way', 'bangkok'),
  N = +opt('n', 4),
  HOUR = opt('hour', '13'),
  SHOT = opt('shot', ''),
  DESK = args.includes('--desk'),
  url = args.find((a) => /^http/.test(a)),
  way = ways[WAY].foot,
  stations = AT
    ? AT.split('/').map((s) => s.split(',').map(Number))
    : Array.from({ length: N }, (_, i) => {
        const k = 2 * Math.floor(((i + 0.5) / N) * (way.length / 2 - 1));
        return [way[k], way[k + 1], Math.atan2(way[k + 2] - way[k], way[k + 3] - way[k + 1])];
      });
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
    c = await br.newContext(DESK ? { viewport: { width: 1600, height: 900 } } : { ...devices['iPhone 14'], defaultBrowserType: undefined }), // prettier-ignore
    p = await c.newPage();
  p.setDefaultTimeout(500e3);
  p.on('pageerror', (e) => console.log('ERROR', e.message.slice(0, 200)));
  // before the page keeps the card's calls for itself
  await p.addInitScript(() => {
    const G = WebGL2RenderingContext.prototype,
      D = (window.DOOR = { who: null, pass: '', by: null, cut: null, tris: 0 }),
      note = (n) => {
        D.tris += n;
        if (!D.by) return;
        const k = D.pass + '|' + (D.who ? D.who.name || D.who.type + ' ' + (D.who.from || '') : 'screen');
        (D.by[k] ??= [0, 0])[0] += n;
        D.by[k][1]++;
      };
    G.WHOLE = G.drawElements;
    for (const [k, n] of [
      ['drawElements', (a) => a[1]],
      ['drawArrays', (a) => a[2]],
      ['drawElementsInstanced', (a) => a[1] * a[4]],
      ['drawArraysInstanced', (a) => a[2] * a[3]],
    ]) {
      const was = G[k];
      G[k] = function (...a) {
        const t = a[0] === 4 ? n(a) / 3 : 0;
        if (D.cut && D.who) return D.cut(k, t, a, was, this);
        note(t);
        return was.apply(this, a);
      };
    }
    const ask = G.getExtension;
    G.getExtension = function (name) {
      const x = ask.call(this, name);
      if (name === 'WEBGL_multi_draw' && x && !x.met) {
        x.met = true;
        const was = x.multiDrawElementsWEBGL,
          gl = this;
        x.multiDrawElementsWEBGL = function (mode, n, n0, type, from, f0, k) {
          if (D.cut && D.who) {
            for (let i = 0; i < k; i++) D.cut('drawElements', n[n0 + i] / 3, [mode, n[n0 + i], type, from[f0 + i]], G.WHOLE, gl);
            return;
          }
          let sum = 0;
          for (let i = 0; i < k; i++) sum += n[n0 + i];
          note(sum / 3);
          return was.call(x, mode, n, n0, type, from, f0, k);
        };
      }
      return x;
    };
  });
  await p.goto(`${url}?stats&h=${HOUR}`, { waitUntil: 'commit' });
  await p.waitForFunction(() => window.B?.mods?.play?.play?.jump && document.querySelector('#load')?.classList.contains('done'), null, { polling: 500 }); // prettier-ignore
  const total = {},
    f = (v) => (v / 1000).toFixed(0).padStart(5);
  for (const [i, at] of stations.entries()) {
    const got = await p.evaluate(async (at) => {
      const { play } = window.B.mods.play,
        { E } = window.B,
        D = window.DOOR,
        { boxesOf } = await import(new URL('js/stretch.js', document.baseURI).href),
        { behind, hides } = await import(new URL('js/behind.js', document.baseURI).href),
        wait = (ms) => new Promise((r) => setTimeout(r, ms)),
        { renderer: R, scene, camera } = E,
        gl = R.getContext();
      await play.jump(at[0], at[1], { mode: 'foot', yaw: at[2], found: true });
      for (let i = 0; i < 200 && play.mode !== 'foot'; i++) await wait(200);
      const t = performance.now();
      for (let calm = 0; calm < 8 && performance.now() - t < 45000;) {
        await wait(400);
        calm = E.stat.want === 0 && (!E.idle || E.idle()) ? calm + 1 : 0;
      }
      await wait(6000);
      const render = R.render,
        direct = R.renderBufferDirect,
        asked = [];
      let frames = 0,
        step = 0,
        all = false;
      R.renderBufferDirect = function (cam, s, g, m, o, gr) {
        D.who = o;
        D.pass = cam === camera ? 'main' : cam.isOrthographicCamera ? (s?.isScene && s !== scene ? 'sun' : 'flat') : 'mirror';
        direct.call(this, cam, s, g, m, o, gr);
        D.who = null;
      };
      const cut = (k, n, a, was, ctx) => {
        const o = D.who,
          one = (n, far, args, hid = false) => {
            const q = gl.createQuery();
            gl.beginQuery(gl.ANY_SAMPLES_PASSED, q);
            was.apply(ctx, args);
            gl.endQuery(gl.ANY_SAMPLES_PASSED);
            asked.push([o.name || o.type + ' ' + (o.from || ''), n, far, q, all, hid]);
          },
          mask = gl.getParameter(gl.COLOR_WRITEMASK),
          deep = gl.getParameter(gl.DEPTH_WRITEMASK),
          func = gl.getParameter(gl.DEPTH_FUNC);
        gl.colorMask(false, false, false, false);
        gl.depthMask(false);
        gl.depthFunc(all ? gl.ALWAYS : gl.LEQUAL);
        const box = k === 'drawElements' && boxesOf(o.geometry);
        if (!box) one(n, -1, a);
        else {
          const [mode, count, type, offset] = a,
            size = type === gl.UNSIGNED_INT ? 4 : 2,
            cell = o.material.uniforms?.uCell?.value,
            half = /uCell\.z \* \.5/.test(o.material.vertexShader || '') ? 0.5 : 0,
            end = offset / size + count,
            m = o.matrixWorld.elements;
          for (let from = offset / size; from < end;) {
            const s = Math.floor(from / 384),
              to = Math.min((s + 1) * 384, end),
              x = box[s * 6] + m[12] + (cell ? cell.x + cell.z * half : 0) - camera.position.x,
              z = box[s * 6 + 2] + m[14] + (cell ? cell.y - cell.z * half : 0) - camera.position.z;
            one((to - from) / 3, Math.hypot(Math.max(0, Math.abs(x) - box[s * 6 + 3]), Math.max(0, Math.abs(z) - box[s * 6 + 5])), [mode, to - from, type, from * size], hides(x + camera.position.x, box[s * 6 + 1] + m[13], z + camera.position.z, box[s * 6 + 3], box[s * 6 + 4], box[s * 6 + 5]) && `middle ${[x, box[s * 6 + 1] + m[13] - camera.position.y, z].map((v) => v.toFixed(1))} from the eye, half ${[3, 4, 5].map((i) => box[s * 6 + i].toFixed(1))}`); // prettier-ignore
            from = to;
          }
        }
        gl.colorMask(...mask);
        gl.depthMask(deep);
        gl.depthFunc(func);
      };
      R.render = function (s, cam) {
        if (s === scene && cam === camera) {
          if (step === 0) ((step = 1), (D.by = {}));
          else if (step === 1 && ++frames === 30) {
            step = 2;
            D.kept = D.by;
            D.by = null;
          }
        }
        render.call(R, s, cam);
        if (s !== scene || cam !== camera || step !== 2) return;
        step = 3;
        const auto = R.autoClear;
        behind.on = false;
        R.autoClear = false;
        for (all of [false, true]) {
          D.cut = cut;
          render.call(R, s, cam);
          D.cut = null;
        }
        R.autoClear = auto;
        behind.on = true;
      };
      while (step < 3) await wait(200);
      await wait(2000);
      R.render = render;
      R.renderBufferDirect = direct;
      const seen = {},
        control = [0, 0],
        faults = [],
        guess = [0, 0, 0]; // left out, wrongly, and how many stretches that were
      for (const [name, n, far, q, c, hid] of asked) {
        const s = gl.getQueryParameter(q, gl.QUERY_RESULT);
        gl.deleteQuery(q);
        if (c) {
          control[0] += n;
          if (s) control[1] += n;
          continue;
        }
        if (hid) {
          guess[0] += n;
          if (s) ((guess[1] += n), guess[2]++, faults.push(`${name} ${far.toFixed(0)} m off: ${hid}`));
        }
        const r = (seen[name] ??= [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
        r[0] += n;
        if (s) r[1] += n;
        if (far < 0) continue;
        const k = 2 + (far < 60 ? 0 : far < 200 ? 1 : far < 600 ? 2 : 3) * 2;
        r[k] += n;
        if (s) r[k + 1] += n;
      }
      const by = Object.fromEntries(Object.entries(D.kept).map(([k, r]) => [k, r.map((v) => v / 30)]));
      return {
        by,
        seen,
        control,
        guess,
        faults,
        walls: behind.walls,

        ms: behind.ms,
        rung: E.stat.rung,
        me: [play.me.x, play.me.z],
      };
    }, at);
    for (const w of got.faults.slice(0, 12)) console.log('   wrongly: ' + w);
    if (SHOT) await p.screenshot({ path: `${SHOT}${i}.png` });
    const pass = {};
    for (const [k, [n, c]] of Object.entries(got.by)) {
      const [w, name] = k.split('|'),
        r = (pass[w] ??= [0, 0]);
      r[0] += n;
      r[1] += c;
      (((total[name] ??= { sun: 0, main: 0, mirror: 0, flat: 0, calls: 0, seen: Array(10).fill(0) })[w] += n / stations.length),
        (total[name].calls += c / stations.length));
    }
    for (const [k, r] of Object.entries(got.seen)) if (total[k]) r.forEach((v, j) => (total[k].seen[j] += v / stations.length));
    const S = Object.values(got.seen),
      sum = (j) => S.reduce((n, r) => n + r[j], 0);
    console.log(
      `${at.map((v) => +v.toFixed(2))} -> ${got.me.map((v) => v.toFixed(0))}: ${Object.entries(pass).map(([k, [n, c]]) => `${k} ${f(n)}k in ${c.toFixed(0)}`).join(', ')}; of ${f(sum(0))}k in the picture's pass ${f(sum(1))}k seen; every depth passing ${f(got.control[1])}k; behind fronts ${f(got.guess[0])}k, wrongly ${f(got.guess[1])}k in ${got.guess[2]}; ${got.walls} fronts, ${got.ms.toFixed(2)} ms`, // prettier-ignore
    );
  }
  await br.close();
  const rows = Object.entries(total).sort((a, b) => b[1].main + b[1].sun + b[1].mirror - a[1].main - a[1].sun - a[1].mirror);
  console.log('\nthe middle of all stations, thousands of triangles; drawn/seen by distance only for what is drawn in stretches');
  console.log(' main   sun mirror calls | seen of  main |   0-60     |  60-200    | 200-600    | beyond');
  for (const [k, r] of rows.slice(0, 45))
    console.log(
      `${f(r.main)} ${f(r.sun)} ${f(r.mirror)} ${r.calls.toFixed(1).padStart(5)} | ${f(r.seen[1])} of${f(r.seen[0])} |${[2, 4, 6, 8].map((i) => f(r.seen[i]) + '/' + f(r.seen[i + 1])).join(' |')}  ${k}`, // prettier-ignore
    );
})();
