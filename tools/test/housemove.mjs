// node tools/test/housemove.mjs : the near houses round an eye that walks and drives through the fullest tile of Bangkok, two squares built at a time as
// near.js does it: never more than 500,000 triangles, and no square changes between plain and full right before the eye
import assert from 'node:assert/strict';
import { tile } from './city.mjs';
import { Survey, build, openAt } from '../../js/th/houses/build.js';
import { share } from '../../js/th/houses/share.js';
const env=openAt(0,.5),V=new Map();
for(const [c,D] of await tile('5_6'))if(D.a){V.set(c.cx+'_'+c.cy,new Survey({...D,roads:[...(D.cars||[]),...(D.lanes||[])]},1250))}
const cost=new Map(),C=(k,d)=>{const q=k+' '+d;if(!cost.has(q)){const [i,j]=k.split(',').map(Number),v=V.get(Math.floor(i/25)+'_'+Math.floor(j/25)),n=(i%25)+25*(j%25);const g=v?.at.has(n)?build(v,n,env,d):null;cost.set(q,g?g.i.length/3:0)}return cost.get(q)};
// eye in metres from the corner of the whole map; squares of 50 m
function go(name,x0,y0,x1,y1,step){const L=Math.hypot(x1-x0,y1-y0),S=new Map();let flips=0,back=0,builds=0,near=[],most=0,fast=[],hist=new Map();
 for(let t=0;t<=L;t+=step){const x=x0+(x1-x0)*t/L,y=y0+(y1-y0)*t/L,seen=[];
  for(let j=Math.floor(y/50)-3;j<=y/50+3;j++)for(let i=Math.floor(x/50)-3;i<=x/50+3;i++){const k=i+','+j,d=Math.hypot(Math.max(Math.abs(x-(i+.5)*50)-25,0),Math.max(Math.abs(y-(j+.5)*50)-25,0));if(d>126){S.delete(k);continue}if(d>110&&!S.has(k))continue;let s=S.get(k);if(!s){if(!C(k,1))continue;S.set(k,s={c1:0,c2:0,has:0,k})}s.d=d;seen.push(s)}
  share(seen,42);let sum=0,todo=2;seen.sort((a,b)=>(a.d+(a.has?30:0))-(b.d+(b.has?30:0)));for(const s of seen){if(s.want!==s.has&&(!s.want||todo-->0)){if(s.want)builds++;if(s.has===2&&s.want<2){flips++;near.push(s.d);}else if(s.has===1&&s.want===2){near.push(s.d);const h=hist.get(s.k);if(h!==undefined)back++;hist.set(s.k,t)}
    s.has=s.want;if(s.want)s['c'+s.want]=C(s.k,s.want)}sum+=s.has?s['c'+s.has]:0}most=Math.max(most,sum)}
 near.sort((a,b)=>a-b);console.log(name,'metres',L|0,'builds',builds,'full->plain',flips,'made full again',back,'changes nearest',near.slice(0,8).map(v=>v.toFixed(0)).join(' '),'median',near[near.length>>1]?.toFixed(0),'most tris',most);assert(most<500000,'too many triangles');assert(!(near[0]<18),'a change '+near[0]+' m from the eye')}
const X=22*1250,Y=25*1250;
go('walk E',X+20,Y+625,X+900,Y+625,1.4*.12);go('walk N',X+175,Y+60,X+175,Y+1100,1.4*.12);go('drive E',X+20,Y+625,X+1200,Y+625,14*.12);go('drive diag',X+20,Y+60,X+1200,Y+1200,14*.12);
console.log('house move ok');
