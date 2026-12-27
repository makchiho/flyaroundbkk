// Vehicles in a row seen from the front at eye height, as at a red light, with their drivers. In a page of live.js, after stage.js:
//   const t = await import('/drive/tools/dev/drive/fronts.js'); await t.fronts(['van', 'taxi'], 15, 3.2)    models of js/traffic/models.js, hour, metres
import { MODELS } from '/drive/js/traffic/models.js';
export async function fronts(ids, hour = 15, far = 3.2, seeds = [0.12, 0.31, 0.44, 0.58, 0.73, 0.91]) {
  E.setHour(hour);
  if (play.mode !== 'foot') play.enter('foot', { x: play.me.x, z: play.me.z });
  document.getElementById('same')?.remove();
  const { strays } = await import(new URL('js/traffic.js', document.baseURI).href),
    { x, z } = play.me,
    q = solid.street(x, z, 60) ?? { x, z, dx: 1, dz: 0 },
    a = Math.atan2(-q.dz, q.dx),
    y0 = solid.ground(q.x, q.z, play.me.y + 1).y,
    c = Math.cos(a),
    s = Math.sin(a),
    page = document.querySelector('canvas'),
    cols = ids.length > 3 ? 3 : ids.length,
    W = Math.floor(960 / cols),
    H = Math.floor(540 / Math.ceil(ids.length / cols)),
    sheet = Object.assign(document.createElement('canvas'), { id: 'same', width: 960, height: 540 }),
    g = sheet.getContext('2d');
  sheet.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:99999';
  let now = null;
  const one = (show) =>
    now && show(now.k, 1, q.x, y0 + 0.02, q.z, a, now.colour, now.variant, 0, 0, 0, (hour > 18 ? 8 : 0) + now.seed);
  strays.push(one);
  for (const [i, k] of ids.entries()) {
    const [L, , high] = MODELS[k].size,
      eye = k === 'bus' || k === 'truck' ? 1.9 : 1.55;
    now = { k, seed: seeds[i % 6], colour: [[0.6, 0.6, 0.58], [0.6, 0.02, 0.2], [0.03, 0.1, 0.3], [0.5, 0.5, 0.5], [0.4, 0.03, 0.02], [0.02, 0.2, 0.1]][i % 6], variant: { taxi: 1, bus: 2, truck: 1 }[k] ?? 0 }; // prettier-ignore
    const off = L / 2 + far,
      cam = E.camera;
    play.enter('foot', { x: q.x + c * (off + 3), z: q.z - s * (off + 3) });
    for (let j = 0; j < 4; j++) tick(1 / 60); // it is then that the traffic asks for it
    cam.position.set(q.x + c * off + s * 0.1, y0 + eye, q.z - s * off + c * 0.1);
    cam.fov = 30;
    cam.closest = 0.05;
    cam.lookAt(q.x + s * 0.3, y0 + Math.min(high * 0.72, eye - 0.1), q.z + c * 0.3); // at the driver, on the right
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    await draw(3);
    E.frame(0, performance.now() / 1000, 0);
    const w = page.height * (W / H);
    g.drawImage(page, (page.width - w) / 2, 0, w, page.height, (i % cols) * W, Math.floor(i / cols) * H, W, H);
  }
  strays.splice(strays.indexOf(one), 1);
  document.body.append(sheet);
}
