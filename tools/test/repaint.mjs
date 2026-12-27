// A vehicle keeps its looks when you get in and out: the street's drawing (js/traffic) and the garage's take the same colours from the same number.
// node tools/test/repaint.mjs [-v]     the same by eye, in a browser: tools/dev/drive/same.js
await import('../dev/drive/hook-game.mjs');
await import('../dev/drive/game.mjs');
const J = new URL('../../js/', import.meta.url).href,
  { steady } = await import(J + 'traffic/fleet.js'),
  { vehVS, WORN } = await import(J + 'traffic/shade.js'),
  { K } = await import(J + 'traffic/kinds.js'),
  { make, paintOf } = await import(J + 'play/garage/index.js'),
  { SPECS } = await import(J + 'play/vehicles-specs.js');
const bad = [],
  say = process.argv.includes('-v') ? console.log : () => {};
const ok = (what, that) => that || bad.push(what);
// whatever the lamps do, the seed arrives as the same number, to the last bit of what the card gets
for (let i = 0; i < 2000; i++) {
  const seed = i / 2000,
    all = [0, 1, 7, 8, 15, 16, 24, 31, 63, 255].map((f) => Math.fround(steady(f + seed)) - f);
  if (!all.every((v) => v === all[0] && v >= 0 && v < 1)) (ok(`seed ${seed} reads ${all.join()}`, false), (i = 2000));
}
ok('the street dresses with other colours', vehVS({ people: true }).includes(WORN));
for (const id in SPECS) {
  const look = { colour: paintOf(id, 3), variant: { taxi: 1, bus: 2, lorry: 1, songthaew: 2 }[id] ?? 0, tone: 0, seed: 0.31 },
    it = make(id, { ...look }),
    body = it.meshes.body,
    P = it.uniforms.uPaint.value;
  const like = (L) => [P.x, P.y, P.z].every((v, k) => Math.abs(v - L.colour[k]) < 1e-6) && P.w === L.variant + 8 * L.tone;
  ok(id + ': other paint than parked', like(look));
  // the marked colours that the street's shader fills in must not be seen raw, as pure blue or yellow
  const C = body.geometry.attributes.aC,
    M = body.geometry.attributes.aM;
  let raw = 0,
    cloth = 0;
  // (points that no triangle uses belong to the people who sit on the street's ones)
  const used = body.geometry.index ? new Set(body.geometry.index.array) : Array.from({ length: C.count }, (_, i) => i);
  for (const i of used) {
    const c = [C.getX(i), C.getY(i), C.getZ(i)];
    if (!c.every((v) => v < 0.01 || (v > 0.99 && v < 1.01)) || c.every((v) => v < 0.01) || c.every((v) => v > 0.99)) continue;
    const m = M.getX(i) % 32;
    if (m !== K.flank) m === K.vinyl && body.material.vertexShader.includes('worn(aC') ? cloth++ : raw++;
    if (m === K.flank) continue; // there they are not colours but say what is painted on it
    if (m !== K.vinyl) say(id, 'raw', c.join(), 'kind', Object.keys(K).find((k) => K[k] === m) ?? m);
  }
  say(id, 'cloth', cloth, 'raw', raw);
  ok(
    id + ': marked colours seen raw: ' + raw,
    !SPECS[id].wheels || !body.material.vertexShader.includes('worn(aC') || SPECS[id].kind === 'car' || !raw,
  );
  if (id === 'tuktuk') ok('the roof of the tuk-tuk has no colour of its own', cloth > 20);
  const next = { ...look, colour: paintOf(id, 1), tone: 1, seed: 0.77 };
  if (it.dress(next)) {
    ok(id + ': the next one of its kind wears the paint of the last', like(next));
    it.pose({ matrix: new Array(16).fill(0).map((_, i) => +(i % 5 === 0)), g: [0, 9.81, 0], flags: 9 });
    ok(id + ': another seed than parked', it.uniforms.uState.value.z % 1 === steady(16 + 0.77) % 1);
  }
  it.done();
}
console.log(bad.length ? 'NOT OK\n' + bad.join('\n') : 'repaint ok');
process.exit(bad.length ? 1 : 0);
