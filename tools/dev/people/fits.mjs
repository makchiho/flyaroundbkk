// How many of the crowd get a body, and why the others do not: node tools/dev/people/fits.mjs
import { registerHooks } from 'node:module';
registerHooks({ resolve: (name, c, next) => name === 'three' ? { url: 'data:text/javascript,export class DataTexture{};export const RGBAFormat=0,FloatType=0;', shortCircuit: true } : next(name, c) });
const R = '../../../js/';
const { fit } = await import(R+'th/folk/fit.js'), { dressFor, whoIs } = await import(R+'th/folk/cast.js'), { dice } = await import(R+'play/online/clock.js'), { number: N } = await import(R+'traffic/figure.js');
const part=(x,f,s)=>Math.floor(x/f)%s, nm=(k,i)=>Object.keys(N[k])[i];
const why={}, keys=new Set, roles=['office','market','win','tourist','walker','walker','walker','keeper','farmer','cook','campus','rider','monk'];let n=0,no=0;
for(let i=0;i<2000;i++){const role=roles[i%roles.length];let k=0;const row=dressFor(()=>dice(i,77,k++),role,role==='win'?'win':'walk'),who=whoIs(row,0,dice(i,3),role,'central');n++;const f=fit(row,0,who);
 if(!f){no++;const t=[who.close?'close':'child/no '+role,nm('trunk',part(row[0],256,16)),nm('leg',part(row[1],1024,16)),nm('skirt',part(row[1],16384,16)),nm('foot',part(row[1],262144,8))].join(' ');why[t]=(why[t]||0)+1}else keys.add(f.key)}
console.log(n,no,keys.size,Object.entries(why).sort((a,b)=>b[1]-a[1]).slice(0,14));
