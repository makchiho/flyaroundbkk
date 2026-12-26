# takes "says X minutes, takes Y" and "needs a of b s" / "has b s and needs only a" from test.txt and puts the numbers right in the data
import os,sys
W=os.path.dirname(os.path.abspath(__file__))+'/'; R=os.path.abspath(W+'../../..')+'/'; G=os.path.expanduser('~/thai/work/missions/') # this folder, the checkout, the raw map (not kept)
sys.path.insert(0,R+'pipeline/country')
import re,math,glob
D=R+'js/play/missions/'
F={f:open(f).read() for f in glob.glob(D+'story/*.js')+glob.glob(D+'side/*.js')}
def of(id):
    for f,s in F.items():
        i=s.find("id: '%s'"%id)
        if i>=0:
            j=s.find("\n    id: '",i+5); return f,i,(j if j>0 else len(s))
for l in open(G+'test.txt'):
    m=re.match(r'(\S+): says ([\d.]+) minutes, takes ([\d.]+)',l)
    if m and not m[1].startswith('small/'):
        f,i,j=of(m[1]); s=F[f]; b=s[i:j]; b=re.sub(r'minutes: [\d.]+','minutes: %d'%max(1,round(float(m[3]))),b,count=1); F[f]=s[:i]+b+s[j:]
    m=re.match(r'(\S+): (\d+) (\w+) (\S*)\s*(?:needs (\d+) of (\d+) s|has (\d+) s and needs only (\d+))',l)
    if m:
        f,i,j=of(m[1]); need=int(m[5] or m[8]); was=m[6] or m[7]; s=F[f]; b=s[i:j]
        k=b.find("%s('%s'"%(m[3],m[4])) if m[4] else b.find(m[3]+'(')
        n=b.find('time: '+was,k); assert n>=0,l
        b=b[:n]+'time: %d'%max(20,math.ceil(need*1.45/10)*10)+b[n+6+len(was):]; F[f]=s[:i]+b+s[j:]
for f,s in F.items(): open(f,'w').write(s)
