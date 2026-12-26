#!/usr/bin/env python3
"""A song as numbers, beside what records of today look like:  judge.py a.wav ...
Octave bands (dB against the loudest), width (side against mid), crest, how clearly there is a beat and at which tempo, and how well the
notes of every two seconds fit into one scale of seven (1 = nothing outside)."""
import sys, wave, numpy as np
from scipy import signal
B = [31, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000]
print('typical record'.ljust(16), ' '.join(f'{x:5.0f}' for x in [-13, -3, 0, -2, -4, -7, -10, -14, -19, -27]))
for f in sys.argv[1:]:
    w = wave.open(f); sr = w.getframerate(); d = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, w.getnchannels()) / 32768.
    m = d.mean(1); s = (d[:, 0] - d[:, -1]) / 2
    q, P = signal.welch(m, sr, nperseg=8192)
    e = np.array([10 * np.log10(P[(q >= b / 2 ** .5) & (q < b * 2 ** .5)].sum() + 1e-14) for b in B]); e -= e.max()
    # onsets: rise of the energy, then its rhythm
    h = 512; F, T, S = signal.spectrogram(m, sr, nperseg=1024, noverlap=1024 - h); S = np.log(S + 1e-9)
    o = np.maximum(np.diff(S, axis=1), 0).mean(0); o -= o.mean(); a = np.correlate(o, o, 'full')[len(o) - 1:]; a /= a[0]
    lag = np.arange(len(a)) * h / sr; k = (lag > .33) & (lag < 1.1); i = np.argmax(a * k); bpm = 60 / lag[i]
    # chroma, 60 Hz .. 2 kHz, against the best major scale of all twelve
    F, T, S = signal.spectrogram(m, sr, nperseg=16384, noverlap=8192); K = (F > 110) & (F < 2000); pc = np.round(12 * np.log2(F[K] / 440)).astype(int) % 12
    C = np.array([S[K][pc == j].sum(0) for j in range(12)]); C /= C.sum(0) + 1e-12; C = C.mean(1); fit = max(np.roll([1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1], j) @ C for j in range(12))
    print(f.split('/')[-1][:-4].ljust(16), ' '.join(f'{x:5.0f}' for x in e), f' width {10 * np.log10((s ** 2).mean() / (m ** 2).mean() + 1e-9):5.1f}  crest {20 * np.log10(np.abs(m).max() / m.std()):4.1f}  beat {a[i]:.2f} at {bpm:5.1f}  scale {fit:.2f}')
