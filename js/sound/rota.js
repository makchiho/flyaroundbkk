// Who works when. What the sound has to look at a few times a second is spread over the frames in between, so that no frame carries all of it.
//   new Rota([[0.1, f, g, ...], [0.5, h, ...]])     f(since) comes every 0.1 s, h every 0.5 s; since: seconds since it last came
//   .tick(dt)      once a frame     .begin()     from the front: within the first round they come in the order in which they are written
export class Rota {
  constructor(rounds) {
    this.all = rounds.flatMap(([every, ...jobs]) => jobs.map((job, i) => ({ every, job, first: (every * i) / jobs.length })));
    this.begin();
  }
  begin() {
    for (const q of this.all) Object.assign(q, { left: q.first, since: q.every });
  }
  tick(dt) {
    for (const q of this.all) {
      q.since += dt;
      if ((q.left -= dt) > 1e-6) continue;
      // a page that has stood still does not catch up; whoever has a place in the round keeps it
      q.left += q.every * Math.max(1, Math.ceil((1e-6 - q.left) / q.every));
      const { since } = q;
      q.since = 0;
      q.job(since);
    }
  }
}
