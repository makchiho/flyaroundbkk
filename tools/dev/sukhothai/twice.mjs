// node tools/dev/sukhothai/twice.mjs id ... : parts whose finest model is hardly finer than the near one. They are held and drawn twice for nothing: give
// them close: 0. Prints the part, its triangles near and very near
import '../../test/shell.mjs';
const root = new URL('../../../', import.meta.url).href;
const { Smith } = await import(root + 'js/th/kit/smith.js'), { finish } = await import(root + 'js/th/kit/paper.js'); // prettier-ignore
for (const id of process.argv.slice(2)) {
  const { place, build } = await import(root + `js/th/${id}/index.js`), S = new Smith(place, { flat: true }); // prettier-ignore
  await finish(build(S.P));
  const see = async (kind, name, k, f) => {
    const [a, b] = [await f(k, 1), await f(k, 2)].map((o) => (o?.index?.length ?? 0) / 3);
    if (b && b < a * 1.12) console.log(id.padEnd(20), kind.padEnd(6), name.padEnd(28), Math.round(a), Math.round(b));
  };
  for (const [k, p] of [...S.P.parts].entries()) if (p.close) await see('part', p.name, k, (k, l) => S.part(k, l));
  for (const [k, c] of S.P.sets.entries()) if (c.close) await see('copies', c.name, k, (k, l) => S.copy(k, l));
}
