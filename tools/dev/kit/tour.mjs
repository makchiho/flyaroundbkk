// In the page, from tools/play.js: put down on foot at a spot of the country and play until what stands there has come. No imports of its own, so that
// it also serves an older checkout. js=return (await import(new URL('tools/dev/kit/tour.mjs', document.baseURI).href)).visit(E, N, yaw, seconds)
export async function visit(E, N, yaw = 0, seconds = 40, y) {
  const get = (p) => import(new URL(p, document.baseURI).href),
    [{ play }, { toScene }, places] = await Promise.all(['js/play/index.js', 'js/land/frame.js', 'js/th/index.js'].map(get)),
    [x, z] = toScene(E, N),
    from = performance.now();
  play.enter('foot', { x, z, y, yaw: (yaw * Math.PI) / 180, sudden: true, again: true, firm: true });
  let n = 0,
    there = 0;
  while (performance.now() - from < seconds * 1000) {
    window.T.step(1 / 30);
    if (n++ % 6 === 0) window.T.draw(1);
    if (!there && places.stands(...toScene(E, N))) there = Math.round(performance.now() - from);
    await new Promise((r) => setTimeout(r, 10));
  }
  return { steps: n, there, me: [play.me.x, play.me.y, play.me.z].map(Math.round) };
}
