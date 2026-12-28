// Streets that belong to people on foot at certain hours: the traffic goes round, nobody parks there, barriers stand at the mouths
// (js/traffic/mouths.js) and the route planner leads past. A function of the clock alone, so it is the same for everybody. No three.js.
//
//   { id, name: [English, Thai], days: [0 = Sunday, ...], from, to: hours, over 24 for after midnight, line: [E, N, ...] country metres,
//     only: (date) => is this a day of the feast? (left out: every week) }
//
// The line runs from junction to junction along the middle of the street, as in th/net/. Whoever builds a market there asks open(id).
import { feast } from '../th/dan-sai/feast.js';
import { candles } from '../th/ubon-candles/day.js';
import { rockets } from '../th/yasothon-rockets/day.js';
const EVERY = [0, 1, 2, 3, 4, 5, 6];
// prettier-ignore
export const CLOSED = [
  { id: 'khaosan', name: ['Khao San Road', 'ถนนข้าวสาร'], days: EVERY, from: 18, to: 26,
    line: [-3806, 1654, -3714, 1610, -3453, 1484, -3434, 1477] },
  { id: 'thalang', name: ['Phuket Walking Street', 'หลาดใหญ่ ถนนถลาง'], days: [0], from: 16, to: 22,
    line: [-233021, -648380, -232837, -648391, -232768, -648396, -232643, -648404, -232549, -648412] },
  { id: 'bangla', name: ['Bangla Road', 'ถนนบางลา'], days: EVERY, from: 18, to: 27,
    line: [-243184, -647347, -243078, -647388, -243025, -647403, -242922, -647430, -242843, -647450] },
  { id: 'ratchadamnoen', name: ['Sunday Walking Street', 'ถนนคนเดินท่าแพ'], days: [0], from: 16, to: 23,
    line: [-166221, 557346, -166317, 557352, -166440, 557361, -166523, 557368, -166663, 557381, -166765, 557392, -166944, 557399, -167141, 557414, -167341, 557429] },
  { id: 'wualai', name: ['Saturday Walking Street', 'ถนนคนเดินวัวลาย'], days: [6], from: 16, to: 23,
    line: [-166786, 556583, -166846, 556558, -166896, 556534, -166939, 556506, -167006, 556446, -167067, 556388, -167136, 556316, -167245, 556197, -167312, 556125, -167359, 556075, -167459, 555975, -167507, 555927, -167523, 555898] },
  { id: 'chaikhong', name: ['Chiang Khan Walking Street', 'ถนนคนเดินเชียงคาน'], days: [0, 1, 2, 3, 4, 5, 6], from: 17, to: 22,
    line: [115678, 460551, 115700, 460566, 115775, 460619, 115819, 460644, 115863, 460662, 115909, 460679, 115975, 460700, 116028, 460711, 116074, 460724, 116092, 460730, 116177, 460756, 116218, 460773] },
  { id: 'kongta', name: ['Kad Kong Ta Walking Street', 'ถนนคนเดินกาดกองต้า'], days: [0, 6], from: 17, to: 22,
    line: [-112761, 502490, -112682, 502542, -112638, 502573, -112634, 502577, -112555, 502627] },
  // the lane round Wat Phon Chai while the ghosts go through it
  { id: 'dansai', name: ['The way of the ghosts', 'ขบวนแห่ผีตาโขน'], days: EVERY, from: 9, to: 18, only: (date) => feast(date),
    line: [62946, 391195, 62949, 391178, 62954, 391169, 62963, 391163, 62979, 391160, 63000, 391161, 63013, 391166, 63025, 391179, 63026, 391253, 63001, 391251, 62984, 391248, 62968, 391238, 62953, 391220, 62949, 391212, 62946, 391195] },
  // the street past Wat Thung Si Mueang while the candles of Ubon are drawn through it
  { id: 'luang', name: ['The candle procession, Luang Road', 'ขบวนแห่เทียนพรรษา ถนนหลวง'], days: EVERY, from: 17, to: 22.5, only: (date) => candles(date),
    line: [464997, 172344, 464993, 172334, 464972, 172270, 464954, 172216, 464925, 172120, 464922, 172116, 464914, 172109] },
  // the park's road round the field from which Yasothon sends up its rockets
  { id: 'phayathaen', name: ['The rocket festival, Phaya Thaen Park', 'งานบุญบั้งไฟ สวนพญาแถน'], days: EVERY, from: 8.5, to: 18, only: (date) => rockets(date),
    line: [386841, 231792, 387018, 231811, 387022, 231801, 387043, 231704, 387058, 231651, 387040, 231637, 386966, 231578, 386932, 231551, 386920, 231571, 386912, 231573, 386904, 231573, 386891, 231566, 386859, 231583, 386845, 231591, 386841, 231792] },
];
const shut = new Set();
/** f() is called whenever a street has been closed or opened */
export const onChange = [];
export const due = (c, hour, day, date) =>
  ((c.days.includes(day) && hour >= c.from && hour < c.to) || (c.days.includes((day + 6) % 7) && hour + 24 < c.to)) &&
  (!c.only || c.only(date));
/** hour 0..24, day 0 = Sunday, in Thailand; date: the day the sky shows, as js/sky/almanac.js counts, else it is today */
export function tick(hour, day, date) {
  let any = false;
  for (const c of CLOSED)
    if (due(c, hour, day, date) !== shut.has(c)) {
      shut.has(c) ? shut.delete(c) : shut.add(c);
      any = true;
    }
  if (any) for (const f of onChange) f();
}
export const open = (id) => ![...shut].some((c) => c.id === id);
export const lines = () => [...shut].map((c) => c.line);
/** how far a place is from a line, metres */
export function off(line, E, N) {
  let best = 1e9;
  for (let i = 2; i < line.length; i += 2) {
    const x = line[i - 2],
      y = line[i - 1],
      dx = line[i] - x,
      dy = line[i + 1] - y,
      t = Math.max(0, Math.min(1, ((E - x) * dx + (N - y) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(x + dx * t - E, y + dy * t - N));
  }
  return best;
}
/** the closed street this place lies on, or undefined */
export const on = (E, N, r = 7) => {
  for (const c of shut) if (Math.abs(c.line[0] - E) < 3000 && Math.abs(c.line[1] - N) < 3000 && off(c.line, E, N) < r) return c;
};
