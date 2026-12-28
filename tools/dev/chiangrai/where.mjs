// In the page, on x, z and yaw of a place itself (play.js --at puts one on the nearest road, fifty metres away at the summit):
//   go(id, x, z, yaw)       stand there; tells how far that came out
//   above(id, x, z, d, pit) look down on it from d metres
const at = (f) => import(new URL('../../../js/' + f, import.meta.url).href);
async function spot(id, x, z) {
  const [{ site }, { list }, { toScene }, { play }] = await Promise.all(
      ['th/site.js', 'th/list.js', 'land/frame.js', 'play/index.js'].map(at),
    ),
    p = list.find((q) => q.id === id);
  return { p, play, at: toScene(...site(p).toCountry(x, z)) };
}
export async function go(id, x, z, yaw = 0) {
  const { p, play, at: [X, Z] } = await spot(id, x, z); // prettier-ignore
  await play.enter('foot', {
    x: X,
    z: Z,
    yaw: (((p.yaw || 0) + yaw) * Math.PI) / 180,
    spot: { id, y: 0, pitch: p.arrive?.pitch },
  });
  return [play.me.x - X, play.me.z - Z].map((n) => +n.toFixed(1));
}
export async function above(id, x, z, d = 40, pit = 1.2) {
  const { play, at: [X, Z] } = await spot(id, x, z); // prettier-ignore
  play.enter('map', {});
  window.B.C.set({ x: X, z: Z, y: 0, d, yaw: 0, pit }, 1);
}
/** the sky as the game itself has it at that place and hour (play.js starts with clear weather, in which no mist lies in the valleys) */
export async function live() {
  const W = await at('mod/weather.js');
  W.set('live', true);
}
/** does what is offered, as the key would, and says what it was */
export async function use() {
  const { play } = await at('play/index.js'),
    o = play.offer;
  o?.go?.();
  return o ? [o.id, o.en ?? o.say?.en, o.go ? 'done' : 'not now'] : 'nothing offered';
}
