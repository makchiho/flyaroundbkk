#!/usr/bin/env python3
# python3 tools/dev/sound/likeness.py WAV... : does a tape repeat itself? How like it is to itself, shifted by 4 to 30 seconds.
# wave: the samples themselves (a loop that comes round lies exactly on itself: 1; two different moments: 0)
# shape: the loudness of eight octaves, forty times a second, each about its own mean: what an ear would notice of a rhythm that returns.
# "stands out" is by how many deviations of all the other shifts the best one lies above them; below some 5 it is nothing.
import sys, wave
import numpy as np

SHIFT = (4, 30)

def read(name):
    w = wave.open(name)
    d = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).reshape(-1, w.getnchannels()).mean(1) / 32768
    return d, w.getframerate()

def likeness(rows, rate):
    """rows: [signals][time] -> the shifts in seconds and the likeness at each"""
    n = rows.shape[1]
    size = 2 ** int(np.ceil(np.log2(2 * n)))
    f = np.fft.rfft(rows, size)
    c = np.fft.irfft(np.abs(f) ** 2, size)[:, :n].sum(0)
    e = np.concatenate([[0], np.cumsum((rows ** 2).sum(0))])
    k = np.arange(int(SHIFT[0] * rate), min(int(SHIFT[1] * rate), n - int(10 * rate)))
    return k / rate, c[k] / np.sqrt(e[n - k] * (e[n] - e[k]) + 1e-20)

def best(t, c, near=None):
    if near:
        q = np.abs(t - near) < 0.3
        i = np.flatnonzero(q)[np.argmax(c[q])]
    else:
        i = int(np.argmax(c))
    return f'{c[i]:.3f} at {t[i]:.2f} s, stands out {(c[i] - np.median(c)) / (c.std() + 1e-9):.1f}'

for name in sys.argv[1:]:
    d, sr = read(name)
    f = np.fft.rfft(d)
    hz = np.fft.rfftfreq(len(d), 1 / sr)
    f[hz < 60] = 0
    p = np.abs(f) ** 2
    x = np.fft.irfft(f, len(d))
    bright = (p * hz).sum() / p.sum()
    hop = sr // 40
    n = len(x) // hop
    s = np.abs(np.fft.rfft(x[: n * hop].reshape(n, hop) * np.hanning(hop), axis=1)) ** 2
    h = np.fft.rfftfreq(hop, 1 / sr)
    rows = np.array([10 * np.log10(s[:, (h >= a) & (h < 2 * a)].sum(1) + 1e-9) for a in 62.5 * 2.0 ** np.arange(8) if ((h >= a) & (h < 2 * a)).any()])
    rows = (rows - rows.mean(1, keepdims=True)) / (rows.std(1, keepdims=True) + 1e-9)
    print(f'{name.split("/")[-1]:28} {10 * np.log10((x ** 2).mean()):6.1f} dB  centre {bright:5.0f} Hz')
    for what, (t, c) in (('wave', likeness(x[None], sr)), ('shape', likeness(rows, sr / hop))):
        print(f'   {what:6} best {best(t, c)}   |  near 12 s {best(t, c, 12)}')
