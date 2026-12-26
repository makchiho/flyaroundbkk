// three places, twice each: what is held the second time must not be more than the first
const w = (n) => new Promise((r) => setTimeout(r, n)),
  quiet = async () => { const t = performance.now(); let i = 0; for (; performance.now() - t < 28000; i++) { B.E.stream(B.E.camera.position, B.C.t); await w(30); if (i > 8 && !B.E.stat.want && B.E.idle()) return true; } return false; },
  bytes = () => { const seen = new Set(); let n = 0; B.E.scene.traverse((o) => { if (!o.geometry || seen.has(o.geometry)) return; seen.add(o.geometry); for (const a of [...Object.values(o.geometry.attributes), o.geometry.index]) { const q = a?.array || a?.data?.array; if (q && !seen.has(q.buffer)) { seen.add(q.buffer); n += q.byteLength; } } }); return Math.round(n / 1e6); },
  say = (n, ok) => console.warn('MEM ' + JSON.stringify({ n, ok, heap: Math.round((performance.memory?.usedJSHeapSize || 0) / 1e6), kept: bytes(), ...B.E.renderer.info.memory, cells: B.E.cells.size, objects: B.E.scene.children.length }));
for (let k = 0; k < 2; k++)
  for (const [n, lon, lat] of [['chiang-mai', 98.9867, 18.7883], ['phuket', 98.2965, 7.8965], ['bangkok', 100.5398, 13.744]]) {
    const [x, z] = B.ll(lon, lat);
    B.C.set({ x, z, y: 10, d: 300, yaw: 0.4, pit: 0.35 });
    for (let i = 0; i < 80; i++) B.C.update(0.1);
    const ok = await quiet();
    tickStill(0.02);
    say(n, ok);
  }
