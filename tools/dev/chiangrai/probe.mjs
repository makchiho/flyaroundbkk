// what stands of a place in the running game: who is there by the hour, and the rows of one set of copies. In tools/play.js:
//   js=return import('/NAME/tools/dev/chiangrai/probe.mjs').then(q=>q.look('phu-chi-fa','torches'))
export async function look(id, set) {
  const [I, M] = await Promise.all([import('../../../js/th/index.js'), import('../../../js/mod/people.js')]),
    P = I.standing.get(id);
  if (!P) return [...I.standing.keys()];
  const c = P.sets.find((c) => c.name === set);
  return JSON.stringify({
    ticks: P.ticks.length,
    who: P.timed().map(([f, k]) => [f.is || 'file', f.hours, f.on, M.rowsOf(k)?.length || 0]),
    rows: c?.rows.filter((r) => r[1] > -400).slice(0, 4),
    lamps: P.rows.lamps.length,
  });
}
/** what is parked round a point of a place, in its own metres: [[id, x, z, turn], ...]; from traffic only, the scooters before shops belong to js/th/roadside */
export async function parked(id, x, z, r = 20) {
  const [S, F, { places }, V] = await Promise.all([import('../../../js/th/site.js'), import('../../../js/land/frame.js'), import('../../../js/th/index.js'), import('../../../js/play/vehicles.js')]), // prettier-ignore
    s = S.site(places.find((p) => p.id === id)),
    [X, Z] = F.toScene(...s.toCountry(x, z));
  return JSON.stringify(
    V.solids(X, Z, r).map((b) => [
      b.ride?.id,
      ...s.toPlace(...F.toCountry(b.x, b.z)).map((v) => +v.toFixed(1)),
      +b.yaw.toFixed(2),
      typeof b.ride?.from === 'string' ? b.ride.from : '',
    ]),
  );
}
