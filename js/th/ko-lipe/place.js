// Ko Lipe: the street that joins its two beaches, the boats before both, and the two islets off Sunrise Beach. Lines: the open map.
export const STREET = [[28.2, 181.8], [44, 162], [62.5, 139], [88, 125], [116, 112], [144, 98], [170.7, 85.6], [188.1, 77], [226.6, 54.5], [248.2, 41.9], [275.6, 30.1], [300, 19], [322.1, 9.1], [337.4, 2.5], [356, -3], [377.5, -4], [390.2, -13.4], [405.3, -24.2], [425.3, -36.3], [442.2, -53], [449.9, -64.8]]; // prettier-ignore
// other ways that open into it
export const SIDE = [[[220.6, 45.7], [226.6, 54.5]], [[251.3, 12.3], [264.9, 34.5]], [[325.1, -27.2], [337.4, 2.5]], [[294.4, 66.3], [275.6, 30.1]], [[425.3, -36.3], [440.1, -35.7]]]; // prettier-ignore
export const KRA = [[1031, -631], [1016, -646], [991, -640], [972, -613], [944, -605], [922, -588], [924, -562], [940, -549], [968, -556], [1003, -534], [1034, -551], [1040, -568], [1050, -604], [1032, -607]]; // prettier-ignore
export const USEN = [[1044, 332], [1029, 335], [1006, 347], [978, 356], [975, 373], [987, 388], [1007, 412], [1029, 410], [1050, 395], [1075, 391], [1091, 369], [1096, 357], [1081, 346], [1061, 333]]; // prettier-ignore
// how much of an islet is left towards its middle
const inner = (L, k) => {
  const x = L.reduce((s, p) => s + p[0], 0) / L.length, z = L.reduce((s, p) => s + p[1], 0) / L.length; // prettier-ignore
  return L.map((p) => [x + (p[0] - x) * k, z + (p[1] - z) * k]);
};
export const strip = (L, w) => {
  const a = [], b = []; // prettier-ignore
  L.forEach(([x, z], i) => {
    const p = L[Math.max(0, i - 1)], q = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = ((q[0] - p[0]) / l) * w, v = ((q[1] - p[1]) / l) * w; // prettier-ignore
    a.push([x - v, z + u]);
    b.unshift([x + v, z - u]);
  });
  return [...a, ...b];
};
export const place = {
  id: 'ko-lipe',
  name: 'Ko Lipe',
  local: 'เกาะหลีเป๊ะ',
  lon: 99.304,
  lat: 6.488,
  level: 0, // heights are metres above the sea
  reach: 4000,
  arrive: { of: 'ko-lipe', x: 26, z: 187, yaw: 42 }, // from the sand of Pattaya Beach into the street
  pads: [
    // low humps of granite with wood on top: the survey leaves them out
    { poly: KRA, y: 1.5, soft: 14, soil: 7 },
    { poly: inner(KRA, 0.45), y: 21, soft: 34, soil: 1 },
    { poly: USEN, y: 1.5, soft: 14, soil: 7 },
    { poly: inner(USEN, 0.4), y: 15, soft: 30, soil: 1 },
  ],
  clear: [{ poly: strip(STREET, 9.5), roads: true }, { poly: [[8, 186], [22, 206], [48, 200], [58, 176], [44, 156], [24, 164]] },
    // the gardens on both sides of the gate, whose huts are bungalows.js
    { poly: [[-19, 141], [18, 169], [45, 135], [7, 107]] }, { poly: [[53, 191], [89, 149], [102, 161], [89, 188], [75, 203], [61, 199]] },
  ],
  about:
    'The southernmost island one can stay on, forty minutes by boat from Langkawi. The first who lived here were the Urak Lawoi, people of the sea; their school and their houses still stand behind Sunrise Beach. In the evening everyone who is on the island walks the same street.',
}; // prettier-ignore
