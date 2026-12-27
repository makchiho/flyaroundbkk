/** the foot of the great rock, from its northern cliff round by the east */
export const FOOT = [[-196, -78], [-176, -128], [-150, -166], [-104, -166], [-62, -204], [-8, -214], [46, -222], [98, -206], [134, -160], [178, -122], [196, -70], [222, -14], [214, 36], [168, 76], [128, 116], [88, 168], [44, 186], [-20, 176], [-60, 206], [-112, 196], [-160, 182], [-212, 168], [-246, 122], [-262, 60], [-250, 6], [-222, -34]]; // prettier-ignore
/** Ko Daeng, the red island, nine hundred metres north */
export const DAENG = [[255, -745], [297, -737], [321, -782], [334, -832], [345, -858], [344, -875], [332, -918], [313, -961], [297, -977], [269, -957], [238, -918], [210, -879], [210, -843], [220, -812], [229, -763]]; // prettier-ignore
export const place = {
  id: 'phra-wat-noi',
  name: 'Ko Phra Wat Noi, the great rock',
  local: 'เกาะพระวาดน้อย',
  lon: 98.4699,
  lat: 8.2496,
  yaw: 0,
  level: 0, // heights are metres over the sea
  reach: 6500, // it is what one looks at from the Samet Nangshe viewpoint, 3.6 km away
  look: [0, 150, 0, 900, 250, 8, 45],
  // the survey's own trees on top would stand up like a hat
  clear: [FOOT.map(([x, z]) => [x * 1.03, z * 1.03]), DAENG],
  about:
    'More than three hundred and fifty metres of limestone straight out of the shallow end of Phang Nga bay. A low ridge trails off behind it to the south-west like the tail of an animal asleep in the water.',
};
