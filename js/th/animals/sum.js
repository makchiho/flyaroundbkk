// Math.hypot guards against numbers beyond 1e150 and leaves something to be swept up at every call. Here are metres, and thousands of calls a frame.
export const hypot = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z);
