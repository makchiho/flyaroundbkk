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
