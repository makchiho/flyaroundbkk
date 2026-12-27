export const place = {
  id: 'wua-lai',
  name: 'Wua Lai, the Street of Silver',
  local: 'ถนนวัวลาย',
  lon: 98.984073,
  lat: 18.778054,
  yaw: 137.1, // as its market of the Saturdays (../saturday-street): x runs along the street
  arrive: { of: 'wua-lai', x: -56.5, z: -1.0, yaw: 190 }, // where a visitor stands first, and which way they look
  reach: 700,
  pads: [{ poly: [[-55.5, 117], [-39, 113], [-13, 107], [-9.5, 121], [-15, 133], [-37, 138], [-55.8, 131.6]], y: 0.05, soft: 3 }],
  clear: [
    [[-95, 9.4], [-64.6, 7.4], [-64.2, 26], [-95, 28]],
    [[-56, 6.6], [-1, 2.5], [-1, 24], [-56, 26]],
    { poly: [[-55.5, 117], [-39, 113], [-13, 107], [-9.5, 121], [-15, 133], [-37, 138], [-55.8, 131.6]], roads: true },
    { poly: [[-95, -2], [0, -9], [0, 11], [-95, 16]], parked: true },
  ],
  about:
    'South of the old town live the silversmiths, whose forefathers were brought here two hundred years ago. Their hammers are heard on every weekday; at the end of a lane they have dressed a whole ordination hall in silver.',
}; // prettier-ignore
