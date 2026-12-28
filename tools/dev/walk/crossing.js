// Somebody walks across Henri Dunant Road without looking, again and again: how often are they run over, and how do the cars brake?
//   node tools/dev/walk/ingame.mjs 100.5342,13.7457 "$(cat tools/dev/walk/crossing.js)"
const out = [],
  cars = B.Tr.sim.cars;
let said = 0;
play.on('hint', (h) => (said += /Look right/.test(h?.en || '')));
for (const [who, seconds] of [
  ['new here', 0],
  ['later', 999],
]) {
  let hits = 0,
    hard = 0,
    ways = 0,
    lies = 0;
  localStorage.setItem('flyaround.walked', seconds);
  play.newcomer.set(seconds);
  said = 0;
  for (let n = 0; n < 24; n++) {
    play.enter('foot', {
      x: 520.5 + (n % 6) * 3 - O.x,
      z: 30 - (n % 6) * 14 - O.z,
      y: 0.2,
      yaw: n % 2 ? 1.75 : 1.2,
      sudden: true,
      again: true,
    });
    await go(0.4 + (n % 5) * 0.7);
    ways++;
    let was = new Map(),
      down = false;
    for (let k = 0; k < 270; k++) {
      await go(0.034, { move: [0, 1], run: n % 3 === 0 });
      for (const v of cars) {
        if (Math.hypot(v.x - walk.body.x, -v.y - walk.body.z) > 40) continue;
        const u = was.get(v) ?? v.v;
        hard = Math.max(hard, (u - v.v) * 30);
        was.set(v, v.v);
      }
      if (walk.body.mode === 'down' && !down) (hits++, (down = true));
      if (down && walk.body.mode === 'foot') {
        if (solid.ground(walk.body.x, walk.body.z, walk.body.y + 0.3).kind === 'asphalt') lies++;
        break;
      }
    }
  }
  out.push(
    `${who}: run over ${hits} of ${ways} times, told ${said}, got up on the road ${lies}, hardest brakes ${hard.toFixed(0)} m/s2`,
  );
}
return '\n' + out.join('\n');
