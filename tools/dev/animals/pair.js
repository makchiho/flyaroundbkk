// The same animals at the same second in two versions of the page, for stay.cjs with city.js: append  await pair_({ lon, lat, hour, at, to, back }) and ask for a picture (/shot).
// The common clock is set, 150 steps of a sixtieth of a second are gone, then the picture is drawn. back: the eye has looked the other way for the last second and a half and turns round just now:
// whoever is not moved behind one's back must stand as if they had been.
window.pair_ = async ({ lon, lat, hour, at, to, sea = false, back = false, wait = 8 }) => {
  const url = (p) => new URL(p, document.baseURI).href,
    M = await import(url('js/th/animals/index.js')),
    { geo } = await import(url('js/land/frame.js')),
    { w } = await import(url('js/th/animals/world.js')),
    cam = B.E.camera,
    [x, z] = w.scene(...geo(lon, lat)),
    y = sea ? 0 : w.ground(x, z),
    look = (k) => (
      cam.position.set(x + at[0], y + at[1], z + at[2]),
      cam.lookAt(x + at[0] + k * (to[0] - at[0]), y + to[1], z + at[2] + k * (to[2] - at[2])),
      cam.updateMatrixWorld()
    ),
    H = M.animals.hold,
    render = B.E.renderer.render;
  B.E.setHour(hour);
  B.C.ground = () => -99;
  B.C.update = () => look(1);
  look(1);
  H.t = 31000000 + hour * 3600; // from the very beginning, or everybody comes from wherever the real clock had them
  for (let t = Date.now(); Date.now() - t < wait * 1000;) {
    B.E.stream(cam.position, cam.position);
    B.mods.play.update(0.05);
    B.mods.places?.update(0.05, cam.position);
    M.update(0.05, cam.position);
    await new Promise((r) => setTimeout(r, 20));
  }
  for (const e of document.body.children) if (e.tagName !== 'CANVAS' && !e.querySelector('canvas')) e.style.visibility = 'hidden';
  tickStill(0.016); // the first picture brings what was still waiting for its program
  tickStill(0.016);
  B.E.renderer.render = () => {};
  H.t = 31000000 + hour * 3600;
  for (let i = 0; i < 150; i++) {
    look(back && i > 58 && i < 149 ? -1 : 1);
    H.t += 1 / 60;
    M.update(1 / 60, cam.position);
  }
  B.E.renderer.render = render;
  tickStill(0);
  const s = M.animals.stat;
  return `tris ${s.tris} calls ${s.calls} bodies ${s.bodies} small ${s.small} y ${y.toFixed(2)}`;
};
