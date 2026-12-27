export const place = {
  id: 'ming-mueang',
  name: 'Wat Ming Mueang, Chiang Rai',
  local: 'วัดมิ่งเมือง เชียงราย',
  lon: 99.828336,
  lat: 19.907344,
  yaw: 264, // both halls look east to Trirat Road, a little to the north; +z runs to the gate, x to the north
  arrive: { of: 'ming-mueang', x: -10, z: 22.6, yaw: 33 }, // where a visitor stands first, and which way they look
  level: 398.3,
  reach: 1600,
  pads: [
    { poly: [[-16, -21.5], [30, -21.5], [30, 28], [-16, 28]], y: 0, soft: 7 }, // prettier-ignore
    { x: 0, z: 0, r: 5, y: 0, soft: 3 },
  ],
  clear: [{ poly: [[-15.6, -21.4], [19.8, -21.4], [19.8, -12.4], [29.4, -12.4], [29.4, 26], [-15.6, 26]], roads: true }], // prettier-ignore
  replaces: ['Wat Ming Mueang', 'วัดมิ่งเมือง', 'พุทธสถานอาคารมิ่งจอมเมือง', 'วิหารไม้ลายคำ วัดมิ่งเมือง เชียงราย'],
  about:
    'A temple in the middle of the town, older than its bright new roofs: it stood by one of the old gates, and its first name was that of a crouching elephant. One hall is red wood and gold, the other white stucco and mirrors under green tiles, and between them stands the old white chedi.',
};
