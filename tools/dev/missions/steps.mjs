const D = new URL('../../../js/play/missions/', import.meta.url).pathname;
const { MISSIONS } = await import(D + 'book.js');
const { flatten } = await import(D + 'steps.js');
for (const m of MISSIONS.filter((m) => process.argv.slice(2).some((a) => m.id === a))) {
  console.log('\n== ' + m.id, m.at, m.minutes + 'min');
  flatten(m.steps).steps.forEach((s, i) => {
    const L = Array.isArray(s.lines) ? s.lines.length : 0;
    console.log(
      ' ',
      i,
      s.do,
      [
        s.to ?? s.at ?? s.spec?.at,
        s.kind,
        s.by && 'by:' + s.by,
        s.time && 't' + s.time,
        s.path?.join('>'),
        s.among?.join(','),
        s.past && 'past:' + s.past,
        s.keep && 'keep' + s.keep,
        s.carry && 'carry:' + s.carry,
        L && L + ' lines',
        s.beats && s.beats.length + ' beats',
        s.goal?.[1],
      ]
        .filter(Boolean)
        .join(' | '),
    );
  });
}
