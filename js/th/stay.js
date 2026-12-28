// Which places stand, seen from one spot: the nearest, measured by how deep one is within their reach. Pure sums, for js/th/index.js and tools/test/stay.mjs.
export const most = (phone) => (phone ? 3 : 7), // places that stand at the same time
  beside = (phone) => (phone ? 1 : 4); // (a second one costs a phone some 50 MB) and so many more that are only surroundings (`beside: true` in place.js): they never take the stand of another
const AT = 300; // metres from the middle of a place, or half as many from where one arrives, within which one is at that place, however far its neighbours reach
/** away: metres from the eye to the middle of a place; here: does it stand already? gate: metres to where its visitors arrive -> places, the surroundings last */
export function stay(places, away, here, phone, gate = () => 1e9) {
  const near = [];
  for (const p of places) {
    const d = away(p),
      r = p.reach * (phone ? 0.6 : 1);
    if (d < r * (here(p) ? 1.25 : 1) + 150) near.push([d < AT || gate(p) < AT / 2 ? d - 1e5 : d - r, p]);
  }
  near.sort((a, b) => a[0] - b[0]);
  const of = (b) => near.filter((q) => !!q[1].beside === b).map((q) => q[1]);
  return [...of(false).slice(0, most(phone)), ...of(true).slice(0, beside(phone))];
}
