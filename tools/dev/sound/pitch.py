# Does each instrument play the note it is asked for? cents beside it, r: how clear the pitch is.  pitch.py FOLDER NAME ...   (the folder is
# what tools/sound/band.mjs FOLDER has written)
import sys,wave,numpy as np
d=sys.argv[1]; low=dict(bass=40,slap=40,sub=38,thum=53,khong=60,man=55,guitar=52,lead=64,cut=57)
for k in sys.argv[2:]:
    w=wave.open(f'{d}/{k}.wav'); sr=w.getframerate(); x=np.frombuffer(w.readframes(w.getnframes()),'<i2').astype(float)/32768
    m=low.get(k,67); o=[]
    for i,s in enumerate((0,4,7)):
        f=440*2**((m+s-69)/12); a=x[int((i*.7+.12)*sr):int((i*.7+.5)*sr)]
        if len(a)<2000 or abs(a).max()<1e-3: o.append("  short"); continue
        # normalised autocorrelation round the period wanted
        P=sr/f; best=(0,P)
        for L in np.arange(P*0.94,P*1.06,0.05):
            n=int(L); fr=L-n; b=a[n:-2]*(1-fr)+a[n+1:-1]*fr; c=a[:len(b)]
            r=(b*c).sum()/np.sqrt((b*b).sum()*(c*c).sum()+1e-12)
            if r>best[0]: best=(r,L)
        o.append(f'{1200*np.log2(sr/best[1]/f):6.1f}c r{best[0]:.2f}')
    print(k.ljust(10),*o)
