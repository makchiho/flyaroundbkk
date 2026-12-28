import json,sys
for f in sys.argv[1:]:
    for l in open(f'{f}.txt'):
        if l.startswith('js "[['):
            a,b,s,*w=json.loads(json.loads(l[3:])); n=max(x[1] for x in a if 'roadside' in x[0] and 'shadow' not in x[0])/2 if any('roadside' in x[0] for x in a) else 16; a=[[x[0],x[1]/n,(x[2] or 0)/n] for x in a]; print(f,'frames',n,{k:round(v,1) for k,v in s.items()}); 
            print('  '+' | '.join(f'{x[0]} {x[1]:.1f}x {x[2]//1000:.0f}k' for x in a[:40])); print('  PILE '+' '.join(f'{x[0]}:{x[1]}/{x[2]//1000:.0f}+{x[3]//1000:.0f}k' for x in b[:24]))
            if w: print('  WARE '+' '.join(f'{x[0]}:{x[1]}/{x[2]/1000:.1f}k' for x in w[0]))
