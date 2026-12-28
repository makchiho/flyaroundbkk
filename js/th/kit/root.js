// The length of a way of two, three or four parts. Math.hypot guards against numbers no temple has and takes many times as long for it.
export const hypot = (a, b, c = 0, d = 0) => Math.sqrt(a * a + b * b + c * c + d * d);
