// node tools/dev/kit/gables.mjs [--root=DIR/] PLACE ... : triangles of level 1 and 2 as a phone and as another machine gets them, all parts together and
// the five heaviest. With --root of another checkout: the same for that one, to compare a change.
const args = process.argv.slice(2),
  root = new URL(
    (args.find((a) => a.startsWith('--root='))?.slice(7) ?? new URL('../../../', import.meta.url).pathname) + 'js/th/',
    'file:',
  );
const { Smith } = await import(new URL('kit/smith.js', root));
for (const name of args.filter((a) => !a.startsWith('--'))) {
  const { place, build } = await import(new URL(name + '/index.js', root));
  for (const small of [true, false]) {
    const S = new Smith(place, { flat: true, small }), sum = [0, 0, 0], heavy = []; // prettier-ignore
    await S.open(build);
    for (const p of [...S.P.parts])
      for (const l of [1, 2]) {
        if (l === 2 && !p.close) continue;
        const { tris } = await S.part(p.k, l);
        sum[l] += tris;
        if (l === 1) heavy.push([tris, p.name]);
      }
    heavy.sort((a, b) => b[0] - a[0]);
    console.log(`${name}, ${small ? 'phone' : 'other'}: level 1 ${sum[1]}, level 2 ${sum[2]};  ${heavy.slice(0, 5).map((h) => h.reverse().join(' ')).join(', ')}`); // prettier-ignore
  }
}
