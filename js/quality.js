// How sharp the picture is, for visitors who would rather pick than leave it to js/govern.js. Kept on the device. js/main.js knows which rung of
// its ladder each word means.
export const CHOICES = ['auto', 'low', 'medium', 'high'];
const KEY = 'city-quality',
  ears = [];
let now = 'auto';
try {
  const v = localStorage.getItem(KEY);
  if (CHOICES.includes(v)) now = v;
} catch {} // private windows: it holds as long as the page is open
export const quality = {
  get now() {
    return now;
  },
  pick(v) {
    now = v;
    try {
      localStorage.setItem(KEY, v);
    } catch {}
    for (const f of ears) f(v);
  },
  on: (f) => ears.push(f),
};
