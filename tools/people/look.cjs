const { chromium } = require('playwright');(async()=>{const [out,w,...P]=process.argv.slice(2),b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:+w,height:+w}});let k=0;
p.on('pageerror',e=>console.log('ERR',e.message.slice(0,300)));p.on('console',m=>m.type()=='error'&&console.log(m.text().slice(0,600)));
for(const q of P){const [u,...v]=q.split('|');await p.goto((process.env.PAGE||'http://127.0.0.1:8800/main/tools/people/index.html')+'?'+u);await p.waitForFunction(()=>document.title=='ready');
for(const s of v){await p.evaluate(s=>look(...s),s.split(',').map(Number));await p.screenshot({path:`${out}.${k++}.png`})}}
await b.close();require('child_process').execFileSync('python3',['-c',`
import sys
from PIL import Image
o=sys.argv[1];n=int(sys.argv[2]);c=int(sys.argv[3]);I=[Image.open(f'{o}.{i}.png').convert('RGB') for i in range(n)];w,h=I[0].size
x=Image.new('RGB',(w*c,h*((n+c-1)//c)))
for i,q in enumerate(I):x.paste(q,(i%c*w,i//c*h))
x.save(o+'.png')`,out,String(k),process.env.C||'4'])})()
