// In and out of a vehicle, in Node: how far the camera jumps from one frame to the next. node tools/dev/walk/inout.mjs lon,lat ride [bonnet|inside]
const [at, ride = 'scooter', look = 'chase'] = process.argv.slice(2);
globalThis.inout = async () => {
  const { play, E, go, settle, state } = globalThis,
    c = E.camera,
    { x, z } = play.me;
  await settle(20000);
  play.enter('drive', { ride, x, z });
  await go(1.5);
  const press = async (key) => {
    let last = null,
      far = 0,
      wide = 0,
      when = '';
    for (let k = 0; k < 90; k++) {
      await go(1 / 30, k === 0 ? { [key]: true } : {});
      const now = [c.position.x, c.position.y, c.position.z, c.rotation.y, c.rotation.x];
      if (last) {
        const d = Math.hypot(now[0] - last[0], now[1] - last[1], now[2] - last[2]),
          a = Math.max(...[3, 4].map((q) => Math.abs(Math.atan2(Math.sin(now[q] - last[q]), Math.cos(now[q] - last[q]))))) * 57.3;
        if (d > far) ((far = d), (when = `${(k / 30).toFixed(2)} s`));
        wide = Math.max(wide, a);
      }
      last = now;
    }
    return `largest step ${far.toFixed(2)} m at ${when}, largest turn ${wide.toFixed(1)} degrees a frame; ${state()}`;
  };
  for (let k = ['chase', 'bonnet', 'inside'].indexOf(look); k > 0; k--) (await go(1 / 30, { view: true }), await go(0.3));
  console.log(`out of ${ride}, ${look}: ${await press('use')}`);
  console.log(`in again: ${await press('use')}`);
};
process.argv.splice(2, 9, at, 'await inout()');
await import('./ingame.mjs');
