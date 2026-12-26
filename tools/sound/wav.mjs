// Writes and reads WAV files, 16 bit, for listening with instruments: see look.py.
import fs from 'node:fs';
export function wav(file, ch, sr) {
  const n = ch[0].length,
    k = ch.length,
    b = Buffer.alloc(44 + n * k * 2);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + n * k * 2, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(k, 22);
  b.writeUInt32LE(sr, 24);
  b.writeUInt32LE(sr * k * 2, 28);
  b.writeUInt16LE(k * 2, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(n * k * 2, 40);
  for (let i = 0; i < n; i++)
    for (let c = 0; c < k; c++)
      b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(ch[c][i] * 32767))), 44 + (i * k + c) * 2);
  fs.writeFileSync(file, b);
}
