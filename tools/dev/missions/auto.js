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
      if (r.ui.goal?.[1] === 'Go on foot' && me.ride && me.v < 1) H.use = still % 1 < 0.2;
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
          K = r.ui.marks.find((q) => q.kind === 'gate' || q.kind === 'ride') ?? along(r, me) ?? m;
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
            else if (K.kind === 'ride' && d < 3 && ['in', 'fly'].includes(play.offer?.id)) ((H.use = true), (queue = 5));
            else if (d > (K.kind === 'who' ? 1.5 : 1)) {
              camera.view.yaw = yaw;
              H.move = [0, 1];
              H.run = d > 6 && r.step_.do !== 'sneak';
            }
            if (s.do === 'photo') H.use = true;
          } else if (play.mode === 'drive') {
            const off = turn(yaw - me.yaw),
              far = !s.lane && s.do !== 'race' && street(r, me, 16 + me.v * 1.6),
              bend = far ? Math.abs(turn(Math.atan2(far.E - me.E, far.N - me.N) - me.yaw)) : 0;
            H.steer = Math.max(-1, Math.min(1, off * 1.6));
            const v = me.v,
              room = clear(me);
            H.gas =
              v <
              (s.lane ? 4.5 - Math.min(2.5, Math.abs(off) * 4) : Math.max(Math.abs(off), bend) > 0.5 ? 4 : bend > 0.25 ? 7 : 11)
                ? 0.8
                : 0;
            // as a person would: never closer to whoever drives ahead than one can stop
            if (s.do !== 'race' && room < 6 + v * 1.6) H.gas = 0;
            H.brake =
              (s.do !== 'race' && v > 0.6 && room < 3 + v * 1.25) ||
              (bend > 0.5 && v > 6) ||
              (s.do !== 'race' && Math.hypot((m?.E ?? K.E) - me.E, (m?.N ?? K.N) - me.N) < 14 && v > (s.lane ? 4.6 : 3));
          }
          // walls: the robot is not clever; after a while it is lifted on
          const q = [me.E, me.N];
          if (last && Math.hypot(q[0] - last[0], q[1] - last[1]) < 0.3 * dt && d > 3) stuck += dt;
          else stuck = Math.max(0, stuck - dt);
          if (play.mode === 'drive' && clear(me) < 5)
            stuck = (queue += dt) < 20 ? Math.min(stuck, 3) : stuck; // in a queue one waits
          else queue = 0;
          last = q;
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
                ? { E: K.E, N: K.N }
                : r.W.at(s.to ?? s.at ?? { E: K.E, N: K.N });
            log.push(
              `  lifted from ${me.E | 0},${me.N | 0} up ${me.up | 0} v ${me.v.toFixed(1)} to ${p.E | 0},${p.N | 0} mark ${K.kind} ${K.r | 0} h ${K.h | 0} mode ${play.mode} ${B.mods.bird.state.mode}`,
            );
            // on wheels one is put into the nearest street, on foot exactly there
            r.W.move(
              { E: p.E, N: p.N, up: K.h || 40, yaw: p.yaw && on ? p.yaw : yaw },
              { ride: s.do === 'find' && [s.by].flat().includes('foot') ? null : (me.ride?.name ?? null) },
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
    w = play.mode === 'drive' && (race || (r.step_.lane && r.m?.lane));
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
      q = r.m.road.pose(s + 6 + me.v * 0.9);
    return { E: q[0] - Math.cos(q[2]) * 2.2, N: q[1] + Math.sin(q[2]) * 2.2, h: 0, r: 1, kind: 'go' };
  }
  const j = Math.min(w.length - 1.001, at + 0.85),
    i = Math.floor(j),
    t = j - i;
  return { E: w[i][0] + (w[i + 1][0] - w[i][0]) * t, N: w[i][1] + (w[i + 1][1] - w[i][1]) * t, h: 0, r: 1, kind: 'go' };
}
function street(r, me, far = 0) {
  const L = guide?.route?.line,
    G = r.ui.route;
  if (!L || Math.hypot(guide.goal.E - G.E, guide.goal.N - G.N) > 60 || Math.hypot(G.E - me.E, G.N - me.N) < 25) return null;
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
  let on = far || 6 + me.v * 0.9;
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
