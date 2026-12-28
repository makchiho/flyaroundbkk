// People by the river while the elephants bathe: their keepers at the water's edge, and a few visitors well back on the meadow. Nobody rides,
// nobody touches. They are people of js/th/folk like all others and can be spoken to; there only while somebody is near and it is the hour.
//   attend([{ key, seed, ford }, ...], w, rain)      those that bathe now
import { play } from '../../play/index.js';
import { round } from './bath.js';
const SAY = [
  { th: 'เย็นๆ อย่างนี้เขาชอบลงน้ำที่สุด', en: 'This is what they like best, the river in the evening.', mood: 'glad' },
  { th: 'ที่นี่ไม่มีใครขี่ช้างนะครับ เขาเดินของเขาเอง', en: 'Nobody rides them here. They go where they like.' },
  { th: 'ตัวเล็กไม่เคยห่างแม่เลย', en: 'The little one never leaves her mother.', mood: 'glad' },
  { th: 'ยืนดูตรงนี้ก็พอครับ ให้เขามีที่ของเขา', en: 'Please watch from here. They want their room.' },
];
const there = new Map();
export function attend(sites, w, rain) {
  const put = play.folk?.put;
  if (!put) return;
  for (const [key, L] of there)
    if (!sites.some((s) => s.key === key) || rain > 0.25) {
      for (const p of L) p?.remove?.();
      there.delete(key);
    }
  if (rain > 0.15) return;
  for (const s of sites) {
    if (there.has(s.key)) continue;
    there.set(
      s.key,
      round(s.ford, w, s.seed).map(([E, N, yaw, act], i) =>
        put(
          act === 'keeper'
            ? { id: `${s.key} keeper ${i}`, E, N, yaw, role: 'farmer', hat: i ? 'ngob' : undefined, act: 'watch', lines: SAY }
            : { id: `${s.key} guest ${i}`, E, N, yaw, role: 'tourist', act },
        ),
      ),
    );
  }
}
