// node tools/test/folktalk.mjs [-v]: the whole of js/th/folk/ with an empty world round it: talking, a lift, rain, people on a pick-up.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
const js = (s) => ({ url: 'data:text/javascript,' + encodeURIComponent(s), shortCircuit: true });
const EMPTY = {
  three: 'export class DataTexture{};export class Vector3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}};export class Vector4 extends Vector3{};export const RGBAFormat=0,FloatType=0;',
  '/engine.js': 'export const E={};export const Q={near:3000};export const G={uRain:{value:0},uNight:{value:0},uSun:{value:{x:0,y:.5,z:0}}};export let hour=12;export const camera={position:{x:0,y:1.6,z:3}};export const at=(h)=>(hour=h);',
  '/mod/people.js': 'export const mind={};export const rows=new Map();export const painted={by:null,persons:null};export const led=[];export const nearby=()=>{},roundOf=()=>[0,0,0],rowsOf=(k)=>rows.get(k),wake=()=>{},stepsOf=()=>0,spares=()=>false,lead=(...a)=>led.push(a);',
  '/traffic/net.js': 'export const junctions=[];',
  '/traffic.js': 'export const lag=0;export const sim={cars:new Set()};',
  '/play/index.js': 'export const told=[];export const play={mode:"foot",me:{x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0},input:{},ride:null,on(){},use(n,f){play.uses=f},tell:(...a)=>told.push(a)};',
  '/play/solid.js': 'export const ground=(x,z,y,o={})=>(o.y=0,o),push=(x,z,r,y,h,o)=>((o[0]=o[1]=o[2]=0),o),ray=(ax,ay,az,bx,by,bz)=>(ax<6&&bx>6?(6-ax)/(bx-ax):1),wet=()=>null,ready=()=>true,street=()=>null,near=()=>{},isHoly=()=>false,bare=()=>0;',
  '/land/index.js': 'export const KIND={paddy:1,crop:2,sand:3,town:4,grass:5};export const land={on:true,at:()=>0,kind:()=>9,water:()=>null};',
  '/things.js': 'export class Things{constructor(){this.n=0}begin(){this.n=0}hold(){this.n++}put(){this.n++}end(){}}',
  '/drawn.js': 'export class Drawn{takes(){return false}has(){return false}begin(){}end(){}person(){}}',
  '/close.js': 'export class Close{constructor(){this.stats={waiting:0}}show(l){for(const p of l)p.shown=1}forget(){}}',
  '/hud/desk.js': 'export const desk={near:async(E,N)=>[{name:"Ban Mai Market",th:"ตลาดบ้านใหม่",E:E+300,N,kind:"k",size:200}],route:async(a,b)=>({length:Math.hypot(b[0]-a[0],b[1]-a[1])*1.2,line:[a[0],a[1],a[0]+90,a[1],a[0]+90,b[1],b[0],b[1]]})};',
}; // prettier-ignore
registerHooks({
  resolve(name, c, next) {
    if (EMPTY[name]) return js(EMPTY[name]);
    const k = Object.keys(EMPTY).find(
      (k) => k[0] === '/' && name.endsWith(k) && (k !== '/play/index.js' || !name.includes('land')),
    );
    return k ? js(EMPTY[k]) : next(name, c);
  },
});
globalThis.fetch = async () => ({ ok: false });
const { folk, start } = await import('../../js/th/folk/index.js'),
  E = await import('../../js/engine.js'),
  people = await import('../../js/mod/people.js'),
  { play, told } = await import('../../js/play/index.js'),
  { sim } = await import('../../js/traffic.js');
const loud = process.argv.includes('-v');
let n = 0;
const test = async (name, f) => (await f(), n++, loud && console.log('ok', name));
const run = (secs) => {
  for (let t = 0; t < secs; t += 1 / 30) people.mind.update(1 / 30);
};
const real = console.error;
console.error = (...a) => (real(...a), assert.fail(a.join(' ')));
start();
await new Promise((f) => setTimeout(f, 50));
run(1);

await test('go up to somebody, ask the way along the streets, buy something, say goodbye', async () => {
  const p = folk.put({ id: 'aunt', E: 0, N: 1.5, yaw: Math.PI, role: 'market', goods: [{ th: 'มะม่วง', en: 'mango', baht: 30 }] });
  run(1);
  assert.ok(p.person, 'nobody came');
  assert.equal(play.uses()?.who, 'aunt');
  play.uses().go();
  assert.equal(folk.with.who, 'aunt');
  for (const k of ['sell', 'buy', 'way', 'show', 'rumour', 'chat']) {
    await new Promise((f) => setTimeout(f, 5));
    if (!folk.with.ask.some((a) => a.key === k)) continue;
    folk.answer(k);
    run(3);
    assert.ok(folk.with.ask.at(-1).key === 'bye' && folk.with.ask.length <= 4);
  }
  const said = told.filter((t) => t[0] === 'say').map((t) => t[1]);
  if (loud) for (const l of said) console.log(l.you ? '  >' : '  ', l.th, '|', l.en);
  assert.ok(said.length >= 8 && said.every((l) => l.th && l.en && !/[{}]|undefined/.test(l.th + l.en)));
  assert.ok(told.some((t) => t[1] === 'buy' && t[2].baht === 30));
  folk.answer('bye');
  run(2);
  assert.equal(folk.with, null);
  p.remove();
});
await test('somebody asks for a lift, gets in, rides along and is let out', () => {
  let who = null;
  for (let i = 0; i < 60 && !who; i++) {
    const p = folk.put({ id: 'walker ' + i, E: 0, N: 1.5, yaw: Math.PI, role: 'walker' });
    run(0.1);
    folk.talk('walker ' + i);
    if (folk.with?.lift) who = 'walker ' + i;
    else (folk.bye(true), p.remove());
  }
  assert.ok(who, 'nobody wants to go anywhere');
  assert.deepEqual(folk.with.ask.map((a) => a.key), ['lift', 'nolift']); // prettier-ignore
  folk.answer('lift');
  const l = told.filter((t) => t[1] === 'lift').at(-1)[2];
  assert.ok(l.who === who && l.to.en && l.baht > 0 && Number.isFinite(l.to.E));
  run(1);
  const M = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 50, 0, -20, 1];
  play.ride = { matrix: { elements: M }, seats: [{ hip: [0, 0.8, 0] }, { hip: [-0.8, 0.8, 0.3] }] };
  play.mode = 'drive';
  Object.assign(play.me, { x: 50, z: -20 });
  folk.board(who, play.ride, 1);
  run(0.5);
  const p = folk.minds.get(who);
  assert.ok(Math.abs(p.x - 49.2) < 1e-6 && Math.abs(p.z + 19.7) < 1e-6 && Math.abs(p.yaw - Math.PI / 2) < 1e-6, `${p.x} ${p.z} ${p.yaw}`); // prettier-ignore
  M[12] = 300;
  play.me.x = 300;
  run(0.2);
  assert.ok(Math.abs(p.x - 299.2) < 1e-6, 'left behind');
  play.ride = null;
  play.mode = 'foot';
  folk.alight(who, 300, 0, -20);
  run(1);
  assert.ok(Math.hypot(p.x - 300, p.z + 20) < 3 && !p.mute);
  play.me.x = 0;
  play.me.z = 0;
  run(0.5);
  assert.ok(!folk.minds.get(who), 'stands there for ever');
});
await test('people on the back of a pick-up go with it, and some wave', () => {
  let waved = 0;
  for (let i = 0; i < 12; i++) {
    const v = {
      k: 'pickup',
      vr: i % 2 ? 2 : 0,
      sd: (i * 0.618) % 1,
      x: -40,
      y: 6,
      rx: -43,
      ry: 6,
      h: 0,
      rh: 0,
      wb: 3,
      an: 0,
      v: 12,
    };
    sim.cars.add(v);
    for (let t = 0; t < 7; t += 1 / 30) {
      ((v.x += 0.4), (v.rx += 0.4));
      people.mind.update(1 / 30);
      for (const p of folk.minds)
        if (p.ridden) {
          assert.ok(Math.abs(p.x - (v.x + v.rx) / 2) < 3 && Math.abs(p.z + 6) < 1, `${p.x} ${p.z}`);
          if (p.act === 'wave') waved++;
        }
    }
    sim.cars.delete(v);
    run(1);
    assert.equal([...folk.minds].filter((p) => p.ridden).length, 0);
  }
  assert.ok(waved > 20);
});
await test('caught by the rain they run to the wall, and come back when it is over', () => {
  const a = new Float32Array(24 * 30);
  a.key = 'pavement';
  people.rows.set('pavement', a);
  const { Person } = folk.kinds;
  for (let i = 0; i < 30; i++) {
    a.set([0, 0, i * 0.7 - 10, 0, 0, 0, 90, 1.2, i / 30, 0, 0, 0], i * 24);
    const p = new Person(
      'pavement#' + i,
      a,
      i * 24,
      { sex: 'f', age: 'grown', role: 'walker', name: ['ก', 'A'], size: 1 },
      [0, 0, 0],
    );
    folk.minds.all.set(p.id, p);
  }
  folk.minds.world.round = (row, i) => [0, 0, i / 24 * 0.7 - 10]; // prettier-ignore
  E.G.uRain.value = 0.5;
  run(8);
  const dry = [...folk.minds.all.values()].filter((p) => p.dry);
  assert.ok(dry.length > 8 && dry.length < 28, dry.length + ' of 30 are dry');
  for (const p of dry) assert.ok(Math.abs(p.x - 5.58) < 0.6, 'dry at ' + p.x);
  E.G.uRain.value = 0;
  run(32);
  const left = [...folk.minds.all.values()].filter((p) => p.dry || Math.abs(p.x) > 0.95);
  assert.equal(
    left.length,
    0,
    'still there: ' + left.map((p) => [p.x, p.z, p.wait, p.act, p.hold, !!p.roof].join(' ')).join(', '),
  );
});
console.log(n, 'groups of checks passed');
