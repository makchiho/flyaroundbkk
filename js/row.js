/** Gives the memory of a list of numbers back at once. Left to the browser it stays until the next big cleaning, and by then a hundred megabytes
 *  have come together that nobody uses. Only for what nobody will read again: it is empty afterwards. Pieces of a larger list stay, for
 *  the rest of it may still be in use */
export const scrap = (a) => a?.byteLength && a.byteLength === a.buffer.byteLength && a.buffer.transfer?.(0);
/** A list of numbers that is only ever added to, one to four at a time, and used again after `length = 0`. A plain list of a hundred thousand
 *  numbers leaves three times its size behind while it grows, and the start of a visit makes thousands of them */
export class Row {
  constructor(T = Float32Array, room = 192) {
    this.a = new T(room);
    this.length = 0;
  }
  push(x, y, z, w) {
    const n = this.length;
    if (n + 4 > this.a.length) {
      const was = this.a;
      this.a = new was.constructor(was.length * 2);
      this.a.set(was);
      scrap(was);
    }
    this.a[n] = x;
    if (y === undefined) return (this.length = n + 1);
    this.a[n + 1] = y;
    if (z === undefined) return (this.length = n + 2);
    this.a[n + 2] = z;
    if (w === undefined) return (this.length = n + 3);
    this.a[n + 3] = w;
    return (this.length = n + 4);
  }
  /** room for n more: `a` can be written from `length` on, by whoever then moves `length` along. For the innermost loops */
  room(n) {
    const was = this.a;
    if (this.length + n > was.length) {
      this.a = new was.constructor(Math.max(was.length * 2, this.length + n));
      this.a.set(was);
      scrap(was);
    }
    return this.a;
  }
  copy() {
    return this.a.slice(0, this.length);
  }
}
// The numbers are in `a`. Whoever takes a Row for a plain list and asks for row[5] hears of it, instead of getting nothing without a word
Object.setPrototypeOf(
  Row.prototype,
  new Proxy(Object.prototype, {
    get(t, k, me) {
      if (typeof k === 'string' && k >= '0' && k < ':') throw new TypeError(`a Row has no [${k}]: its numbers are in .a`);
      return Reflect.get(t, k, me);
    },
  }),
);
