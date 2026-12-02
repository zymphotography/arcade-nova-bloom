// Tiny synthesized sound effects through WebAudio: no audio files, no network.
// Everything is a short oscillator blip, so the game stays silent until the
// player first interacts, and M toggles it all off.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context !== null) return context;
    try {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      context = null;
    }
    return context;
  }

  function blip(freqA, freqB, seconds, kind, gainValue) {
    if (muted) return;
    const ctx = ensure();
    if (ctx === null) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind;
      osc.frequency.setValueAtTime(freqA, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqB), now + seconds);
      gain.gain.setValueAtTime(gainValue, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + seconds + 0.02);
    } catch {
      // Sound is decoration: a blocked context never breaks the game.
    }
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    shoot() {
      blip(880, 320, 0.08, 'square', 0.05);
    },
    boom() {
      blip(220, 40, 0.28, 'sawtooth', 0.12);
    },
    hit() {
      blip(160, 60, 0.3, 'sawtooth', 0.16);
    },
    nectar() {
      blip(660, 1320, 0.14, 'sine', 0.1);
    },
    wave() {
      blip(330, 660, 0.22, 'triangle', 0.09);
    },
    over() {
      blip(392, 98, 0.7, 'triangle', 0.12);
    },
  };
}
