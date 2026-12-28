// node tools/dev/sukhothai/smith.mjs id [...] : how long the models of a place take to make as a phone makes them, piece by piece: milliseconds (the middle one
// of three rounds, the first left out) and triangles; the place on flat ground, so what hangs on the land is not in it
const { Smith } = await import('../../../js/th/kit/smith.js');
for (const id of process.argv.slice(2)) {
  const { place, build } = await import(`../../../js/th/${id}/index.js`), rounds = []; // prettier-ignore
  for (let i = 0; i < 4; i++) {
    const S = new Smith(place, { flat: true, small: true }), T = {}, N = {}, at = async (k, f) => { const t = performance.now(), o = await f(); T[k] = performance.now() - t; N[k] = o?.tris ?? 0; }; // prettier-ignore
    await at('open', () => S.open(build));
    await at('far', () => S.far());
    for (const p of [...S.P.parts]) for (const l of p.close ? [1, 2] : [1]) await at(p.name + ' ' + l, () => S.part(p.k, l));
    for (const [k, c] of S.P.sets.entries())
      for (const l of c.solid ? [0, 1] : [0]) await at('(' + c.name + ' ' + l + ' x' + c.rows.length + ')', () => S.copy(k, l));
    rounds.push([T, N]);
  }
  const ms = (k) => rounds.slice(1).map(([T]) => T[k] ?? 0).sort((a, b) => a - b)[1], rows = Object.keys(rounds[3][0]).map((k) => [k, ms(k), rounds[3][1][k]]); // prettier-ignore
  console.log(`${id}: ${rows.reduce((a, r) => a + r[1], 0).toFixed(0)} ms: ` + rows.sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, t, n]) => `${k} ${t.toFixed(0)} ms ${(n / 1000).toFixed(1)}k`).join(', ')); // prettier-ignore
}
process.exit(0);
