// node --expose-gc tools/dev/ayutthaya/smith.mjs id ... : what the worker needs to make a place for a phone whose visitor stands at its gate: seconds, what it keeps, how
// much is made and thrown away, and the dearest parts
const { Smith } = await import('../../../js/th/kit/smith.js');
const MB = () => (global.gc(), ((u) => (u.heapUsed + u.arrayBuffers) / 1e6)(process.memoryUsage()));
const raw = () => ((u) => (u.heapUsed + u.arrayBuffers) / 1e6)(process.memoryUsage());
const size = (o) => Object.values(o ?? {}).reduce((a, v) => a + (v?.byteLength ?? 0), 0) / 1e6;
for (const id of process.argv.slice(2)) {
  const m = await import(`../../../js/th/${id}/index.js`), at = m.place.arrive, zero = MB(), s = new Smith(m.place, { small: true, flat: true }); // prettier-ignore
  let t = performance.now(), sent = 0; // prettier-ignore
  await s.open(m.build);
  const opened = performance.now() - t, far = await s.far(), rows = []; // prettier-ignore
  sent += size(far);
  const all = performance.now() - t, d = (b) => Math.hypot(Math.max(b[0] - at.x, 0, at.x - b[3]), Math.max(b[2] - at.z, 0, at.z - b[5])); // prettier-ignore
  let most = raw();
  for (const p of [...s.P.parts]) for (const l of [1, 2]) {
    if (!far.boxes[p.k] || d(far.boxes[p.k]) > (l === 1 ? p.near ?? 240 : p.close ?? 26) * 0.55) continue; // prettier-ignore
    const a = performance.now(), o = await s.part(p.k, l);
    sent += size(o);
    most = Math.max(most, raw());
    rows.push([p.name + ' ' + l, (performance.now() - a) | 0, size(o), o.tris]);
  }
  for (let k = 0; k < s.P.sets.length; k++) { const a = performance.now(), o = await s.copy(k, 1); sent += size(o); rows.push(['x ' + s.P.sets[k].name, (performance.now() - a) | 0, size(o), o.tris]); } // prettier-ignore
  const sum = performance.now() - t;
  console.log(`${id}: opened ${(opened / 1000).toFixed(1)} s, far ${((all - opened) / 1000).toFixed(1)} s, all ${(sum / 1000).toFixed(1)} s; sent ${sent.toFixed(1)} MB, kept ${(MB() - zero).toFixed(1)} MB, at most ${(most - zero).toFixed(0)} MB`);
  for (const q of rows.sort((a, b) => b[1] - a[1]).slice(0, 7)) console.log(`   ${q[1]} ms  ${q[2].toFixed(2)} MB  ${q[3]} triangles  ${q[0]}`);
}
