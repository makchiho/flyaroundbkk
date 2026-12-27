// The speed test, on the address ?bench: six places, ten seconds of flight over each, then one screen to take a picture of: frames a second (the middle
// one and the slowest hundredth), milliseconds (mean and worst), the graphics card, triangles and draw calls. Loading is waited for and not counted. The page chooses its sharpness as
// it does for every visitor (js/govern.js); ?bench=fixed holds the setting it begins with, to compare two versions on one machine.
// Nothing is sent anywhere.
import { ll } from './place.js';
import { O } from './land/frame.js';
const R = Math.PI / 180;
// name, longitude, latitude, metres away, turn, tilt, height looked at, hour, metres a second onwards, degrees a second round
export const FLIGHT = [
  ['Bangkok, Yaowarat street', 100.5095, 13.7405, 45, -115, 3, 5, 18.6, 3, 0],
  ['Bangkok, skyline', 100.529, 13.727, 1800, -20, 14, 60, 17.4, 60, 0],
  ['Phang Nga, Ko Tapu', 98.5013, 8.2746, 260, 60, 8, 20, 16.5, 0, 4],
  ['Patong at night', 98.295, 7.894, 500, -90, 12, 10, 20, 15, 0],
  ['Chiang Mai, old town', 98.993, 18.788, 300, 120, 12, 10, 9, 25, 0],
  ['Doi Suthep', 98.92157, 18.804954, 400, 147, 20, 10, 8, 0, 4],
];
export const SECONDS = 10; // of each place that count
const SETTLE = 3, // seconds after loading for the page to find its sharpness
  LONGEST = 60; // seconds that are given to loading
/** Frames in milliseconds: { n, mid, low, mean, worst }, mid and low: frames a second of the middle one and of the slowest hundredth on average */
export function sums(ms) {
  if (!ms.length) return { n: 0, mid: 0, low: 0, mean: 0, worst: 0 };
  const s = [...ms].sort((a, b) => a - b),
    h = s.length >> 1,
    mid = s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2,
    worst = s.slice(-Math.max(1, Math.round(s.length / 100)));
  return {
    n: s.length,
    mid: 1000 / mid,
    low: (1000 * worst.length) / worst.reduce((a, b) => a + b, 0),
    mean: s.reduce((a, b) => a + b, 0) / s.length, // milliseconds, like the longest single frame
    worst: s.at(-1),
  };
}
export function card(gl) {
  const x = gl.getExtension('WEBGL_debug_renderer_info');
  return String((x && gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || 'unknown');
}
/** What somebody sits at, in few words, from what the browser says of itself. hints: navigator.userAgentData's own, where there are any */
export function machine(agent, hints = {}, touches = 0) {
  const v = (re) => (re.exec(agent)?.[1] || '').replace(/_/g, '.'),
    android = /Android/.test(agent),
    pad = /iPad/.test(agent) || (/Macintosh/.test(agent) && touches > 1), // an iPad calls itself a Mac
    model = hints.model || (/Android [\d.]+; ([^;)]+)/.exec(agent)?.[1] ?? '').replace(/ Build.*/, '').replace(/^K$/, '');
  const what = /iPhone/.test(agent)
    ? `iPhone, iOS ${v(/iPhone OS ([\d_]+)/)}`
    : pad
      ? `iPad ${v(/CPU OS ([\d_]+)/)}`
      : android
        ? `${model || 'Android phone'}, Android ${parseInt(hints.platformVersion) || v(/Android ([\d.]+)/)}`
        : /Windows/.test(agent)
          ? `Windows ${hints.platformVersion ? (parseInt(hints.platformVersion) >= 13 ? 11 : 10) : '10 or 11'}`
          : /CrOS/.test(agent)
            ? 'Chromebook'
            : /Macintosh/.test(agent)
              ? 'Mac'
              : /Linux/.test(agent)
                ? 'Linux'
                : 'unknown';
  const name = [['Edge', /Edg\w*\/(\d+)/], ['Opera', /OPR\/(\d+)/], ['Samsung Internet', /SamsungBrowser\/(\d+)/], ['Firefox', /(?:Firefox|FxiOS)\/(\d+)/], ['Chrome', /(?:Chrome|CriOS)\/(\d+)/], ['Safari', /Version\/([\d.]+).*Safari/]].find(([, re]) => re.test(agent)); // prettier-ignore
  return what.trim() + (name ? `, ${name[0]} ${v(name[1])}` : '');
}
/** Everything in one line, to be sent by hand: r as bench() gives it back */
export const oneLine = (r) =>
  [
    `Fly around Thailand, speed test ${r.day}`,
    r.machine,
    r.card.replace(/\s*\|\s*/g, ' '),
    `${r.all.mid.toFixed(0)} fps (slowest ${r.all.low.toFixed(0)})`,
    r.rows.map((q) => `${q.name.split(', ').pop()} ${q.mid.toFixed(0)}/${q.low.toFixed(0)}${q.there ? '' : '*'}`).join(', '),
    `ms mean/worst ${r.rows.map((q) => `${q.mean.toFixed(1)}/${q.worst.toFixed(0)}`).join(' ')}`,
    `page ${r.page.join('x')} at ${+r.ratio.toFixed(2)}`,
    `drawn ${r.size.join('x')} at ${r.rows.map((q) => q.scale.toFixed(2)).join(' ')}${r.fixed ? ' fixed' : ''}`,
    // the rung of js/govern.js at each place, 0 is the best
    `quality ${r.kind}, rung ${r.rows.map((q) => q.rung).join(' ')} of ${r.rungs - 1}`,
  ].join(' | ');
/** B: what js/main.js puts together. gov: the governor of sharpness. Resolves with what the screen shows */
export async function bench({ E, C, mods, gov }, fixed) {
  const stands = await import('./th/index.js').then(
      (m) => m.stands,
      () => null,
    ),
    box = document.createElement('div'),
    line = (tag, text, to = box) => to.appendChild(Object.assign(document.createElement(tag), { textContent: text }));
  Object.assign(box.style, {
    position: 'fixed',
    inset: 0,
    zIndex: 99,
    color: '#fff',
    font: '16px/1.5 system-ui, sans-serif',
    padding: 'max(16px, env(safe-area-inset-top)) 20px 16px',
    overflow: 'auto',
    textShadow: '0 1px 3px #000',
  });
  document.body.classList.add('clean');
  document.body.append(box); // lies over everything, so that no finger or mouse steers
  const hush = (e) => e.stopImmediatePropagation();
  for (const k of ['keydown', 'keyup', 'wheel']) addEventListener(k, hush, { capture: true });
  document.querySelector('#sky [data-k=clear]')?.click(); // the same weather for all
  if (mods.bird?.flying?.()) mods.bird.leave();
  if (fixed) gov.frame = () => {};
  const rows = [],
    wait = () => new Promise((r) => requestAnimationFrame(r));
  for (const [i, [name, lon, lat, d, yaw, pit, y, hour, on, round]] of FLIGHT.entries()) {
    const say = line('p', `${i + 1} of ${FLIGHT.length}: ${name}`);
    say.style.margin = 0;
    const [x, z] = ll(lon, lat),
      g = { d, y, yaw: yaw * R, pit: pit * R };
    let going = 0;
    C.stop();
    C.tour = (dt) => {
      const { g: now } = C;
      if (going) {
        now.yaw += round * R * dt;
        now.x -= Math.sin(now.yaw) * on * dt;
        now.z -= Math.cos(now.yaw) * on * dt;
      } else Object.assign(now, g, { x: x - O.x, z: z - O.z });
      C.set(now);
    };
    E.setHour(hour);
    const t0 = performance.now();
    let there = false;
    for (let calm = 0; !there && performance.now() - t0 < LONGEST * 1000;) {
      await wait();
      const t = performance.now(),
        done = t - t0 > 1500 && E.stat.want === 0 && E.idle() && (!stands || stands(x - O.x, z - O.z));
      calm = done ? calm || t : 0;
      there = done && t - calm > 700; // for a moment, not just between two files
    }
    const load = (performance.now() - t0) / 1000;
    going = 1;
    let ms = [],
      tris = 0,
      calls = 0,
      begun = 0,
      last = await wait();
    // a tab that was hidden has to begin this place again
    while (!begun || last - begun < SECONDS * 1000) {
      const t = await wait();
      begun ||= t + SETTLE * 1000;
      if (document.hidden) ((ms = []), (begun = 0), (tris = calls = 0));
      else if (last >= begun) {
        ms.push(t - last);
        tris = Math.max(tris, E.stat.tris);
        calls = Math.max(calls, E.stat.calls);
      }
      last = t;
    }
    rows.push({ name, ...sums(ms), ms, tris, calls, load, there, scale: E.Q.scale, rung: gov.level });
    say.remove();
  }
  C.stop();
  const all = sums(rows.flatMap((r) => r.ms)),
    gl = E.renderer.getContext(),
    out = {
      card: card(gl),
      all,
      rows,
      size: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      page: [innerWidth, innerHeight],
      ratio: devicePixelRatio,
      rungs: gov.rungs,
      kind: gov.kind,
      agent: navigator.userAgent,
      day: new Date().toISOString().slice(0, 10),
      fixed: !!fixed,
    };
  const hints = await navigator.userAgentData?.getHighEntropyValues?.(['model', 'platformVersion']).catch(() => null);
  out.machine = machine(out.agent, hints || {}, navigator.maxTouchPoints);
  out.line = oneLine(out);
  box.style.background = 'rgba(8, 12, 18, .92)';
  line('h2', `${all.mid.toFixed(0)} frames a second, slowest hundredth ${all.low.toFixed(0)}`).style.margin = '0 0 4px';
  line('p', out.card).style.margin = 0;
  // one line to send to whoever asked for it: a button copies it, a long press or the mouse marks it
  const words = line('p', out.line),
    copy = line('button', 'Copy this line');
  words.style.cssText =
    'margin:14px 0 8px;max-width:760px;padding:10px 12px;border:1px solid #ffffff55;border-radius:6px;overflow-wrap:anywhere;user-select:all;-webkit-user-select:all';
  copy.type = 'button';
  copy.style.cssText =
    'height:48px;padding:0 20px;border-radius:6px;background:#fff;color:#10141a;font:500 17px system-ui,sans-serif';
  copy.onclick = async () => {
    let done = false;
    try {
      await navigator.clipboard.writeText(out.line);
      done = true;
    } catch {
      // a browser that does not let pages near the clipboard: marked, and copied the old way
      getSelection().selectAllChildren(words);
      done = document.execCommand('copy');
    }
    copy.textContent = done ? 'Copied' : 'Marked: copy it by hand';
  };
  const table = line('table', '');
  Object.assign(table.style, {
    borderCollapse: 'collapse',
    margin: '12px 0',
    width: '100%',
    maxWidth: '760px',
    fontSize: innerWidth < 600 ? '11.5px' : '14px', // seven columns on a phone
  });
  const row = (cells, tag) => {
    const tr = line('tr', '', table);
    cells.forEach((c, i) =>
      Object.assign(line(tag, c, tr).style, {
        textAlign: i ? 'right' : 'left',
        padding: '3px 6px 3px 0',
        borderBottom: '1px solid #ffffff33',
      }),
    );
  };
  row(['Place', 'Middle', 'Slowest 1 %', 'Triangles', 'Calls', 'Sharpness', 'Loading'], 'th');
  for (const r of rows)
    row(
      [
        r.name,
        r.mid.toFixed(0),
        r.low.toFixed(0),
        (r.tris / 1e6).toFixed(2) + ' M',
        String(r.calls),
        r.scale.toFixed(2),
        r.load.toFixed(0) + (r.there ? ' s' : ' s, not all'),
      ],
      'td',
    );
  line(
    'p',
    `Page ${innerWidth} x ${innerHeight}, pixel ratio ${devicePixelRatio}, drawn at ${out.size.join(' x ')}${fixed ? ', fixed sharpness' : ''}`,
  ).style.margin = 0;
  line('p', 'Frames a second cannot be higher than what the screen shows (often 60). ' + out.agent).style.cssText =
    'margin:0;font-size:12px;opacity:.8';
  removeEventListener('keydown', hush, { capture: true });
  removeEventListener('keyup', hush, { capture: true });
  return out;
}
