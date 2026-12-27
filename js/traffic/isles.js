// Places no car gets to, for all who park, drive or sell something that does: ask ways(E, N), in country metres. No three.js; workers may use it.
//
//   ways(E, N) -> { cars, trucks, bikes, sidecars, name }   a place everywhere else has { cars: true, trucks: true, bikes: true, sidecars: false }
//     cars      private cars, taxis and pickups      trucks    the songthaews of an island and whoever brings the goods
//     bikes     motorbikes                           sidecars  motorbikes with a side-car as the taxis of the place
//
// foot: handcarts, bicycles and boats only. bikes: motorbikes and side-cars. lanes: motorbikes and bicycles. small: songthaews and motorbikes, no cars of one's own.
// Judged from what is commonly known of these islands, not counted; a police pickup or a dust cart on one of them is left out. The boxes, west, south,
// east, north, lie in the sea all round, but for Railay: a part of the mainland behind cliffs that only boats reach, whose box ends 580 m
// south of the last road, and for Ko Kret in the river north of Bangkok: strips from bank to bank.
const KINDS = {
  foot: { cars: false, trucks: false, bikes: false, sidecars: false },
  bikes: { cars: false, trucks: false, bikes: true, sidecars: true },
  lanes: { cars: false, trucks: false, bikes: true, sidecars: false },
  small: { cars: false, trucks: true, bikes: true, sidecars: false },
};
// prettier-ignore
export const ISLES = [
  { name: 'Ko Phi Phi', kind: 'foot', box: [-194200, -673300, -187300, -655300] },
  { name: 'Railay, Ton Sai, Phai Plong', kind: 'foot', box: [-184900, -635900, -181900, -632850] },
  { name: 'Similan Islands', kind: 'foot', box: [-317000, -583500, -312800, -559400] },
  { name: 'Surin Islands', kind: 'foot', box: [-293000, -484000, -284500, -472000] },
  { name: 'Ko Adang, Ko Rawi', kind: 'foot', box: [-146500, -800600, -128700, -790800] },
  { name: 'Ko Kradan', kind: 'foot', box: [-138800, -713800, -136300, -708500] },
  { name: 'Ko Ngai', kind: 'foot', box: [-144800, -702600, -141300, -697900] },
  { name: 'Ko Lipe', kind: 'bikes', box: [-134000, -804900, -130100, -800900] },
  { name: 'Ko Muk', kind: 'bikes', box: [-135600, -708400, -130000, -701500] },
  { name: 'Ko Phayam', kind: 'bikes', box: [-234800, -448500, -227500, -438000] },
  { name: 'Ko Bulon Le', kind: 'bikes', box: [-107900, -766900, -105200, -763300] },
  { name: 'Ko Kret', kind: 'lanes', box: [-6850, 18900, -5820, 19080] },
  { name: 'Ko Kret', kind: 'lanes', box: [-7030, 18800, -5620, 18900] },
  { name: 'Ko Kret', kind: 'lanes', box: [-7050, 18700, -5320, 18800] },
  { name: 'Ko Kret', kind: 'lanes', box: [-7050, 18600, -4620, 18700] },
  { name: 'Ko Kret', kind: 'lanes', box: [-6990, 18100, -4380, 18600] },
  { name: 'Ko Kret', kind: 'lanes', box: [-6800, 17900, -4400, 18100] },
  { name: 'Ko Kret', kind: 'lanes', box: [-6650, 17700, -4480, 17900] },
  { name: 'Ko Kret', kind: 'lanes', box: [-6420, 17500, -4520, 17700] },
  { name: 'Ko Kret', kind: 'lanes', box: [-6080, 17400, -4580, 17500] },
  { name: 'Ko Kret', kind: 'lanes', box: [-5650, 17300, -4680, 17400] },
  { name: 'Ko Samet', kind: 'small', box: [98900, -136600, 104300, -127600] },
  { name: 'Ko Lan', kind: 'small', box: [24900, -95000, 29700, -87700] },
];
export const ANY = { cars: true, trucks: true, bikes: true, sidecars: false, name: '' };
const FOUND = ISLES.map((o) => ({ ...KINDS[o.kind], name: o.name }));
export function ways(E, N) {
  for (let i = 0; i < ISLES.length; i++) {
    const b = ISLES[i].box;
    if (E > b[0] && N > b[1] && E < b[2] && N < b[3]) return FOUND[i];
  }
  return ANY;
}
export const WALKED = 256; // flag of a road that only feet and handcarts wear, after those listed in js/worker.js
const WIDE = [3.4, 2.6, 1.8]; // metres of a lane, an alley and a path there; the map has them as wide as if cars met on them
/** a road of the map as it lies on such an island: narrower, of paving blocks, concrete or sand (js/shade/road.js). Others come back as they are */
export function trodden(L) {
  if (L.c < 3.5 || L.c > 7.5 || L.h) return L;
  const i = L.x.length >> 1,
    way = ways(L.ox + L.x[i], L.oy + L.y[i]);
  if (way.cars || way.trucks) return L;
  return { ...L, f: L.f | WALKED, w: Math.min(L.w, WIDE[L.f & 64 ? 2 : L.c < 5.5 ? 0 : 1]) };
}
