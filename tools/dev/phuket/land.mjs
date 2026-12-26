// real heights round a spot, in the metres of a place: await ground(place) -> (x, z) => height over the origin
import { readFile } from 'node:fs/promises';
const S = (process.env.THAI || process.env.HOME + '/thai') + '/',
  G = new URL('../../../', import.meta.url).href;
globalThis.fetch = async (name) => {
  try {
    return new Response(await readFile(name));
  } catch {
    return Object.defineProperty(new Response(null, { status: 404 }), 'url', { value: name });
  }
};
export async function ground(place, R = 700, raw = false) {
  const files = await import(G + 'js/land/files.js');
  files.setRoot(S + 'th/land/');
  const H = await import(G + 'js/land/height.js'),
    { site } = await import(G + 'js/th/site.js'),
    pads = await import(G + 'js/th/pads.js');
  const s = site(place);
  pads.use(raw ? [] : [place]);
  await H.need(s.E - R, s.N - R, s.E + R, s.N + R);
  const y0 = place.level ?? H.at(s.E, s.N);
  const f = (x, z) => H.at(...s.toCountry(x, z)) - y0;
  f.y0 = y0;
  f.water = (x, z) => {
    const w = H.water(...s.toCountry(x, z));
    return w === null ? null : w - y0;
  };
  f.kind = (x, z) => H.kind(...s.toCountry(x, z));
  return f;
}
