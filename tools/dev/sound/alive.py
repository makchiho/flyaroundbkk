# How much happens in front of the background: in four bands, how often something stands 6 dB above what is usual there.  alive.py A.wav ...
import sys, numpy as np, wave
for f in sys.argv[1:]:
    w = wave.open(f); n = w.getnframes(); sr = w.getframerate()
    x = np.frombuffer(w.readframes(n), '<i2').reshape(-1, w.getnchannels()).mean(1) / 32768
    x = x[int(4 * sr):]; N = 4096; H = sr // 20
    S = np.array([np.abs(np.fft.rfft(x[i:i + N] * np.hanning(N))) ** 2 for i in range(0, len(x) - N, H)]); F = np.fft.rfftfreq(N, 1 / sr)
    out = []; al = np.zeros(len(S), bool)
    for a, b in [(250, 800), (800, 2000), (2000, 5000), (5000, 10000)]:
        e = 10 * np.log10(S[:, (F >= a) & (F < b)].sum(1) + 1e-14); m = np.median(e); on = e > m + 6
        al |= on; out.append(f'{on.mean() * 100:.0f}%')
    k = np.convolve(al, np.ones(10), 'same') > 0; ev = (np.diff(k.astype(int)) == 1).sum()
    print(f'{f.split("/")[-1]:18} above the background: {" ".join(out)}; any {al.mean() * 100:.0f}% of the time, {ev / (len(x) / sr) * 60:.0f} events a minute')
