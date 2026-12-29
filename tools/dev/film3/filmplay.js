// Plays the game by script and takes pictures: node play.js CHECKOUT /abs/out.png --at lon,lat[,yaw] [options] "script"
//   --at 100.51,13.74[,90]   where to start (degrees; yaw 0 looks north, 90 east). Or --en east,north[,yaw] in country metres
//   --mode foot              the mode to begin with ('foot', 'drive', 'fly', 'map'); --how '{"y":12}' = more for play.enter(mode, how)
//   --hour 17.5  --rain|--storm|--haze|--clear  --w 800 --h 450  --n 8 (frames that make one picture)  --full (not only 2 km round)  --phone  --dpr 2
//   --js "code"              run once before the start (async, with B, play, walk, solid, camera in reach)
//   --most 4                 minutes the script may take once the city is up
//   --count                  triangles and calls as a player has them: a still draws reflections whether water is in sight or not, up to a million too many
//   --cols 2                 pictures per row          --log   prints the state every half second of the game
// Script: steps split by ';'. A step is
//   2 w run                  hold keys for 2 seconds of the game: w a s d run brake horn gas back left right; numbers: move=0.3,0.5 steer=-0.4
//   jump | use | lights | view | reset     pressed for one frame (may stand in front of a time: "jump 1 w")
//   look=90,-10              turn the camera so many degrees right and up during this step        yaw=90 pitch=-5   set it at once
//   shot  or  shot=name      a picture                                      strip=6,0.1  six pictures, 0.1 s of the game apart
//   film=60 w                sixty pictures, each a 30th of a second after the other, drawn as in play and not smoothed: film.py says what jumps or flickers
//                            and lays twelve of them on a sheet beside the output; look=90,0 is degrees a second here
//   map=20,1                 prints a plan of the 20 m round the player in steps of 1 m: # in the way, ~ water, letters the kind of ground,
//                            capitals where it is more than 1 m higher, @ the player, + somebody or something that moves
//   js=code                  run it now (no ';' in it); what it returns is printed
// The game goes on in fixed steps of 1/30 s and only the pictures are drawn, so a minute of play takes seconds. Every picture prints where
// the player is and what the frame cost. Waits in the queue for pictures (see render.js): run it in the background.
const { chromium } = require('playwright'),
  { execFileSync } = require('child_process'),
  { slot, free } = require('../queue.js');
const a = process.argv.slice(2),
  co = a.shift(),
  out = a.shift(),
  o = { w: 800, h: 450, n: 8, mode: 'foot', cols: 2, how: '{}', js: '', most: 4 },
  steps = [];
while (a.length) {
  const k = a.shift();
  if (/^--(rain|storm|haze|clear)$/.test(k)) o.weather = k.slice(2);
  else if (/^--(log|full|phone|count)$/.test(k)) o[k.slice(2)] = 1;
  else if (k.startsWith('--')) o[k.slice(2)] = a.shift();
  else steps.push(...k.split('\n'));
}
const [p0, p1, yaw = 0] = (o.at || o.en || '100.5095,13.7408').split(',').map(Number);
// country metres to degrees, near enough for the first view
let [lon, lat] = [p0, p1];
if (o.en) {
  const k = 0.9996,
    y = (p1 + 1520000) / k,
    x = (p0 + 165500) / k,
    phi = y / 110600;
  lat = phi;
  for (let i = 0; i < 6; i++) lat += (y - meridian(lat)) / 110600;
  lon = 99 + x / (111320 * Math.cos((lat * Math.PI) / 180));
}
function meridian(l) {
  const e = 0.00669437999014,
    r = (l * Math.PI) / 180;
  return (
    6378137 *
    ((1 - e / 4 - (3 * e * e) / 64) * r -
      ((3 * e) / 8 + (3 * e * e) / 32) * Math.sin(2 * r) +
      ((15 * e * e) / 256) * Math.sin(4 * r))
  );
}
process.on('exit', free);
process.on('SIGTERM', () => process.exit(1));
process.on('SIGINT', () => process.exit(1));
(async () => {
  await slot(co);
  const t0 = Date.now(),
    b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    }),
    p = await b.newPage({
      viewport: { width: +o.w, height: +o.h },
      ...(o.phone && { isMobile: true, hasTouch: true, deviceScaleFactor: +(o.dpr || 1) }),
    });
  p.setDefaultTimeout(600000); // a busy machine takes minutes to bring the city up
  let told = 0;
  p.on('pageerror', (e) =>
    console.log('PAGEERROR', e.message.slice(0, 400), (e.stack || '').split('\n').slice(1, 4).join(' | ')),
  );
  p.on('console', (m) => {
    if (['error', 'warning'].includes(m.type()) && told++ < 12 && !/GPU stall/.test(m.text()))
      console.log(
        'CONSOLE',
        m
          .text()
          .replace(/[\s\S]*?(ERROR[^\n]*)[\s\S]*/, '$1')
          .slice(0, 400),
      );
  });
  const at = `${lon.toFixed(6)},${lat.toFixed(6)},160,${yaw},25`;
  await p.goto(
    `http://localhost:8800/${co}/index.html?still${o.count ? '&live' : ''}&n=1${o.full ? '' : '&lite'}${o.weather ? '&w=' + o.weather : ''}${o.blocks ? (o.blocks[0] === '&' ? o.blocks : '&blocks=' + o.blocks) : ''}&at=${at}`,
  );
  await Promise.race([
    p.waitForFunction(() => document.title === 'ready'),
    new Promise((_, no) =>
      p.once('pageerror', (e) => /already been|not provide|Unexpected|is not defined|SyntaxError/.test(e.message) && no(e)),
    ),
  ]);
  const up = Date.now();
  console.log('city up after', ((Date.now() - t0) / 1000).toFixed(0) + 's');
  const began = await p.evaluate(
    async ({ o, lon, lat, yaw, en }) => {
      const m = await import(new URL('js/play/index.js', document.baseURI).href),
        { play, walk, solid, camera } = m,
        { E, C, Tr, mods } = B,
        wait = (ms) => new Promise((r) => setTimeout(r, ms));
      Object.assign(window, { play, walk, solid, camera });
      const hand = { move: [0, 0], look: [0, 0] },
        T = (window.T = { t: 0, hand });
      play.read = () => {
        const i = play.input;
        for (const k of ['run', 'jump', 'use', 'brake', 'horn', 'lights', 'view', 'reset']) i[k] = !!hand[k];
        i.move = [...hand.move];
        i.look = [...hand.look];
        i.steer = hand.steer ?? hand.move[0];
        i.gas = hand.gas ?? Math.max(0, hand.move[1]);
        i.back = hand.back ?? Math.max(0, -hand.move[1]);
        i.kind = 'keys';
      };
      const { updateMods } = await import(new URL('js/mods.js', document.baseURI).href),
        { runJobs, apart } = await import(new URL('js/hooks.js', document.baseURI).href);
      if (apart.reach < 2600) apart.reach = 2600; // js/main.js does it when the loading screen goes, which it never does here
      // one step of the game without a picture
      T.step = (dt) => {
        runJobs(4, E.camera.position); // the page does it in its loop: traffic, models and stalls are made there
        updateMods(dt, E.camera.position);
        C.update(dt);
        E.stream(E.camera.position, C.t);
        Tr.update(dt, E.camera.position);
        E.camera.updateMatrixWorld();
        T.t += dt;
      };
      // until everything near has come and stands
      T.settle = async (most = 400) => {
        for (let k = 0; k < most; k++) {
          updateMods(0, E.camera.position);
          E.stream(E.camera.position, C.t);
          await wait(25);
          if (k > 6 && !E.stat.want && E.idle()) break;
        }
      };
      T.state = () => {
        const { me } = play,
          g = solid.ground(me.x, me.z, me.y),
          f = (v) => +v.toFixed(2);
        return {
          t: f(T.t),
          mode: play.mode + (play.mode === 'foot' ? ':' + walk.body.mode : ''),
          at: [f(me.x), f(me.y), f(me.z)],
          yaw: Math.round((me.yaw * 180) / Math.PI),
          v: f(Math.hypot(me.vx, me.vz)),
          on: g.kind,
          offer: play.offer?.id,
          arm: f(camera.view.back),
        };
      };
      T.map = (r, d) => {
        const { me } = play,
          rows = [],
          movers = [];
        for (const f of play.movers || []) f(me.x, me.z, r * 1.5, movers);
        for (let z = -r; z <= r; z += d) {
          let l = '';
          for (let x = -r; x <= r; x += d) {
            const px = me.x + x,
              pz = me.z + z,
              g = solid.ground(px, pz, me.y),
              o = solid.push(px, pz, 0.12, Math.max(g.y, me.y - 0.5) + 0.5, 1.2);
            if (Math.abs(x) < d / 2 && Math.abs(z) < d / 2) l += '@';
            else if (movers.some((m) => Math.hypot(m.x - px, m.z - pz) < d * 0.75)) l += '+';
            else if (Math.hypot(o[0], o[1]) > 0) l += '#';
            else l += g.water !== null ? '~' : g.y > me.y + 1 ? g.kind[0].toUpperCase() : g.kind[0];
          }
          rows.push(l);
        }
        return rows.join('\n');
      };
      T.draw = (n) => {
        // a few moving frames, then the same one again until it is smooth
        for (let k = 0; k < 3; k++) {
          updateMods(k ? 0 : 0.0001, E.camera.position);
          E.frame(k ? 0 : 0.016, C.t, C.d);
        }
        for (let k = 3; k < n; k++) E.frame(0, C.t, C.d);
        return { calls: E.stat.calls, tris: E.stat.tris };
      };
      if (o.hour) E.setHour(+o.hour);
      if (o.js) await (0, eval)(`(async()=>{${o.js}})()`);
      const [x, z] = en ? m.toScene(en[0], en[1]) : B.ll(lon, lat), // both in metres of the frame the page has opened in
        how = { x, z, ...JSON.parse(o.how) };
      if (o.at?.split(',').length > 2 || o.en?.split(',').length > 2) how.yaw = (yaw * Math.PI) / 180;
      play.enter(o.mode, how);
      for (let k = 0; k < 60; k++) {
        await T.settle(20);
        for (let q = 0; q < 3; q++) T.step(1 / 30);
        if (!E.stat.want && E.idle() && (o.mode !== 'foot' || walk.body.time > 0)) break;
      }
      for (let k = 0; k < 45; k++) T.step(1 / 30);
      return T.state();
    },
    { o, lon, lat, yaw, en: o.en ? [p0, p1] : null },
  );
  console.log('start', JSON.stringify(began));
  const files = [];
  const shoot = async (name) => {
    await p.evaluate(() => T.settle(60));
    // what is only made while frames are drawn (the lamps' light on people, js/th/lamplight.js) is there in the first picture too
    if (!files.length) await p.evaluate(() => { for (let k = 0; k < 3; k++) (T.draw(1), T.step(1 / 30)); }); // prettier-ignore
    const cost = await p.evaluate((n) => T.draw(n), o.count ? Math.max(16, +o.n) : +o.n),
      f = out.replace(/\.png$/, '') + `.p${files.length}.png`;
    await p.screenshot({ path: f });
    files.push(f);
    console.log(
      `shot ${files.length} ${name || ''}`,
      JSON.stringify(await p.evaluate(() => T.state())),
      JSON.stringify(cost) + (o.count ? '' : ' (mirror drawn, seen or not: --count for what a player has)'),
    );
  };
  for (const raw of steps) {
    const s = raw.trim();
    if (!s) continue;
    if (Date.now() - up > o.most * 60000 && files.length) {
      console.log(
        'STOPPED ' + o.most + ' minutes after the city was up; not played: ' + steps.slice(steps.indexOf(raw)).join(';'),
      );
      break;
    }
    if (s.startsWith('js=')) {
      console.log('js', JSON.stringify(await p.evaluate((c) => (0, eval)(`(async()=>{${c}})()`), s.slice(3))));
      continue;
    }
    if (/^map(=|$)/.test(s)) {
      const [r = 20, d = 1] = s.slice(4).split(',').filter(Boolean).map(Number);
      console.log(await p.evaluate(([r, d]) => T.map(r, d), [r, d]));
      continue;
    }
    if (/^shot(=|$)/.test(s)) {
      await shoot(s.slice(5));
      continue;
    }
    // film=60 words: that many pictures, a 30th of a second apart, with all that stands on the screen, straight into OUT.mp4
    const film = /^film=(\d+)\s*(.*)$/.exec(s);
    if (film) {
      // --grow 1280x720: what is drawn for the first time is made ready in a small picture (that alone takes some GB), and only then it becomes a large one
      if (o.grow) {
        for (let k = 0; k < 4; k++) await p.evaluate(() => { B.E.frame(1 / 30, B.C.t, B.C.d); B.E.renderer.domElement.toDataURL('image/jpeg', 0.5); });
        const [width, height] = o.grow.split('x').map(Number);
        await p.setViewportSize({ width, height });
        await p.waitForTimeout(1500);
        o.grow = 0;
      }
      const f = out.replace(/\.png$/, '') + (o.reel = (o.reel ?? 0) + 1) + '.mp4', t1 = Date.now(), fs = require('fs'); fs.writeFileSync(f.replace('.mp4', '.names'), '');
      const ff = require('child_process').spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', f], { stdio: ['pipe', 'inherit', 'inherit'] });
      for (let k = 0; k < +film[1]; k++) {
        const got = await p.evaluate(([words, first]) => {
          const h = T.hand;
          if (first) {
            Object.assign(h, { move: [0, 0], look: [0, 0], run: false, brake: false, horn: false, steer: undefined, gas: undefined, back: undefined });
            for (const w of words) { const [k, v] = w.split('='), n = v?.split(',').map(Number); if (k === 'w') h.move[1] = 1; else if (k === 'look') h.look = n.map((q) => (q * Math.PI) / 180 / 30); else if (k === 'steer' || k === 'gas' || k === 'back') h[k] = n ? n[0] : 1; else if (/^(run|brake)$/.test(k)) h[k] = true; }
          }
          T.step(1 / 30); T.each?.(); B.E.frame(1 / 30, B.C.t, B.C.d);
          const names = [...document.querySelectorAll('.h-over > *')].filter((e) => !e.classList.contains('go') && e.checkVisibility({ opacityProperty: true }) && e.classList.contains('on')).map((e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return [e.textContent.trim(), +(r.x + r.width / 2).toFixed(2), +(r.y + r.height / 2).toFixed(2), +c.opacity, parseFloat(c.fontSize), c.fontWeight]; });
          return [B.E.renderer.domElement.toDataURL('image/jpeg', 0.96).slice(23), names];
        }, [film[2].split(/\s+/).filter(Boolean), k === 0]);
        const j = Buffer.from(got[0], 'base64');
        if (k % 20 === 0) fs.writeFileSync(f.replace('.mp4', '-' + k + '.jpg'), j);
        fs.appendFileSync(f.replace('.mp4', '.names'), JSON.stringify(got[1]) + '\n');
        if (!ff.stdin.write(j)) await new Promise((r) => ff.stdin.once('drain', r));
        if (k % 5 === 0) console.log('picture', k, require('os').freemem() / 1e9 | 0, 'GB free', ((Date.now() - t1) / 1000 / (k + 1)).toFixed(2) + ' s each', JSON.stringify(await p.evaluate(() => T.state())));
      }
      ff.stdin.end(); await new Promise((r) => ff.on('close', r));
      console.log('film', f, film[1], 'pictures', ((Date.now() - t1) / 1000).toFixed(0) + ' s');
      continue;
    }
    const strip = /^strip=(\d+),([\d.]+)\s*(.*)$/.exec(s),
      act = async (words, seconds) => {
        const log = await p.evaluate(
          async ({ words, seconds, log }) => {
            const h = T.hand,
              once = [],
              said = [];
            Object.assign(h, {
              move: [0, 0],
              look: [0, 0],
              run: false,
              brake: false,
              horn: false,
              jump: false,
              use: false,
              lights: false,
              view: false,
              reset: false,
              steer: undefined,
              gas: undefined,
              back: undefined,
            });
            let turn = [0, 0];
            for (const w of words) {
              const [k, v] = w.split('='),
                n = v?.split(',').map(Number);
              if (k === 'w') h.move[1] = 1;
              else if (k === 's') h.move[1] = -1;
              else if (k === 'a') h.move[0] = -1;
              else if (k === 'd') h.move[0] = 1;
              else if (k === 'move') h.move = n;
              else if (k === 'look') turn = n.map((q) => (q * Math.PI) / 180);
              else if (k === 'yaw') camera.view.yaw = (n[0] * Math.PI) / 180;
              else if (k === 'pitch') camera.view.pitch = (n[0] * Math.PI) / 180;
              else if (k === 'zoom') camera.view.zoom = n[0];
              else if (k === 'steer') h.steer = n[0];
              else if (k === 'left') h.steer = -1;
              else if (k === 'right') h.steer = 1;
              else if (k === 'gas' || k === 'back') h[k] = n ? n[0] : 1;
              else if (/^(run|brake|horn)$/.test(k)) h[k] = true;
              else if (/^(jump|use|lights|view|reset)$/.test(k)) once.push(k);
              else console.warn('play.js does not know ' + w);
            }
            const l = Math.hypot(...h.move);
            if (l > 1) h.move = h.move.map((q) => q / l);
            const N = Math.max(1, Math.round(seconds * 30));
            h.look = [turn[0] / N, (turn[1] || 0) / N];
            for (let k = 0; k < N; k++) {
              for (const q of once) h[q] = k === 0;
              T.step(1 / 30);
              if (log && k % 15 === 14) said.push(T.state());
              if (k % 10 === 9) await new Promise((r) => setTimeout(r, 0)); // tiles and pictures arrive in between
            }
            return said;
          },
          { words, seconds, log: !!o.log },
        );
        for (const l of log) console.log('  ', JSON.stringify(l));
      };
    if (strip) {
      for (let k = 0; k < +strip[1]; k++) {
        await act(strip[3].split(/\s+/).filter(Boolean), +strip[2]);
        await shoot('strip ' + k);
      }
      continue;
    }
    const words = s.split(/\s+/),
      i = words.findIndex((w) => /^[\d.]+$/.test(w)),
      seconds = i < 0 ? 1 / 30 : +words.splice(i, 1)[0];
    await act(words, seconds);
  }
  await b.close();
  free();
  if (files.length)
    execFileSync('python3', [
      '-c',
      `
import sys
from PIL import Image
k=int(sys.argv[2]);F=sys.argv[3:];I=[Image.open(f).convert('RGB') for f in F];w,h=I[0].size;k=min(k,len(I));c=Image.new('RGB',(w*k,h*((len(I)+k-1)//k)))
for i,q in enumerate(I):c.paste(q,(i%k*w,i//k*h))
c.save(sys.argv[1])
import os
for f in F:os.remove(f)`,
      out,
      String(o.cols),
      ...files,
    ]);
  console.log('saved', out, ((Date.now() - t0) / 1000).toFixed(0) + 's');
})().catch((e) => {
  console.log('FAIL', e.message.slice(0, 600));
  process.exit(1);
});
