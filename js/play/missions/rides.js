// What people ride in the story, and which of the vehicles in the garage (js/play/vehicles-specs.js) can stand in for it. The first of
// `ids` that exists is put there; any of them counts as the right one. r: how near is near enough to have arrived, metres.
// astride: one gets on it and off it, not into it
export const RIDES = {
  flytuk: { th: 'ตุ๊กตุ๊กหมายเลขหนึ่ง', en: 'Number One', ids: ['flytuk', 'tuktuk'], r: 12, pace: 12 },
  tuktuk: { th: 'ตุ๊กตุ๊ก', en: 'tuk-tuk', ids: ['tuktuk', 'flytuk'], r: 12, pace: 12 },
  frog: { th: 'ตุ๊กตุ๊กหัวกบ', en: 'frog-nosed tuk-tuk', ids: ['frog', 'tuktuk'], r: 12, pace: 12 },
  scooter: { th: 'มอเตอร์ไซค์', en: 'scooter', ids: ['scooter', 'motorbike'], r: 9, pace: 13, astride: true },
  motorbike: { th: 'มอเตอร์ไซค์วิบาก', en: 'trail bike', ids: ['motorbike', 'scooter'], r: 9, pace: 15, astride: true },
  bicycle: { th: 'จักรยาน', en: 'bicycle', ids: ['bicycle', 'samlor'], r: 7, pace: 5.5, astride: true },
  samlor: { th: 'สามล้อถีบ', en: 'samlor', ids: ['samlor', 'bicycle'], r: 8, pace: 4.5, astride: true },
  pickup: { th: 'รถกระบะ', en: 'pick-up', ids: ['pickup', 'offroad', 'songthaew'], r: 14, pace: 17 },
  songthaew: { th: 'รถสองแถว', en: 'songthaew', ids: ['songthaew', 'pickup'], r: 14, pace: 14 },
  saleng: { th: 'ซาเล้ง', en: 'saleng', ids: ['saleng', 'tuktuk', 'scooter'], r: 10, pace: 11 },
  etan: { th: 'รถอีแต๋น', en: 'farm truck', ids: ['etan', 'pickup', 'offroad'], r: 14, pace: 10 },
  soundtruck: { th: 'รถแห่', en: 'sound truck', ids: ['soundtruck', 'lorry', 'bus'], r: 18, pace: 10 },
  bus: { th: 'รถเมล์', en: 'bus', ids: ['bus', 'van'], r: 18, pace: 11 },
  van: { th: 'รถตู้', en: 'minibus', ids: ['van', 'sedan'], r: 14, pace: 16 },
  longtail: { th: 'เรือหางยาว', en: 'long-tail boat', ids: ['longtail', 'speedboat'], r: 24, pace: 13, water: true },
  rowboat: { th: 'เรือพาย', en: 'rowing boat', ids: ['rowboat', 'longtail'], r: 14, pace: 2.4, water: true },
  kolae: { th: 'เรือกอและ', en: 'kolae boat', ids: ['kolae', 'longtail'], r: 24, pace: 12, water: true },
  speedboat: { th: 'เรือเร็ว', en: 'speedboat', ids: ['speedboat', 'longtail', 'jetski'], r: 26, pace: 18, water: true },
  ferry: { th: 'เรือเฟอร์รี่', en: 'ferry', ids: ['ferry', 'speedboat', 'longtail'], r: 45, pace: 8, water: true },
  jetski: { th: 'เจ็ตสกี', en: 'jet-ski', ids: ['jetski', 'speedboat'], r: 20, pace: 16, water: true, astride: true },
  paramotor: { th: 'พารามอเตอร์', en: 'paramotor', ids: ['paramotor', 'flytuk', 'tuktuk'], r: 35, pace: 15, air: true },
  // seen, not driven
  blackpickup: { th: 'กระบะดำ', en: 'black pick-up', ids: ['pickup'], r: 14, pace: 17 },
  train: { th: 'รถไฟ', en: 'train', ids: ['train'], r: 40, pace: 20 },
};
export const fits = (names, ride) => {
  for (const n of Array.isArray(names) ? names : [names])
    if (n === 'foot' ? !ride : ride && (ride.name === n || RIDES[n]?.ids.includes(ride.id))) return true;
  return false;
};
