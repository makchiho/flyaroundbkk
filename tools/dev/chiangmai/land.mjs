// The land in plain Node, for the scripts beside this file: the engine's own height functions, fed from th/land of this checkout.
import { readFileSync } from 'node:fs';
const root = new URL('../../../', import.meta.url);
globalThis.fetch = async (url) => {
  const path = String(url).split('?')[0];
  try {
    return new Response(readFileSync(new URL(path.slice(path.lastIndexOf('th/land/')), root)));
  } catch {
    return new Response('', { status: 404 });
  }
};
export const H = await import('../../../js/land/height.js');
export const { site } = await import('../../../js/th/site.js');
export const pads = await import('../../../js/th/pads.js');
export const placeOf = async (id) => (await import(`../../../js/th/${id}/place.js`)).place;
