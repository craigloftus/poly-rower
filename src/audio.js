// The context is created on the first gesture to satisfy autoplay policies.
export class Sounds {
  constructor() {
    this.ctx = null;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, delay, duration, peak, glide = 0) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const at = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(freq, at);
    if (glide) osc.frequency.exponentialRampToValueAtTime(freq + glide, at + duration * .6);
    // Hold the note long enough to carry over the sound of the flywheel.
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(peak, at + .012);
    gain.gain.linearRampToValueAtTime(peak * .72, at + duration * .42);
    gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + duration);
  }

  // A quieter octave helps small phone speakers carry the lower notes.
  cue(notes, spacing, duration) {
    notes.forEach((freq, i) => {
      const length = i === notes.length - 1 ? duration : spacing * 1.35;
      this.tone(freq, i * spacing, length, .32);
      this.tone(freq * 2, i * spacing, length, .065);
    });
  }

  pop() { this.tone(540, 0, .12, .055, 320); }
  cueRow(level) {
    const notes = { low: [523, 784], medium: [659, 988], high: [659, 880, 1175] };
    this.cue(notes[level] ?? [587, 880], .22, .48);
  }
  cueRest() { this.cue([880, 659, 440], .24, .62); }
  cueBurst() { this.cue([988, 988, 1319], .13, .38); }
  tick() { this.tone(1047, 0, .14, .22); }
  fanfare() { this.cue([523, 659, 784, 1047], .18, .8); }
}
