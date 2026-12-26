// Where the sun, the moon and the stars stand. Plain arithmetic without three.js, for the page, workers and Node alike.
//
// A moment is a day and an hour: `day` counts days from 1 January 2000 (a whole number, the date on the calendar in Thailand), `hour` is
// the clock in Thailand, 0 to 24. Directions are the scene's: x east, y up, z south.
const RAD = Math.PI / 180,
  { sin, cos, atan2, asin, hypot } = Math;
export const ZONE = 7; // hours ahead of Greenwich, all year
/** the day of a date: dayOf(2026, 4, 13) */
export const dayOf = (year, month, date) => Math.round((Date.UTC(year, month - 1, date) - Date.UTC(2000, 0, 1)) / 864e5);
/** how far the year has gone, 0 to 1 */
export const yearAt = (day) => {
  const d = new Date(Date.UTC(2000, 0, 1) + day * 864e5),
    y = Date.UTC(d.getUTCFullYear(), 0, 1);
  return (d - y) / (Date.UTC(d.getUTCFullYear() + 1, 0, 1) - y);
};
// days since noon in Greenwich on 1 January 2000
const since = (day, hour) => day - 0.5 + (hour - ZONE) / 24;
// how far the sky has turned over a place, radians
const turned = (n, lon) => ((18.697374558 + 24.06570982441908 * n) * 15 + lon) * RAD;
const TILT = 23.4385 * RAD;
// from a longitude and latitude along the sun's yearly path to a place on the globe of stars
const globe = (l, b) => [
  cos(b) * cos(l),
  cos(b) * sin(l) * cos(TILT) - sin(b) * sin(TILT),
  cos(b) * sin(l) * sin(TILT) + sin(b) * cos(TILT),
];
const sunsWay = (n) => {
  const g = (357.528 + 0.9856003 * n) * RAD;
  return (280.46 + 0.9856474 * n + 1.915 * sin(g) + 0.02 * sin(2 * g)) * RAD;
};
// The globe of stars (x to the spring point, z to the pole) as it stands over a place: rows of a matrix that gives scene directions
export function skyTurn(lat, lon, day, hour) {
  const t = turned(since(day, hour), lon),
    a = cos(t),
    b = sin(t),
    c = cos(lat * RAD),
    s = sin(lat * RAD);
  return [
    [-b, a, 0], // east
    [c * a, c * b, s], // up
    [s * a, s * b, -c], // south
  ];
}
const turn = (M, [x, y, z]) => M.map((r) => r[0] * x + r[1] * y + r[2] * z);
/** { sun, moon: [x, y, z], full: share of the moon's face that is lit, turn: skyTurn } */
export function heavens(lat, lon, day, hour) {
  const n = since(day, hour),
    M = skyTurn(lat, lon, day, hour),
    sun = turn(M, globe(sunsWay(n), 0)),
    T = n / 36525,
    S = (a, b, c) => a * sin((b + c * T) * RAD),
    ml =
      (218.32 +
        481267.881 * T +
        S(6.29, 135, 477198.87) -
        S(1.27, 259.3, -413335.36) +
        S(0.66, 235.7, 890534.22) +
        S(0.21, 269.9, 954397.74) -
        S(0.19, 357.5, 35999.05) -
        S(0.11, 186.5, 966404.03)) *
      RAD,
    mb = (S(5.13, 93.3, 483202.02) + S(0.28, 228.2, 960400.89) - S(0.28, 318.3, 6003.15) - S(0.17, 217.6, -407332.21)) * RAD,
    far = turn(M, globe(ml, mb));
  // the moon is near enough for the place on the earth to matter: the eye stands one earth radius off its middle, the moon sixty away
  far[1] -= 1 / 60.3;
  const r = hypot(...far),
    moon = far.map((q) => q / r),
    along = moon[0] * sun[0] + moon[1] * sun[1] + moon[2] * sun[2];
  return { sun, moon, full: (1 - along) / 2, turn: M };
}
/** the hours of sunrise, noon and sunset of a day */
export function sunTimes(lat, lon, day) {
  const n = day + 0.2,
    [x, y, z] = globe(sunsWay(n), 0),
    dec = asin(z),
    TAU = 2 * Math.PI;
  let late = ((280.46 + 0.9856474 * n) * RAD - atan2(y, x)) % TAU; // the sundial against the clock
  if (late > Math.PI) late -= TAU;
  if (late < -Math.PI) late += TAU;
  const noon = 12 + ZONE - lon / 15 - late / RAD / 15,
    c = (sin(-0.833 * RAD) - sin(lat * RAD) * sin(dec)) / (cos(lat * RAD) * cos(dec)),
    half = Math.acos(Math.max(-1, Math.min(1, c))) / RAD / 15;
  return { rise: noon - half, noon, set: noon + half };
}
