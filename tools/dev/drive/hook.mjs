import { register } from 'node:module';
const lib = new URL('../../../lib/three.module.min.js', import.meta.url).href;
register(
  'data:text/javascript,' +
    encodeURIComponent(`export const resolve=(s,c,n)=>s==='three'?{url:'${lib}',shortCircuit:true}:n(s,c)`),
);
