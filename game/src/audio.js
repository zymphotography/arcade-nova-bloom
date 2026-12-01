// Sound without audio files: each effect is a short oscillator envelope, built
// on the first gesture, so loading the page stays silent.
export function makeAudio() {
  let ctx = null;
  let silent = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function blip(freq, length, wave, volume, slide) {
    if (silent) return;
    const ac = ensure();
    if (!ac || ac.state === 'suspended') return;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slide) osc.frequency.exponentialRampToValueAtTime(slide, ac.currentTime + length);
      gain.gain.setValueAtTime(volume, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + length);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + length);
    } catch {
      // Sound is garnish: a failed blip never stops the game.
    }
  }

  return {
    wake() {
      const ac = ensure();
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    },
    flipMute() {
      silent = !silent;
      return silent;
    },
    muted() {
      return silent;
    },
    shoot() {
      blip(720, 0.07, 'square', 0.05, 340);
    },
    kill() {
      blip(320, 0.12, 'triangle', 0.09, 90);
    },
    hit() {
      blip(140, 0.25, 'sawtooth', 0.12, 55);
    },
    pickup() {
      blip(880, 0.09, 'sine', 0.08, 1320);
    },
    heart() {
      blip(520, 0.16, 'sine', 0.09, 780);
      setTimeout(() => blip(780, 0.18, 'sine', 0.09, 1040), 90);
    },
    wave() {
      blip(440, 0.12, 'triangle', 0.08, 660);
      setTimeout(() => blip(660, 0.16, 'triangle', 0.08, 880), 110);
    },
    over() {
      blip(330, 0.5, 'sawtooth', 0.1, 82);
    },
  };
}
