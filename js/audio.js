/* ==========================================
   COSMIC MERGE v3.0 — AUDIO ENGINE
   Independent SFX & BGM GainNode Sliders
   ========================================== */
window.CM_AUDIO = (() => {
  'use strict';

  let ctx = null;
  let sfxMaster = null;
  let bgmMaster = null;
  let sfxMuted = false;
  let bgmEnabled = true;
  let sfxVolume = 0.85;
  let bgmVolume = 0.70;
  let bgmTimer = null;
  let activeBgmInterval = 0;
  let bgmStep = 0;
  let bgmMood = 'normal';

  const normalArp = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 392.0];
  const feverArp  = [523.25, 659.25, 783.99, 1046.5, 880.0, 783.99, 659.25, 587.33];
  const dangerArp = [196.0, 233.08, 261.63, 233.08, 174.61, 207.65, 233.08, 196.0];

  function ensureCtx(ignoreSfxMute) {
    if (!ignoreSfxMute && (sfxMuted || sfxVolume <= 0.001)) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      sfxMaster = ctx.createGain();
      bgmMaster = ctx.createGain();
      sfxMaster.gain.value = sfxMuted ? 0 : sfxVolume;
      bgmMaster.gain.value = bgmEnabled ? bgmVolume : 0;
      sfxMaster.connect(ctx.destination);
      bgmMaster.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function applyGains() {
    if (!ctx) return;
    const now = ctx.currentTime;
    if (sfxMaster) sfxMaster.gain.setValueAtTime(sfxMuted ? 0 : sfxVolume, now);
    if (bgmMaster) bgmMaster.gain.setValueAtTime(bgmEnabled ? bgmVolume : 0, now);
  }

  function unlock() {
    ensureCtx(true);
  }
  function setMuted(val) { sfxMuted = !!val; applyGains(); }
  function isMuted() { return sfxMuted; }
  function setBgmEnabled(val, autoStart = false) {
    bgmEnabled = !!val;
    applyGains();
    if (!bgmEnabled) stopBGM();
    else if (autoStart) startBGM();
  }
  function isBgmEnabled() { return bgmEnabled; }
  function setSfxVolume(v) {
    sfxVolume = Math.max(0, Math.min(1, Number(v)));
    if (Number.isNaN(sfxVolume)) sfxVolume = 0.85;
    applyGains();
  }
  function getSfxVolume() { return sfxVolume; }
  function setBgmVolume(v) {
    bgmVolume = Math.max(0, Math.min(1, Number(v)));
    if (Number.isNaN(bgmVolume)) bgmVolume = 0.7;
    applyGains();
  }
  function getBgmVolume() { return bgmVolume; }

  function setBgmMood(mood) {
    if (bgmMood === mood) return;
    bgmMood = mood;
    if (bgmTimer !== null && bgmEnabled) {
      startBGM();
    }
  }

  function playBgmTick() {
    if (!bgmEnabled || bgmVolume <= 0.001) return;
    const c = ensureCtx(true);
    if (!c || c.state !== 'running' || !bgmMaster) return;
    const now = c.currentTime;
    const seq = bgmMood === 'danger' ? dangerArp : bgmMood === 'fever' ? feverArp : normalArp;
    const freq = seq[bgmStep % seq.length];

    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = bgmMood === 'danger' ? 'sawtooth' : bgmMood === 'fever' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, now);
    const peak = bgmMood === 'fever' ? 0.048 : bgmMood === 'danger' ? 0.04 : 0.036;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);
    osc.connect(gain).connect(bgmMaster);
    osc.start(now);
    osc.stop(now + 0.36);

    if (bgmStep % 4 === 0) {
      const bass = c.createOscillator();
      const bGain = c.createGain();
      bass.type = 'sine';
      bass.frequency.setValueAtTime(freq * 0.5, now);
      bGain.gain.setValueAtTime(0.05, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      bass.connect(bGain).connect(bgmMaster);
      bass.start(now);
      bass.stop(now + 0.68);
    }
    bgmStep = (bgmStep + 1) % 32;
  }

  function startBGM() {
    if (!bgmEnabled) {
      stopBGM();
      return;
    }
    const intervalMs = bgmMood === 'danger' ? 205 : bgmMood === 'fever' ? 225 : 310;
    // Do NOT clear/restart an already-running BGM timer of the same tempo
    if (bgmTimer !== null && activeBgmInterval === intervalMs) return;
    stopBGM();
    activeBgmInterval = intervalMs;
    const c = ensureCtx(true);
    if (c && c.state === 'running') playBgmTick();
    bgmTimer = setInterval(playBgmTick, intervalMs);
  }

  function stopBGM() {
    if (bgmTimer !== null) { clearInterval(bgmTimer); bgmTimer = null; }
    activeBgmInterval = 0;
  }

  function sfxOut() { return sfxMaster || (ctx && ctx.destination); }

  function playDrop() {
    const c = ensureCtx(false); if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator(); const gain = c.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(340, now); osc.frequency.exponentialRampToValueAtTime(160, now + 0.11);
    gain.gain.setValueAtTime(0.11, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain).connect(sfxOut()); osc.start(now); osc.stop(now + 0.13);
  }

  function playBounce(intensity) {
    const c = ensureCtx(false); if (!c) return;
    const vol = Math.min(0.075, Math.max(0.01, intensity / 2600));
    const now = c.currentTime;
    const osc = c.createOscillator(); const gain = c.createGain();
    osc.type = 'triangle'; osc.frequency.setValueAtTime(105 + Math.random() * 25, now); osc.frequency.exponentialRampToValueAtTime(55, now + 0.06);
    gain.gain.setValueAtTime(vol, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain).connect(sfxOut()); osc.start(now); osc.stop(now + 0.07);
  }

  function playMerge(tier, combo) {
    const c = ensureCtx(false); if (!c) return;
    const now = c.currentTime;
    const baseFreq = Math.min(880, 220 * Math.pow(1.12, Math.max(0, tier) + Math.min(combo, 6) * 0.4));
    const osc1 = c.createOscillator(); const gain = c.createGain();
    osc1.type = 'sine'; osc1.frequency.setValueAtTime(baseFreq, now); osc1.frequency.exponentialRampToValueAtTime(baseFreq * 1.48, now + 0.16);
    gain.gain.setValueAtTime(0.15, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    osc1.connect(gain).connect(sfxOut()); osc1.start(now); osc1.stop(now + 0.35);

    const osc2 = c.createOscillator(); const g2 = c.createGain();
    osc2.type = 'triangle'; osc2.frequency.setValueAtTime(baseFreq * 1.5, now + 0.03); osc2.frequency.exponentialRampToValueAtTime(baseFreq * 2.0, now + 0.24);
    g2.gain.setValueAtTime(0.08, now + 0.03); g2.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    osc2.connect(g2).connect(sfxOut()); osc2.start(now + 0.03); osc2.stop(now + 0.35);
  }

  function playPulse() {
    const c = ensureCtx(false); if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator(); const gain = c.createGain();
    osc.type = 'sawtooth'; osc.frequency.setValueAtTime(110, now); osc.frequency.exponentialRampToValueAtTime(340, now + 0.18); osc.frequency.exponentialRampToValueAtTime(68, now + 0.42);
    gain.gain.setValueAtTime(0.11, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    osc.connect(gain).connect(sfxOut()); osc.start(now); osc.stop(now + 0.45);
  }

  function playSwap() {
    const c = ensureCtx(false); if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator(); const gain = c.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(520, now); osc.frequency.exponentialRampToValueAtTime(780, now + 0.11);
    gain.gain.setValueAtTime(0.1, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain).connect(sfxOut()); osc.start(now); osc.stop(now + 0.14);
  }

  function playHold() {
    const c = ensureCtx(false); if (!c) return;
    const now = c.currentTime;
    [440, 660].forEach((f, i) => {
      const osc = c.createOscillator(); const gain = c.createGain();
      const t = now + i * 0.045;
      osc.type = 'triangle'; osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.095, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain).connect(sfxOut()); osc.start(t); osc.stop(t + 0.13);
    });
  }

  function playLaser() {
    const c = ensureCtx(false); if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator(); const gain = c.createGain();
    osc.type = 'sawtooth'; osc.frequency.setValueAtTime(920, now); osc.frequency.exponentialRampToValueAtTime(140, now + 0.24);
    gain.gain.setValueAtTime(0.13, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain).connect(sfxOut()); osc.start(now); osc.stop(now + 0.28);
  }

  function playMissionClear() {
    const c = ensureCtx(false); if (!c) return;
    const now = c.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const osc = c.createOscillator(); const gain = c.createGain();
      const t = now + i * 0.07; osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t); gain.gain.setValueAtTime(0.1, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain).connect(sfxOut()); osc.start(t); osc.stop(t + 0.24);
    });
  }

  function playFever() {
    const c = ensureCtx(false); if (!c) return;
    const now = c.currentTime;
    [440, 554.37, 659.25, 880, 1108.73].forEach((f, i) => {
      const osc = c.createOscillator(); const gain = c.createGain();
      const t = now + i * 0.05; osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t); gain.gain.setValueAtTime(0.11, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain).connect(sfxOut()); osc.start(t); osc.stop(t + 0.3);
    });
  }

  function playHazard() {
    const c = ensureCtx(false); if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator(); const gain = c.createGain();
    osc.type = 'square'; osc.frequency.setValueAtTime(220, now); osc.frequency.setValueAtTime(185, now + 0.12);
    gain.gain.setValueAtTime(0.07, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain).connect(sfxOut()); osc.start(now); osc.stop(now + 0.3);
  }

  function playBossHit() {
    const c = ensureCtx(false); if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator(); const gain = c.createGain();
    osc.type = 'sawtooth'; osc.frequency.setValueAtTime(290, now); osc.frequency.exponentialRampToValueAtTime(90, now + 0.16);
    gain.gain.setValueAtTime(0.13, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain).connect(sfxOut()); osc.start(now); osc.stop(now + 0.19);
  }

  function playUltimate() {
    const c = ensureCtx(false); if (!c) return;
    const now = c.currentTime;
    const bass = c.createOscillator(); const bGain = c.createGain();
    bass.type = 'sawtooth'; bass.frequency.setValueAtTime(140, now); bass.frequency.exponentialRampToValueAtTime(42, now + 0.65);
    bGain.gain.setValueAtTime(0.16, now); bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    bass.connect(bGain).connect(sfxOut()); bass.start(now); bass.stop(now + 0.72);

    [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const osc = c.createOscillator(); const gain = c.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine'; const t = now + i * 0.055;
      osc.frequency.setValueAtTime(f, t); gain.gain.setValueAtTime(0.1, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain).connect(sfxOut()); osc.start(t); osc.stop(t + 0.48);
    });
  }

  function playGameOver() {
    const c = ensureCtx(false); if (!c) return;
    const now = c.currentTime;
    [392, 349.23, 311.13, 261.63].forEach((f, i) => {
      const osc = c.createOscillator(); const gain = c.createGain();
      osc.type = 'sine'; const t = now + i * 0.12;
      osc.frequency.setValueAtTime(f, t); gain.gain.setValueAtTime(0.11, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(gain).connect(sfxOut()); osc.start(t); osc.stop(t + 0.32);
    });
  }

  return {
    unlock, setMuted, isMuted, setBgmEnabled, isBgmEnabled,
    setSfxVolume, getSfxVolume, setBgmVolume, getBgmVolume,
    setBgmMood, startBGM, stopBGM,
    playDrop, playBounce, playMerge, playPulse, playSwap, playHold, playLaser,
    playUltimate, playMissionClear, playFever, playHazard, playBossHit, playGameOver
  };
})();
