// All sound is synthesized with WebAudio: no audio files, no network. A tiny helper plays
// short oscillator notes; each game sound is a few of those in a row.

export function createAudio() {
  let context = null;

  function ensure() {
    if (!context) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') context.resume();
    return context;
  }

  function note(type, frequency, start, duration, volume, slideTo) {
    const ctx = ensure();
    if (!ctx) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime + start);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + start + duration);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime + start);
    gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(ctx.currentTime + start);
    oscillator.stop(ctx.currentTime + start + duration + 0.05);
  }

  return {
    unlock() { ensure(); },
    jump() { note('square', 340, 0, 0.14, 0.08, 620); },
    flap() { note('triangle', 520, 0, 0.1, 0.07, 760); },
    dash() { note('sawtooth', 220, 0, 0.18, 0.05, 90); },
    corn() { note('sine', 880, 0, 0.09, 0.09); note('sine', 1318, 0.07, 0.12, 0.08); },
    pie() {
      note('sine', 660, 0, 0.1, 0.09);
      note('sine', 880, 0.08, 0.1, 0.09);
      note('sine', 1108, 0.16, 0.16, 0.09);
    },
    hit() {
      note('sawtooth', 160, 0, 0.22, 0.12, 60);
      note('square', 90, 0, 0.25, 0.1, 45);
    },
    caught() {
      note('sawtooth', 392, 0, 0.2, 0.1, 370);
      note('sawtooth', 311, 0.18, 0.2, 0.1, 294);
      note('sawtooth', 233, 0.36, 0.4, 0.11, 220);
    },
    escaped() {
      const melody = [523, 659, 784, 1046];
      melody.forEach((frequency, i) => note('triangle', frequency, i * 0.11, 0.18, 0.1));
      note('sine', 1318, 0.46, 0.3, 0.08);
    },
    gobble() {
      // Three quick low clucks, the turkey's hello on the title screen.
      [0, 0.09, 0.18].forEach((start) => note('square', 180, start, 0.07, 0.06, 120));
    },
  };
}
