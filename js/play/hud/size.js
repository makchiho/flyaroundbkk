// How large the picture is, in CSS pixels. Asked of the window itself inside a frame, this makes the browser work out the styles of the whole page first,
// sixty times a second; it changes only when the window does.
export const size = { w: 0, h: 0, n: 0 }; // n: how often it has changed
const take = () => ((size.w = innerWidth), (size.h = innerHeight), size.n++);
if (typeof addEventListener === 'function' && typeof innerWidth === 'number') {
  take();
  addEventListener('resize', take);
}
