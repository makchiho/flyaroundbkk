// The game: who you are, where, and what you are doing. One mode at a time; each is registered with mode_(name, { start, step, stop, camera }).
const modes = new Map(),
  ears = new Map();
export const play = {
  mode: 'map', // 'map' and 'fly' belong to js/controls.js and js/mod/bird.js
  me: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0 }, // scene metres, radians (0 looks north, clockwise), metres a second
  ride: null, // what you sit in
  input: { move: [0, 0], look: [0, 0], run: false, jump: false, use: false, brake: false, horn: false, lights: false }, // js/play/input.js
  mode_: (name, m) => modes.set(name, m),
  on: (event, f) => (ears.get(event) ?? ears.set(event, []).get(event)).push(f), // 'mode', 'ride', 'place', 'splash', 'bump' ...
  tell: (event, ...a) => (ears.get(event) ?? []).forEach((f) => f(...a)),
  enter(name, how = {}) {
    modes.get(this.mode)?.stop?.(name);
    const was = this.mode;
    this.mode = name;
    modes.get(name)?.start?.(how, was);
    this.tell('mode', name, was);
  },
  step: (dt) => modes.get(play.mode)?.step?.(dt),
};
