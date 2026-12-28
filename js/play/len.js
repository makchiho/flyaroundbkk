/** The length of a vector. Math.hypot is exact to the last digit, but takes ten times as long and leaves garbage behind: not for what runs in every picture */
export const len = (a, b) => Math.sqrt(a * a + b * b);
export const len3 = (a, b, c) => Math.sqrt(a * a + b * b + c * c);
