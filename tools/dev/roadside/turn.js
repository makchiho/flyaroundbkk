const sec=await import(new URL('js/sector.js',document.baseURI).href), THREE=await import('three'), cam=(await import(new URL('js/engine.js',document.baseURI).href)).camera
const keep=[cam.position.clone(),cam.quaternion.clone(),cam.matrixWorld.clone()], out={}
const rnd=(n=>()=>(n=(n*16807)%2147483647)/2147483647)(7)
const th=Array.from({length:3000},()=>{const a=rnd()*6.283,d=rnd()*150
return [Math.cos(a)*d,Math.sin(a)*d,0.3+rnd()*2.5]})
const now0=performance.now
for(const [name,rate,v] of [['calm',1,2],['run',3,7],['whirl',8,7],['car',2,30],['snap',14,3]]){
let yaw=0,x=0,z=0,ver=-1,at=null,list=null,miss=0,seen=0,most=0,kept=0,fills=0
for(const f of Array.from({length:900},(_,i)=>i)){
const w=rate*Math.sin(f*0.05)
yaw+=w/40
x+=Math.sin(yaw*0.3)*v/40
z-=Math.cos(yaw*0.3)*v/40
cam.position.set(x,1.7,z)
cam.quaternion.setFromEuler(new THREE.Euler(-0.1,-yaw,0,'YXZ'))
cam.updateMatrixWorld(true)
sec.lookRound()
if(!list||Math.hypot(x-at[0],z-at[1])>3||sec.stale(ver,3)){ver=sec.version()
at=[x,z]
fills++
list=th.map(t=>sec.within(t[0]-x,t[1]-z,3+2+t[2]))}
const m=cam.matrixWorld.elements,fx=-m[8],fz=-m[10],l=Math.hypot(fx,fz),half=Math.atan(1/cam.projectionMatrix.elements[0]/Math.max(0.3,l-0.1))
th.forEach((t,i)=>{const dx=t[0]-x,dz=t[1]-z,d=Math.hypot(dx,dz)
const ang=Math.acos(Math.max(-1,Math.min(1,(dx*fx+dz*fz)/l/d)))-Math.asin(Math.min(1,t[2]/d))
if(list[i])kept++
if(d<t[2]||ang<half){seen++
if(!list[i]){miss++
most=Math.max(most,ang<half?half-ang:0)}}})}
out[name]=[miss,seen,Math.round(kept/900),fills,+most.toFixed(2)]}
cam.position.copy(keep[0])
cam.quaternion.copy(keep[1])
cam.updateMatrixWorld(true)
return JSON.stringify(out)
