function __utopiaMasterOut(c) {
  if (!c || !c.destination) return c && c.destination;
  const raw = (window.__UTOPIA_SETTINGS__ && typeof window.__UTOPIA_SETTINGS__.soundVolume === 'number')
    ? window.__UTOPIA_SETTINGS__.soundVolume : 50;
  const vol = Math.min(1, Math.max(0, raw / 100));
  if (!c.__utopiaMasterGain) {
    const g = c.createGain();
    g.gain.value = vol;
    g.connect(c.destination);
    c.__utopiaMasterGain = g;
  } else {
    c.__utopiaMasterGain.gain.value = vol;
  }
  return c.__utopiaMasterGain;
}

(function() {
  window.__UTOPIA_AUDIO_UNLOCKED__ = false;
  const markUnlocked = () => {
    window.__UTOPIA_AUDIO_UNLOCKED__ = true;
    try {
      if (typeof ctx !== 'undefined' && ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      if (typeof audioCtx !== 'undefined' && audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
    } catch (e) {}
  };
  ['pointerdown', 'keydown', 'click', 'touchstart'].forEach(ev => {
    window.addEventListener(ev, markUnlocked, { passive: true });
  });
})();
(function (global) {
  'use strict';

  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    const AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) {
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function tone(freq, duration, type, gainPeak, delay, slideTo) {
    const ac = ensureContext();
    if (!ac) return;

    const start = ac.currentTime + (delay || 0);
    const end = start + duration;

    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, start);
    if (typeof slideTo === 'number' && slideTo > 0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, slideTo), end);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(gainPeak || 0.08, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(gain);
    gain.connect(__utopiaMasterOut(ac));

    osc.start(start);
    osc.stop(end + 0.02);
  }

  const SFX = {
    build: function () {
      tone(330, 0.09, 'triangle', 0.09, 0, 440);
      tone(495, 0.11, 'triangle', 0.08, 0.07, 587);
    },
    demolish: function () {
      tone(220, 0.14, 'sawtooth', 0.07, 0, 95);
    },
    catchFish: function () {
      tone(523, 0.08, 'sine', 0.09, 0, 659);
      tone(784, 0.12, 'sine', 0.08, 0.07, 880);
    },
    rainCrop: function () {
      tone(440, 0.07, 'sine', 0.05, 0, 523);
      tone(659, 0.09, 'sine', 0.05, 0.06, 784);
    },
    sunkPirate: function () {
      tone(180, 0.18, 'sawtooth', 0.1, 0, 65);
      tone(120, 0.22, 'square', 0.06, 0.08, 48);
    },
    turn: function () {
      tone(440, 0.07, 'sine', 0.06, 0);
      tone(554, 0.09, 'sine', 0.06, 0.06);
    },
    save: function () {
      tone(587, 0.07, 'triangle', 0.07, 0);
      tone(880, 0.11, 'triangle', 0.07, 0.06);
    },
    load: function () {
      tone(660, 0.07, 'triangle', 0.07, 0);
      tone(440, 0.10, 'triangle', 0.07, 0.06);
    },
    alert: function () {
      tone(520, 0.11, 'sawtooth', 0.06, 0, 390);
      tone(520, 0.11, 'sawtooth', 0.06, 0.14, 390);
    },
    select: function () {
      tone(620, 0.05, 'sine', 0.04, 0);
    }
  };

  function unlock() {
    ensureContext();
  }

  function play(name) {
    if (muted) return;
    const fn = SFX[name];
    if (typeof fn === 'function') {
      fn();
    }
  }

  function setMuted(val) {
    muted = Boolean(val);
    if (!muted) ensureContext();
    return muted;
  }

  function isMuted() {
    return muted;
  }

  global.UtopiaSound = Object.freeze({
    unlock: unlock,
    play: play,
    setMuted: setMuted,
    isMuted: isMuted
  });
})(window);