// Stage-list workout engine. A session is an ordered list of stages:
//   { type: 'row'|'rest', by: 'time'|'distance'|'strokes', amount,
//     intensity?, light?, burst? }
// burst: { first, every, strokes, intensity } schedules short hard efforts
// inside a longer row stage ("a 10-stroke burst every other minute").
// The clock arms on the first drive; from then stages advance on their own.
export class Workout {
  constructor(stages) {
    this.stages = stages;
    this.state = 'waiting'; // waiting -> active -> done
    this.i = -1;            // current stage index (-1 until armed)
    this.elapsed = 0;       // seconds in the current stage
    this.strokes = 0;       // finished drives in a stroke-counted stage
    this.stageStart = 0;    // dist at the start of the current stage
    this.burst = null;      // { left } while a burst is on
    this.burstAt = Infinity;
    this.intervals = [];
    this.previousDist = 0;
    this.workStrokes = 0;
    this.workTotal = 0;     // time spent in row stages
    this.totalDist = 0;     // metres credited from completed row stages
  }

  get stage() { return this.stages[Math.max(this.i, 0)]; }
  get rowCount() { return this.stages.reduce((n, s) => n + (s.type === 'row'), 0); }
  rowIndex() {
    let n = 0;
    for (let k = 0; k <= Math.max(this.i, 0); k++) n += this.stages[k].type === 'row';
    return n;
  }

  enter(i, dist) {
    this.i = i;
    this.elapsed = 0;
    this.strokes = 0;
    this.stageStart = dist;
    this.burst = null;
    this.burstAt = this.stage.burst ? this.stage.burst.first : Infinity;
  }

  // events: 'start' | 'stage' | 'burst' | 'burstEnd' | 'done' | null
  update(dt, dist, driving, caught) {
    const released = this.driving && !driving;
    this.driving = driving;
    if (this.state === 'done') return null;
    if (this.state === 'waiting') {
      if (!driving) return null;
      this.state = 'active';
      this.previousDist = dist;
      this.enter(0, 0);
      // The first sample begins at the catch and can already include travel.
      this.workTotal = this.elapsed = dt;
      if (caught) this.workStrokes = 1;
      return 'start';
    }
    const st = this.stage;
    const travelled = dist - this.previousDist;
    this.previousDist = dist;
    const before = this.elapsed;
    this.elapsed += dt;
    if (released) this.strokes++;
    const work = st.type === 'row';
    if (work && caught) this.workStrokes++;

    // Split the last frame at the finish line. Only the portion on the
    // work side of a time or distance boundary counts towards the split.
    const over = this.progress(dist) - st.amount;
    if (over >= 0) {
      const fraction = st.by === 'time' ? over / dt
        : st.by === 'distance' && travelled > 0 ? over / travelled : 0;
      const carry = fraction * dt;
      const boundary = dist - travelled * fraction;
      this.elapsed -= carry;
      if (work) {
        this.workTotal += this.elapsed - before;
        this.totalDist += boundary - this.stageStart;
        this.intervals.push(this.interval(boundary));
      }
      if (this.i + 1 >= this.stages.length) {
        this.state = 'done';
        return 'done';
      }
      this.enter(this.i + 1, boundary);
      this.elapsed = carry;
      if (this.stage.type === 'row') this.workTotal += carry;
      return 'stage';
    }
    if (work) this.workTotal += dt;
    if (st.burst) {
      if (this.burst) {
        if (caught) this.burst.armed = true;
        if (released && this.burst.armed && --this.burst.left <= 0) {
          this.burst = null;
          return 'burstEnd';
        }
      } else if (this.elapsed >= this.burstAt) {
        this.burst = { left: st.burst.strokes };
        this.burstAt += st.burst.every;
        return 'burst';
      }
    }
    return null;
  }

  progress(dist) {
    const st = this.stage;
    return st.by === 'time' ? this.elapsed
      : st.by === 'distance' ? dist - this.stageStart
      : this.strokes;
  }

  remaining(dist) {
    return Math.max(0, this.stage.amount - this.progress(dist));
  }

  // the burst overrides the stage's base intensity while it runs
  intensity() {
    const st = this.stage;
    if (this.state !== 'active' || st.type !== 'row') return null;
    return this.burst ? st.burst.intensity : st.intensity;
  }

  interval(dist) {
    const metres = dist - this.stageStart;
    return { dist: metres, time: this.elapsed, split: metres > 1 ? this.elapsed * 500 / metres : 0 };
  }

  summary(dist = this.previousDist) {
    const partial = this.state === 'active' && this.stage.type === 'row' ? dist - this.stageStart : 0;
    const t = this.workTotal, d = this.totalDist + partial;
    const intervals = partial > 0 ? [...this.intervals, this.interval(dist)] : this.intervals;
    return { dist: d, time: t, split: d > 1 ? (t / d) * 500 : 0, intervals };
  }
}
