// A player that walks and drives by itself over a still picture, to look at the interface without waiting for the city.
//   ?bg=/shots/x.png  ?mode=foot|drive  ?at=E,N  ?yaw=  ?touch  ?lang=th  ?do=map,route,...   see tools/hud-shots.mjs
const Q = new URLSearchParams(location.search);
if (Q.has('fonts'))
  document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: Q.get('fonts') }));
if (Q.has('bg')) document.body.style.backgroundImage = `url(${Q.get('bg')})`;
if (!Q.has('keep')) localStorage.clear();
const { play } = await import('../js/play/index.js'),
  { kept } = await import('../js/play/hud/save.js'),
  { speak } = await import('../js/play/hud/say.js'),
  hud = await import('../js/play/hud/index.js'),
  { hands } = await import('../js/play/input.js');
if (!Q.has('hints')) for (const m of ['foot', 'drive']) for (const h of ['keys', 'pad', 'touch']) kept.told[`how-${m}-${h}`] = 1;
// nobody walks or drives here: the tick below moves the player
for (const m of ['foot', 'drive']) play.mode_(m, { start() {}, step() {}, stop() {} });
const E = { hour: +(Q.get('hour') || 18.7), camera: { position: { x: 0, y: 2, z: 0 } } },
  ctx = { E, C: { set() {}, t: { x: 0, z: 0 } }, mods: { weather: { current: Q.get('sky') || 'rain' } } };
await hud.init(ctx);
if (Q.has('touch')) ((hands.kind = 'touch'), (document.getElementById('hud').dataset.hand = 'touch'));
if (Q.has('lang')) speak(Q.get('lang'));
const [e, n] = (Q.get('at') || '-2240,-480').split(',').map(Number),
  driving = Q.get('mode') === 'drive';
Object.assign(play.me, { x: e, y: 0, z: -n, yaw: ((+Q.get('yaw') || 0) * Math.PI) / 180 });
if (driving) play.ride = { kind: 'tuktuk', kmh: 0, gear: 3, revs: 0.6, label: { en: 'Tuk-tuk', th: 'ตุ๊กตุ๊ก' } };
play.enter(driving ? 'drive' : 'foot');
window.T = { play, hud, kept, hands, ctx, awaited: (await import('../js/play/hud/squares.js')).awaited };
let last = performance.now();
const v = +(Q.get('speed') || 0);
const tick = (t) => {
  requestAnimationFrame(tick);
  const dt = Math.min(0.1, (t - last) / 1000),
    p = play.me;
  last = t;
  p.vx = Math.sin(p.yaw) * v;
  p.vz = -Math.cos(p.yaw) * v;
  p.x += p.vx * dt;
  p.z += p.vz * dt;
  if (driving) play.ride.kmh = v * 3.6;
  const t0 = performance.now();
  hud.update(dt);
  window.T.ms = (window.T.ms || 0) * 0.95 + (performance.now() - t0) * 0.05;
};
requestAnimationFrame(tick);
