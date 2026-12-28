// node --import ./tools/dev/drive/hook-game.mjs tools/dev/drive/hold.mjs: what the models of the traffic hold, in MB: corners and copies, by model and detail
// (the page lets go of its copy once the card has one; on phones the middle and near ones are made when first wanted, see js/traffic/fleet.js)
const { MODELS } = await import('../../../js/traffic/models.js');
const sum = [0, 0, 0],
  room = [0, 0, 0],
  rows = [];
for (const k in MODELS) {
  const T = MODELS[k],
    r = [k];
  for (let i = 0; i < 3; i++) {
    if (T.share?.[['far', 'mid', 'near'][i]]) {
      r.push('-');
      continue;
    }
    const g = T.make(i).geo();
    let b = g.index?.array.byteLength || 0;
    const seen = new Set();
    for (const a of Object.values(g.attributes)) {
      const A = (a.data || a).array;
      if (!seen.has(A.buffer)) (seen.add(A.buffer), (b += A.byteLength));
    }
    sum[i] += b;
    room[i] += T.max[2 - i] * 48;
    r.push((b / 1e6).toFixed(2) + '/' + ((g.index?.count || 0) / 3 / 1000).toFixed(1) + 'k');
  }
  r.push('max ' + T.max.join());
  rows.push(r);
}
console.table?.(rows);
console.log(
  'corners far, mid, near',
  sum.map((v) => (v / 1e6).toFixed(1)),
  'copies',
  room.map((v) => (v / 1e6).toFixed(2)),
);
process.exit(0);
