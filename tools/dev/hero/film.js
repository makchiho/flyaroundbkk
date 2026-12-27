// A film of the player from behind, for the page js/play/hero/test.html: load it there, then every `await film.next()` is a sixth of a second
// further. film.start('ground'): stand, walk, jog, stop, turn on the spot, stand; film.start('stairs'): walk up a stair; see film.sh
(() => {
  const E = window.E,
    THREE = window.THREE,
    hero = window.hero,
    STEP = [0.16, 0.3], // a stair: how high, how deep
    stair = (z) => STEP[0] * Math.min(14, Math.max(0, Math.floor((z - 2) / STEP[1]) + 1));
  // seconds -> [speed, which way to face]
  const ways = {
    ground: (t) => (t < 1 ? [0, 0] : t < 3.5 ? [1.4, 0] : t < 5.7 ? [3.4, 0] : t < 7.2 ? [0, 0] : [0, Math.PI * 0.9]),
    stairs: (t) => [t < 5 ? 1.2 : 0, 0],
  };
  let S = null,
    steps = null;
  const sleep = () => new Promise((r) => setTimeout(r, 0));
  window.film = {
    async start(kind = 'ground', wear = 'day', hour = 9) {
      const base = hero.OUTFITS.find((q) => q.id === wear) ?? hero.OUTFITS[0];
      await hero.look({ ...base.look });
      E.setHour(hour);
      S = { kind, t: 0, z: 0, v: 0, turn: 0, cam: 0, up: 0, camUp: 0 };
      steps?.removeFromParent();
      if (kind === 'stairs') {
        steps = new THREE.Group();
        const mat = E.scene.children.find((o) => o.geometry?.type === 'PlaneGeometry').material;
        for (let i = 0; i < 15; i++) {
          const deep = i === 14 ? 4 : STEP[1];
          const g = new THREE.BoxGeometry(2.4, STEP[0], deep).translate(0, STEP[0] * (i + 0.5) - 0.0, 2 + i * STEP[1] + deep / 2);
          if (i < 14) steps.add(new THREE.Mesh(g, mat));
        }
        E.scene.add(steps);
      }
      for (let i = 0; i < 40; i++) this.tick(1 / 60, true);
      S.t = 0;
    },
    tick(dt, still) {
      const [want, face] = still ? [0, 0] : ways[S.kind](S.t);
      S.t += dt;
      const most = (want > S.v ? 5 : 8) * dt; // as js/play/walk.js speeds up and brakes
      S.v += Math.max(-most, Math.min(most, want - S.v));
      S.turn += Math.max(-5 * dt, Math.min(5 * dt, face - S.turn));
      S.z += S.v * dt;
      const floor = S.kind === 'stairs' ? stair(S.z) : 0;
      S.up += (floor - S.up) * (1 - Math.exp(-12 * dt));
      const yaw = Math.PI + S.turn;
      hero.place(0, S.up, S.z, yaw);
      const ground = S.kind === 'stairs' ? (x, z) => ({ y: stair(z), nx: 0, ny: 1, nz: 0 }) : undefined;
      hero.pose({ vx: 0, vz: S.v, ground }, dt);
      S.cam += (S.z - S.cam) * (1 - Math.exp(-9 * dt));
      S.camUp += (S.up - S.camUp) * (1 - Math.exp(-6 * dt));
    },
    async next(n = 4) {
      for (let i = 0; i < 10; i++) this.tick(1 / 60);
      const c = E.camera,
        at = new THREE.Vector3(0, S.camUp + 0.92, S.cam);
      c.fov = 36;
      c.closest = 0.05;
      c.position.set(-0.55, S.camUp + 1.5, S.cam - 3);
      c.lookAt(at);
      E.forget();
      for (let i = 0; i < n; i++) {
        E.frame(i ? 0.001 : 0.016, at, 3);
        await sleep();
      }
    },
  };
})();
