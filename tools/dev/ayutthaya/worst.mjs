// worst.mjs PLACE: triangles by where the eye stands, on a grid of 6 m over the grounds; T=1 lists the heaviest parts as well
import { registerHooks } from 'node:module';
const R = new URL('../../../', import.meta.url).href;
registerHooks({resolve:(n,c,x)=>n==='three'?{url:R+'lib/three.module.min.js',shortCircuit:true}:x(n,c)});
const { Shape } = await import(R+'js/th/kit/mesh.js');
const name=process.argv[2],{ build } = await import(R+`js/th/${name}/index.js`),{place}=await import(R+`js/th/${name}/place.js`);
const S=[],C=[]; const it=(f)=>{ if(f&&f.next){ let r; do r=f.next(); while(!r.done);} };
const P=new Proxy({part:(n,o,f)=>{ if(typeof o==='function')[o,f]=[{},o]; S.push([n,{near:240,close:26,...o},f]); return {}; },copies:(n,o,m,rows)=>{ if(typeof o==='function')[rows,m,o]=[m,o,{}]; C.push([n,{near:60,close:0,far:900,...o},m,[...rows]]); return {set(){}}; },ground:()=>0,small:false,flat:true,spec:{}},{get:(t,k)=>k in t?t[k]:()=>({})});
const G=await import(R+'js/th/kit/grounds.js');for(const k of ['paving','path','basin','steps'])P[k]=(...a)=>{try{return G[k](P,...a)}catch(e){return G[k](...a)}};
it(build(P));
const tri=(f)=>[0,1,2].map(l=>{const g=new Shape(l);it(f(g));return [g.arrays().index.length/3,g.n?g.bounds():[0,0,0,0,0,0]]});
const A=S.map(([n,o,f])=>{const t=tri(f);return{n,o,t:t.map(q=>q[0]),b:t[0][0]?t[0][1]:t[1][1]}}),B=C.map(([n,o,f,r])=>({n,o,r,t:tri(f).map(q=>q[0])}));
const gap=(b,x,y,z)=>Math.hypot(Math.max(b[0]-x,0,x-b[3]),Math.max(b[1]-y,0,y-b[4]),Math.max(b[2]-z,0,z-b[5]));
const at=(x,z,w)=>{let s=0;const y=1.7;for(const a of A){const d=gap(a.b,x,y,z),l=d<a.o.near?(a.o.close&&d<a.o.close?2:1):0;s+=a.t[l];w?.push([a.t[l],l,a.n])}for(const c of B){let q=0;for(const r of c.r){const k=Array.isArray(r[4])?Math.max(...r[4]):r[4]??1,d=Math.hypot(r[0]-x,r[1]-y,r[2]-z)/k;if(d>c.o.far)continue;q+=c.t[d<c.o.near?(c.o.close&&d<c.o.close?2:1):0]}s+=q;w?.push([q,'*',c.n])}return s};
const L=[];for(let x=-78;x<=78;x+=6)for(let z=-108;z<=126;z+=6)L.push([at(x,z),x,z]);L.sort((a,b)=>b[0]-a[0]);
console.log(name,A.length,'parts; worst',L.slice(0,3).map(q=>q.map(Math.round).join(' ')).join(' | '),'| median',Math.round(L[L.length>>1][0]));
const w=[];at(L[0][1],L[0][2],w);w.sort((a,b)=>b[0]-a[0]);console.log(w.slice(0,12).map(q=>`${q[2]} L${q[1]} ${Math.round(q[0])}`).join(', '));
if(process.env.T){for(const a of A.sort((p,q)=>q.t[2]-p.t[2]).slice(0,14))console.log(' ',a.n,a.t.join(' '),a.o.near,a.o.close);for(const b of B)console.log('  *',b.n,b.r.length,b.t.join(' '),b.o.near,b.o.close,b.o.far)}
