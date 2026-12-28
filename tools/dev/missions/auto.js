// the way the page draws on the road: a player follows that, not the light behind the houses
let guide = null,
  toScene = (E, N) => [E, -N];
import(new URL('js/land/frame.js', document.baseURI).href).then((m) => (toScene = m.toScene));
import(new URL('js/play/hud/way.js', document.baseURI).href).then((m) => (guide = m.way));
// plays a mission in the page for S/tools/play.js: globalThis.auto(id) starts it, T.step is wrapped so that the hands go where the marks are
export function auto(id, o = {}) {
  const { story } = B.mods.missions,
    H = T.hand,
    step = (T.plain ??= T.step),
    log = [];
  let was = -1,
    still = 0,
    last = null,
    stuck = 0,
    queue = 0;
  if (id) story.start(id, { again: true });
  const turn = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
  globalThis.AUTO = { log, shots: [] };
  T.step = (dt) => {
    const r = story.run;
    H.move = [0, 0];
    H.use = H.run = H.brake = false;
    H.steer = H.gas = H.back = undefined;
    if (r && !r.over) {
      const s = r.step_,
        W = r.W,
        me = W.me;
      if (r.i !== was) {
        log.push(
          `${T.t.toFixed(1)} #${r.i} ${s.do} ${s.to ?? s.at ?? s.kind ?? ''} mode=${play.mode} at ${me.E.toFixed(0)},${me.N.toFixed(0)} ride=${me.ride?.name ?? '-'}`,
        );
        was = r.i;
        still = 0;
      }
      still += dt;
      // a machine that flew itself takes over again when no hand moves
      if (play.mode === 'fly' && r.i > 1 && B.mods.bird.state.auto) B.mods.bird.steer();
      const down = /^(Go on foot|Stop and get)/.test(r.ui.goal?.[1] ?? '');
      if (down && play.mode === 'drive' && me.v < 9) {
        H.steer = H.gas = 0;
        H.back = me.v > 0.6 ? 0.8 : 0;
        H.use = me.v < 1 && still % 1 < 0.2;
      } else if (down && me.ride && me.v < 1) H.use = still % 1 < 0.2;
      else if (r.ui.ask) {
        if (still > 1.5) r.choose(r.ui.ask.of[(o.pick ?? 0) % r.ui.ask.of.length].i);
      } else if (s.do === 'cook' && r.ui.beat) {
        const n = r.ui.beat.notes.find((q) => q.hit === null && q.at - r.ui.beat.t < dt);
        if (n) {
          if (n.key === 'use') H.use = true;
          else H.move = n.key === 'left' ? [-1, 0] : n.key === 'right' ? [1, 0] : [0, 1];
        }
      } else if (s.do === 'wait' && play.mode === 'fly' && still > 3) B.mods.bird.steer();
      else if (!r.ui.wide && !r.down) {
        const m = r.ui.marks[0],
          K =
            s.do === 'tune'
              ? { ...r.W.at(s.at), r: 8 }
              : (r.ui.marks.find((q) => q.kind === 'gate' || q.kind === 'ride') ??
                (m?.kind === 'photo' && !m.r ? m : along(r, me)) ??
                m);
        if (K) {
          const dE = K.E - me.E,
            dN = K.N - me.N,
            d = Math.hypot(dE, dN),
            yaw = Math.atan2(dE, dN);
          if (play.mode === 'fly') {
            const S = B.mods.bird.state;
            if (S.mode === 'air' && !S.auto) {
              S.yaw = -yaw;
              const g = solid.bare(S.p.x, S.p.z),
                h = Math.max(K.h || 45, 30) + g;
              S.p.y += Math.max(-9 * dt, Math.min(9 * dt, h - S.p.y));
              S.gam = 0;
            }
          } else if (play.mode === 'wing') {
            const off = turn(yaw - me.yaw),
              want = me.up < 25 && d > 120 ? 1 : ((K.h ?? 30) - me.up) / 15;
            H.move = [Math.max(-1, Math.min(1, off * 1.4)), Math.max(-1, Math.min(1, want))];
            H.run = me.up > 30 && Math.abs(off) < 0.2;
          } else if (play.mode === 'foot') {
            if ((queue -= dt) > 0 && K.kind === 'ride'); // on the way to its door: a step now would call that off
            else if (K.kind === 'ride' && d < 5.5 && ['in', 'fly'].includes(play.offer?.id)) ((H.use = true), (queue = 5));
            else if (d > (s.shy ? s.shy + 2 : K.kind === 'who' ? 1.5 : 1)) {
              camera.view.yaw = yaw;
              H.move = [0, 1];
              H.run = d > 6 && r.step_.do !== 'sneak' && !r.step_.hush;
            }
            if (s.do === 'photo') H.use = true;
          } else if (play.mode === 'drive') {
            const off = turn(yaw - me.yaw),
              v = me.v,
              ahead = s.do !== 'race' && path(r, me);
            H.steer = Math.max(-1, Math.min(1, off * 1.6));
            // the speed a careful driver allows: bends seen 80 m ahead, whoever is on that road, the end of the way, what the story asks for
            let most = s.keep ? (0.35 * s.keep[0] + 0.65 * s.keep[1]) / 3.6 : s.lane ? 4.5 : s.hush ? s.hush * 0.9 : 15;
            if (s.do === 'race')
              most = Math.min(Math.abs(off) > 0.5 ? 4 : 11, 2 + (AUTO.room ?? 26) * 0.45, (o.slow ?? 40) / 3.6);
            else {
              const slow = (d, end) => Math.sqrt(end * end + 2 * 1.9 * Math.max(0, d));
              most = Math.min(most, Math.abs(off) > 0.7 ? 4 : Math.abs(off) > 0.35 ? 7 : 99);
              if (s.stop && !ahead) most = Math.min(most, slow(d - 5 - v, 0));
              for (const p of ahead || []) most = Math.min(most, slow(p.s - 4 - v * 0.5, p.v));
              let room = ahead ? free(me, ahead) : { d: clear(me), v: 0 };
              // whoever stands at the edge is driven round, slowly, if there is room beside them; back into the lane only when they are behind
              const waits = /^traffic/.test(room.what ?? '');
              if (
                ahead &&
                room.d < 26 &&
                Math.abs(room.v) < 0.5 &&
                Math.abs(room.by) < 2.8 &&
                (!waits || (AUTO.queue = (AUTO.queue ?? 0) + dt) > 9)
              ) {
                const wide = free(me, ahead, room.by);
                if (wide.d > room.d + 6) AUTO.aside = { by: room.by, E: me.E, N: me.N, far: room.d + 11 };
              } else if (!waits) AUTO.queue = 0;
              const A = AUTO.aside;
              if (A && Math.hypot(A.E - me.E, A.N - me.N) > A.far) AUTO.aside = null;
              else if (A && ahead) {
                const p = ahead[Math.min(ahead.length - 1, 2)],
                  [E, N] = [p.E + Math.cos(p.yaw) * A.by, p.N - Math.sin(p.yaw) * A.by];
                H.steer = Math.max(-1, Math.min(1, turn(Math.atan2(E - me.E, N - me.N) - me.yaw) * 1.8));
                most = Math.min(most, 3.2);
                room = free(me, ahead, A.by);
              }
              most = Math.min(most, slow(room.d - 3 - v * 0.7, Math.max(0, room.v)));
              if (room.d < 2.5) most = 0;
              if (s.do === 'hold' && s.still && d < (s.r ?? 5) * 0.8) most = stuck = still = 0; // there one stops, on the road
              const end = Math.hypot((m?.E ?? K.E) - me.E, (m?.N ?? K.N) - me.N);
              most = Math.min(most, slow(end - 10, 2.6));
            }
            // the nose against something: a little back, with the wheel the other way
            AUTO.nose = most > 0.5 && v < 0.4 && clear(me) < 1.2 ? (AUTO.nose ?? 0) + dt : 0;
            if (AUTO.nose > 1.5) AUTO.back = 2.2;
            if (globalThis.AUTO)
              AUTO.why = { most: +most.toFixed(1), off: +off.toFixed(2), path: ahead ? ahead.length : 0, ...AUTO.met };
            // by degrees, with the pedals: the hand brake throws the tail round
            H.gas = Math.max(0, Math.min(0.8, (most - v) * 0.45));
            H.back = v > most + 0.4 && v > 0.8 ? Math.min(0.75, 0.12 + (v - most) * 0.16) : 0;
            if (most < 0.5 && v < 1) H.gas = 0;
            if (Math.abs(me.v) < 0.8 && most > 1) H.gas = Math.max(H.gas, 0.5);
            if ((AUTO.back -= dt) > 0) ((H.gas = 0), (H.back = 0.5), (H.steer = -H.steer));
          }
          // walls: the robot is not clever; after a while it is lifted on
          const q = [me.E, me.N];
          if (last && Math.hypot(q[0] - last[0], q[1] - last[1]) < 0.3 * dt && (d > 3 || (m?.y > me.y + 3 && d < 3)))
            stuck += r.t > 1 ? dt : 0;
          else stuck = Math.max(0, stuck - dt);
          if (play.mode === 'drive' && clear(me) < 5)
            stuck = (queue += dt) < 20 ? Math.min(stuck, 3) : stuck; // in a queue one waits
          else queue = 0;
          last = q;
          if (s.shy && d < s.shy + 6) stuck = still = 0; // it waits because whoever it goes with waits
          if (
            stuck > 4 ||
            still >
              (play.mode === 'fly' || play.mode === 'wing'
                ? 240
                : s.lane
                  ? 150
                  : (o.most ?? (r.ui.route && play.mode === 'drive' ? 420 : 45)))
          ) {
            const on = stuck > 4 && play.mode === 'drive' && street(r, me, 32);
            stuck = 0;
            still = on ? still : 5;
            const p = on
              ? on
              : play.mode === 'fly' || play.mode === 'wing' || s.do === 'find'
                ? { E: K.E - (play.mode === 'drive' ? K.r * 0.8 : 0), N: K.N } // alongside, not into it
                : r.W.at(s.to ?? s.from ?? s.at ?? { E: K.E, N: K.N });
            if (AUTO.why) log.push('  ' + JSON.stringify(AUTO.why));
            log.push(
              `  lifted from ${me.E | 0},${me.N | 0} up ${me.up | 0} v ${me.v.toFixed(1)} to ${p.E | 0},${p.N | 0} mark ${K.kind} ${K.r | 0} h ${K.h | 0} mode ${play.mode} ${B.mods.bird.state.mode}`,
            );
            // on wheels one is put into the nearest street, on foot exactly there
            r.W.move(
              { E: p.E, N: p.N, y: p.floor ? p.y : undefined, up: K.h || 40, yaw: p.yaw && on ? p.yaw : yaw },
              {
                ride:
                  s.do === 'find' && [s.by].flat().includes('foot')
                    ? null
                    : (me.ride?.name ?? (play.mode === 'drive' ? ([s.by].flat()[0] ?? null) : null)),
              },
            );
          }
        } else if (s.do === 'off') H.use = true;
      }
    } else if (r?.over === 'done' && !AUTO.over) {
      AUTO.over = JSON.stringify(r.ui.card);
      log.push('CARD ' + AUTO.over);
    }
    step(dt);
  };
}
// metres of free road in front of the bonnet, up to 30
function clear(me) {
  const [x, z] = toScene(me.E, me.N),
    [ux, uz] = [Math.sin(me.yaw), -Math.cos(me.yaw)];
  let room = 30;
  for (const b of play.vehicles?.solids?.(x, z, 34, []) ?? []) {
    const [dx, dz] = [b.x - x, b.z - z],
      ahead = dx * ux + dz * uz,
      side = Math.abs(dx * uz - dz * ux);
    if (ahead > 1.5 && side < 1.1 + (b.hw ?? 0.9)) room = Math.min(room, ahead - 2.6 - (b.hl ?? 2));
  }
  return room;
}
// on a narrow way the hands follow the way itself, five metres ahead, not the light further on
function along(r, me) {
  const race = r.step_.do === 'race' && r.m?.road?.p,
    w = (play.mode === 'foot' && r.m?.way) || (play.mode === 'drive' && (race || (r.step_.lane && r.m?.lane)));
  if (!w) return play.mode === 'drive' && r.ui.route ? street(r, me) : null;
  let best = 1e9,
    at = null;
  for (let i = 1; i < w.length; i++)
    for (let t = 0; t < 1; t += 0.1) {
      const E = w[i - 1][0] + (w[i][0] - w[i - 1][0]) * t,
        N = w[i - 1][1] + (w[i][1] - w[i - 1][1]) * t,
        d = Math.hypot(E - me.E, N - me.N);
      if (d < best) ((best = d), (at = i + t - 1));
    }
  if (race) {
    // in a street some metres to the left of its middle, as everybody drives
    const s = r.m.road.along(me.E, me.N, r.m.mine).s,
      q = r.m.road.pose(s + 6 + me.v * 0.9),
      two = ['scooter', 'motorbike'].includes(me.ride?.name),
      l = two ? gap(r, me, s) : 2.2;
    return { E: q[0] - Math.cos(q[2]) * l, N: q[1] + Math.sin(q[2]) * l, h: 0, r: 1, kind: 'go' };
  }
  const j = Math.min(w.length - 1.001, at + 0.85),
    i = Math.floor(j),
    t = j - i;
  return { E: w[i][0] + (w[i + 1][0] - w[i][0]) * t, N: w[i][1] + (w[i + 1][1] - w[i][1]) * t, h: 0, r: 1, kind: 'go' };
}
// on two wheels one rides past those who stand: how far to the left of the middle there is the most room, and not far from where one is
let side = 2.2;
function gap(r, me, s) {
  const [x, z] = toScene(me.E, me.N),
    all = (play.vehicles?.solids?.(x, z, 40, []) ?? []).filter((b) => Math.hypot(b.x - x, b.z - z) > 1.2);
  let best = -1e9;
  const was = side;
  for (let l = -3.2; l <= 2.9; l += 0.6) {
    let room = 26;
    for (let d = 3; d < 26 && room === 26; d += 1.5) {
      const q = r.m.road.pose(s + d),
        [X, Z] = toScene(q[0] - Math.cos(q[2]) * l, q[1] + Math.sin(q[2]) * l);
      for (const b of all) {
        const [dx, dz] = [X - b.x, Z - b.z],
          [ux, uz] = [Math.sin(b.yaw), -Math.cos(b.yaw)];
        if (Math.abs(dx * ux + dz * uz) < b.hl + 0.7 && Math.abs(dx * uz - dz * ux) < b.hw + 0.62) room = Math.min(room, d);
      }
    }
    const worth = room - Math.abs(l - was) * 1.5 - Math.abs(l - 2.2) * 0.4;
    if (worth > best) ((best = worth), (side = l), (AUTO.room = room));
  }
  return side;
}
// the next 84 m of the way: [{ E, N, s, v }], v: how fast one takes the bend there, 2.3 m/s² to the side
function path(r, me) {
  const P = [];
  for (let s = 0; s <= 84; s += 4) {
    const p = street(r, me, s || 0.1);
    if (!p) break;
    P.push({ ...p, s });
  }
  if (P.length < 4) return null;
  P.forEach((p, i) => {
    const [a, b] = [P[Math.max(0, i - 2)], P[Math.min(P.length - 1, i + 2)]],
      bent = Math.abs(Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)));
    p.v = Math.max(3.6, Math.sqrt((2.3 * (b.s - a.s || 1)) / Math.max(bent, 0.01)));
  });
  return P;
}
// how far the way is free, and how fast whoever stands or drives there goes away from us
// aside: the same this many metres further to the right. by: how far to the right one would have to go round what is met first
function free(me, P, aside = 0) {
  const [x, z] = toScene(me.E, me.N),
    best = { d: 99, v: 0, what: '-' },
    way = P.map((p) => [...toScene(p.E + Math.cos(p.yaw) * aside, p.N - Math.sin(p.yaw) * aside), p.s, p.yaw]);
  for (const b of play.vehicles?.solids?.(x, z, 70, []) ?? []) {
    const own = Math.abs((b.x - x) * Math.sin(me.yaw) - (b.z - z) * Math.cos(me.yaw)) < 1.4 && Math.hypot(b.x - x, b.z - z) < 1.6;
    if (own) continue;
    for (const [X, Z, s, yaw] of way) {
      if (s < 2) continue;
      const [ux, uz] = [Math.sin(yaw), -Math.cos(yaw)],
        [dx, dz] = [b.x - X, b.z - Z],
        long = dx * ux + dz * uz,
        // its own heading: the box is long along it
        cos = Math.cos(b.yaw) * ux - Math.sin(b.yaw) * uz,
        half = Math.abs(cos) * b.hl + Math.sqrt(Math.max(0, 1 - cos * cos)) * b.hw,
        wide = Math.abs(cos) * b.hw + Math.sqrt(Math.max(0, 1 - cos * cos)) * b.hl;
      if (Math.abs(long) > 2.1 || Math.abs(dx * uz - dz * ux) > 1.15 + wide) continue;
      const right = dz * ux - dx * uz; // where it is, seen from the middle of our way
      const d = s + long - half - 2.6;
      if (d > -2 && d < best.d)
        ((best.d = d),
          (best.v = b.v * cos),
          (best.what = `${b.ride?.from} ${b.id}`),
          (best.by = right > 0 ? right - wide - 1.55 : right + wide + 1.55));
    }
  }
  if (globalThis.AUTO && !aside)
    AUTO.met = { d: +best.d.toFixed(1), v: +best.v.toFixed(1), what: best.what, by: +(best.by ?? 0).toFixed(1) };
  return best;
}
function street(r, me, far = 0) {
  const L = guide?.route?.line,
    G = r.ui.route;
  if (!L || !G || Math.hypot(guide.goal.E - G.E, guide.goal.N - G.N) > 60 || Math.hypot(G.E - me.E, G.N - me.N) < 25) return null;
  let best = 1e9,
    j = 0,
    f = 0;
  for (let i = 0; i + 3 < L.length; i += 2) {
    const e = L[i + 2] - L[i],
      n = L[i + 3] - L[i + 1],
      t = Math.max(0, Math.min(1, ((me.E - L[i]) * e + (me.N - L[i + 1]) * n) / (e * e + n * n || 1))),
      d = Math.hypot(L[i] + e * t - me.E, L[i + 1] + n * t - me.N);
    if (d < best) ((best = d), (j = i), (f = t));
  }
  if (best > 40) return null;
  let on = far || 4.5 + me.v * 0.75;
  for (; j + 3 < L.length; j += 2, f = 0) {
    const e = L[j + 2] - L[j],
      n = L[j + 3] - L[j + 1],
      l = Math.hypot(e, n) || 1;
    if (l * (1 - f) >= on || j + 5 >= L.length) {
      const t = Math.min(1, f + on / l),
        off = G.line ? 0 : me.by === 'bicycle' ? 0.7 : 0.9;
      return {
        E: L[j] + e * t - (n / l) * off,
        N: L[j + 1] + n * t + (e / l) * off,
        h: 0,
        r: 1,
        kind: 'go',
        yaw: Math.atan2(e, n),
      };
    }
    on -= l * (1 - f);
  }
  return null;
}
globalThis.auto = auto;
