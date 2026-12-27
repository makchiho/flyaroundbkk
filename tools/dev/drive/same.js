// Every vehicle twice, from the same place: as it stands parked (drawn by js/traffic.js) and as the one you drive (js/play/garage). In a page of
// live.js, after stage.js:   const t = await import('/drive/tools/dev/drive/same.js'); await t.same(['tuktuk', 'taxi'], .31)
// -> a sheet over the page, above parked, below driven, and how far the mean colours of the vehicle's upper half lie apart (0 to 255)
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export async function same(ids, seed = 0.31, look = {}) {
  const veh = await import(new URL('js/play/vehicles.js', document.baseURI).href),
    { SPECS } = await import(new URL('js/play/vehicles-specs.js', document.baseURI).href);
  if (play.mode !== 'foot') play.enter('foot', { x: play.me.x, z: play.me.z });
  document.getElementById('same')?.remove();
  const { x, z } = play.me,
    q = solid.street(x, z, 60) ?? { x, z, dx: 1, dz: 0 },
    a = Math.atan2(-q.dz, q.dx),
    page = document.querySelector('canvas'),
    W = Math.floor(960 / ids.length),
    H = 270,
    sheet = Object.assign(document.createElement('canvas'), { id: 'same', width: W * ids.length, height: H * 2 }),
    g = sheet.getContext('2d', { willReadFrequently: true }),
    out = {};
  sheet.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:99999';
  for (const [i, id] of ids.entries()) {
    const L = SPECS[id].size[0],
      mean = [];
    let on;
    const shoot = async (row) => {
      const c = Math.cos(on.a),
        s = Math.sin(on.a),
        far = L * 0.75 + 1.6,
        cam = E.camera;
      cam.position.set(on.x + (c * 0.7 + s * 0.9) * far, on.y + SPECS[id].size[2] * 0.5 + 1.9, on.z + (-s * 0.7 + c * 0.9) * far);
      cam.fov = 40;
      cam.closest = 0.05;
      cam.lookAt(on.x, on.y + SPECS[id].size[2] * 0.45, on.z);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      await draw(3);
      E.frame(0, performance.now() / 1000, 0); // read in the same breath, before the browser takes the picture away
      const w = page.height * (W / H);
      g.drawImage(page, (page.width - w) / 2, 0, w, page.height, i * W, row * H, W, H);
      const d = g.getImageData(i * W + W * 0.35, row * H + H * 0.3, W * 0.3, H * 0.25).data,
        m = [0, 0, 0];
      for (let k = 0; k < d.length; k++) if (k % 4 < 3) m[k % 4] += d[k] / (d.length / 4);
      mean.push(m);
    };
    veh.stands.length = 0;
    on = veh.leave({ id, x: q.x, z: q.z, a, look: { seed, ...look } });
    play.enter('foot', { x: q.x + 9, z: q.z + 9 });
    for (let k = 0; k < 20; k++) tick(1 / 30);
    await shoot(0);
    const was = { ...on.look };
    veh.stands.length = 0;
    play.enter('drive', { ride: id, x: q.x, z: q.z, y: on.y, yaw: Math.PI / 2 - a, look: was });
    for (let k = 0; k < 20; k++) (tick(1 / 30), k % 5 === 4 && (await wait(0)));
    on = veh.stands.find((s) => s.driven) ?? on;
    await shoot(1);
    play.enter('foot', { x: q.x + 9, z: q.z + 9 });
    out[id] = [
      mean.map((m) => m.map(Math.round).join()).join(' | '),
      Math.round(Math.max(...mean[0].map((v, k) => Math.abs(v - mean[1][k])))),
    ];
  }
  document.body.append(sheet);
  return out;
}
