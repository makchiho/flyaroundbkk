// The vehicle you drive as you see it: make(id, look) builds it, pose(state) moves its parts and hangs it into the scene.
//   look   { colour: [r, g, b] linear, variant, tone, seed }     as the traffic knows a vehicle
//   state  { matrix: 16 numbers to scene metres (column-major), wheels: [{ up, steer, turn }], bars: angle of the steering wheel or handlebar,
//            tail: of the engine at the stern,
//            doors: [right, left] 0..1, kmh, revs 0..1, gear, wipe: 0..1 or -1, crank: radians, flags (1 brake, 2 left, 4 right, 8 lights,
//            32 reverse), dents: [{ at, to, deep }], dirt 0..1, view: 'inside' | ... }
import * as THREE from 'three';
import { scene, camera, G } from '../../engine.js';
import { CARS, trimOf } from '../../traffic/cars.js';
import { MODELS } from '../../traffic/models.js';
import { cardOnly, steady } from '../../traffic/fleet.js';
import { taxiSign, load } from '../../traffic/extras.js';
import { SPECS } from '../vehicles-specs.js';
import { SPORTS, OFFROAD, expedition, wing } from './shapes.js';
import { motorcar } from './cars.js';
import { openAir } from './bikes.js';
import { big, room } from './big.js';
import { BOATS } from './boats.js';
import { STYLES } from '../../traffic/big.js';
import { K } from '../../traffic/kinds.js';
import { Parts, PART } from './parts.js';
import { farmtruck, soundtruck, rowboat, stroke, PADDLE } from './story.js';
import { dials, helm, M as TRIM } from './cars.js';
import { skins } from './skin.js';
const VAN = { ...CARS.van, seats: [1.02, 0.1, 0.85, 1.74] }, // its true dashboard; the traffic's shader wants another number
  open = (r) => ({ trim: [[99, 99, r, r * 1.16], [2, -2, 0.2, 0.6]], shader: { bikes: true } }), // prettier-ignore
  auto = (C) => ({ trim: trimOf(C), shader: { cars: true } }),
  // the wheels of a model as parts of their own
  rolling = (b, spec) => {
    spec.wheels.forEach((w, i) =>
      b.assign(PART.w0 + i, (t, m) => {
        const p = b.mid(t);
        return (m === K.tyre || m === K.rim) && p[2] * w.z > 0 && Math.hypot(p[0] - w.x, p[1] - w.r) < w.r * 1.1;
      }),
    );
    return b;
  },
  STORY = {
    etan(spec) {
      const b = new Parts(20000),
        t = new Parts(3000),
        { at, tilt } = spec.bars;
      farmtruck(b, 2);
      helm(t, spec.bars, { dash: [0.03, 0.03, 0.032], tone: [0.03, 0.03, 0.03], seat: TRIM.leather });
      t.ink([0.03, 0.03, 0.032], TRIM.plastic).tube([[at[0] + 0.14, at[1] - 0.09, at[2]], [0.96, 0.62, at[2]]], 0.022, 8); // prettier-ignore
      return { body: rolling(b, spec), inside: t, dials: dials(t, 0.815, 1.235, at[2] - 0.36, tilt, 0.05, 0.07), cab: [[1.0, 0.9, -0.4, -0.5], [0.8, 0.8, 1.0, 2.15]], roof: [1.1, -0.58, 0.86, 2.18] }; // prettier-ignore
    },
    soundtruck(spec) {
      const b = new Parts(60000);
      soundtruck(b, 2);
      return { body: rolling(b, spec), styles: STYLES.truck, ...room('lorry', spec) };
    },
    rowboat() {
      const b = new Parts(12000);
      rowboat(b, 2);
      return { body: b, fork: { at: PADDLE.at, axis: [0, 0, 1] }, paddle: stroke };
    },
  },
  // what each is built from: () => model, and the measurements its paint needs
  PLANS = {
    taxi: [
      (s, v) => motorcar('taxi', CARS.taxi, s, { extra: taxiSign, variant: v, free: false }),
      () => auto(CARS.taxi),
      { variant: 1 },
    ],
    sedan: [(s) => motorcar('sedan', CARS.sedan, s), () => auto(CARS.sedan)],
    hatch: [(s) => motorcar('hatch', CARS.hatch, s), () => auto(CARS.hatch)],
    suv: [(s) => motorcar('suv', CARS.suv, s), () => auto(CARS.suv)],
    pickup: [(s, v) => motorcar('pickup', CARS.pickup, s, { extra: load, variant: v }), () => auto(CARS.pickup)],
    songthaew: [(s) => motorcar('pickup', CARS.pickup, s, { extra: load, variant: 2 }), () => auto(CARS.pickup), { variant: 2 }],
    van: [(s) => motorcar('van', VAN, s, { rows: [0, -0.85, -1.7] }), () => auto(CARS.van)],
    sports: [(s) => motorcar('sports', SPORTS, s, { extra: wing }), () => auto(SPORTS)],
    offroad: [(s) => motorcar('offroad', OFFROAD, s, { extra: expedition }), () => auto(OFFROAD)],
    bus: [(s, v) => big('bus', s, v), () => ({ trim: MODELS.bus.trim, shader: { bigs: true } }), { variant: 2 }],
    lorry: [(s, v) => big('lorry', s, v), () => ({ trim: MODELS.truck.trim, shader: { bigs: true } }), { variant: 1 }],
    ...Object.fromEntries(['tuktuk', 'frog', 'scooter', 'moped', 'motorbike', 'bicycle', 'samlor'].map((id) => [id, [(s) => openAir(id, s), () => open(SPECS[id].wheels[0].r)]])), // prettier-ignore
    ...Object.fromEntries(['longtail', 'kolae', 'speedboat', 'jetski'].map((id) => [id, [() => BOATS[id](), () => ({ ...open(0.3), shader: { bikes: true, boats: true } })]])), // prettier-ignore
    etan: [STORY.etan, () => open(0.35)],
    soundtruck: [STORY.soundtruck, () => ({ trim: MODELS.truck.trim, shader: { bigs: true } }), { variant: 1 }],
    rowboat: [STORY.rowboat, () => ({ ...open(0.3), shader: { bikes: true, boats: true } })],
  };
// invented colours for each, linear
const rgb = (c) => [((c >> 16) / 255) ** 2.2, (((c >> 8) & 255) / 255) ** 2.2, ((c & 255) / 255) ** 2.2];
export const PAINTS = {
  tuktuk: [0x1c4fa0, 0xb3261e, 0x137a4b, 0xe0a01c],
  frog: [0x1c7a4a, 0x1c4fa0, 0xe0a01c, 0xc8402a, 0x2f8f9a],
  scooter: [0xc8281e, 0x20262c, 0xe8e6df, 0x2f6fb0, 0x5fa08c],
  moped: [0x1a1c20, 0xa81c18, 0x1c3f8f, 0xd8d8d4],
  hatch: [0xd8d8d4, 0xb8281e, 0xe0b020, 0x2f8f8a, 0x25292e],
  suv: [0xdcdcd8, 0x23272c, 0x8f9396, 0x5a4632],
  motorbike: [0x7a1414, 0x20262c, 0x24483a, 0xb8b6ae],
  sedan: [0xd8d8d4, 0x9a9da0, 0x20242a, 0x6a1a1c, 0x27436b],
  taxi: [0xd4267e, 0xe8c21c, 0x1c8a4a, 0xe0661c, 0x2868c0],
  pickup: [0xdcdcd8, 0x8f9396, 0x23272c, 0x7c2320, 0x33506e, 0x8a5a30],
  songthaew: [0xb02020, 0x2a62a8, 0xd8b020],
  van: [0xe4e4e0, 0x9da1a4, 0x25292e],
  bus: [0xd8662c, 0x2f6fb8, 0xc83030],
  lorry: [0x2f6fa8, 0xc8a020, 0x2f8f5f, 0xb03028],
  sports: [0xc21a12, 0xe0a812, 0x15181c, 0x2456a0, 0xd6d8da],
  offroad: [0x4a5a3c, 0xb8a888, 0x25292c, 0x8a3a20],
  bicycle: [0x1c6a5a, 0xb02a24, 0x20262c, 0x2a5a9a],
  samlor: [0x1f6a3f, 0x8f1f1a, 0x24489a],
  longtail: [0x2a86b8, 0xc83a24, 0x2f9a58],
  kolae: [0x2b8f9a, 0xe8dcc0, 0x2f7f4e, 0xd8902a],
  speedboat: [0x1a4f8a, 0xb02420, 0x2a2e33],
  jetski: [0xd84018, 0x1f6fc0, 0x7ab020],
  etan: [0x1c5fb0, 0xc8381c, 0x2a8a3c, 0xd88a10],
  soundtruck: [0xc0186a, 0x2a50b8, 0xd8601c],
  rowboat: [0x2f7a68, 0xb03a28, 0x2f5f9a],
};
export const paintOf = (id, n) => rgb(PAINTS[id][Math.abs(Math.floor(n)) % PAINTS[id].length]);
const v = new THREE.Vector3(),
  m0 = new THREE.Matrix4(),
  m1 = new THREE.Matrix4(),
  inv = new THREE.Matrix4(),
  about = (out, at, axis, angle) => {
    // a turn about an axis through a point
    out.makeRotationAxis(v.set(...axis).normalize(), angle);
    return out.setPosition(at[0] - (out.elements[0] * at[0] + out.elements[4] * at[1] + out.elements[8] * at[2]), at[1] - (out.elements[1] * at[0] + out.elements[5] * at[1] + out.elements[9] * at[2]), at[2] - (out.elements[2] * at[0] + out.elements[6] * at[1] + out.elements[10] * at[2])); // prettier-ignore
  },
  UP = [0, 1, 0],
  ACROSS = [0, 0, 1],
  cl = (x) => Math.max(0, Math.min(1, x));
export function make(id, look = {}) {
  const spec = SPECS[id],
    [build, plan, base = {}] = PLANS[id],
    L = { variant: 0, tone: 0, seed: 0.37, ...base, ...look },
    model = build(spec, L.variant),
    T = plan();
  if (model.styles) T.styles = model.styles;
  const { u, body, inside, glass } = skins(T, model.cab),
    group = new THREE.Group(),
    mesh = (parts, material, order) => {
      if (!parts) return null;
      const m = new THREE.Mesh(cardOnly(parts.geo()), material);
      m.frustumCulled = false;
      m.matrixAutoUpdate = false;
      m.renderOrder = order;
      group.add(m);
      return m;
    },
    M = { body: mesh(model.body, body, 0), inside: mesh(model.inside, inside, 0), glass: mesh(model.glass, glass, 40) },
    P = u.uG.value,
    c = (L.colour ??= paintOf(id, L.seed * 97));
  u.uPaint.value.set(c[0], c[1], c[2], L.variant + 8 * L.tone);
  if (model.roof) u.uRoof.value.set(model.roof[0], model.roof[1], model.roof[2], model.roof[3]);
  if (spec.kind === 'car' && !model.solo) u.uFilm.value.set(0.82, id === 'taxi' ? 0.6 : 0.5, 0.42);
  else u.uFilm.value.set(0.84, 0.72, 0.6);
  group.matrixAutoUpdate = false;
  group.name = 'yours ' + id;
  scene.add(group);
  const seen = new THREE.Vector3(NaN);
  const tris = [model.body, model.glass, model.inside].reduce((s, p) => s + (p ? p.tris : 0), 0);
  model.body = model.glass = model.inside = null; // what they were built with is as big again
  const it = {
    id,
    spec,
    look: L,
    group,
    meshes: M,
    model,
    uniforms: u,
    tris,
    doors: !!model.hinge,
    hinge: model.hinge, // where the doors turn, for whoever gets in
    show: (on) => (group.visible = on),
    pose(s) {
      const W = s.wheels || [];
      // wheels: up and down on their springs, turned by the steering, rolling
      spec.wheels?.forEach((w, i) => {
        const k = W[i],
          g = P[PART.w0 + i];
        if (!k) return void g.identity();
        const hub = [w.x, w.r, w.z];
        if (model.fork?.wheel && w.steer) about(g, model.fork.at, model.fork.axis, -(s.bars || 0));
        else about(g, hub, UP, -(k.steer || 0));
        if (model.real) g.multiply(about(m0, hub, ACROSS, -(k.turn || 0)));
        g.premultiply(m1.makeTranslation(0, k.up || 0, 0));
      });
      if (model.paddle) {
        // in and out of the water, on the side one turns away from; at rest it lies across the knees
        const [a, up, tilt] = model.paddle(s.crank || 0),
          k = s.effort ?? 0;
        about(P[PART.fork], model.fork.at, ACROSS, a * k + 0.5 * (1 - k));
        P[PART.fork].multiply(about(m0, model.fork.at, [1, 0, 0], tilt * k - 0.7 * (1 - k)));
        P[PART.fork].premultiply(m1.makeTranslation(0, up * k - 0.34 * (1 - k), 0));
      } else if (model.fork) {
        about(P[PART.fork], model.fork.at, model.fork.axis, -(s.tail ?? s.bars ?? 0));
        if (model.fork.wheel && W[0]) P[PART.fork].premultiply(m1.makeTranslation(0, (W[0].up || 0) * 0.35, 0)); // the fork springs
      }
      if (spec.bars?.r) {
        const { at, tilt } = spec.bars;
        about(P[PART.rim], at, [-Math.cos(tilt), Math.sin(tilt), 0], -(s.bars || 0));
      }
      model.hinge?.forEach((h, i) => about(P[PART.doorR + i], h.at, UP, h.swing * 1.12 * (s.doors?.[i] || 0)));
      if (model.dials) {
        const top = it.scale;
        for (const [part, k] of [
          [PART.speed, (s.kmh || 0) / 180],
          [PART.revs, ((s.revs || 0) * top) / 8],
        ]) {
          // prettier-ignore
          const d = model.dials[part];
          about(P[part], d.at, d.axis, (cl(k) * 270 - 135) * -0.0174533);
        }
      }
      model.wipers?.forEach((w, i) => {
        const a = s.wipe >= 0 ? 1 - Math.cos(2 * Math.PI * s.wipe) : 0; // two radians there and back, as the rain on the glass has it
        about(P[PART.wipe0 + i], w.at, w.axis, a);
      });
      if (model.crank) {
        const a = s.crank || 0,
          { at, r } = model.crank;
        about(P[PART.crank], at, ACROSS, -a);
        for (const [part, d] of [[PART.pedalR, 1], [PART.pedalL, -1]]) P[part].makeTranslation(d * r * (Math.cos(a) - 1), -d * r * Math.sin(a), 0); // prettier-ignore
      }
      u.uState.value.set(-(W[0]?.turn || 0) % 6.2832, -(W[W.length - 1]?.turn || 0) % 6.2832, steady((s.flags || 0) + L.seed), 0);
      u.uDirt.value = s.dirt || 0;
      u.uRead.value.set(s.kmh || 0, s.gear > 0 ? s.gear : 0, 0, 0);
      u.uLit.value = (s.flags || 0) & 8 ? 1 : 0.35;
      u.uWipe.value.set(s.wipe ?? -1, s.wipeTime || 1.4, s.fast || 0, 0);
      u.uLights.value = Math.max(G.uNight.value, 0);
      s.dents?.forEach((d, i) => {
        if (i > 3) return;
        u.uDent.value[i].set(...d.at, d.deep);
        u.uDentTo.value[i].set(...d.to);
      });
      it.view = s.view;
      it.matrix.fromArray(s.matrix);
      const inHere = s.view === 'inside';
      u.uBack.value = inHere ? 1 : 0;
      if (model.solo) {
        M.body.visible = !inHere;
        M.inside.visible = M.glass.visible = inHere;
      }
      seen.x = NaN;
    },
    // everything is drawn from the eye of the very picture, which moves after pose()
    place() {
      const me = u.uMe.value,
        eye = camera.position;
      if (seen.equals(eye)) return;
      seen.copy(eye);
      me.copy(it.matrix);
      me.elements[12] -= eye.x;
      me.elements[13] -= eye.y;
      me.elements[14] -= eye.z;
      u.uAx.value.setFromMatrix4(it.matrix);
      inv.copy(me).invert();
      v.setFromMatrixPosition(inv); // the eye in the axes of the vehicle
      const ex = v.x,
        ey = v.y,
        ez = v.z;
      for (let i = 0; i < 16; i++) u.uE.value[i].set(ex, ey, ez).applyMatrix4(m0.copy(P[i]).invert());
    },
    /** the look of another one of the same kind; false when that one is built differently */
    dress(look) {
      if (look.variant !== L.variant && (model.solo || ['taxi', 'pickup'].includes(id))) return false;
      Object.assign(L, look);
      it.paint(L.colour);
      return true;
    },
    paint(colour) {
      u.uPaint.value.set(colour[0], colour[1], colour[2], L.variant + 8 * L.tone);
      L.colour = colour;
    },
    // where a point of the handlebar is now that it has been turned
    bar: (p, out) => v.set(p[0], p[1], p[2]).applyMatrix4(P[PART.fork]).toArray(out),
    done() {
      scene.remove(group);
      for (const k in M) if (M[k]) (M[k].geometry.dispose(), M[k].material.dispose());
    },
  };
  it.matrix = new THREE.Matrix4();
  for (const k in M) if (M[k]) M[k].onBeforeRender = it.place;
  it.scale = spec.engine?.max ? spec.engine.max / 1000 : 1;
  return it;
}
