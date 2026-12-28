// node tools/dev/transit/clip.mjs DIR '{"line":"buayai","train":["pasak","excursion",162650,1],"hour":17.5,"s":57200,"o":20,"up":3,"yaw":-30,"pit":0,"fov":50,"v":6}' [only=0,75,149]
// A film of a moving train on the page that live.cjs serves on port 8811: pictures of 1/30 s, 5 s. The camera glides beside the line: from metre s on
// it, o metres to its right, `up` over the rails, with v metres a second, turned `yaw` degrees from the line. train: [line, kind, metre, way]: the
// clock begins when such a train passes there. Then  ffmpeg -framerate 30 -i DIR/%04d.jpg -c:v libx264 -crf 19 -pix_fmt yuv420p clip.mp4
import { writeFileSync, mkdirSync } from 'node:fs';
import { request } from 'node:http';
const [dir, how, only] = process.argv.slice(2),
  o = { hour: 17.5, up: 3, yaw: 0, pit: 0, fov: 50, v: 6, sec: 5, n: 5, ...JSON.parse(how) },
  N = Math.round(o.sec * 30),
  want = only ? only.split(',').map(Number) : null;
mkdirSync(dir, { recursive: true });
const run = (js) =>
  new Promise((good, bad) => {
    const q = request({ port: 8811, method: 'POST', path: '/do' }, (r) => {
      let s = '';
      r.setEncoding('utf8');
      r.on('data', (d) => (s += d));
      r.on('end', () => good(s));
    });
    q.on('error', bad);
    q.end(JSON.stringify({ js: [js], n: 1 }));
  });
const begin = `const o=${JSON.stringify(o)};T.hour(o.hour);const l=await T.line(o.line),tr=await import('/js/th/transit/index.js');
const f=await T.line(o.train[0]);let c=0,no,way,v0;const t0=tr.transit.time();
for(let t=t0;t<t0+40000&&!c;t+=.5)f.each(t,o.train[2]-6,o.train[2]+6,(n,w,k,x,v)=>{if(!c&&v>.5&&w===o.train[3]&&f.kindOf(n)===o.train[1])c=t,no=n,way=w,v0=v});
if(!c)return 'no such train';
const E=B.E,p=[0,0,0,0,0];
const {runJobs}=await import('/js/hooks.js');
const look=(i)=>{const s=o.s+o.v*i/30;l.course.at(s,p);const n=p[1]-p[2]*o.o,e=p[0]+p[3]*o.o,[x,z]=frame.toScene(e,n),y=window.film0.y+o.up;
 const a=Math.PI/2-window.film0.a+(o.yaw+(o.turn??0)*i/${N})*Math.PI/180,q=(o.pit)*Math.PI/180,c=E.camera,d=[Math.sin(a)*Math.cos(q),Math.sin(q),-Math.cos(a)*Math.cos(q)];
 c.position.set(x,y,z);c.fov=o.fov;c.lookAt(x+d[0]*50,y+d[1]*50,z+d[2]*50);c.updateProjectionMatrix();c.updateMatrixWorld();B.C.t.set(x+d[0]*50,y+d[1]*50,z+d[2]*50);Object.assign(play.me,{x,z,y:y-1.7});};
l.course.at(o.s,p);window.film0={y:0,a:Math.atan2(p[3],p[2])};
T.free=null;T.clock=c-3;Object.assign((await import('/js/th/transit/riders.js')).reach,{near:150,far:160,most:400});await T.goto(p[0]+p[3]*o.o,p[1]-p[2]*o.o,0);await T.settle(300);window.film0.y=tr.railTop(l,o.s);
window.film=(i,draw)=>{T.clock=c+(i-1)/30;look(i);runJobs(6,E.camera.position);T.step(1/30);look(i);if(!draw){E.frame(1/30,B.C.t,B.C.d);return}
 for(let q=0;q<o.n;q++)E.frame(q?0:1/30,B.C.t,B.C.d);return E.renderer.domElement.toDataURL('image/jpeg',.97)};
window.film1=async()=>{for(const i of [${N - 1},${N >> 1},0])for(let k=0,still=0;k<500&&still<12;k++){look(i);T.clock=c+i/30-.001;T.step(.001);look(i);runJobs(12,E.camera.position);E.stream(E.camera.position,B.C.t);await new Promise(r=>setTimeout(r,25));still=!E.stat.want&&E.idle()?still+1:0}
 for(let k=-60;k<0;k++){film(k,false);await new Promise(r=>setTimeout(r,30))}};
await film1();return ['begin',c,no,way,+v0.toFixed(1),E.renderer.domElement.width,E.renderer.domElement.height].join(' ')`;
console.log((await run(begin)).slice(0, 300));
for (let i = 0; i < N; i++) {
  const draw = !want || want.includes(i);
  if (!draw && !want.some((w) => w > i && w - i <= 10)) continue;
  const t = await run(`return film(${i},${draw})??'-'`);
  if (!draw) continue;
  const m = /base64,([A-Za-z0-9+/=]+)/.exec(t);
  if (!m) {
    console.log(i, t.slice(0, 300));
    process.exit(1);
  }
  writeFileSync(`${dir}/${String(i).padStart(4, '0')}.jpg`, Buffer.from(m[1], 'base64'));
  if (want || i % 10 === 0) console.log(i, new Date().toISOString().slice(11, 19));
}
