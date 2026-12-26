#!/usr/bin/env python3
"""Pictures and numbers of WAV files, since nobody here can listen.
  look.py out.png a.wav b.wav ... [--max 12000] [--sec 8] [--log]
One strip per file: spectrogram (log frequency with --log) with the level curve; prints peak, LUFS, crest, centroid, and the size of the
largest jump between two samples (clicks)."""
import sys, wave, subprocess, re, numpy as np
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from scipy import signal
a = sys.argv[1:]; opt = {'max': 12000., 'sec': 0., 'from': 0., 'w': 14., 'h': 2.0}; log = False; F = []
out = a.pop(0)
while a:
    k = a.pop(0)
    if k == '--log': log = True
    elif k.startswith('--'): opt[k[2:]] = float(a.pop(0))
    else: F.append(k)
fig, ax = plt.subplots(len(F), 1, figsize=(opt['w'], opt['h'] * len(F)), squeeze=False)
for f, x in zip(F, ax[:, 0]):
    w = wave.open(f); sr = w.getframerate(); d = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, w.getnchannels()) / 32768.
    if opt['from']: d = d[int(opt['from'] * sr):]
    if opt['sec']: d = d[:int(opt['sec'] * sr)]
    m = d.mean(1); n = 2048 if log else 1024
    fr, t, S = signal.spectrogram(m, sr, nperseg=n, noverlap=int(n * .75), scaling='spectrum')
    S = 10 * np.log10(S + 1e-12); top = np.percentile(S, 99.9)
    x.pcolormesh(t, fr, S, vmin=top - 65, vmax=top, cmap='magma', shading='nearest', rasterized=True)
    if log: x.set_yscale('log'); x.set_ylim(40, opt['max'])
    else: x.set_ylim(0, opt['max'])
    b = max(1, int(sr * .01)); e = np.sqrt((m[:len(m) // b * b].reshape(-1, b) ** 2).mean(1)); x2 = x.twinx(); x2.plot((np.arange(len(e)) + .5) * .01, 20 * np.log10(e + 1e-6), 'c-', lw=.6); x2.set_ylim(-70, 60); x2.set_yticks([])
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    L = re.findall(r'I:\s+(-?[\d.]+|-inf) LUFS', r); LR = re.findall(r'LRA:\s+(-?[\d.]+) LU', r); T = re.findall(r'Peak:\s+(-?[\d.]+|-inf) dBFS', r)
    P = np.abs(np.fft.rfft(m * np.hanning(len(m)))) ** 2; q = np.fft.rfftfreq(len(m), 1 / sr); cen = (P * q).sum() / (P.sum() + 1e-12)
    rms = np.sqrt((m ** 2).mean()); J = np.abs(np.diff(d, axis=0)).max()
    s = f"{f.split('/')[-1][:-4]:26s} {len(m) / sr:6.2f}s peak {20 * np.log10(np.abs(d).max() + 1e-9):6.1f} rms {20 * np.log10(rms + 1e-9):6.1f} I {L[-1] if L else '-':>6} LRA {LR[-1] if LR else '-':>5} centroid {cen:6.0f} jump {J:.2f} dc {m.mean():+.4f}"
    print(s); x.set_title(s, fontsize=8, loc='left', family='monospace', pad=2); x.tick_params(labelsize=6)
plt.tight_layout(h_pad=.3); plt.savefig(out, dpi=80)
