// Looks for light that jumps. In the page of play.js or live.cjs: (await import('…/tools/dev/sky/steps.js')).run(B, { … }) plays on without drawing and
// notes from frame to frame how much brighter or darker sun, sky light, haze and exposure make the picture, in stops, and every other number of the light.
// What: { from, hours, secs } the day flies past; { secs } real time; each: called before every frame (n, t), to steer, or to change the weather
const flat = (v) => (v?.toArray ? v.toArray().filter((x) => typeof x === 'number') : typeof v === 'number' ? [v] : []);
const lum = (c) => 0.2126 * c.x + 0.7152 * c.y + 0.0722 * c.z;
const SKIP =
  /Time|Frame|Cam|Eye$|VP|SM\d|Px|Drift|Cloud|Mix|Bolt|Flash|Strike|Fine|Loc|Wind|Gust|Shaft$|Cells|Cover|Gal|Pole|Tx|Bias/;
export async function run(B, { from, hours = 24, secs = 60, each, fps = 30, worst = 24, course, step } = {}) {
  const { E, C } = B,
    G = E.G,
    A = E.AIR,
    S = E.sky,
    out = [],
    most = new Map();
  const { skyStep } = await import(new URL('js/sky/index.js', document.baseURI).href),
    r = E.renderer,
    render = r.render;
  r.render = () => {}; // the sums alone: a sky painted without a graphics card takes for ever
  const all = {
    ...Object.fromEntries(Object.entries(S).map(([k, u]) => ['sky.' + k, u])),
    ...Object.fromEntries(Object.entries(A).map(([k, u]) => ['air.' + k, u])),
  };
  for (const k in G) all['G.' + k] = G[k];
  const names = Object.keys(all).filter((k) => !SKIP.test(k) && flat(all[k]?.value).length);
  const read = () => {
    const x = E.exposure,
      sun = lum(G.uSunCol.value) * Math.max(G.uSun.value.y, 0.05),
      o = { all: Math.log2((sun + lum(G.uSkyCol.value)) * x), sky: Math.log2(lum(G.uSkyCol.value) * x), ex: Math.log2(x) };
    for (const k of names) o[k] = flat(all[k].value);
    return o;
  };
  let ms = 0,
    was = null,
    N = Math.round(secs * fps);
  const track = [];
  for (let n = 0; n < N; n++) {
    const t = n / fps;
    if (from !== undefined) E.setHour((from + (hours * n) / N) % 24);
    each?.(n, t);
    step?.(1 / fps);
    if (!step) E.camera.updateMatrixWorld();
    const t0 = performance.now();
    skyStep(1 / fps);
    ms += performance.now() - t0;
    const o = read();
    if (was)
      for (const k in o) {
        const a = o[k],
          b = was[k],
          d = Array.isArray(a)
            ? Math.max(...a.map((q, i) => Math.abs(q - b[i]) / (Math.max(Math.abs(q), Math.abs(b[i])) + 1e-3)))
            : Math.abs(a - b);
        const m = most.get(k) || { d: 0 };
        if (d > m.d) most.set(k, { d, t, hour: E.hour, b, a });
        if (!Array.isArray(a) && d > 0.03) out.push([k, +t.toFixed(2), +E.hour.toFixed(3), +(a - b).toFixed(3)]);
      }
    was = o;
    if (n % Math.round(N / 48) === 0)
      track.push(`${E.hour.toFixed(2)} all ${o.all.toFixed(2)} sky ${o.sky.toFixed(2)} ex ${E.exposure.toFixed(3)}`);
    if (n % 200 === 0) await new Promise((r) => setTimeout(r));
  }
  r.render = render;
  E.skyDirty();
  const f = (v) => (Array.isArray(v) ? v.map((q) => +q.toPrecision(3)).join(' ') : +v.toFixed(3));
  return (
    `${(ms / N).toFixed(2)} ms a step; steps over .03 stops: ${out.length}\n` +
    out
      .slice(0, worst)
      .map((q) => q.join(' '))
      .join('\n') +
    '\nlargest steps, share of the value:\n' +
    [...most]
      .filter((q) => q[1].d > 0.02)
      .sort((a, b) => b[1].d - a[1].d)
      .slice(0, worst)
      .map(([k, m]) => `${k} ${m.d.toFixed(3)} at ${m.t.toFixed(1)} s, ${m.hour?.toFixed(2)} h: ${f(m.b)} > ${f(m.a)}`)
      .join('\n') +
    '\n' +
    track.join('\n')
  );
}
