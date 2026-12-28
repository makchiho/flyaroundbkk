const E=await import(new URL('js/engine.js',document.baseURI).href),P=await import(new URL('js/th/roadside/pile.js',document.baseURI).href)
const R=E.renderer,old=R.renderBufferDirect,T=new Map()
let pass=''
R.renderBufferDirect=function(c,s,g,m,o,gr){const n=g.drawRange.count===Infinity?(g.index||g.attributes.position)?.count||0:Math.min(g.drawRange.count,(g.index||g.attributes.position)?.count||1e9)
let t=n/3*(g.isInstancedBufferGeometry?g.instanceCount:o.isInstancedMesh?o.count:1)
if(o.isBatchedMesh)t=[...o._multiDrawCounts.slice(0,o._multiDrawCount)].reduce((q,v)=>q+v/3,0)
if(!isFinite(t)){const f=(g.index||g.attributes.position)?.count||0,q=g._maxInstanceCount??1
t=f/3*Math.min(g.instanceCount??1,q)}
if(!isFinite(t))t=0
if(o.isPoints||o.isLine)t=0
let nm=o.name||o.parent?.name||o.parent?.parent?.name||m.name||'?'
if(nm==='?')nm='?'+Object.keys(g.attributes).join('')+' '+(m.fragmentShader||'').length+' '+Object.keys(m.uniforms||{}).filter(u=>!/^(uSun|uSky|uGnd|uFog|uTime|uEx|uNight|uLit)/.test(u)).slice(-3).join('')+' v'+(m.vertexShader||'').length
else nm=nm.replace(/[-\d_.,:]+/g,'#')
if(!g.boundingSphere&&g.attributes.position&&!g.attributes.position.isInterleavedBufferAttribute&&g.attributes.position.count<3e6)try{g.computeBoundingSphere()}catch(e){}
const bs=g.boundingSphere
nm+=' @'+(bs?[bs.center.x+o.matrixWorld.elements[12],bs.center.z+o.matrixWorld.elements[14],bs.radius].map(v=>Math.round(v)).join(','):'-')+(o.frustumCulled?'':'!')
const rt=R.getRenderTarget(),k=(rt?rt.width+'x'+rt.height:'page')+' '+nm,a=T.get(k)||[0,0]
a[0]++
a[1]+=t
T.set(k,a)
return old.apply(this,arguments)}
self.CO=()=>{const l=[...T].sort((a,b)=>b[1][1]-a[1][1])
T.clear()
return l}
self.PI=P
return 1
