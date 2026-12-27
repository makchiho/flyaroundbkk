// Off the flying tuk-tuk: where the camera goes from picture to picture, how near it comes to the tuk-tuk, how much of the picture that fills.
//   [LOUD=1] node tools/dev/walk/swing.mjs lon,lat [metres up, 15] [how many headings, 6]
const [at, up = 15, many = 6] = process.argv.slice(2);
globalThis.swing = async () => {
  const { play, E, go, settle, solid } = globalThis,
    { Vector3 } = await import('three'),
    bird = await import('../../../js/mod/bird.js'),
    c = E.camera,
    v = new Vector3(),
    f = (n) => n.toFixed(1),
    start = { x: play.me.x, z: play.me.z };
  await settle(20000);
  const { stands } = await import('../../../js/th/index.js');
  for (let k = 0; k < 40 && !stands(start.x, start.z); k++) (await go(0.5), await settle(1500));
  play.ctx.still = false; // else there is no way over from the air, only the end of it
  for (let i = 0; i < many; i++) {
    const yaw = (i / many) * 2 * Math.PI,
      { x, z } = start,
      y = solid.ground(x, z, 400).y + +up;
    for (let k = 0; k < 40 && !(stands(x, z) && solid.ready(x, z, 40)); k++) (await go(0.2), await settle(1500));
    play.enter('fly', { sudden: true });
    bird.from(new Vector3(x, y, z), yaw, 12);
    bird.state.auto = false;
    for (let k = 0; k < 24; k++) (await go(1 / 30), (bird.solid.debug().h = null));
    for (let k = 0; k < 40 && !play.offer; k++) (await go(1 / 30), (bird.solid.debug().h = null));
    bird.land();
    if (bird.state.mode !== 'land') {
      console.log(
        i,
        'no landing here:',
        play.mode,
        JSON.stringify(play.offer),
        'ready',
        solid.ready(bird.state.p.x, bird.state.p.z, 30),
        'high',
        f(bird.state.p.y),
      );
      continue;
    }
    for (let k = 0; k < 120 && play.mode === 'fly'; k++) (await go(1 / 30), (bird.solid.debug().h = null));
    const p = bird.state.p.clone(),
      h = -bird.state.yaw;
    let near = 99, most = 0, step = 0, last = 0, was = c.position.clone(); // prettier-ignore
    for (let k = 0; k < 60; k++) {
      await go(1 / 30);
      c.updateMatrixWorld();
      c.updateProjectionMatrix();
      // rays through a grid of the picture against the box of the tuk-tuk
      let full = 0;
      for (let a = -4; a <= 4; a++)
        for (let b = -3; b <= 3; b++) {
          v.set(a / 4.5, b / 3.5, 0.5)
            .unproject(c)
            .sub(c.position)
            .normalize();
          const o = c.position.clone().sub(p),
            u = [Math.sin(h), -Math.cos(h)],
            w = [Math.cos(h), Math.sin(h)],
            O = [o.x * u[0] + o.z * u[1], o.y + 0.92, o.x * w[0] + o.z * w[1]],
            D = [v.x * u[0] + v.z * u[1], v.y, v.x * w[0] + v.z * w[1]];
          let lo = 0, hi = 1e9; // prettier-ignore
          [[-1.55, 1.55], [0, 1.85], [-0.78, 0.78]].forEach(([m, n], q) => { const [s, t] = [(m - O[q]) / D[q], (n - O[q]) / D[q]]; lo = Math.max(lo, Math.min(s, t)); hi = Math.min(hi, Math.max(s, t)); }); // prettier-ignore
          if (lo < hi) full++;
        }
      const d = c.position.distanceTo(p);
      near = Math.min(near, d);
      most = Math.max(most, full / 63);
      last = full / 63;
      step = Math.max(step, was.distanceTo(c.position));
      was = c.position.clone();
      if (process.env.LOUD && k % 3 === 0) console.log(k, 'from its middle', f(d), 'higher', f(c.position.y - p.y), 'to the player', f(Math.hypot(c.position.x - play.me.x, c.position.z - play.me.z)), 'fills', f((full / 63) * 100), '%'); // prettier-ignore
    }
    console.log(
      `${i}: at nearest ${f(near)} m, fills at most ${(most * 100) | 0} % of the picture and ${(last * 100) | 0} % in the end, largest step ${f(step)} m`,
    );
    play.enter('foot', { ...start, sudden: true });
    await go(1 / 30);
  }
};
process.argv.splice(2, 9, at, 'await swing()');
await import('./ingame.mjs');
