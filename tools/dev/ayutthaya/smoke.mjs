// In the page, from tools/play.js: what became of the smoke of a place, and the hour.
//   js=return (await import('/ayutthaya/tools/dev/ayutthaya/smoke.mjs')).seen('chao')      js=return (await import(…)).hour(19.2)
import * as E from '../../../js/engine.js';
export function seen(name) {
  const out = [];
  E.scene.traverse((m) => m.geometry?.attributes?.iV && m.name.includes(name) && out.push({ at: m.matrixWorld.elements.slice(12, 15).map(Math.round), n: m.geometry.instanceCount, shown: m.visible, eye: m.material.uniforms.uEyeL.value.toArray().map((v) => +v.toFixed(1)), layer: m.layers.mask, parent: m.parent?.type, iS: [...m.geometry.attributes.iS.array.slice(0, 4)] })); // prettier-ignore
  return JSON.stringify({ out, hour: E.hour });
}
/** sets the clock while the game runs: `hour=` is no step of play.js */
export function hour(h) {
  E.setHour(h);
  return E.hour;
}
/** stronger smoke, seen through everything: is it drawn at all? */
export function loud(name) {
  E.scene.traverse((m) => m.geometry?.attributes?.iV && m.name.includes(name) && ((m.material.depthTest = false), (m.material.needsUpdate = true)));
}
/** heights of what one stands on and of the bare land, at points in metres of a place, over its level */
export async function heights(id, pts) {
  const { place } = await import(`../../../js/th/${id}/place.js`), { site } = await import('../../../js/th/site.js'), { toScene } = await import('../../../js/land/frame.js'), solid = await import('../../../js/play/solid.js'), { land } = await import('../../../js/land/index.js'), S = site(place); // prettier-ignore
  return JSON.stringify(pts.map(([x, z]) => { const [X, Z] = toScene(...S.toCountry(x, z)); return [x, z, +(solid.ground(X, Z, place.level + 0.7).y - place.level).toFixed(3), +(land.at(X, Z) - place.level).toFixed(3)]; })); // prettier-ignore
}
/** the player where a visitor of a place arrives */
export async function arrive(id) {
  const { place } = await import(`../../../js/th/${id}/place.js`), { at } = await import('./stand.mjs'), { x, z, yaw } = place.arrive, a = (yaw * Math.PI) / 180; // prettier-ignore
  return at(id, x, z, x + Math.sin(a), z - Math.cos(a), 1);
}
