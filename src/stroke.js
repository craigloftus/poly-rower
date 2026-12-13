import { lerp, smooth, easeSin, clamp } from './util.js';

// Geometry constants shared by boat + rower (all metres, boat-local).
// Boat axis = X, bow at +X. Rower faces the stern (-X), feet on the
// stretcher sternward of the seat, sliding bow-ward through the drive.
export const G = {
  seatCatch: -0.12,   // seat x at the catch (compressed)
  seatFinish: 0.36,   // seat x at the finish (legs down)
  leanCatch: 0.32,    // torso pitch, + = forward (toward stern)
  leanFinish: -0.36,  // layback
  oarCatch: 1.15,     // oar sweep angle, + = blade toward bow
  oarFinish: -0.55,
  oarRest: -0.12,     // hands-away angle, handles in front of the body at rest
  pinX: 0.05, pinY: 0.50, pinZ: 0.80,  // oarlock pin
  inboard: 0.86, outboard: 2.03,        // scull dimensions either side of pin
  bladeDrive: -0.075, // blade height in the water during the drive
  bladeRec: 0.16,     // blade skims just clear of the water on the recovery
  driveDur: 0.85,
  recDur: 1.65,
  restPoint: 0.24,    // recovery fraction where the rower pauses, "easy oars"
  hipY: 0.40,
  seat: { length: 0.28, width: 0.30, top: 0.3175, thickness: 0.035 },
  ankle: { x: -0.47, y: 0.215, z: 0.115 },
  thigh: 0.44, shin: 0.43,
  upperArm: 0.30, foreArm: 0.32,
};

// Stroke cycle state machine + hull physics.
// phase p in [0,1) of either 'drive' or 'rec'. Holding space (or a queued
// tap) carries the recovery through to the catch; the drive always completes.
function thrustAt(mode, p) {
  return mode === 'drive' ? Math.sin(Math.PI * Math.min(p * 1.05, 1)) ** 1.15 : 0;
}

export class Stroke {
  constructor() {
    this.reset();
  }

  reset() {
    this.mode = 'rec';
    this.p = G.restPoint;
    this.dist = this.v = this.time = this.spm = 0;
    this.lastCatch = null;
    this.lastMetres = null;
    this.riverDist = 0;
    this.tempo = 1;
    this.rate = 24;
    this.sliding = false;
  }

  catchNow() {
    if (this.mode === 'drive') return;
    this.mode = 'drive';
    this.sliding = false;
    this.p = 0;
    if (this.lastCatch != null) this.spm = 60 / (this.time - this.lastCatch);
    this.lastCatch = this.time;
  }

  update(dt, input, machine = null) {
    // Keep fractional frames at both boundaries. A recovery already past
    // hands-away must reach its catch even if the key is released.
    this.tempo = machine?.spm > 8 ? clamp(24 / machine.spm, .55, 1.6) : 1;
    const pace = machine?.live && machine.pace;
    // Some monitors send total metres in batches and no instantaneous pace.
    // Credit each batch once, then move the hull smoothly through those metres.
    const metered = machine?.deviceDist != null && !machine.pace;
    if (!metered) this.lastMetres = null;
    else {
      this.lastMetres ??= machine.deviceDist;
      if (this.lastCatch !== null) {
        this.dist += Math.max(0, machine.deviceDist - this.lastMetres);
        this.lastMetres = machine.deviceDist;
      }
    }
    const steps = Math.ceil(dt * 120);
    for (let i = 0; i < steps; i++) {
      const step = dt / steps;
      this.advance(step, input, !!machine);
      if (metered) {
        // Critically damped pursuit, with no jump on a 10 m notification.
        const gap = this.dist - this.riverDist;
        this.v += (.64 * gap - 1.6 * this.v) * step;
        this.riverDist += Math.min(gap, this.v * step);
        continue;
      }
      const drag = .028 * this.v + .062 * this.v * this.v;
      const powered = pace && this.lastCatch !== null && this.time - this.lastCatch < 4;
      this.v = powered ? 500 / pace : Math.max(0, this.v + (thrustAt(this.mode, this.p) * 5 - drag) * step);
      // Ease out any residual gap after disconnecting the monitor.
      this.riverDist = lerp(this.riverDist, this.dist, step) + this.v * step;
      this.dist += this.v * step;
    }
    return this.pose();
  }

  advance(dt, input, machine) {
    const want = input.held || input.queued;
    const drive = G.driveDur * this.tempo;
    // Manual cadence changes the slide, keeping the drive length stable.
    // From easy oars only the remaining fraction of the slide is needed.
    const recovery = machine ? G.recDur * this.tempo
      : this.lastCatch === null ? 1.08 : 60 / this.rate - G.driveDur;
    let left = dt;
    if (this.mode === 'drive') {
      const remaining = (1 - this.p) * drive;
      if (left < remaining) {
        this.p += left / drive;
        left = 0;
      } else {
        left -= remaining;
        this.mode = 'rec';
        this.p = 0;
      }
    }
    if (this.mode === 'rec') {
      const next = this.p + left / recovery;
      if (!machine && want && next >= G.restPoint) this.sliding = true;
      if (machine) {
        // Feather and slide between monitor pulses, waiting just short
        // of entry. Only a real pulse can start another machine stroke.
        if (this.lastCatch !== null) this.p = Math.min(next, 1);
      } else if (!this.sliding) {
        // A disconnected monitor may have left us waiting at the catch.
        if (this.p < G.restPoint) this.p = Math.min(next, G.restPoint);
      } else if (next >= 1) {
        const over = (next - 1) * recovery;
        this.time += dt - over;
        this.catchNow();
        this.p = over / drive;
        input.queued = false;
        dt = over;
      } else this.p = next;
    }
    this.time += dt;
    if (this.lastCatch != null && this.time - this.lastCatch > 4) this.spm = 0;
  }

  // Maps phase to body/oar targets with realistic sequencing:
  // drive = legs, then back swing, then arms; recovery = the reverse.
  pose() {
    const g = G;
    let seat, lean, oar, blade, feather, thrust;
    if (this.mode === 'drive') {
      const d = this.p;
      // legs finish early so the hands sweep back over knees already down
      seat = lerp(g.seatCatch, g.seatFinish, smooth(0.0, 0.58, d));
      lean = lerp(g.leanCatch, g.leanFinish, smooth(0.20, 0.97, d));
      oar = lerp(g.oarCatch, g.oarFinish, easeSin(d));
      blade = lerp(-0.02, g.bladeDrive, smooth(0, 0.12, d));
      feather = 0;
      thrust = thrustAt(this.mode, d);
    } else {
      const r = this.p;
      // hands away first, then body over, then slide -- the seat (and the
      // knees with it) only moves once the handles have cleared the legs
      seat = lerp(g.seatFinish, g.seatCatch, smooth(0.43, 0.97, r));
      lean = lerp(g.leanFinish, g.leanCatch, smooth(0.05, 0.45, r));
      const away = smooth(0.02, 0.22, r);
      oar = lerp(lerp(g.oarFinish, g.oarRest, away), g.oarCatch,
        easeSin(smooth(0.28, 0.93, r)));
      const out = smooth(0, 0.08, r);     // extraction
      const drop = smooth(0.94, 1, r);    // blade entry at the catch
      blade = lerp(lerp(g.bladeDrive, g.bladeRec, out), -0.02, drop);
      feather = smooth(0.05, 0.18, r) * (1 - smooth(0.86, 0.96, r));
      thrust = 0;
    }
    return { seat, lean, oar, blade, feather, thrust, mode: this.mode, p: this.p };
  }
}
