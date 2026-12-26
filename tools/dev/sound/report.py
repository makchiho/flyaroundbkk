# What is on a tape, in numbers and as a picture:  report.py [-o out.png] [--max 10000] a.wav b.wav ...
# loudness (LUFS), peak, the quiet and the loud tenth, share of each octave (dB against the whole), side against middle, events a minute
import sys, os, numpy as np, wave
from scipy.signal import lfilter, spectrogram
A = sys.argv[1:]; out = None; top = 10000; F = []
while A:
    a = A.pop(0)
    if a == '-o': out = A.pop(0)
    elif a == '--max': top = float(A.pop(0))
    else: F.append(a)
F = [f for f in F if os.path.exists(f) or print('no tape', f)]
OCT = [63, 125, 250, 500, 1000, 2000, 4000, 8000]
def read(f):
    w = wave.open(f); c = w.getnchannels(); return np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, c).T / 32768.0, w.getframerate()
def kw(x, sr):  # the weighting of ITU-R BS.1770
    for f0, g, q, sh in [(1681.97, 3.99984, .7071752, 1), (38.1355, 0, .5003270, 0)]:
        K = np.tan(np.pi * f0 / sr)
        if sh: V = 10 ** (g / 20); Vb = V ** .4996668; d = 1 + K / q + K * K; b = [(V + Vb * K / q + K * K) / d, 2 * (K * K - V) / d, (V - Vb * K / q + K * K) / d]
        else: d = 1 + K / q + K * K; b = [1, -2, 1]
        x = lfilter(b, [1, 2 * (K * K - 1) / d, (1 - K / q + K * K) / d], x)
    return x
P = []
for f in F:
    x, sr = read(f); n = int(.4 * sr); y = sum(kw(c, sr) ** 2 for c in x); m = len(y) // (n // 4) - 4
    b = np.array([y[i * n // 4:i * n // 4 + n].mean() for i in range(max(1, m))]) + 1e-12; L = -.691 + 10 * np.log10(b)
    g = b[L > -70]; I = -.691 + 10 * np.log10(g.mean()) if len(g) else -99
    g = b[(L > -70) & (L > I - 10)]; I = -.691 + 10 * np.log10(g.mean()) if len(g) else -99
    mid = x.mean(0); fr, t, S = spectrogram(mid, sr, 'hann', 2048, 2048 - 480, mode='psd'); tot = S.sum()
    o = [10 * np.log10(S[(fr >= c / 2 ** .5) & (fr < c * 2 ** .5)].sum() / tot + 1e-9) for c in OCT]
    side = 10 * np.log10(((x[0] - x[-1]) ** 2).mean() / ((x[0] + x[-1]) ** 2).mean() + 1e-9)
    print(f'{f.split("/")[-1]:26} {I:6.1f} LUFS  peak {20 * np.log10(abs(x).max() + 1e-9):5.1f}  quiet {np.percentile(L, 10):5.1f} loud {np.percentile(L, 95):5.1f}  octaves {" ".join(f"{v:4.0f}" for v in o)}  side {side:4.0f}')
    P.append((f, fr, t, 10 * np.log10(S + 1e-13), L))
if out:
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    fig, ax = plt.subplots(len(P), 1, figsize=(15, 2.7 * len(P)), squeeze=False)
    for a, (f, fr, t, S, L) in zip(ax[:, 0], P):
        k = fr < top; hi = np.percentile(S[k], 99.7); a.pcolormesh(t, fr[k] / 1000, S[k], vmin=hi - 65, vmax=hi, cmap='magma', shading='auto', rasterized=True)
        a.set_title(f.split('/')[-1], fontsize=9, loc='left', pad=2); a.tick_params(labelsize=7)
    plt.tight_layout(pad=.4); plt.savefig(out, dpi=75)
