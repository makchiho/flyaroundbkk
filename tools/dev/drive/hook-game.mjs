import { register } from 'node:module';
const lib = new URL('../../../lib/three.module.min.js', import.meta.url).href;
register(
  'data:text/javascript,' +
    encodeURIComponent(`export const resolve=(s,c,n)=>s==='three'?{url:'${lib}',shortCircuit:true}:n(s,c);
export async function load(u,c,n){const r=await n(u,c);if(u.endsWith('/js/engine.js'))r.source=String(r.source).replace('export let renderer, scene, shadowScene, camera;','export let renderer={}, scene=new THREE.Scene(), shadowScene=new THREE.Scene(), camera=new THREE.PerspectiveCamera();');return r}`),
);
