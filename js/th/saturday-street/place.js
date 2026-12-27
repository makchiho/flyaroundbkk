export const place = {
  id: 'saturday-street',
  name: 'Saturday Walking Street',
  local: 'ถนนคนเดินวัวลาย',
  lon: 98.984073,
  lat: 18.778054,
  yaw: 137.1, // x runs along the street
  arrive: { x: -56.5, z: -1.0, yaw: 140 }, // at the mouth of the temple lane: before the first stalls, and before the open workshops (../wua-lai) on the days without a market
  reach: 950,
  street: 'wualai', // stands while that one is closed to traffic (js/traffic/closed.js)
  lay: true, // no monks among the guests
  about:
    'On Saturdays from four in the afternoon Wua Lai Road, the street of the silversmiths south of the old town, belongs to those who walk. In its lanes silver and lacquer have been worked for some two hundred years.',
}; // prettier-ignore
