// Su Tong Pae, the bamboo bridge over the rice near Mae Hong Son. The origin lies where the bridge bends.
import { LINE, UP, VALLEY } from './line.js';
const strip = (line, w) => {
  const side = (s) => line.map(([x, z], i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [+(x - ((b[1] - a[1]) / l) * s * w).toFixed(1), +(z + ((b[0] - a[0]) / l) * s * w).toFixed(1)]; }); // prettier-ignore
  return [...side(1), ...side(-1).reverse()];
};
export const place = {
  id: 'su-tong-pae',
  name: 'Su Tong Pae Bridge',
  local: 'สะพานซูตองเป้',
  lon: 97.953853,
  lat: 19.388848,
  yaw: 0,
  arrive: { x: -30.6, z: 32.3, yaw: 58, pitch: 0.01 }, // where a visitor stands first, and which way they look
  reach: 2500,
  pads: [{ x: 214, z: -76, w: 30, d: 30, turn: 0, y: 14.6, soft: 11, soil: 3 }], // the court of the temple on the hill
  ground: [{ poly: VALLEY, kind: 5 }],
  clear: [
    { poly: VALLEY, grass: true },
    { poly: strip(LINE.map(([x, z]) => [x, z]), 4), grass: true }, // prettier-ignore
    strip(UP, 2),
    { poly: [[118, -76], [150, -70], [196, -96], [232, -96], [232, -56], [206, -50], [186, -42], [160, -44], [118, -50]], grass: true }, // so that one sees the temple from the bridge
    { poly: [[118, -52], [145, -52], [145, -28], [118, -28]], grass: true }, // where the monks' huts stand
    [[197, -93], [231, -93], [231, -59], [197, -59]],
  ], // prettier-ignore
  replaces: ['สะพานซูตองเป้', 'Su Tong Pae Bridge', 'Sutongpe Bridge', 'สวนธรรมภูสมะ อ.เมือง จ.แม่ฮ่องสอน', 'วัดซูตองเป้'],
  about:
    'Villagers and monks built this bridge so that the monks could walk to the village for alms without treading on the rice. Everybody gave what they had, so no two posts are alike. The floor is woven bamboo; it gives a little, and it creaks. Su tong pae is Shan and means a wish come true.',
};
