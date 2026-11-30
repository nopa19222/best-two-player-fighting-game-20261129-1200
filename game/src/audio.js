// Ember Clash — audio.js
// One clear job: every sound in the game, synthesized with WebAudio.
// No audio files are shipped; nothing loads over the network.

window.EC = window.EC || {};

EC.createSoundEngine = function createSoundEngine() {
  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // Short filtered noise burst: the body of every impact sound.
  function noiseBurst(ac, when, duration, filterFreq, gainValue) {
    const len = Math.max(1, Math.floor(ac.sampleRate * duration));
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(gainValue, when);
    gain.gain.exponentialRampToValueAtTime(0.001, when + duration);
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(when);
  }

  function tone(ac, when, freqStart, freqEnd, duration, type, gainValue) {
    const osc = ac.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, when);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), when + duration);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(gainValue, when);
    gain.gain.exponentialRampToValueAtTime(0.001, when + duration);
    osc.connect(gain).connect(ac.destination);
    osc.start(when);
    osc.stop(when + duration + 0.02);
  }

  const sounds = {
    punch() {
      const ac = ensureCtx(); if (!ac) return;
      const t = ac.currentTime;
      noiseBurst(ac, t, 0.08, 900, 0.5);
      tone(ac, t, 180, 70, 0.09, 'sine', 0.5);
    },
    kick() {
      const ac = ensureCtx(); if (!ac) return;
      const t = ac.currentTime;
      noiseBurst(ac, t, 0.12, 500, 0.7);
      tone(ac, t, 120, 45, 0.14, 'sine', 0.7);
    },
    block() {
      const ac = ensureCtx(); if (!ac) return;
      const t = ac.currentTime;
      tone(ac, t, 1400, 900, 0.06, 'square', 0.12);
      noiseBurst(ac, t, 0.05, 3000, 0.18);
    },
    special() {
      const ac = ensureCtx(); if (!ac) return;
      const t = ac.currentTime;
      noiseBurst(ac, t, 0.28, 2400, 0.35);
      tone(ac, t, 300, 900, 0.25, 'sawtooth', 0.1);
    },
    jump() {
      const ac = ensureCtx(); if (!ac) return;
      const t = ac.currentTime;
      tone(ac, t, 300, 520, 0.1, 'sine', 0.12);
    },
    ko() {
      const ac = ensureCtx(); if (!ac) return;
      const t = ac.currentTime;
      noiseBurst(ac, t, 0.5, 350, 0.9);
      tone(ac, t, 90, 30, 0.5, 'sine', 0.9);
      tone(ac, t + 0.05, 440, 110, 0.4, 'sawtooth', 0.12);
    },
    bell() {
      const ac = ensureCtx(); if (!ac) return;
      const t = ac.currentTime;
      tone(ac, t, 880, 880, 0.35, 'sine', 0.25);
      tone(ac, t, 1320, 1320, 0.3, 'sine', 0.12);
    },
    roundWin() {
      const ac = ensureCtx(); if (!ac) return;
      const t = ac.currentTime;
      [523, 659, 784].forEach((f, i) => tone(ac, t + i * 0.09, f, f, 0.22, 'triangle', 0.2));
    },
  };

  return {
    play(name) {
      if (muted) return;
      if (sounds[name]) sounds[name]();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() { return muted; },
    unlock() { ensureCtx(); },
  };
};
