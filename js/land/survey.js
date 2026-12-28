// Most squares of grass beside a path, on a ploughed field or by the sea are bare: the shader finds that out for every blade and folds it away, but
// the card has worked all of them out. So it is asked once for each square whether a single tuft stands there: one dot for a square, lit by any
// tuft that finds ground to grow on (SURVEY in js/shade/land-plants.js). The answer is read when it is ready, nobody waits for it, and until
// then the square is drawn like any other. When the ground, its cover or a road has changed it is asked again; the old answer holds until then.
import * as THREE from 'three';
const WIDE = 256, // squares of a ring in one go
  RINGS = 4,
  LONG = 10000, // ms after which everything is asked again
  SOON = 300, // and after which what may have changed is
  MANY = 8000; // answers kept for a ring
const clear = new THREE.Color();
export class Survey {
  constructor(renderer) {
    this.r = renderer;
    this.scene = new THREE.Scene();
    this.cam = new THREE.Camera();
    this.rings = [];
    this.px = new Uint8Array(WIDE * RINGS * 4);
    this.state = 0; // 0: its program is not begun, 1: being made, 2: ready, 3: an answer is on its way, 4: this card cannot
    this.stat = { rounds: 0, squares: 0, bare: 0 };
  }
  /** m: a material with SURVEY that shares its uniforms with the one that draws; many: things in a square; hills: aH, four numbers for each, if
   *  the shader wants them; size: how many numbers iP has */
  add(m, many, { hills = null, size = 3 } = {}) {
    const g = new THREE.InstancedBufferGeometry(),
      row = this.rings.length,
      a = new THREE.InstancedBufferAttribute(new Float32Array(WIDE * size), size).setUsage(THREE.DynamicDrawUsage),
      dot = Float32Array.from({ length: WIDE * 2 }, (_, i) => (i & 1 ? (row + 0.5) / RINGS : ((i >> 1) + 0.5) / WIDE) * 2 - 1);
    g.setAttribute('position', new THREE.BufferAttribute(new Uint8Array(many * 4), 4, true));
    if (hills) {
      g.setAttribute('aB', g.attributes.position);
      g.setAttribute('aH', new THREE.BufferAttribute(hills, 4, true));
    }
    g.setAttribute('iP', a);
    g.setAttribute('iQ', new THREE.InstancedBufferAttribute(dot, 2));
    g.instanceCount = 0;
    const o = new THREE.Points(g, m);
    o.frustumCulled = o.matrixAutoUpdate = false;
    this.scene.add(o);
    this.rings.push({ g, a, known: new Map(), ask: [] });
  }
  /** Is it known that nothing grows in square i, j of a ring? now: a number that changes with the ground; at: its iP */
  bare(ring, i, j, now, ...at) {
    const r = this.rings[ring],
      k = i * 1048576 + j,
      q = r.known.get(k);
    if (r.ask.length < WIDE && (!q || this.t - q.t > (q.now === now ? LONG : SOON))) r.ask.push([k, now, at]);
    return !!q?.bare;
  }
  begin(t) {
    this.t = t;
    for (const r of this.rings) r.ask.length = 0;
  }
  /** Once a frame, after all have been asked for */
  end() {
    const { r } = this;
    if (this.state > 2 || !this.rings.some((q) => q.ask.length)) return;
    if (!this.state) {
      this.to = new THREE.WebGLRenderTarget(WIDE, RINGS, {
        ...{ depthBuffer: false, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter },
      });
      this.state = 1;
      this.on(() => r.compile(this.scene, this.cam));
      return;
    }
    if (this.state === 1) {
      if (this.scene.children.some((o) => r.properties.get(o.material).currentProgram?.isReady() === false)) return;
      this.state = 2;
    }
    const asked = this.rings.map((q) => {
      q.ask.forEach(([, , at], i) => q.a.array.set(at, i * q.a.itemSize));
      q.g.instanceCount = q.ask.length;
      q.a.clearUpdateRanges();
      q.a.addUpdateRange(0, q.ask.length * q.a.itemSize);
      q.a.needsUpdate = true;
      return q.ask.slice();
    });
    this.scene.children.forEach((o) => (o.visible = o.geometry.instanceCount > 0));
    this.on(() => {
      r.clear();
      r.render(this.scene, this.cam);
    });
    this.state = 3;
    const { t } = this;
    r.readRenderTargetPixelsAsync(this.to, 0, 0, WIDE, RINGS, this.px).then(
      () => {
        this.state = 2;
        this.stat.rounds++;
        asked.forEach((l, row) => {
          const { known } = this.rings[row];
          if (known.size > MANY) known.clear();
          l.forEach(([k, now], i) => {
            const bare = !this.px[(row * WIDE + i) * 4];
            known.set(k, { bare, now, t });
            this.stat.squares++;
            this.stat.bare += +bare;
          });
        });
      },
      () => (this.state = 4), // then all are drawn, as before
    );
  }
  on(f) {
    const { r } = this,
      was = r.getRenderTarget(),
      alpha = r.getClearAlpha(),
      auto = r.autoClear;
    r.getClearColor(clear);
    r.autoClear = false;
    r.setRenderTarget(this.to);
    r.setClearColor(0, 0);
    f();
    r.setRenderTarget(was);
    r.setClearColor(clear, alpha);
    r.autoClear = auto;
  }
}
