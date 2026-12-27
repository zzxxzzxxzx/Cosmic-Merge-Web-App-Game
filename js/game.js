/* ==========================================
   COSMIC MERGE v4.0 — GAME ENGINE & UI
   (pure logic lives in core.js and is unit-tested)
   Smart Aim Preview • Hold Slot • Zen & Boss Rush
   Cosmetics Shop • TH/EN i18n • Tutorial • Reset System
   ========================================== */
(function () {
  'use strict';

  const D = window.CM_DATA;
  const AudioFX = window.CM_AUDIO;
  const CORE = window.CM_CORE;
  const {
    TIERS, SKINS, SKIN_EXTRA, SKIN_SUBTITLES, ARENA_THEMES, MERGE_FX,
    GAME_MODES, BOSS_TYPES, UPGRADES, ACHIEVEMENTS, I18N, TUTORIAL_STEPS,
    LEVEL_THRESHOLDS, MAX_ENERGY, COST_SWAP, COST_PULSE, COST_LASER, COST_ULT_MIN,
    TIME_ATTACK_SECONDS, WORLD_W, WORLD_H, WALL_PAD, FLOOR_Y, SPAWN_Y, DANGER_Y,
    BASE_GRAVITY, MAX_VEL, MAX_VANGLE, DROP_COOLDOWN, KEYS
  } = D;

  // ==========================================
  // 1. HELPERS, RNG & LOCALIZATION
  // ==========================================
  function t(key) {
    const dict = I18N[state.lang] || I18N.th;
    return dict[key] || I18N.th[key] || key;
  }

  function isEn() { return state.lang === 'en'; }

  function getTodayKey() { return CORE.dateKey(new Date()); }

  function getYesterdayKey() { return CORE.yesterdayKey(new Date()); }

  function hashSeedString(str) { return CORE.hashSeedString(str); }

  function sanitizeSeed(raw) { return CORE.sanitizeSeed(raw); }

  function generateChallengeCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'CM-';
    for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
  }

  function buildChallengeUrl(seed, target) {
    const base = `${location.origin}${location.pathname}`;
    const params = new URLSearchParams();
    params.set('seed', seed);
    if (target > 0) params.set('target', String(Math.floor(target)));
    return `${base}?${params.toString()}`;
  }

  function initSeededRng(seedInt) {
    state.rngState = (seedInt >>> 0) || 1;
    return function () {
      const r = CORE.mulberryNext(state.rngState);
      state.rngState = r.state;
      return r.value;
    };
  }

  function createDailyRng() {
    const d = new Date();
    const seed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    return initSeededRng(seed);
  }

  function triggerHaptic(pattern) {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(pattern);
      }
    } catch (_) {}
  }

  function getSkinUnit(skinOverride) {
    const sk = skinOverride || state.skin;
    const extra = SKIN_EXTRA[sk];
    if (!extra) return isEn() ? 'orbs' : 'ดวง';
    return isEn() ? (extra.unitEn || 'orbs') : (extra.unit || 'ดวง');
  }

  function getTierName(idx, skinOverride) {
    if (idx === -2) return isEn() ? 'Wildcard' : 'สายรุ้ง';
    if (idx === -3) return isEn() ? 'Nova Bomb' : 'ระเบิดโนวา';
    if (idx === -4) return isEn() ? 'Magnet' : 'แม่เหล็ก';
    if (idx < 0 || idx >= TIERS.length) return isEn() ? 'Rock' : 'หินล็อก';
    const sk = skinOverride || state.skin;
    const extra = SKIN_EXTRA[sk];
    if (extra) {
      const list = isEn() ? (extra.namesEn || extra.names) : extra.names;
      if (list && list[idx]) return list[idx];
    }
    return isEn() ? TIERS[idx].nameEn : TIERS[idx].name;
  }

  function getTierColors(idx, skinOverride) {
    const t0 = TIERS[Math.max(0, Math.min(TIERS.length - 1, idx))];
    const sk = skinOverride || state.skin;
    if (sk === 'fruit') return { c1: t0.fc1, c2: t0.fc2, glow: t0.glow };
    if (sk === 'neon') return { c1: '#1e293b', c2: '#090d1a', glow: t0.nc };
    if (SKIN_EXTRA[sk] && SKIN_EXTRA[sk].pal && SKIN_EXTRA[sk].pal[idx]) {
      const [c1, c2] = SKIN_EXTRA[sk].pal[idx];
      return { c1, c2, glow: c2 + '66' };
    }
    return { c1: t0.c1, c2: t0.c2, glow: t0.glow };
  }

  function clampNum(v, min, max) {
    if (!Number.isFinite(v)) return 0;
    return v < min ? min : v > max ? max : v;
  }

  // ==========================================
  // 2. DOM ELEMENTS & STATE
  // ==========================================
  const rootEl = document.documentElement;
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const nextCanvas = document.getElementById('nextCanvas');
  const nextCtx = nextCanvas.getContext('2d');
  const holdCanvas = document.getElementById('holdCanvas');
  const holdCtx = holdCanvas.getContext('2d');
  const holdBtn = document.getElementById('holdBtn');
  const canvasShell = document.getElementById('canvasShell');

  const headerSubEl = document.getElementById('headerSub');
  const scoreValEl = document.getElementById('scoreVal');
  const bestValEl = document.getElementById('bestVal');
  const dailyBestLabel = document.getElementById('dailyBestLabel');
  const nextNameEl = document.getElementById('nextName');
  const timerPillEl = document.getElementById('timerPill');
  const levelBadgeEl = document.getElementById('levelBadge');
  const bossRushBadgeEl = document.getElementById('bossRushBadge');
  const missionTextEl = document.getElementById('missionText');
  const feverBadgeEl = document.getElementById('feverBadge');
  const comboBadgeEl = document.getElementById('comboBadge');
  const eventBannerEl = document.getElementById('eventBanner');
  const toastBarEl = document.getElementById('toastBar');

  const swapBtn = document.getElementById('swapBtn');
  const pulseBtn = document.getElementById('pulseBtn');
  const laserBtn = document.getElementById('laserBtn');
  const laserBtnLabel = document.getElementById('laserBtnLabel');
  const laserBtnCost = document.getElementById('laserBtnCost');
  const ultBtn = document.getElementById('ultBtn');
  const ultBtnCost = document.getElementById('ultBtnCost');
  const pulseBar = document.getElementById('pulseBar');
  const pulseBarOver1 = document.getElementById('pulseBarOver1');
  const pulseBarOver2 = document.getElementById('pulseBarOver2');
  const overchargeTag = document.getElementById('overchargeTag');
  const pulseStatus = document.getElementById('pulseStatus');
  const evolutionBar = document.getElementById('evolutionBar');

  const startOverlay = document.getElementById('startOverlay');
  const pauseOverlay = document.getElementById('pauseOverlay');
  const pauseModeLabel = document.getElementById('pauseModeLabel');
  const gameOverOverlay = document.getElementById('gameOverOverlay');
  const gameOverTitle = document.getElementById('gameOverTitle');
  const gameOverSub = document.getElementById('gameOverSub');
  const newBestTag = document.getElementById('newBestTag');
  const challengeWinTag = document.getElementById('challengeWinTag');
  const finalScoreEl = document.getElementById('finalScore');
  const finalLevelEl = document.getElementById('finalLevel');
  const finalTierEl = document.getElementById('finalTier');
  const finalMergesEl = document.getElementById('finalMerges');
  const finalBossRushRow = document.getElementById('finalBossRushRow');
  const finalBossRushVal = document.getElementById('finalBossRushVal');
  const finalStardustEl = document.getElementById('finalStardust');
  const stardustStartVal = document.getElementById('stardustStartVal');
  const streakStartVal = document.getElementById('streakStartVal');
  const challengeBanner = document.getElementById('challengeBanner');
  const challengePrefix = document.getElementById('challengePrefix');
  const challengeSeedLabel = document.getElementById('challengeSeedLabel');
  const challengeTargetLabel = document.getElementById('challengeTargetLabel');
  const cancelChallengeBtn = document.getElementById('cancelChallengeBtn');
  const resumeSavedBtn = document.getElementById('resumeSavedBtn');
  const challengeToggleBtn = document.getElementById('challengeToggleBtn');
  const challengePanel = document.getElementById('challengePanel');
  const seedInput = document.getElementById('seedInput');
  const playSeedBtn = document.getElementById('playSeedBtn');
  const createChallengeBtn = document.getElementById('createChallengeBtn');
  const copyChallengeLinkBtn = document.getElementById('copyChallengeLinkBtn');

  const codexModal = document.getElementById('codexModal');
  const codexContent = document.getElementById('codexContent');
  const shareModal = document.getElementById('shareModal');
  const sharePreviewImg = document.getElementById('sharePreviewImg');

  const settingsModal = document.getElementById('settingsModal');
  const settingsBtn = document.getElementById('settingsBtn');
  const openSettingsStartBtn = document.getElementById('openSettingsStartBtn');
  const openSettingsPauseBtn = document.getElementById('openSettingsPauseBtn');
  const closeSettingsBtn = document.getElementById('closeSettingsBtn');
  const langQuickBtn = document.getElementById('langQuickBtn');
  const langThBtn = document.getElementById('langThBtn');
  const langEnBtn = document.getElementById('langEnBtn');
  const sfxVolSlider = document.getElementById('sfxVolSlider');
  const sfxVolLabel = document.getElementById('sfxVolLabel');
  const bgmVolSlider = document.getElementById('bgmVolSlider');
  const bgmVolLabel = document.getElementById('bgmVolLabel');
  const themeSettingsBtn = document.getElementById('themeSettingsBtn');
  const themeSettingsVal = document.getElementById('themeSettingsVal');
  const ecoSettingsBtn = document.getElementById('ecoSettingsBtn');
  const ecoSettingsVal = document.getElementById('ecoSettingsVal');
  const openTutorialBtn = document.getElementById('openTutorialBtn');

  const resetSaveBtn = document.getElementById('resetSaveBtn');
  const resetSaveLabel = document.getElementById('resetSaveLabel');
  const resetRefundBtn = document.getElementById('resetRefundBtn');
  const resetRefundLabel = document.getElementById('resetRefundLabel');
  const resetAllBtn = document.getElementById('resetAllBtn');
  const resetAllLabel = document.getElementById('resetAllLabel');

  const tutorialModal = document.getElementById('tutorialModal');
  const tutDots = document.getElementById('tutDots');
  const tutIcon = document.getElementById('tutIcon');
  const tutTitle = document.getElementById('tutTitle');
  const tutBody = document.getElementById('tutBody');
  const tutSkipBtn = document.getElementById('tutSkipBtn');
  const tutBackBtn = document.getElementById('tutBackBtn');
  const tutNextBtn = document.getElementById('tutNextBtn');

  const themeBtn = document.getElementById('themeBtn');
  const sunIcon = document.getElementById('sunIcon');
  const moonIcon = document.getElementById('moonIcon');
  const bgmBtn = document.getElementById('bgmBtn');
  const bgmOnIcon = document.getElementById('bgmOnIcon');
  const bgmOffIcon = document.getElementById('bgmOffIcon');
  const muteBtn = document.getElementById('muteBtn');
  const soundOnIcon = document.getElementById('soundOnIcon');
  const soundOffIcon = document.getElementById('soundOffIcon');
  const pauseBtn = document.getElementById('pauseBtn');
  const restartBtn = document.getElementById('restartBtn');
  const startBtn = document.getElementById('startBtn');
  const resumeBtn = document.getElementById('resumeBtn');
  const pauseRestartBtn = document.getElementById('pauseRestartBtn');
  const backToMenuBtn = document.getElementById('backToMenuBtn');
  const playAgainBtn = document.getElementById('playAgainBtn');
  const overToMenuBtn = document.getElementById('overToMenuBtn');
  const shareCardBtn = document.getElementById('shareCardBtn');
  const downloadCardBtn = document.getElementById('downloadCardBtn');
  const copyScoreBtn = document.getElementById('copyScoreBtn');
  const closeShareBtn = document.getElementById('closeShareBtn');
  const closeCodexBtn = document.getElementById('closeCodexBtn');
  const openSkinsStartBtn = document.getElementById('openSkinsStartBtn');
  const openShopStartBtn = document.getElementById('openShopStartBtn');
  const openCodexStartBtn = document.getElementById('openCodexStartBtn');
  const questStartBtn = document.getElementById('questStartBtn');
  const tierNumBtn = document.getElementById('tierNumBtn');
  const tierNumVal = document.getElementById('tierNumVal');
  const reduceMotionBtn = document.getElementById('reduceMotionBtn');
  const reduceMotionVal = document.getElementById('reduceMotionVal');
  const autoEcoBtn = document.getElementById('autoEcoBtn');
  const autoEcoVal = document.getElementById('autoEcoVal');
  const openCodexPauseBtn = document.getElementById('openCodexPauseBtn');
  const openCodexOverBtn = document.getElementById('openCodexOverBtn');
  const codexStripBtn = document.getElementById('codexStripBtn');

  let dpr = 1;
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;
  let rafId = null;
  let lastTime = 0;
  let toastTimeout = null;
  let lastShareDataUrl = '';
  let resetConfirmKey = '';
  let resetConfirmTimer = null;
  let tutStep = 0;

  const stars = Array.from({ length: 40 }, () => ({
    x: Math.random() * WORLD_W,
    y: Math.random() * WORLD_H,
    r: Math.random() * 1.5 + 0.4,
    phase: Math.random() * Math.PI * 2,
    speed: Math.random() * 1.4 + 0.6
  }));

  function createDefaultStats() {
    return {
      unlockedTiers: [0, 1],
      achievements: [],
      bestCombo: 0,
      totalMerges: 0,
      totalMissions: 0,
      totalUlts: 0,
      totalBosses: 0,
      totalBigBangs: 0,
      totalGames: 0,
      bestBossRush: 0,
      stardust: 0,
      dailyStreak: 0,
      lastPlayDate: '',
      upgrades: { startEnergy: 0, bossDamage: 0, specialLuck: 0, feverExtend: 0 },
      unlockedSkins: [],
      unlockedArenas: ['nebula'],
      unlockedFx: ['classic'],
      arenaTheme: 'nebula',
      mergeFx: 'classic',
      quests: null,
      totalQuests: 0
    };
  }

  let persistentStats = createDefaultStats();
  let leaderboard = [];
  let dailyBest = { date: getTodayKey(), score: 0 };

  const state = {
    lang: 'th',
    theme: 'dark',
    skin: 'cosmic',
    ecoMode: false,
    gameMode: 'classic',  // 'classic' | 'daily' | 'time_attack' | 'gravity_flip' | 'zen' | 'boss_rush' | 'challenge'
    mode: 'start',
    score: 0,
    bestScore: 0,
    level: 1,
    totalMerges: 0,
    dropsCount: 0,
    missionsDone: 0,
    runBestCombo: 0,
    highestTier: 0,
    discovered: new Set([0, 1]),
    planets: [],
    boss: null,
    bossSpawnedLevels: new Set(),
    bossRushKills: 0,
    bossRushCooldown: 0,
    particles: [],
    shockwaves: [],
    popups: [],
    laserBeams: [],
    lightningArcs: [],
    currentTier: 0,       // -2 Wildcard, -3 Nova Bomb, -4 Magnet
    nextTier: 1,
    holdTier: null,
    holdUsedThisDrop: false,
    spawnRng: Math.random,
    rngState: 0,
    activeSeed: '',
    challengeTarget: 0,
    challengeBeaten: false,
    lastRunStardust: 0,
    aimX: WORLD_W / 2,
    dropTimer: 0,
    comboCount: 0,
    comboTimer: 0,
    feverTimer: 0,
    hitStopTimer: 0,
    timeRemaining: TIME_ATTACK_SECONDS,
    gravFlipCooldown: 20,
    gravTiltTimer: 0,
    gravTiltDir: 0,
    dangerTimer: 0,
    pulseCharge: 50,
    laserMode: false,
    mission: null,
    hazardCooldown: 24,
    windTimer: 0,
    windDir: 1,
    bannerTimer: 0,
    bannerMsg: '',
    bannerStyle: '',
    shakeTime: 0,
    shakeMag: 0,
    ultimateFlash: 0,
    comboGlow: 0,
    comboGlowColor: '#38bdf8',
    freezeTimer: 0,
    meteorTimer: 12,
    a11y: { tierNumbers: false, reduceMotion: false, autoEco: true },
    keys: { left: false, right: false },
    nextId: 1,
    pointerActive: false,
    time: 0,
    codexOpen: false,
    settingsOpen: false,
    tutorialOpen: false,
    activeCodexTab: 'codex',
    wasPlayingBeforeOverlay: false
  };

  // ==========================================
  // 3. PERSISTENCE, I18N, STREAK & COSMETICS
  // ==========================================
  function showToast(msg) {
    toastBarEl.textContent = msg;
    toastBarEl.classList.remove('hidden');
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toastBarEl.classList.add('hidden'), 2400);
  }

  function saveStats() {
    try { localStorage.setItem(KEYS.STATS, JSON.stringify(persistentStats)); } catch (_) {}
  }
  function saveBoard() {
    try { localStorage.setItem(KEYS.BOARD, JSON.stringify(leaderboard)); } catch (_) {}
  }
  function saveDailyBest() {
    try { localStorage.setItem(KEYS.DAILY, JSON.stringify(dailyBest)); } catch (_) {}
  }
  function saveBest() {
    try { localStorage.setItem(KEYS.BEST, String(state.bestScore)); } catch (_) {}
  }
  function saveAudioPrefs() {
    try {
      localStorage.setItem(KEYS.AUDIO, JSON.stringify({
        sfxVol: AudioFX.getSfxVolume(),
        bgmVol: AudioFX.getBgmVolume()
      }));
    } catch (_) {}
  }

  function isSkinUnlocked(skinId) {
    const sk = SKINS.find(s => s.id === skinId);
    if (!sk || !sk.cost) return true;
    return (persistentStats.unlockedSkins || []).includes(skinId);
  }

  function getUpgradeLevel(id) {
    if (state.gameMode === 'daily' || state.gameMode === 'challenge') return 0;
    return Number((persistentStats.upgrades && persistentStats.upgrades[id]) || 0);
  }

  function updateQuestStartUI() {
    if (!questStartBtn) return;
    const q = ensureQuestsToday();
    const d = q.items.filter(i => i.done).length;
    questStartBtn.textContent = `📋 ${t('questTitle')} ${d}/${q.items.length}${d === q.items.length ? ' ✓' : ''}`;
  }

  function updateStartStatsUI() {
    updateQuestStartUI();
    if (stardustStartVal) stardustStartVal.textContent = (persistentStats.stardust || 0).toLocaleString(isEn() ? 'en-US' : 'th-TH');
    if (streakStartVal) streakStartVal.textContent = String(persistentStats.dailyStreak || 0);
    if (dailyBestLabel) dailyBestLabel.textContent = `${t('dailyBest')}: ${dailyBest.score.toLocaleString(isEn() ? 'en-US' : 'th-TH')}`;
  }

  function awardStardust(amount) {
    const add = Math.max(0, Math.floor(amount));
    if (add <= 0) return;
    persistentStats.stardust = (persistentStats.stardust || 0) + add;
    saveStats();
    updateStartStatsUI();
  }

  function recordDailyStreak() {
    const today = getTodayKey();
    if (persistentStats.lastPlayDate === today) return;
    const yesterday = getYesterdayKey();
    if (persistentStats.lastPlayDate === yesterday) {
      persistentStats.dailyStreak = (persistentStats.dailyStreak || 0) + 1;
    } else {
      persistentStats.dailyStreak = 1;
    }
    persistentStats.lastPlayDate = today;
    const bonus = 20 + Math.min(persistentStats.dailyStreak, 7) * 10;
    persistentStats.stardust = (persistentStats.stardust || 0) + bonus;
    saveStats();
    updateStartStatsUI();
    if (persistentStats.dailyStreak >= 3) unlockAchievement('streak_3');
    if (persistentStats.dailyStreak >= 7) unlockAchievement('streak_7');
    showToast(isEn()
      ? `🔥 ${persistentStats.dailyStreak}-day streak! +${bonus} ✨ Stardust`
      : `🔥 เล่นต่อเนื่อง ${persistentStats.dailyStreak} วัน! รับ +${bonus} ✨ ผงดาว`);
  }

  function syncModePillsUI() {
    document.querySelectorAll('.mode-pill').forEach(b => {
      b.classList.toggle('active', b.dataset.mode === state.gameMode);
    });
  }

  function updateChallengeBannerUI() {
    if (!challengeBanner) return;
    const show = state.gameMode === 'challenge' && !!state.activeSeed;
    challengeBanner.classList.toggle('hidden', !show);
    if (show) {
      if (challengePrefix) challengePrefix.textContent = isEn() ? 'Duel' : 'ท้าดวล';
      challengeSeedLabel.textContent = state.activeSeed;
      if (state.challengeTarget > 0) {
        challengeTargetLabel.textContent = isEn()
          ? `Target to beat: ${state.challengeTarget.toLocaleString('en-US')}`
          : `เป้าหมายชนะ: ${state.challengeTarget.toLocaleString('th-TH')} แต้ม`;
        challengeTargetLabel.classList.remove('hidden');
      } else {
        challengeTargetLabel.classList.add('hidden');
      }
    }
  }

  function applyLanguage(lang, persist = true) {
    state.lang = lang === 'en' ? 'en' : 'th';
    rootEl.setAttribute('lang', state.lang);
    if (persist) try { localStorage.setItem(KEYS.LANG, state.lang); } catch (_) {}

    document.querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.getAttribute('data-i18n');
      if (k && I18N[state.lang][k]) el.textContent = I18N[state.lang][k];
    });
    if (seedInput) seedInput.placeholder = t('seedPlaceholder');
    if (langThBtn) langThBtn.classList.toggle('active', state.lang === 'th');
    if (langEnBtn) langEnBtn.classList.toggle('active', state.lang === 'en');

    document.querySelectorAll('[data-mode-name]').forEach(el => {
      const m = GAME_MODES[el.dataset.modeName];
      if (m) el.textContent = isEn() ? m.nameEn : m.name;
    });
    document.querySelectorAll('[data-mode-desc]').forEach(el => {
      const m = GAME_MODES[el.dataset.modeDesc];
      if (m) el.textContent = isEn() ? m.descEn : m.desc;
    });

    const subObj = SKIN_SUBTITLES[state.skin] || SKIN_SUBTITLES.cosmic;
    headerSubEl.textContent = isEn() ? subObj.en : subObj.th;
    if (themeSettingsVal) themeSettingsVal.textContent = state.theme === 'light' ? (isEn() ? 'Light' : 'สว่าง') : (isEn() ? 'Dark' : 'มืด');
    if (ecoSettingsVal) ecoSettingsVal.textContent = state.ecoMode ? (isEn() ? 'ON (35fps)' : 'เปิด (35fps)') : (isEn() ? 'OFF (60fps)' : 'ปิด (60fps)');

    clearResetConfirmLabels();
    if (state.boss) {
      const bArch = BOSS_TYPES.find(x => x.id === state.boss.type);
      if (bArch) state.boss.name = isEn() ? bArch.nameEn : bArch.name;
    }
    if (state.mission) attachMissionLabel(state.mission);
    updateStartStatsUI();
    updateResumeButtonUI();
    updateChallengeBannerUI();
    drawNextPreview();
    drawHoldPreview();
    buildEvolutionBar();
    updateHUD();
    if (state.codexOpen) renderCodexTab();
    if (state.tutorialOpen) renderTutorialStep();
    syncA11yUI();
    updateStartStatsUI();
  }

  function applySkin(skinId) {
    const valid = SKINS.some(s => s.id === skinId) && isSkinUnlocked(skinId);
    state.skin = valid ? skinId : 'cosmic';
    try { localStorage.setItem(KEYS.SKIN, state.skin); } catch (_) {}
    const subObj = SKIN_SUBTITLES[state.skin] || SKIN_SUBTITLES.cosmic;
    headerSubEl.textContent = isEn() ? subObj.en : subObj.th;
    planetSpriteCache.clear();
    buildEvolutionBar();
    drawNextPreview();
    drawHoldPreview();
    updateHUD();
    render();
    if (state.codexOpen) renderCodexTab();
  }

  function recordRunToLeaderboard() {
    if (state.score <= 0) return;
    const now = new Date();
    const yr = isEn() ? now.getFullYear() : (now.getFullYear() + 543);
    const dateStr = `${now.getDate()}/${now.getMonth() + 1}/${yr}`;
    leaderboard.push({
      score: state.score,
      mode: state.gameMode,
      tier: state.highestTier,
      level: state.level,
      date: dateStr
    });
    leaderboard.sort((a, b) => b.score - a.score);
    leaderboard = leaderboard.slice(0, 5);
    saveBoard();

    if (state.gameMode === 'daily') {
      const today = getTodayKey();
      if (dailyBest.date !== today || state.score > dailyBest.score) {
        dailyBest = { date: today, score: state.score };
        saveDailyBest();
      }
      updateStartStatsUI();
    }
  }

  function unlockAchievement(id) {
    if (persistentStats.achievements.includes(id)) return;
    const ach = ACHIEVEMENTS.find(a => a.id === id);
    if (!ach) return;
    persistentStats.achievements.push(id);
    saveStats();
    showToast(`🏅 ${isEn() ? 'Badge:' : 'เหรียญตราใหม่:'} ${ach.icon} ${isEn() ? ach.titleEn : ach.title}`);
  }

  // ==========================================
  // DAILY QUESTS (logic in core.js)
  // ==========================================
  function ensureQuestsToday() {
    const q = CORE.ensureQuests(persistentStats.quests, getTodayKey());
    if (q !== persistentStats.quests) { persistentStats.quests = q; saveStats(); }
    return q;
  }

  function questLabel(q) {
    const en = isEn();
    const n = q.target.toLocaleString(en ? 'en-US' : 'th-TH');
    switch (q.type) {
      case 'merge': return en ? `Merge ${n} times` : `รวมดาว ${n} ครั้ง`;
      case 'combo': return en ? `Hit a x${n} combo` : `ทำคอมโบให้ถึง x${n}`;
      case 'tier': return en ? `Create ${TIERS[q.target].nameEn}` : `สร้าง${TIERS[q.target].name}`;
      case 'score': return en ? `Score ${n} in one run` : `ทำคะแนน ${n} ในรอบเดียว`;
      case 'boss': return en ? `Defeat ${n} boss${q.target > 1 ? 'es' : ''}` : `ปราบบอส ${n} ตัว`;
      case 'mission': return en ? `Complete ${n} mission${q.target > 1 ? 's' : ''}` : `ทำภารกิจท้าทายสำเร็จ ${n} ครั้ง`;
      default: return en ? `Play ${n} games` : `เล่นให้จบ ${n} เกม`;
    }
  }

  function questIcon(type) {
    return { merge: '🪐', combo: '🔥', tier: '🌍', score: '👑', boss: '👾', mission: '🎯', game: '🎮' }[type] || '📋';
  }

  function questEvent(type, value) {
    const q = ensureQuestsToday();
    const done = CORE.applyQuestEvent(q, type, value);
    if (!done.length) return;
    let total = 0;
    for (const d of done) {
      total += d.reward;
      persistentStats.totalQuests = (persistentStats.totalQuests || 0) + 1;
      showToast(`📋 ${isEn() ? 'Quest done' : 'ภารกิจสำเร็จ'}: ${questLabel(d)} (+${d.reward} ✨)`);
    }
    unlockAchievement('quest_first');
    if (persistentStats.totalQuests >= 10) unlockAchievement('quest_10');
    if (CORE.questsAllDone(q) && !q.bonusClaimed) {
      q.bonusClaimed = true;
      total += CORE.QUEST_ALL_BONUS;
      unlockAchievement('quest_day');
      setTimeout(() => showToast(isEn() ? `🎖️ All quests clear! Bonus +${CORE.QUEST_ALL_BONUS} ✨` : `🎖️ ครบทุกภารกิจ! โบนัส +${CORE.QUEST_ALL_BONUS} ✨`), 1400);
    }
    awardStardust(total);
    saveStats();
    if (state.codexOpen && state.activeCodexTab === 'quests') renderCodexTab();
  }

  function renderQuestsTab() {
    const en = isEn();
    const q = ensureQuestsToday();
    const doneCount = q.items.filter(i => i.done).length;
    const loc = en ? 'en-US' : 'th-TH';
    codexContent.innerHTML = `
      <div class="glass-panel rounded-xl p-2 flex items-center justify-between">
        <div class="leading-tight">
          <div class="font-extrabold">${t('questTitle')}</div>
          <div class="muted-text text-[9.5px]">${t('questReset')}</div>
        </div>
        <span class="best-accent font-extrabold tabular-nums">${doneCount} / ${q.items.length}</span>
      </div>
      <div class="space-y-1.5">
        ${q.items.map(i => `
          <div class="glass-panel rounded-xl p-2 ${i.done ? 'border-emerald-400/60' : ''}">
            <div class="flex items-center justify-between gap-2">
              <span class="font-bold truncate">${questIcon(i.type)} ${questLabel(i)}</span>
              <span class="shrink-0 text-[10px] font-extrabold ${i.done ? 'text-emerald-400' : 'best-accent'}">${i.done ? '✓' : ''} +${i.reward} ✨</span>
            </div>
            <div class="quest-bar mt-1.5 ${i.done ? 'done' : ''}" role="progressbar" aria-valuemin="0" aria-valuemax="${i.target}" aria-valuenow="${Math.min(i.progress, i.target)}"><i style="width:${Math.min(100, (i.progress / i.target) * 100).toFixed(1)}%"></i></div>
            <div class="muted-text text-[9px] mt-0.5 tabular-nums text-right">${Math.min(i.progress, i.target).toLocaleString(loc)} / ${i.target.toLocaleString(loc)}</div>
          </div>`).join('')}
      </div>
      <div class="glass-panel rounded-xl p-2 flex items-center justify-between ${q.bonusClaimed ? 'border-amber-400/60' : 'opacity-80'}">
        <span class="font-bold">🎖️ ${t('questBonus')}</span>
        <span class="text-[10px] font-extrabold ${q.bonusClaimed ? 'text-emerald-400' : 'best-accent'}">${q.bonusClaimed ? '✓ ' : ''}+${CORE.QUEST_ALL_BONUS} ✨</span>
      </div>
      <div class="muted-text text-[9.5px] text-center">${en ? `Lifetime quests completed: ${persistentStats.totalQuests || 0}` : `ทำภารกิจประจำวันสะสม: ${persistentStats.totalQuests || 0} ข้อ`}</div>
    `;
  }

  // ==========================================
  // ACCESSIBILITY
  // ==========================================
  function saveA11y() {
    try { localStorage.setItem(KEYS.A11Y, JSON.stringify(state.a11y)); } catch (_) {}
  }

  function syncA11yUI() {
    document.documentElement.classList.toggle('reduce-motion', !!state.a11y.reduceMotion);
    const pairs = [
      [tierNumBtn, tierNumVal, state.a11y.tierNumbers],
      [reduceMotionBtn, reduceMotionVal, state.a11y.reduceMotion],
      [autoEcoBtn, autoEcoVal, state.a11y.autoEco]
    ];
    for (const [btn, val, on] of pairs) {
      if (!btn || !val) continue;
      btn.setAttribute('aria-checked', on ? 'true' : 'false');
      val.textContent = on ? t('on') : t('off');
    }
  }

  function toggleA11y(key) {
    state.a11y[key] = !state.a11y[key];
    saveA11y();
    syncA11yUI();
    if (key === 'reduceMotion' && state.a11y.reduceMotion) { state.shakeTime = 0; state.comboGlow = 0; state.ultimateFlash = 0; }
    render();
  }

  function markTierUnlocked(tierIdx) {
    if (tierIdx < 0) return;
    if (!persistentStats.unlockedTiers.includes(tierIdx)) {
      persistentStats.unlockedTiers.push(tierIdx);
      saveStats();
    }
    if (tierIdx >= 4) unlockAchievement('first_earth');
    if (tierIdx >= 6) unlockAchievement('saturn_ring');
    if (tierIdx >= 8) unlockAchievement('sun_born');
    if (tierIdx >= 9) unlockAchievement('supernova');
  }

  function applyTheme(theme) {
    state.theme = theme === 'light' ? 'light' : 'dark';
    rootEl.setAttribute('data-theme', state.theme);
    sunIcon.classList.toggle('hidden', state.theme === 'light');
    moonIcon.classList.toggle('hidden', state.theme === 'dark');
    if (themeSettingsVal) themeSettingsVal.textContent = state.theme === 'light' ? (isEn() ? 'Light' : 'สว่าง') : (isEn() ? 'Dark' : 'มืด');
    try { localStorage.setItem(KEYS.THEME, state.theme); } catch (_) {}
    render();
  }

  function applyBgmUI(enabled) {
    bgmOnIcon.classList.toggle('hidden', !enabled);
    bgmOffIcon.classList.toggle('hidden', enabled);
  }

  function applyAudioSlidersUI() {
    const sv = Math.round(AudioFX.getSfxVolume() * 100);
    const bv = Math.round(AudioFX.getBgmVolume() * 100);
    if (sfxVolSlider) sfxVolSlider.value = String(sv);
    if (sfxVolLabel) sfxVolLabel.textContent = `${sv}%`;
    if (bgmVolSlider) bgmVolSlider.value = String(bv);
    if (bgmVolLabel) bgmVolLabel.textContent = `${bv}%`;
  }

  function loadSavedPrefs() {
    try {
      const savedLang = localStorage.getItem(KEYS.LANG);
      state.lang = savedLang === 'en' ? 'en' : 'th';

      const savedBest = localStorage.getItem(KEYS.BEST);
      if (savedBest) {
        const parsed = parseInt(savedBest, 10);
        if (!Number.isNaN(parsed) && parsed > 0) state.bestScore = parsed;
      }
      applyTheme(localStorage.getItem(KEYS.THEME) === 'light' ? 'light' : 'dark');

      const savedBgm = localStorage.getItem(KEYS.BGM);
      const bgmOn = savedBgm === null ? true : savedBgm === '1';
      AudioFX.setBgmEnabled(bgmOn, false);
      applyBgmUI(bgmOn);

      const rawAudio = localStorage.getItem(KEYS.AUDIO);
      if (rawAudio) {
        const ap = JSON.parse(rawAudio);
        if (ap && typeof ap === 'object') {
          if (typeof ap.sfxVol === 'number') AudioFX.setSfxVolume(ap.sfxVol);
          if (typeof ap.bgmVol === 'number') AudioFX.setBgmVolume(ap.bgmVol);
        }
      }
      applyAudioSlidersUI();

      const rawStats = localStorage.getItem(KEYS.STATS);
      if (rawStats) {
        const parsed = JSON.parse(rawStats);
        if (parsed && typeof parsed === 'object') {
          const def = createDefaultStats();
          persistentStats = Object.assign(def, parsed, {
            upgrades: Object.assign(def.upgrades, parsed.upgrades && typeof parsed.upgrades === 'object' ? parsed.upgrades : {})
          });
          if (!Array.isArray(persistentStats.unlockedTiers)) persistentStats.unlockedTiers = [0, 1];
          if (!Array.isArray(persistentStats.achievements)) persistentStats.achievements = [];
          if (!Array.isArray(persistentStats.unlockedSkins)) persistentStats.unlockedSkins = [];
          if (!Array.isArray(persistentStats.unlockedArenas) || !persistentStats.unlockedArenas.includes('nebula')) {
            persistentStats.unlockedArenas = ['nebula', ...(Array.isArray(persistentStats.unlockedArenas) ? persistentStats.unlockedArenas : [])];
          }
          if (!Array.isArray(persistentStats.unlockedFx) || !persistentStats.unlockedFx.includes('classic')) {
            persistentStats.unlockedFx = ['classic', ...(Array.isArray(persistentStats.unlockedFx) ? persistentStats.unlockedFx : [])];
          }
          if (typeof persistentStats.stardust !== 'number' || Number.isNaN(persistentStats.stardust)) persistentStats.stardust = 0;
          if (typeof persistentStats.dailyStreak !== 'number' || Number.isNaN(persistentStats.dailyStreak)) persistentStats.dailyStreak = 0;
          if (typeof persistentStats.bestBossRush !== 'number' || Number.isNaN(persistentStats.bestBossRush)) persistentStats.bestBossRush = 0;
          if (typeof persistentStats.totalQuests !== 'number' || Number.isNaN(persistentStats.totalQuests)) persistentStats.totalQuests = 0;
        }
      }

      const rawBoard = localStorage.getItem(KEYS.BOARD);
      if (rawBoard) {
        const parsed = JSON.parse(rawBoard);
        if (Array.isArray(parsed)) leaderboard = parsed.slice(0, 5);
      }
      const rawDaily = localStorage.getItem(KEYS.DAILY);
      if (rawDaily) {
        const parsed = JSON.parse(rawDaily);
        if (parsed && parsed.date === getTodayKey()) dailyBest = parsed;
      }
      const rawA11y = localStorage.getItem(KEYS.A11Y);
      const sysReduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      state.a11y.reduceMotion = sysReduce;
      if (rawA11y) {
        const ap = JSON.parse(rawA11y);
        if (ap && typeof ap === 'object') {
          state.a11y.tierNumbers = !!ap.tierNumbers;
          if (typeof ap.reduceMotion === 'boolean') state.a11y.reduceMotion = ap.reduceMotion;
          if (typeof ap.autoEco === 'boolean') state.a11y.autoEco = ap.autoEco;
        }
      }
      const savedSkin = localStorage.getItem(KEYS.SKIN);
      if (savedSkin) state.skin = savedSkin;
    } catch (_) {
      applyTheme('dark');
    }
    ensureQuestsToday();
    applySkin(state.skin);
    applyLanguage(state.lang, false);
    syncA11yUI();
  }

  function addEnergy(amount) {
    const mult = (amount > 0 && state.feverTimer > 0) ? 1.5 : 1;
    state.pulseCharge = Math.min(MAX_ENERGY, Math.max(0, state.pulseCharge + amount * mult));
  }

  // ==========================================
  // 4. CODEX, SKINS, COSMETICS SHOP & STATS UI
  // ==========================================
  function renderCodexTab() {
    const tab = state.activeCodexTab;
    const en = isEn();
    const fmt = (n) => Number(n || 0).toLocaleString(en ? 'en-US' : 'th-TH');

    if (tab === 'skins') {
      const sd = persistentStats.stardust || 0;
      codexContent.innerHTML = `
        <div class="glass-panel rounded-xl p-2 flex items-center justify-between mb-2">
          <span class="muted-text text-[10.5px]">${en ? 'Live preview matches gameplay' : 'ตัวอย่างตรงกับภาพจริงในสนาม 100%'}</span>
          <span class="best-accent font-extrabold text-xs tabular-nums">✨ ${fmt(sd)}</span>
        </div>
        <div class="space-y-1.5">
          ${SKINS.map(sk => {
            const unlocked = isSkinUnlocked(sk.id);
            const active = state.skin === sk.id;
            const canBuy = !unlocked && sd >= (sk.cost || 0);
            return `
              <button type="button" data-skin="${sk.id}" data-unlocked="${unlocked ? '1' : '0'}"
                class="skin-card ${active ? 'active' : ''} w-full game-btn rounded-2xl p-2 flex items-center justify-between gap-2 text-left">
                <div class="flex items-center gap-2 min-w-0 flex-1">
                  <canvas data-skin-preview="${sk.id}" width="92" height="36" class="w-[70px] h-[28px] shrink-0 rounded-lg bg-black/25"></canvas>
                  <div class="min-w-0 leading-tight">
                    <div class="font-extrabold text-[11.5px] truncate">${sk.icon} ${en ? sk.nameEn : sk.name}</div>
                    <div class="muted-text text-[9.5px] mt-0.5 line-clamp-1">${en ? sk.descEn : sk.desc}</div>
                  </div>
                </div>
                <span class="text-[9.5px] font-extrabold shrink-0 px-2 py-1 rounded-full ${
                  active ? 'bg-cyan-400/25 score-accent border border-cyan-400/50'
                    : unlocked ? 'muted-text bg-black/20'
                    : canBuy ? 'bg-amber-400/25 best-accent border border-amber-400/60'
                    : 'muted-text bg-black/25 opacity-70'
                }">
                  ${active ? (en ? 'Active' : 'ใช้อยู่') : unlocked ? (en ? 'Select' : 'เลือก') : `✨ ${sk.cost}`}
                </span>
              </button>
            `;
          }).join('')}
        </div>
      `;
      codexContent.querySelectorAll('canvas[data-skin-preview]').forEach(cv => {
        const skId = cv.dataset.skinPreview;
        const pctx = cv.getContext('2d');
        pctx.clearRect(0, 0, cv.width, cv.height);
        drawPlanetArt(pctx, 18, 18, 11, 3, 0, state.time, true, false, 0, skId);
        drawPlanetArt(pctx, 46, 18, 12.5, 6, 0, state.time, true, false, 0, skId);
        drawPlanetArt(pctx, 74, 18, 13.5, 9, 0, state.time, true, false, 0, skId);
      });
      codexContent.querySelectorAll('[data-skin]').forEach(btn => {
        btn.addEventListener('click', () => {
          const skId = btn.dataset.skin;
          const sk = SKINS.find(x => x.id === skId);
          if (!sk) return;
          if (!isSkinUnlocked(skId)) {
            if ((persistentStats.stardust || 0) < sk.cost) {
              showToast(en ? `Need ${sk.cost} ✨ Stardust` : `ผงดาวไม่พอ (ต้องใช้ ${sk.cost} ✨)`);
              return;
            }
            persistentStats.stardust -= sk.cost;
            if (!persistentStats.unlockedSkins.includes(skId)) persistentStats.unlockedSkins.push(skId);
            saveStats();
            updateStartStatsUI();
            unlockAchievement('cosmetic_collector');
            AudioFX.playMissionClear();
            showToast(en ? `Unlocked skin "${sk.nameEn}"!` : `ปลดล็อกสกิน "${sk.name}" แล้ว!`);
          } else {
            showToast(en ? `Skin: ${sk.nameEn}` : `🎨 เปลี่ยนสกินเป็น "${sk.name}" แล้ว!`);
          }
          applySkin(skId);
        });
      });
    } else if (tab === 'shop') {
      const sd = persistentStats.stardust || 0;
      const upg = persistentStats.upgrades || {};
      const ownedArenas = new Set(persistentStats.unlockedArenas || ['nebula']);
      const ownedFx = new Set(persistentStats.unlockedFx || ['classic']);

      codexContent.innerHTML = `
        <div class="glass-panel rounded-xl p-2 flex items-center justify-between mb-2">
          <span class="muted-text text-[11px]">${en ? 'Stardust Balance' : 'ผงดาวคงเหลือ'}</span>
          <span class="best-accent font-extrabold text-sm tabular-nums">✨ ${fmt(sd)} ${t('stardustUnit')}</span>
        </div>

        <div class="font-extrabold text-[11px] score-accent px-0.5 mb-1">⚡ ${en ? 'Permanent Upgrades' : 'อัปเกรดถาวร'}</div>
        <div class="px-2 py-1 rounded-xl bg-indigo-500/15 border border-indigo-400/35 text-[9.5px] text-indigo-300 mb-1.5 leading-snug">
          ⚖️ ${en ? 'Upgrades are disabled in Daily & Challenge modes for fair play.' : 'โหมดรายวันและท้าดวลเพื่อนจะปิดผลอัปเกรดอัตโนมัติเพื่อความยุติธรรม'}
        </div>
        <div class="space-y-1.5 mb-3">
          ${UPGRADES.map(u => {
            const lv = Number(upg[u.id] || 0);
            const maxed = lv >= u.max;
            const cost = maxed ? 0 : u.costs[lv];
            const canBuy = !maxed && sd >= cost;
            const dots = Array.from({ length: u.max }, (_, idx) =>
              `<span class="inline-block w-2 h-2 rounded-full ${idx < lv ? 'bg-amber-400' : 'bg-slate-600/60'}"></span>`
            ).join(' ');
            return `
              <div class="glass-panel rounded-xl p-2 flex items-center justify-between gap-2">
                <div class="flex items-start gap-2 min-w-0 flex-1">
                  <span class="w-7 h-7 rounded-lg bg-indigo-500/20 flex items-center justify-center text-sm shrink-0">${u.icon}</span>
                  <div class="min-w-0 leading-tight">
                    <div class="font-extrabold text-[11px] flex items-center gap-1.5">
                      <span class="truncate">${en ? u.nameEn : u.name}</span>
                      <span class="shrink-0 flex items-center gap-0.5">${dots}</span>
                    </div>
                    <div class="muted-text text-[9.5px] mt-0.5">${u.desc(lv, state.lang)}</div>
                  </div>
                </div>
                <button type="button" data-buy-upgrade="${u.id}" ${canBuy ? '' : 'disabled'}
                  class="shrink-0 px-2.5 py-1.5 rounded-xl text-[10px] font-extrabold tabular-nums ${maxed ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40' : canBuy ? 'game-btn-primary' : 'game-btn opacity-50'}">
                  ${maxed ? 'MAX' : `✨ ${cost}`}
                </button>
              </div>
            `;
          }).join('')}
        </div>

        <div class="font-extrabold text-[11px] score-accent px-0.5 mb-1">🌌 ${en ? 'Arena Backdrops' : 'ธีมพื้นหลังสนาม'}</div>
        <div class="grid grid-cols-2 gap-1.5 mb-3">
          ${ARENA_THEMES.map(a => {
            const owned = ownedArenas.has(a.id);
            const active = (persistentStats.arenaTheme || 'nebula') === a.id;
            const canBuy = !owned && sd >= a.cost;
            return `
              <button type="button" data-arena="${a.id}" class="shop-pill ${active ? 'active' : ''} game-btn rounded-xl p-2 text-left flex flex-col gap-1">
                <div class="flex items-center justify-between">
                  <span class="text-base leading-none">${a.icon}</span>
                  <span class="text-[9px] font-extrabold px-1.5 py-0.5 rounded-full ${active ? 'bg-cyan-400/25 score-accent' : owned ? 'muted-text bg-black/20' : canBuy ? 'best-accent bg-amber-400/20' : 'muted-text bg-black/20'}">
                    ${active ? (en ? 'ON' : 'ใช้อยู่') : owned ? (en ? 'Use' : 'เลือก') : `✨${a.cost}`}
                  </span>
                </div>
                <div class="font-extrabold text-[10.5px] leading-tight truncate">${en ? a.nameEn : a.name}</div>
                <div class="muted-text text-[9px] leading-tight line-clamp-1">${en ? a.descEn : a.desc}</div>
              </button>
            `;
          }).join('')}
        </div>

        <div class="font-extrabold text-[11px] score-accent px-0.5 mb-1">💥 ${en ? 'Merge Effects' : 'เอฟเฟกต์รวมดาว'}</div>
        <div class="space-y-1.5">
          ${MERGE_FX.map(fx => {
            const owned = ownedFx.has(fx.id);
            const active = (persistentStats.mergeFx || 'classic') === fx.id;
            const canBuy = !owned && sd >= fx.cost;
            return `
              <button type="button" data-fx="${fx.id}" class="shop-pill ${active ? 'active' : ''} w-full game-btn rounded-xl p-2 flex items-center justify-between gap-2 text-left">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="text-base shrink-0">${fx.icon}</span>
                  <div class="min-w-0 leading-tight">
                    <div class="font-extrabold text-[11px] truncate">${en ? fx.nameEn : fx.name}</div>
                    <div class="muted-text text-[9.5px] truncate">${en ? fx.descEn : fx.desc}</div>
                  </div>
                </div>
                <span class="shrink-0 text-[9.5px] font-extrabold px-2 py-1 rounded-full ${active ? 'bg-cyan-400/25 score-accent' : owned ? 'muted-text bg-black/20' : canBuy ? 'best-accent bg-amber-400/20' : 'muted-text bg-black/20'}">
                  ${active ? (en ? 'Active' : 'ใช้อยู่') : owned ? (en ? 'Use' : 'เลือก') : `✨ ${fx.cost}`}
                </span>
              </button>
            `;
          }).join('')}
        </div>
      `;

      codexContent.querySelectorAll('[data-buy-upgrade]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.buyUpgrade;
          const u = UPGRADES.find(x => x.id === id);
          if (!u) return;
          if (!persistentStats.upgrades) persistentStats.upgrades = {};
          const curLv = Number(persistentStats.upgrades[id] || 0);
          if (curLv >= u.max) return;
          const cost = u.costs[curLv];
          if ((persistentStats.stardust || 0) < cost) return;
          persistentStats.stardust -= cost;
          persistentStats.upgrades[id] = curLv + 1;
          saveStats();
          updateStartStatsUI();
          AudioFX.playMissionClear();
          triggerHaptic(18);
          showToast(en ? `✨ Upgraded "${u.nameEn}" to LV.${curLv + 1}!` : `✨ อัปเกรด "${u.name}" เป็น LV.${curLv + 1} สำเร็จ!`);
          renderCodexTab();
        });
      });
      codexContent.querySelectorAll('[data-arena]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.arena;
          const a = ARENA_THEMES.find(x => x.id === id);
          if (!a) return;
          if (!ownedArenas.has(id)) {
            if ((persistentStats.stardust || 0) < a.cost) {
              showToast(en ? `Need ${a.cost} ✨ Stardust` : `ผงดาวไม่พอ (ต้องใช้ ${a.cost} ✨)`);
              return;
            }
            persistentStats.stardust -= a.cost;
            persistentStats.unlockedArenas.push(id);
            unlockAchievement('cosmetic_collector');
            AudioFX.playMissionClear();
          }
          persistentStats.arenaTheme = id;
          saveStats();
          updateStartStatsUI();
          render();
          renderCodexTab();
          showToast(`${a.icon} ${en ? a.nameEn : a.name}`);
        });
      });
      codexContent.querySelectorAll('[data-fx]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.fx;
          const fx = MERGE_FX.find(x => x.id === id);
          if (!fx) return;
          if (!ownedFx.has(id)) {
            if ((persistentStats.stardust || 0) < fx.cost) {
              showToast(en ? `Need ${fx.cost} ✨ Stardust` : `ผงดาวไม่พอ (ต้องใช้ ${fx.cost} ✨)`);
              return;
            }
            persistentStats.stardust -= fx.cost;
            persistentStats.unlockedFx.push(id);
            unlockAchievement('cosmetic_collector');
            AudioFX.playMissionClear();
          }
          persistentStats.mergeFx = id;
          saveStats();
          updateStartStatsUI();
          renderCodexTab();
          showToast(`${fx.icon} ${en ? fx.nameEn : fx.name}`);
        });
      });
    } else if (tab === 'codex') {
      const unlocked = new Set(persistentStats.unlockedTiers);
      const curSkinObj = SKINS.find(x => x.id === state.skin) || SKINS[0];
      codexContent.innerHTML = `
        <div class="glass-panel rounded-xl p-2 flex items-center justify-between mb-2">
          <span class="muted-text text-[11px]">${en ? 'Skin:' : 'สกิน:'} <strong class="score-accent">${curSkinObj.icon} ${en ? curSkinObj.nameEn : curSkinObj.name}</strong></span>
          <span class="score-accent font-extrabold">${unlocked.size} / ${TIERS.length} ${getSkinUnit()}</span>
        </div>
        <div class="grid grid-cols-2 gap-1.5">
          ${TIERS.map((ti, i) => {
            const known = unlocked.has(i);
            return `
              <div class="glass-panel rounded-xl p-2 flex items-center gap-2 ${known ? '' : 'opacity-55'}">
                ${known
                  ? `<canvas data-codex-tier="${i}" width="64" height="64" class="w-9 h-9 shrink-0"></canvas>`
                  : `<span class="w-9 h-9 rounded-full shrink-0 border border-white/20 bg-slate-800/80 flex items-center justify-center text-xs font-extrabold muted-text">?</span>`}
                <div class="min-w-0 leading-tight">
                  <div class="font-bold truncate">${i + 1}. ${known ? getTierName(i) : '???'}</div>
                  <div class="muted-text text-[10px] truncate">${known ? `+${ti.score} ${en ? 'pts' : 'แต้ม'}` : (en ? 'Undiscovered' : 'ยังไม่ค้นพบ')}</div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
      codexContent.querySelectorAll('canvas[data-codex-tier]').forEach(cv => {
        const idx = Number(cv.dataset.codexTier);
        const pctx = cv.getContext('2d');
        pctx.setTransform(2, 0, 0, 2, 0, 0);
        pctx.clearRect(0, 0, 32, 32);
        drawPlanetArt(pctx, 16, 16, 11.5, idx, 0, state.time, true, false, 0, state.skin);
      });
    } else if (tab === 'quests') {
      renderQuestsTab();
    } else if (tab === 'achievements') {
      const doneSet = new Set(persistentStats.achievements);
      codexContent.innerHTML = `
        <div class="glass-panel rounded-xl p-2 flex items-center justify-between mb-2">
          <span class="muted-text">${en ? 'Badges Unlocked' : 'ปลดล็อกเหรียญตรา'}</span>
          <span class="best-accent font-bold">${doneSet.size} / ${ACHIEVEMENTS.length}</span>
        </div>
        <div class="space-y-1.5">
          ${ACHIEVEMENTS.map(a => {
            const ok = doneSet.has(a.id);
            return `
              <div class="glass-panel rounded-xl p-2 flex items-center gap-2 ${ok ? 'border-amber-400/50' : 'opacity-55'}">
                <span class="w-8 h-8 rounded-xl flex items-center justify-center text-base shrink-0 ${ok ? 'bg-amber-400/20' : 'bg-slate-700/30'}">${a.icon}</span>
                <div class="min-w-0 flex-1 leading-tight">
                  <div class="font-bold flex items-center justify-between gap-1">
                    <span class="truncate">${en ? a.titleEn : a.title}</span>
                    <span class="text-[9.5px] shrink-0 ${ok ? 'text-emerald-400' : 'muted-text'}">${ok ? (en ? '✓ Done' : '✓ สำเร็จ') : (en ? 'Locked' : 'ล็อกอยู่')}</span>
                  </div>
                  <div class="muted-text text-[9.5px] mt-0.5">${en ? a.descEn : a.desc}</div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    } else {
      const rows = leaderboard.length
        ? leaderboard.map((r, i) => {
            const mInfo = GAME_MODES[r.mode] || GAME_MODES.classic;
            const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`;
            return `
              <div class="glass-panel rounded-xl p-2 flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="text-sm font-bold w-6 text-center">${medal}</span>
                  <div class="min-w-0 leading-tight">
                    <div class="score-accent font-extrabold text-sm tabular-nums">${fmt(r.score)}</div>
                    <div class="muted-text text-[9.5px] truncate">${mInfo.icon} ${en ? mInfo.nameEn : mInfo.name} • LV.${r.level} • ${getTierName(r.tier)}</div>
                  </div>
                </div>
                <span class="muted-text text-[9.5px] shrink-0">${r.date}</span>
              </div>
            `;
          }).join('')
        : `<div class="glass-panel rounded-xl p-5 text-center muted-text">${en ? 'No runs yet — finish your first game!' : 'ยังไม่มีประวัติคะแนน ลองเล่นให้จบรอบแรกก่อนนะ!'}</div>`;

      codexContent.innerHTML = `
        <div class="grid grid-cols-2 gap-1.5 mb-1.5 text-center">
          <div class="glass-panel rounded-xl p-2">
            <div class="muted-text text-[9px]">${en ? 'Stardust' : 'ผงดาวสะสม'}</div>
            <div class="best-accent font-extrabold text-sm tabular-nums">✨ ${fmt(persistentStats.stardust)}</div>
          </div>
          <div class="glass-panel rounded-xl p-2">
            <div class="muted-text text-[9px]">${en ? 'Daily Streak' : 'เล่นต่อเนื่อง'}</div>
            <div class="text-orange-400 font-extrabold text-sm tabular-nums">🔥 ${persistentStats.dailyStreak || 0} ${t('dayUnit')}</div>
          </div>
        </div>
        <div class="grid grid-cols-4 gap-1 mb-2 text-center">
          <div class="glass-panel rounded-xl p-1.5">
            <div class="muted-text text-[8.5px]">${en ? 'Combo' : 'คอมโบ'}</div>
            <div class="best-accent font-bold text-xs">x${persistentStats.bestCombo}</div>
          </div>
          <div class="glass-panel rounded-xl p-1.5">
            <div class="muted-text text-[8.5px]">${en ? 'Bosses' : 'ปราบบอส'}</div>
            <div class="text-rose-400 font-bold text-xs tabular-nums">${persistentStats.totalBosses}</div>
          </div>
          <div class="glass-panel rounded-xl p-1.5">
            <div class="muted-text text-[8.5px]">${en ? 'Rush Best' : 'บอสรัช'}</div>
            <div class="text-fuchsia-400 font-bold text-xs tabular-nums">${persistentStats.bestBossRush || 0}</div>
          </div>
          <div class="glass-panel rounded-xl p-1.5">
            <div class="muted-text text-[8.5px]">${en ? 'Daily' : 'รายวัน'}</div>
            <div class="score-accent font-bold text-xs tabular-nums">${fmt(dailyBest.score)}</div>
          </div>
        </div>
        <div class="space-y-1.5">${rows}</div>
        <div class="mt-2 px-2 py-1.5 rounded-xl bg-slate-500/15 muted-text text-[9px] leading-snug">${t('onlineNote')}</div>
      `;
    }
  }

  function pauseForOverlay() {
    if (state.mode === 'playing') {
      state.wasPlayingBeforeOverlay = true;
      state.mode = 'paused';
      state.pointerActive = false;
      state.keys.left = false;
      state.keys.right = false;
    }
  }

  function resumeFromOverlayIfNeeded() {
    if (!state.codexOpen && !state.settingsOpen && !state.tutorialOpen) {
      if (state.wasPlayingBeforeOverlay && state.mode === 'paused') {
        state.mode = 'playing';
        lastTime = performance.now();
      }
      state.wasPlayingBeforeOverlay = false;
    }
  }

  function openCodex(tabName) {
    closeSettings(true);
    state.activeCodexTab = tabName || 'codex';
    pauseForOverlay();
    state.codexOpen = true;
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === state.activeCodexTab);
    });
    renderCodexTab();
    codexModal.classList.remove('hidden');
    if (closeCodexBtn) closeCodexBtn.focus({ preventScroll: true });
  }

  function closeCodex() {
    state.codexOpen = false;
    codexModal.classList.add('hidden');
    resumeFromOverlayIfNeeded();
  }

  // ==========================================
  // 5. SETTINGS, RESET SYSTEM & TUTORIAL
  // ==========================================
  function clearResetConfirmLabels() {
    resetConfirmKey = '';
    if (resetConfirmTimer) { clearTimeout(resetConfirmTimer); resetConfirmTimer = null; }
    [resetSaveBtn, resetRefundBtn, resetAllBtn].forEach(b => b && b.classList.remove('confirming'));
    if (resetSaveLabel) resetSaveLabel.textContent = t('resetSaveBtn');
    if (resetRefundLabel) resetRefundLabel.textContent = t('resetRefundBtn');
    if (resetAllLabel) resetAllLabel.textContent = t('resetAllBtn');
  }

  function openSettings() {
    if (state.codexOpen) { state.codexOpen = false; codexModal.classList.add('hidden'); }
    pauseForOverlay();
    state.settingsOpen = true;
    clearResetConfirmLabels();
    applyAudioSlidersUI();
    if (themeSettingsVal) themeSettingsVal.textContent = state.theme === 'light' ? (isEn() ? 'Light' : 'สว่าง') : (isEn() ? 'Dark' : 'มืด');
    if (ecoSettingsVal) ecoSettingsVal.textContent = state.ecoMode ? (isEn() ? 'ON (35fps)' : 'เปิด (35fps)') : (isEn() ? 'OFF (60fps)' : 'ปิด (60fps)');
    if (langThBtn) langThBtn.classList.toggle('active', state.lang === 'th');
    if (langEnBtn) langEnBtn.classList.toggle('active', state.lang === 'en');
    settingsModal.classList.remove('hidden');
    if (closeSettingsBtn) closeSettingsBtn.focus({ preventScroll: true });
  }

  function closeSettings(skipResume) {
    state.settingsOpen = false;
    settingsModal.classList.add('hidden');
    clearResetConfirmLabels();
    if (!skipResume) resumeFromOverlayIfNeeded();
  }

  function handleResetClick(key, btn, labelEl, actionFn) {
    if (resetConfirmKey !== key) {
      clearResetConfirmLabels();
      resetConfirmKey = key;
      btn.classList.add('confirming');
      labelEl.textContent = t('resetConfirm');
      resetConfirmTimer = setTimeout(clearResetConfirmLabels, 4000);
      return;
    }
    clearResetConfirmLabels();
    actionFn();
  }

  function refundAllUpgrades() {
    let refund = 0;
    const upg = persistentStats.upgrades || {};
    UPGRADES.forEach(u => {
      const lv = Math.min(u.max, Math.max(0, Number(upg[u.id] || 0)));
      for (let i = 0; i < lv; i++) refund += u.costs[i];
      upg[u.id] = 0;
    });
    persistentStats.upgrades = upg;
    if (refund > 0) {
      persistentStats.stardust = (persistentStats.stardust || 0) + refund;
      saveStats();
      updateStartStatsUI();
      AudioFX.playMissionClear();
      showToast(isEn() ? `✨ Refunded +${refund} Stardust!` : `✨ คืนผงดาว +${refund} เรียบร้อย!`);
    } else {
      showToast(isEn() ? 'No upgrades to refund' : 'ยังไม่มีอัปเกรดให้รีเซ็ต');
    }
  }

  function factoryResetAllData() {
    try {
      Object.values(KEYS).forEach(k => localStorage.removeItem(k));
    } catch (_) {}
    persistentStats = createDefaultStats();
    leaderboard = [];
    dailyBest = { date: getTodayKey(), score: 0 };
    state.bestScore = 0;
    state.skin = 'cosmic';
    state.activeSeed = '';
    state.challengeTarget = 0;
    state.gameMode = 'classic';
    AudioFX.setSfxVolume(0.85);
    AudioFX.setBgmVolume(0.70);
    AudioFX.setMuted(false);
    AudioFX.setBgmEnabled(true);
    soundOnIcon.classList.remove('hidden');
    soundOffIcon.classList.add('hidden');
    applyBgmUI(true);
    applyAudioSlidersUI();
    applyTheme('dark');
    applyEcoMode(false, true);
    applySkin('cosmic');
    applyLanguage('th', false);
    closeSettings(true);
    state.wasPlayingBeforeOverlay = false;
    resetGame(false);
    try { history.replaceState(null, '', location.pathname); } catch (_) {}
    showToast('🔄 ล้างข้อมูลทั้งหมดเรียบร้อยแล้ว');
  }

  function renderTutorialStep() {
    const steps = TUTORIAL_STEPS[state.lang] || TUTORIAL_STEPS.th;
    const idx = Math.max(0, Math.min(steps.length - 1, tutStep));
    const s = steps[idx];
    tutIcon.textContent = s.icon;
    tutTitle.textContent = s.title;
    tutBody.textContent = s.body;
    tutDots.innerHTML = steps.map((_, i) =>
      `<span class="inline-block h-2 rounded-full transition-all ${i === idx ? 'w-6 bg-cyan-400' : 'w-2 bg-slate-600'}"></span>`
    ).join('');
    tutBackBtn.style.visibility = idx === 0 ? 'hidden' : 'visible';
    tutNextBtn.textContent = idx === steps.length - 1 ? t('tutDone') : t('tutNext');
  }

  function openTutorial() {
    closeSettings(true);
    pauseForOverlay();
    tutStep = 0;
    state.tutorialOpen = true;
    renderTutorialStep();
    tutorialModal.classList.remove('hidden');
  }

  function closeTutorial() {
    state.tutorialOpen = false;
    tutorialModal.classList.add('hidden');
    try { localStorage.setItem(KEYS.TUTORIAL, '1'); } catch (_) {}
    resumeFromOverlayIfNeeded();
  }

  // ==========================================
  // 6. SHARE SCORE CARD GENERATOR
  // ==========================================
  function openShareCard() {
    const sc = document.createElement('canvas');
    sc.width = 600; sc.height = 800;
    const g = sc.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 600, 800);
    bg.addColorStop(0, '#1e1b4b'); bg.addColorStop(0.5, '#0f172a'); bg.addColorStop(1, '#020617');
    g.fillStyle = bg; g.fillRect(0, 0, 600, 800);

    for (let i = 0; i < 70; i++) {
      g.fillStyle = `rgba(255,255,255,${(0.2 + Math.random() * 0.6).toFixed(2)})`;
      g.beginPath(); g.arc(Math.random() * 600, Math.random() * 800, Math.random() * 2 + 0.6, 0, Math.PI * 2); g.fill();
    }

    g.strokeStyle = 'rgba(125, 211, 252, 0.45)'; g.lineWidth = 4;
    g.beginPath(); g.roundRect(28, 28, 544, 744, 34); g.stroke();

    g.fillStyle = '#67e8f9'; g.font = '800 42px Inter, Prompt, sans-serif'; g.textAlign = 'center';
    g.fillText('COSMIC MERGE', 300, 105);

    const mInfo = GAME_MODES[state.gameMode] || GAME_MODES.classic;
    g.fillStyle = '#cbd5e1'; g.font = '600 22px Prompt, Inter, sans-serif';
    const modeLine = state.gameMode === 'challenge' && state.activeSeed
      ? `${mInfo.icon} #${state.activeSeed} • LV.${state.level}`
      : state.gameMode === 'boss_rush'
        ? `${mInfo.icon} ${isEn() ? mInfo.nameEn : mInfo.name} • 👾 x${state.bossRushKills}`
        : `${mInfo.icon} ${isEn() ? mInfo.nameEn : mInfo.name} • LV.${state.level}`;
    g.fillText(modeLine, 300, 145);

    drawPlanetArt(g, 300, 305, 92, state.highestTier, 0, 0, true, false, 0);

    g.fillStyle = '#f0abfc'; g.font = '700 26px Prompt, Inter, sans-serif';
    g.fillText(`${isEn() ? 'Best Tier' : 'ระดับสูงสุด'}: ${getTierName(state.highestTier)}`, 300, 442);

    g.fillStyle = 'rgba(30, 41, 59, 0.78)';
    g.beginPath(); g.roundRect(70, 480, 460, 170, 26); g.fill();
    g.strokeStyle = 'rgba(148, 163, 184, 0.3)'; g.lineWidth = 2; g.stroke();

    g.fillStyle = '#94a3b8'; g.font = '600 20px Prompt, Inter, sans-serif';
    g.fillText(t('finalScoreLabel'), 300, 522);

    g.fillStyle = '#fde047'; g.font = '800 66px Inter, Prompt, sans-serif';
    g.fillText(state.score.toLocaleString(isEn() ? 'en-US' : 'th-TH'), 300, 596);

    g.fillStyle = '#cbd5e1'; g.font = '500 18px Prompt, Inter, sans-serif';
    g.fillText(`${isEn() ? 'Merges' : 'รวมดาว'} ${state.totalMerges}  •  ${isEn() ? 'Max Combo' : 'คอมโบสูงสุด'} x${state.runBestCombo}`, 300, 634);

    g.fillStyle = '#64748b'; g.font = '500 17px Prompt, Inter, sans-serif';
    g.fillText('COSMIC MERGE v3.0', 300, 725);

    lastShareDataUrl = sc.toDataURL('image/png');
    sharePreviewImg.src = lastShareDataUrl;
    shareModal.classList.remove('hidden');
  }

  function copyScoreText() {
    const mInfo = GAME_MODES[state.gameMode] || GAME_MODES.classic;
    const fmtScore = state.score.toLocaleString(isEn() ? 'en-US' : 'th-TH');
    let text = `🌌 COSMIC MERGE (${isEn() ? mInfo.nameEn : mInfo.name})\n🏆 ${t('score')}: ${fmtScore} (LV.${state.level})\n🪐 ${t('finalTierLabel')}: ${getTierName(state.highestTier)} | 🔥 x${state.runBestCombo}`;
    if (state.gameMode === 'boss_rush') text += ` | 👾 x${state.bossRushKills}`;
    if (state.gameMode === 'challenge' && state.activeSeed) {
      text += `\n⚔️ #${state.activeSeed}\n🔗 ${buildChallengeUrl(state.activeSeed, state.score)}`;
    }
    copyText(text, isEn() ? '📋 Score copied!' : '📋 คัดลอกข้อความคะแนนแล้ว!');
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(successMsg)).catch(() => fallbackCopy(text, successMsg));
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); showToast(successMsg); }
    catch (_) { showToast(isEn() ? 'Copy failed' : 'ไม่สามารถคัดลอกได้อัตโนมัติ'); }
    document.body.removeChild(ta);
  }

  // ==========================================
  // 7. BOSS ARCHETYPES, MISSIONS & AUTO-SAVE
  // ==========================================
  function spawnCosmicBoss(levelOrIndex) {
    if (state.boss || state.gameMode === 'zen') return;
    const isRush = state.gameMode === 'boss_rush';
    const maxHp = isRush ? (3 + state.bossRushKills) : (3 + Math.floor(levelOrIndex / 3));
    const archIdx = isRush
      ? (state.bossRushKills % BOSS_TYPES.length)
      : (Math.max(0, Math.floor(levelOrIndex / 3) - 1) % BOSS_TYPES.length);
    const arch = BOSS_TYPES[archIdx];
    state.boss = {
      type: arch.id,
      name: isEn() ? arch.nameEn : arch.name,
      icon: arch.icon,
      c1: arch.c1,
      c2: arch.c2,
      accent: arch.accent,
      x: WORLD_W / 2,
      y: 175,
      r: 30,
      hp: maxHp,
      maxHp,
      shield: arch.shield || 0,
      maxShield: arch.shield || 0,
      dir: 1,
      speed: arch.speed,
      hitFlash: 0,
      abilityTimer: 5.5,
      abilityActiveTimer: 0,
      enraged: false
    };
    AudioFX.playHazard();
    triggerHaptic([35, 30, 35]);
    const shieldTxt = arch.shield ? (isEn() ? ` • Shield ${arch.shield}` : ` • เกราะ ${arch.shield}`) : '';
    const hint = isEn() ? arch.hintEn : arch.hint;
    showBanner(`${arch.icon} ${state.boss.name} (HP ${maxHp}${shieldTxt}) • ${hint}`, 'bg-rose-600/95 text-white border border-rose-300/80', 3.4);
  }

  function damageBoss(dmg, srcX, srcY, sourceType) {
    const b = state.boss;
    if (!b) return;
    const bdLv = getUpgradeLevel('bossDamage');
    let finalDmg = dmg;
    if ((sourceType === 'laser' && bdLv >= 1) || (sourceType === 'bomb' && bdLv >= 2) || (sourceType === 'ult' && bdLv >= 3)) {
      finalDmg += 1;
    }
    b.hitFlash = 0.25;
    AudioFX.playBossHit();
    triggerHaptic(22);
    state.laserBeams.push({ x1: srcX, y1: srcY, x2: b.x, y2: b.y, life: 0.22, maxLife: 0.22 });

    if (b.shield > 0) {
      const isHeavy = sourceType === 'laser' || sourceType === 'bomb' || sourceType === 'ult' || state.comboCount >= 2 || finalDmg >= 2;
      b.shield = Math.max(0, b.shield - 1);
      spawnBurst(b.x, b.y, '#67e8f9', '#bae6fd', 18);
      if (isHeavy) {
        const hpDmg = Math.max(1, finalDmg - 1);
        b.hp -= hpDmg;
        state.popups.push({ x: b.x, y: b.y - b.r - 12, text: isEn() ? `💥 Break! -${hpDmg}` : `💥 เจาะเกราะ! -${hpDmg}`, color: '#67e8f9', life: 0.9, maxLife: 0.9 });
      } else {
        state.popups.push({ x: b.x, y: b.y - b.r - 12, text: isEn() ? '🛡️ Blocked!' : '🛡️ เกราะรับไว้!', color: '#67e8f9', life: 0.85, maxLife: 0.85 });
        return;
      }
    } else {
      b.hp -= finalDmg;
      spawnBurst(b.x, b.y, '#fb7185', '#fde047', 16);
      state.popups.push({ x: b.x, y: b.y - b.r - 12, text: `-${finalDmg} HP`, color: '#fb7185', life: 0.85, maxLife: 0.85 });
    }

    if (b.hp <= 0) {
      const bx = b.x, by = b.y, bName = b.name || 'Boss';
      state.boss = null;
      persistentStats.totalBosses += 1;
      if (state.gameMode === 'boss_rush') {
        state.bossRushKills += 1;
        state.bossRushCooldown = 1.6;
        if (state.bossRushKills > (persistentStats.bestBossRush || 0)) {
          persistentStats.bestBossRush = state.bossRushKills;
        }
        if (state.bossRushKills >= 3) unlockAchievement('boss_rush_3');
      }
      saveStats();
      unlockAchievement('boss_slayer');
      questEvent('boss', 1);
      if (b.type === 'frost') unlockAchievement('frost_boss');
      state.freezeTimer = 0;

      const sdReward = 35 + state.level * 5;
      awardStardust(sdReward);

      state.hitStopTimer = 0.08;
      state.shakeTime = 0.5;
      state.shakeMag = 9;
      triggerHaptic([40, 35, 70]);
      AudioFX.playUltimate();
      spawnBurst(bx, by, '#fde047', '#f43f5e', 42);
      state.shockwaves.push({ x: bx, y: by, r: 16, maxR: 250, alpha: 1, color: '#fde047' });
      addEnergy(150);
      addScore(1500, bx, by, '#fde047', `🏆 ${bName} +1,500!`);
      showBanner(isEn()
        ? `🏆 Defeated ${bName}! +1,500 • +${sdReward} ✨ • +150%!`
        : `🏆 ปราบ${bName}! +1,500 • +${sdReward} ✨ • +150% พลัง!`,
        'bg-gradient-to-r from-amber-400 to-rose-500 text-slate-950 border border-amber-200', 3.2);
      updateHUD();
    }
  }

  function attachMissionLabel(m) {
    if (!m) return null;
    if (m.type === 'merges') m.label = (obj) => isEn() ? `Merge ${obj.target} times (${obj.progress}/${obj.target})` : `รวมดาว ${obj.target} ครั้ง (${obj.progress}/${obj.target})`;
    else if (m.type === 'tier') m.label = (obj) => isEn() ? `Create ${getTierName(obj.targetTier)}` : `สร้าง ${getTierName(obj.targetTier)}`;
    else if (m.type === 'combo') m.label = (obj) => isEn() ? `Hit x${obj.targetCombo} combo` : `ทำคอมโบ x${obj.targetCombo}`;
    else m.label = () => isEn() ? 'Challenge' : 'ภารกิจท้าทาย';
    return m;
  }

  function generateMission() {
    const idx = state.missionsDone;
    const pool = [
      { type: 'merges', target: 5 + Math.min(8, idx * 2), progress: 0, reward: 250 + idx * 50 },
      { type: 'tier', targetTier: Math.min(7, 3 + Math.floor(idx / 2)), target: 1, progress: 0, reward: 350 + idx * 80 },
      { type: 'combo', targetCombo: idx < 2 ? 2 : 3, target: 1, progress: 0, reward: 300 + idx * 70 }
    ];
    state.mission = attachMissionLabel(pool[idx % pool.length]);
  }

  function saveRunState() {
    if (!((state.mode === 'playing' || state.mode === 'paused') && (state.dropsCount > 0 || state.planets.length > 0))) return;
    try {
      const plainMission = state.mission ? {
        type: state.mission.type, target: state.mission.target,
        targetTier: state.mission.targetTier, targetCombo: state.mission.targetCombo,
        progress: state.mission.progress, reward: state.mission.reward
      } : null;
      const payload = {
        v: 2,
        savedAt: Date.now(),
        dailyDate: state.gameMode === 'daily' ? getTodayKey() : '',
        gameMode: state.gameMode,
        activeSeed: state.activeSeed || '',
        challengeTarget: state.challengeTarget || 0,
        challengeBeaten: !!state.challengeBeaten,
        rngState: state.rngState >>> 0,
        score: state.score,
        level: state.level,
        totalMerges: state.totalMerges,
        dropsCount: state.dropsCount,
        missionsDone: state.missionsDone,
        runBestCombo: state.runBestCombo,
        highestTier: state.highestTier,
        discovered: Array.from(state.discovered),
        currentTier: state.currentTier,
        nextTier: state.nextTier,
        holdTier: state.holdTier,
        holdUsedThisDrop: !!state.holdUsedThisDrop,
        aimX: state.aimX,
        timeRemaining: state.timeRemaining,
        gravFlipCooldown: state.gravFlipCooldown,
        gravTiltTimer: state.gravTiltTimer,
        gravTiltDir: state.gravTiltDir,
        pulseCharge: state.pulseCharge,
        hazardCooldown: state.hazardCooldown,
        windTimer: state.windTimer,
        windDir: state.windDir,
        boss: state.boss ? Object.assign({}, state.boss) : null,
        bossSpawnedLevels: Array.from(state.bossSpawnedLevels),
        bossRushKills: state.bossRushKills || 0,
        bossRushCooldown: state.bossRushCooldown || 0,
        mission: plainMission,
        nextId: state.nextId,
        planets: state.planets.map(p => ({
          id: p.id, tier: p.tier, locked: !!p.locked,
          wildcard: !!p.wildcard, bomb: !!p.bomb, magnet: !!p.magnet,
          x: p.x, y: p.y, vx: p.vx, vy: p.vy, r: p.r, mass: p.mass,
          angle: p.angle, vAngle: p.vAngle, age: p.age
        }))
      };
      localStorage.setItem(KEYS.SAVE, JSON.stringify(payload));
    } catch (_) {}
  }

  function clearSavedRun() {
    try { localStorage.removeItem(KEYS.SAVE); } catch (_) {}
    updateResumeButtonUI();
  }

  function loadSavedRunData() {
    try {
      const raw = localStorage.getItem(KEYS.SAVE);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || (data.v !== 1 && data.v !== 2) || !Array.isArray(data.planets)) return null;
      if (data.gameMode === 'daily' && data.dailyDate !== getTodayKey()) {
        localStorage.removeItem(KEYS.SAVE);
        return null;
      }
      return data;
    } catch (_) {
      return null;
    }
  }

  function updateResumeButtonUI() {
    if (!resumeSavedBtn) return;
    const saved = loadSavedRunData();
    if (!saved) { resumeSavedBtn.classList.add('hidden'); return; }
    const mInfo = GAME_MODES[saved.gameMode] || GAME_MODES.classic;
    const sc = Number(saved.score || 0).toLocaleString(isEn() ? 'en-US' : 'th-TH');
    const lv = Number(saved.level || 1);
    resumeSavedBtn.textContent = `▶ ${t('resume')} (${isEn() ? mInfo.nameEn : mInfo.name} • ${sc} • LV.${lv})`;
    resumeSavedBtn.classList.remove('hidden');
  }

  function restoreSavedRun() {
    const saved = loadSavedRunData();
    if (!saved) { updateResumeButtonUI(); return; }
    AudioFX.unlock();
    state.gameMode = GAME_MODES[saved.gameMode] ? saved.gameMode : 'classic';
    state.activeSeed = saved.activeSeed || '';
    state.challengeTarget = Number(saved.challengeTarget || 0);
    state.challengeBeaten = !!saved.challengeBeaten;
    if (state.gameMode === 'daily' || state.gameMode === 'challenge') {
      state.spawnRng = initSeededRng(saved.rngState || hashSeedString(state.activeSeed || getTodayKey()));
    } else {
      state.spawnRng = Math.random;
      state.rngState = 0;
    }
    state.score = Number(saved.score || 0);
    state.level = Math.max(1, Number(saved.level || 1));
    state.totalMerges = Number(saved.totalMerges || 0);
    state.dropsCount = Number(saved.dropsCount || 0);
    state.missionsDone = Number(saved.missionsDone || 0);
    state.runBestCombo = Number(saved.runBestCombo || 0);
    state.highestTier = Number(saved.highestTier || 0);
    state.discovered = new Set(Array.isArray(saved.discovered) ? saved.discovered : [0, 1]);
    state.currentTier = typeof saved.currentTier === 'number' ? saved.currentTier : 0;
    state.nextTier = typeof saved.nextTier === 'number' ? saved.nextTier : 1;
    state.holdTier = (typeof saved.holdTier === 'number') ? saved.holdTier : null;
    state.holdUsedThisDrop = !!saved.holdUsedThisDrop;
    state.aimX = typeof saved.aimX === 'number' ? saved.aimX : WORLD_W / 2;
    state.timeRemaining = typeof saved.timeRemaining === 'number' ? saved.timeRemaining : TIME_ATTACK_SECONDS;
    state.gravFlipCooldown = typeof saved.gravFlipCooldown === 'number' ? saved.gravFlipCooldown : 20;
    state.gravTiltTimer = Number(saved.gravTiltTimer || 0);
    state.gravTiltDir = Number(saved.gravTiltDir || 0);
    state.pulseCharge = typeof saved.pulseCharge === 'number' ? saved.pulseCharge : 50;
    state.hazardCooldown = typeof saved.hazardCooldown === 'number' ? saved.hazardCooldown : 24;
    state.windTimer = Number(saved.windTimer || 0);
    state.windDir = Number(saved.windDir || 1);
    state.boss = saved.boss ? Object.assign({}, saved.boss) : null;
    state.bossSpawnedLevels = new Set(Array.isArray(saved.bossSpawnedLevels) ? saved.bossSpawnedLevels : []);
    state.bossRushKills = Number(saved.bossRushKills || 0);
    state.bossRushCooldown = Number(saved.bossRushCooldown || 0);
    state.mission = saved.mission ? attachMissionLabel(Object.assign({}, saved.mission)) : null;
    if (!state.mission) generateMission();
    state.nextId = Math.max(1, Number(saved.nextId || 1));
    state.planets = saved.planets.map(p => Object.assign({}, p, { scaleAnim: 1 }));
    state.particles = [];
    state.shockwaves = [];
    state.popups = [];
    state.laserBeams = [];
    state.lightningArcs = [];
    state.dropTimer = 0;
    state.comboCount = 0;
    state.comboTimer = 0;
    state.freezeTimer = 0;
    state.comboGlow = 0;
    state.meteorTimer = 12;
    state.feverTimer = 0;
    state.hitStopTimer = 0;
    state.dangerTimer = 0;
    state.laserMode = false;
    state.bannerTimer = 0;
    state.shakeTime = 0;
    state.ultimateFlash = 0;
    state.keys.left = false;
    state.keys.right = false;
    state.mode = 'playing';

    syncModePillsUI();
    updateChallengeBannerUI();
    startOverlay.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    gameOverOverlay.classList.add('hidden');
    codexModal.classList.add('hidden');
    settingsModal.classList.add('hidden');
    shareModal.classList.add('hidden');
    lastTime = performance.now();
    if (AudioFX.isBgmEnabled()) AudioFX.startBGM();
    buildEvolutionBar();
    drawNextPreview();
    drawHoldPreview();
    updateHUD();
    showToast(isEn() ? '▶ Saved run restored!' : '▶ กู้คืนเกมเดิมเรียบร้อย!');
  }

  function showBanner(msg, styleClass, duration) {
    state.bannerMsg = msg; state.bannerStyle = styleClass; state.bannerTimer = duration;
    updateEventBanner();
  }

  function updateEventBanner() {
    const baseCls = 'pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-2 rounded-xl text-[10px] font-bold text-center leading-tight truncate shadow-lg';
    if (state.laserMode && state.mode === 'playing') {
      eventBannerEl.textContent = isEn() ? '🎯 Tap an orb, rock or boss to fire' : '🎯 แตะดาว หินล็อก หรือบอสเพื่อยิง';
      eventBannerEl.className = `${baseCls} bg-rose-600 text-white border border-rose-300/70`;
      return;
    }
    if (state.gravTiltTimer > 0 && state.mode === 'playing') {
      const arrow = state.gravTiltDir > 0 ? '↘️' : '↙️';
      eventBannerEl.textContent = isEn()
        ? `🧲 Gravity Tilt ${arrow} (${state.gravTiltTimer.toFixed(1)}s)`
        : `🧲 แรงโน้มถ่วงสลับขั้ว! ${arrow} (${state.gravTiltTimer.toFixed(1)}s)`;
      eventBannerEl.className = `${baseCls} bg-fuchsia-600 text-white border border-fuchsia-300/70`;
      return;
    }
    if (state.windTimer > 0 && state.mode === 'playing') {
      const arrow = state.windDir > 0 ? '→→' : '←←';
      eventBannerEl.textContent = isEn()
        ? `💨 Solar Wind ${arrow} (${state.windTimer.toFixed(1)}s)`
        : `💨 พายุสุริยะ! ลมพัด${arrow} (${state.windTimer.toFixed(1)}s)`;
      eventBannerEl.className = `${baseCls} bg-amber-500 text-slate-950 border border-amber-200/80`;
      return;
    }
    if (state.bannerTimer > 0 && state.mode === 'playing') {
      eventBannerEl.textContent = state.bannerMsg;
      eventBannerEl.className = `${baseCls} ${state.bannerStyle}`;
      return;
    }
    eventBannerEl.classList.add('hidden');
  }

  function checkMissionProgress(eventType, value) {
    const m = state.mission;
    if (!m) return;
    let completed = false;
    if (m.type === 'merges' && eventType === 'merge') { m.progress += 1; if (m.progress >= m.target) completed = true; }
    else if (m.type === 'tier' && eventType === 'tier' && value >= m.targetTier) { m.progress = 1; completed = true; }
    else if (m.type === 'combo' && eventType === 'combo' && value >= m.targetCombo) { m.progress = 1; completed = true; }

    if (completed) {
      state.missionsDone += 1;
      persistentStats.totalMissions += 1;
      saveStats();
      if (persistentStats.totalMissions >= 5) unlockAchievement('mission_5');
      questEvent('mission', 1);
      addEnergy(35);
      addScore(m.reward, WORLD_W / 2, WORLD_H * 0.36, '#eab308', `🏆 +${m.reward}!`);
      AudioFX.playMissionClear();
      showBanner(isEn()
        ? `🏆 Mission clear! +${m.reward} & +35% energy`
        : `🏆 ภารกิจสำเร็จ! +${m.reward} แต้ม & +35% พลังงาน`,
        'bg-emerald-500/90 text-slate-950 border border-emerald-200/70', 2.4);
      generateMission();
    }
  }

  function checkLevelUp() {
    let newLevel = 1;
    for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
      if (state.score >= LEVEL_THRESHOLDS[i]) newLevel = i + 1;
    }
    if (newLevel > state.level) {
      state.level = newLevel;
      addEnergy(25);
      if (state.gameMode !== 'zen' && state.gameMode !== 'boss_rush' && state.level % 3 === 0 && !state.bossSpawnedLevels.has(state.level)) {
        state.bossSpawnedLevels.add(state.level);
        spawnCosmicBoss(state.level);
      } else {
        showBanner(isEn() ? `🚀 Level Up LV.${state.level}!` : `🚀 อัปเลเวล LV.${state.level}! ความท้าทายเพิ่มขึ้น`,
          'bg-indigo-500/90 text-white border border-indigo-300/60', 2.4);
        AudioFX.playMissionClear();
      }
    }
  }

  function spawnMeteorRock() {
    if (state.planets.length < 3 || state.planets.filter(p => p.locked).length >= 3) return;
    const r = 22;
    const x = WALL_PAD + r + 15 + Math.random() * (WORLD_W - (WALL_PAD + r + 15) * 2);
    state.planets.push({
      id: state.nextId++, tier: -1, locked: true, wildcard: false,
      x, y: SPAWN_Y + 8, vx: (Math.random() - 0.5) * 30, vy: 90,
      r, mass: r * r * 1.4, angle: 0, vAngle: 0, age: 0, scaleAnim: 1.15
    });
    spawnBurst(x, SPAWN_Y + 8, '#fb923c', '#fde047', 10);
    AudioFX.playHazard();
    showToast(isEn() ? '☄️ Meteor incoming!' : '☄️ อุกกาบาตตก!');
  }

  function triggerRandomHazard() {
    if (state.gameMode === 'zen' || state.level < 2 || state.planets.length < 4 || state.boss) return;
    const lockedCount = state.planets.filter(p => p.locked).length;
    if (lockedCount < 2 && Math.random() < 0.5) {
      const r = 24;
      const x = WALL_PAD + r + 15 + Math.random() * (WORLD_W - (WALL_PAD + r + 15) * 2);
      state.planets.push({
        id: state.nextId++, tier: -1, locked: true, wildcard: false,
        x, y: SPAWN_Y + 8, vx: (Math.random() - 0.5) * 24, vy: 40,
        r, mass: r * r * 1.4, angle: 0, vAngle: 0, age: 0, scaleAnim: 1.15
      });
      AudioFX.playHazard();
      showBanner(isEn() ? '🪨 Locked rock! Merge nearby or laser it' : '🪨 หินล็อกตก! รวมดาวข้างๆ หรือยิงเลเซอร์ทำลาย',
        'bg-orange-600/90 text-white border border-orange-300/60', 2.8);
    } else {
      state.windDir = Math.random() < 0.5 ? -1 : 1;
      state.windTimer = 5.5 + Math.min(2.5, state.level * 0.4);
      AudioFX.playHazard();
      updateEventBanner();
    }
  }

  // ==========================================
  // 8. CANVAS SIZING, PREVIEWS & HUD
  // ==========================================
  function resizeCanvas() {
    const rect = canvasShell.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    dpr = Math.min(window.devicePixelRatio || 1, state.ecoMode ? 1.0 : 1.5);
    planetSpriteCache.clear();
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    scale = Math.min(rect.width / WORLD_W, rect.height / WORLD_H);
    offsetX = (rect.width - WORLD_W * scale) / 2;
    offsetY = (rect.height - WORLD_H * scale) / 2;
    render();
  }

  function buildEvolutionBar() {
    evolutionBar.innerHTML = '';
    TIERS.forEach((ti, i) => {
      const btn = document.createElement('div');
      btn.className = 'tier-dot flex flex-col items-center justify-center cursor-default';
      btn.title = `${i + 1}. ${getTierName(i)} (${ti.score})`;
      const size = Math.min(22, 12 + i * 1.1);
      btn.classList.add(state.discovered.has(i) ? 'discovered' : 'locked');
      const cv = document.createElement('canvas');
      cv.width = Math.ceil(size * 2); cv.height = Math.ceil(size * 2);
      cv.style.width = `${size}px`; cv.style.height = `${size}px`;
      const pctx = cv.getContext('2d');
      pctx.setTransform(2, 0, 0, 2, 0, 0);
      drawPlanetArt(pctx, size / 2, size / 2, size * 0.38, i, 0, state.time, true, false, 0, state.skin);
      btn.appendChild(cv);
      evolutionBar.appendChild(btn);
    });
  }

  function drawNextPreview() {
    const w = 24;
    nextCanvas.width = w * 2; nextCanvas.height = w * 2;
    nextCtx.setTransform(2, 0, 0, 2, 0, 0);
    nextCtx.clearRect(0, 0, w, w);
    const specialType = state.nextTier < 0 ? state.nextTier : 0;
    drawPlanetArt(nextCtx, w / 2, w / 2, 9, specialType ? 0 : state.nextTier, 0, state.time, true, false, specialType);
    nextNameEl.textContent = getTierName(state.nextTier);
  }

  function drawHoldPreview() {
    const w = 24;
    holdCanvas.width = w * 2; holdCanvas.height = w * 2;
    holdCtx.setTransform(2, 0, 0, 2, 0, 0);
    holdCtx.clearRect(0, 0, w, w);
    if (state.holdTier === null) {
      holdCtx.strokeStyle = 'rgba(148,163,184,0.45)';
      holdCtx.lineWidth = 1.5;
      holdCtx.setLineDash([3, 3]);
      holdCtx.beginPath(); holdCtx.arc(w / 2, w / 2, 8, 0, Math.PI * 2); holdCtx.stroke();
      holdCtx.setLineDash([]);
    } else {
      const sp = state.holdTier < 0 ? state.holdTier : 0;
      drawPlanetArt(holdCtx, w / 2, w / 2, 9, sp ? 0 : state.holdTier, 0, state.time, true, false, sp);
    }
    if (holdBtn) {
      holdBtn.classList.toggle('hold-used', state.holdUsedThisDrop);
      holdBtn.disabled = state.mode !== 'playing' || state.holdUsedThisDrop;
    }
  }

  function formatClock(sec) {
    const s = Math.max(0, Math.ceil(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function updateHUD() {
    const loc = isEn() ? 'en-US' : 'th-TH';
    scoreValEl.textContent = state.score.toLocaleString(loc);
    bestValEl.textContent = state.bestScore.toLocaleString(loc);
    levelBadgeEl.textContent = state.gameMode === 'daily'
      ? `📅 LV.${state.level}`
      : state.gameMode === 'challenge'
        ? `⚔️ LV.${state.level}`
        : state.gameMode === 'zen'
          ? `🧘 LV.${state.level}`
          : state.gameMode === 'boss_rush'
            ? `🔥 LV.${state.level}`
            : state.gameMode === 'meteor'
              ? `☄️ LV.${state.level}`
              : state.gameMode === 'lucky'
                ? `🍀 LV.${state.level}`
                : `LV.${state.level}`;

    if (bossRushBadgeEl) {
      const showRush = state.gameMode === 'boss_rush' && state.mode === 'playing';
      bossRushBadgeEl.classList.toggle('hidden', !showRush);
      if (showRush) bossRushBadgeEl.textContent = `👾 x${state.bossRushKills}`;
    }

    if (state.mission) missionTextEl.textContent = state.mission.label(state.mission);

    if (state.gameMode === 'time_attack' && state.mode === 'playing') {
      timerPillEl.classList.remove('hidden');
      timerPillEl.textContent = `⏱️ ${formatClock(state.timeRemaining)}`;
    } else {
      timerPillEl.classList.add('hidden');
    }

    if (state.feverTimer > 0 && state.mode === 'playing') {
      feverBadgeEl.textContent = `🔥 FEVER x2 (${state.feverTimer.toFixed(1)}s)`;
      feverBadgeEl.classList.remove('hidden');
    } else {
      feverBadgeEl.classList.add('hidden');
    }

    if (state.comboCount >= 2 && state.comboTimer > 0) {
      comboBadgeEl.textContent = `COMBO x${state.comboCount}`;
      comboBadgeEl.classList.remove('hidden');
    } else {
      comboBadgeEl.classList.add('hidden');
    }

    const pct = Math.min(MAX_ENERGY, Math.round(state.pulseCharge));
    pulseBar.style.width = `${Math.min(100, pct)}%`;
    pulseBarOver1.style.width = `${Math.min(100, Math.max(0, pct - 100))}%`;
    pulseBarOver2.style.width = `${Math.min(100, Math.max(0, pct - 200))}%`;
    pulseStatus.textContent = `${pct}%`;

    if (pct > 100) {
      overchargeTag.classList.remove('hidden');
      overchargeTag.textContent = pct >= 200 ? (isEn() ? 'MAX' : 'MAX สำรอง') : (isEn() ? 'OVER' : 'ล้นเกจ');
    } else {
      overchargeTag.classList.add('hidden');
    }

    const playing = state.mode === 'playing';
    const hasTargets = state.planets.length > 0 || state.boss !== null;
    swapBtn.disabled = !(playing && pct >= COST_SWAP);
    pulseBtn.disabled = !(playing && pct >= COST_PULSE);
    laserBtn.disabled = !(playing && (pct >= COST_LASER || state.laserMode) && hasTargets);
    const ultReady = playing && pct >= COST_ULT_MIN && hasTargets;
    ultBtn.disabled = !ultReady;

    if (holdBtn) holdBtn.disabled = !(playing && !state.holdUsedThisDrop && !state.laserMode);

    pulseBtn.classList.toggle('pulse-ready', playing && pct >= COST_PULSE && !state.laserMode && !ultReady);
    ultBtn.classList.toggle('ult-ready', ultReady);
    ultBtnCost.textContent = ultReady
      ? (pct >= 260 ? 'MAX Lv3!' : pct >= 180 ? 'Lv2!' : (isEn() ? 'ALL' : 'หมดหลอด'))
      : '100%+';

    canvasShell.classList.toggle('laser-active', playing && state.laserMode);
    canvasShell.classList.toggle('fever-active', playing && state.feverTimer > 0 && !state.laserMode);

    if (state.laserMode) {
      laserBtnLabel.textContent = isEn() ? '❌ Cancel' : '❌ ยกเลิก';
      laserBtnCost.textContent = isEn() ? 'Tap' : 'แตะเป้า';
      laserBtn.classList.add('border-rose-500', 'ring-1', 'ring-rose-400');
    } else {
      laserBtnLabel.textContent = t('skillLaser');
      laserBtnCost.textContent = `${COST_LASER}%`;
      laserBtn.classList.remove('border-rose-500', 'ring-1', 'ring-rose-400');
    }

    if (!playing) AudioFX.setBgmMood('normal');
    else if (state.boss || state.dangerTimer > 0.25 || (state.gameMode === 'time_attack' && state.timeRemaining <= 20)) AudioFX.setBgmMood('danger');
    else if (state.feverTimer > 0) AudioFX.setBgmMood('fever');
    else AudioFX.setBgmMood('normal');

    updateEventBanner();
  }

  // ==========================================
  // 9. GAME FLOW, HOLD SLOT & SKILLS
  // ==========================================
  function pickSpawnTier() {
    const rng = state.spawnRng;
    if (state.dropsCount >= 5) {
      if (state.dropsCount % 22 === 0) return -3;
      if (state.dropsCount % 16 === 0) return -2;
      const luck = getUpgradeLevel('specialLuck') * 0.015 + (state.gameMode === 'lucky' ? 0.03 : 0);
      const sp = rng();
      if (sp < 0.055 + luck) return -2;
      if (state.dropsCount >= 7 && sp < 0.105 + luck * 2) return -3;
      if (state.dropsCount >= 6 && sp < 0.155 + luck * 3) return -4;
    }
    const maxSpawn = Math.min(4, Math.max(2, state.highestTier + (state.level >= 3 ? 1 : 0)));
    const r = rng();
    if (maxSpawn <= 2) return r < 0.62 ? 0 : 1;
    if (maxSpawn === 3) return r < 0.42 ? 0 : r < 0.78 ? 1 : 2;
    return r < 0.32 ? 0 : r < 0.62 ? 1 : r < 0.85 ? 2 : 3;
  }

  function getCurrentRadius() {
    if (state.currentTier === -2 || state.currentTier === -3 || state.currentTier === -4) return 21;
    return TIERS[state.currentTier].r;
  }

  function clampAim(x) {
    const r = getCurrentRadius();
    return Math.max(WALL_PAD + r + 2, Math.min(WORLD_W - WALL_PAD - r - 2, x));
  }

  function computeAimLanding(ax, curR) {
    let bestY = FLOOR_Y - curR;
    let hitPlanet = null;
    for (const p of state.planets) {
      const dx = ax - p.x;
      const sumR = p.r + curR;
      if (Math.abs(dx) < sumR) {
        const dy = Math.sqrt(Math.max(0, sumR * sumR - dx * dx));
        const candY = p.y - dy;
        if (candY < bestY) {
          bestY = candY;
          hitPlanet = p;
        }
      }
    }
    const clampedY = Math.max(SPAWN_Y, bestY);
    const willMerge = state.currentTier !== -3 && !!hitPlanet && (
      (!hitPlanet.locked && hitPlanet.tier === state.currentTier && state.currentTier >= 0) ||
      state.currentTier === -2 || state.currentTier === -4 ||
      hitPlanet.wildcard || hitPlanet.magnet
    );
    return { y: clampedY, hitPlanet, willMerge };
  }

  function triggerHoldSwap() {
    if (state.mode !== 'playing' || state.holdUsedThisDrop || state.laserMode) return;
    AudioFX.unlock();
    AudioFX.playHold();
    triggerHaptic(12);
    if (state.holdTier === null) {
      state.holdTier = state.currentTier;
      state.currentTier = state.nextTier;
      state.nextTier = pickSpawnTier();
    } else {
      const tmp = state.currentTier;
      state.currentTier = state.holdTier;
      state.holdTier = tmp;
    }
    state.holdUsedThisDrop = true;
    state.aimX = clampAim(state.aimX);
    state.popups.push({ x: state.aimX, y: SPAWN_Y + 34, text: isEn() ? '📦 Held!' : '📦 เก็บดาว!', color: '#38bdf8', life: 0.75, maxLife: 0.75 });
    drawNextPreview();
    drawHoldPreview();
    updateHUD();
    saveRunState();
  }

  function resetGame(startImmediately) {
    state.score = 0;
    state.level = 1;
    state.totalMerges = 0;
    state.dropsCount = 0;
    state.missionsDone = 0;
    state.runBestCombo = 0;
    state.highestTier = 0;
    state.discovered = new Set([0, 1]);
    state.planets = [];
    state.boss = null;
    state.bossSpawnedLevels = new Set();
    state.bossRushKills = 0;
    state.bossRushCooldown = 0;
    state.particles = [];
    state.shockwaves = [];
    state.popups = [];
    state.laserBeams = [];
    state.lightningArcs = [];
    if (state.gameMode === 'daily') {
      state.spawnRng = createDailyRng();
    } else if (state.gameMode === 'challenge') {
      if (!state.activeSeed) state.activeSeed = generateChallengeCode();
      state.spawnRng = initSeededRng(hashSeedString(state.activeSeed));
    } else {
      state.spawnRng = Math.random;
      state.rngState = 0;
    }
    state.challengeBeaten = false;
    state.lastRunStardust = 0;
    state.currentTier = 0;
    state.nextTier = 1;
    state.holdTier = null;
    state.holdUsedThisDrop = false;
    state.aimX = WORLD_W / 2;
    state.dropTimer = 0;
    state.comboCount = 0;
    state.comboTimer = 0;
    state.freezeTimer = 0;
    state.comboGlow = 0;
    state.meteorTimer = 12;
    state.feverTimer = 0;
    state.hitStopTimer = 0;
    state.timeRemaining = TIME_ATTACK_SECONDS;
    state.gravFlipCooldown = 20;
    state.gravTiltTimer = 0;
    state.gravTiltDir = 0;
    state.dangerTimer = 0;
    state.pulseCharge = 50 + getUpgradeLevel('startEnergy') * 15;
    state.laserMode = false;
    state.hazardCooldown = 26;
    state.windTimer = 0;
    state.bannerTimer = 0;
    state.shakeTime = 0;
    state.shakeMag = 0;
    state.ultimateFlash = 0;
    state.pointerActive = false;
    state.keys.left = false;
    state.keys.right = false;
    state.mode = startImmediately ? 'playing' : 'start';

    generateMission();
    syncModePillsUI();
    updateChallengeBannerUI();
    startOverlay.classList.toggle('hidden', startImmediately);
    pauseOverlay.classList.add('hidden');
    gameOverOverlay.classList.add('hidden');
    codexModal.classList.add('hidden');
    settingsModal.classList.add('hidden');
    shareModal.classList.add('hidden');

    if (startImmediately) {
      clearSavedRun();
      persistentStats.totalGames += 1;
      saveStats();
      recordDailyStreak();
      if (state.gameMode === 'boss_rush') {
        spawnCosmicBoss(1);
      }
      if (AudioFX.isBgmEnabled()) AudioFX.startBGM();
    } else {
      AudioFX.stopBGM();
      updateResumeButtonUI();
    }

    buildEvolutionBar();
    drawNextPreview();
    drawHoldPreview();
    updateHUD();
  }

  function dropCurrentPlanet() {
    if (state.mode !== 'playing' || state.dropTimer > 0 || state.laserMode || state.freezeTimer > 0) return;
    AudioFX.unlock();
    triggerHaptic(10);
    const isWild = state.currentTier === -2;
    const isBomb = state.currentTier === -3;
    const isMagnet = state.currentTier === -4;
    const r = getCurrentRadius();
    const x = clampAim(state.aimX);

    state.planets.push({
      id: state.nextId++, tier: state.currentTier, locked: false,
      wildcard: isWild, bomb: isBomb, magnet: isMagnet,
      x, y: SPAWN_Y, vx: (Math.random() - 0.5) * 10, vy: 25,
      r, mass: r * r, angle: 0, vAngle: 0, age: 0, scaleAnim: 1
    });

    state.dropsCount += 1;
    state.holdUsedThisDrop = false;
    AudioFX.playDrop();
    state.dropTimer = DROP_COOLDOWN;
    state.currentTier = state.nextTier;
    state.nextTier = pickSpawnTier();
    state.aimX = clampAim(state.aimX);
    drawNextPreview();
    drawHoldPreview();
    updateHUD();
    saveRunState();
  }

  function triggerSwapHelper() {
    if (state.mode !== 'playing' || state.pulseCharge < COST_SWAP) return;
    AudioFX.unlock(); triggerHaptic(15); state.laserMode = false;
    addEnergy(-COST_SWAP);
    if (state.currentTier === state.nextTier && state.currentTier !== -2) state.currentTier = state.currentTier === 0 ? 1 : 0;
    else { const tmp = state.currentTier; state.currentTier = state.nextTier; state.nextTier = tmp; }
    state.aimX = clampAim(state.aimX);
    AudioFX.playSwap();
    state.popups.push({ x: state.aimX, y: SPAWN_Y + 34, text: isEn() ? '🔄 Swapped!' : '🔄 สลับดาว!', color: '#06b6d4', life: 0.9, maxLife: 0.9 });
    drawNextPreview(); updateHUD();
  }

  function triggerCosmicPulse() {
    if (state.mode !== 'playing' || state.pulseCharge < COST_PULSE) return;
    AudioFX.unlock(); triggerHaptic(22); state.laserMode = false;
    addEnergy(-COST_PULSE);
    state.shakeTime = 0.32; state.shakeMag = 6.5;
    AudioFX.playPulse();

    const modes = ['up', 'left', 'right'];
    const dir = modes[Math.floor(Math.random() * modes.length)];
    let originX = WORLD_W / 2, originY = FLOOR_Y - 20, waveColor = '#38bdf8', label = isEn() ? '⚡ Pulse UP ⬆️' : '⚡ คลื่นเขย่าตรงๆ ⬆️';
    if (dir === 'left') { originX = WORLD_W - WALL_PAD - 8; originY = WORLD_H * 0.62; waveColor = '#818cf8'; label = isEn() ? '⚡ Pulse LEFT ⬅️' : '⚡ คลื่นเขย่าทางซ้าย ⬅️'; }
    else if (dir === 'right') { originX = WALL_PAD + 8; originY = WORLD_H * 0.62; waveColor = '#c084fc'; label = isEn() ? '⚡ Pulse RIGHT ➡️' : '⚡ คลื่นเขย่าทางขวา ➡️'; }

    state.shockwaves.push({ x: originX, y: originY, r: 16, maxR: WORLD_W * 1.18, alpha: 0.9, color: waveColor });
    for (const p of state.planets) {
      if (dir === 'up') {
        p.vy = clampNum(p.vy - (350 + Math.random() * 120), -MAX_VEL, MAX_VEL);
        p.vx = clampNum(p.vx + (Math.random() - 0.5) * 90, -MAX_VEL, MAX_VEL);
      } else if (dir === 'left') {
        p.vx = clampNum(p.vx - (310 + Math.random() * 110), -MAX_VEL, MAX_VEL);
        p.vy = clampNum(p.vy - (190 + Math.random() * 85), -MAX_VEL, MAX_VEL);
      } else {
        p.vx = clampNum(p.vx + (310 + Math.random() * 110), -MAX_VEL, MAX_VEL);
        p.vy = clampNum(p.vy - (190 + Math.random() * 85), -MAX_VEL, MAX_VEL);
      }
    }
    state.popups.push({ x: WORLD_W / 2, y: WORLD_H * 0.48, text: label, color: waveColor, life: 1.05, maxLife: 1.05 });
    updateHUD();
  }

  function toggleLaserMode() {
    if (state.mode !== 'playing') return;
    AudioFX.unlock();
    if (state.laserMode) { state.laserMode = false; updateHUD(); return; }
    if (state.pulseCharge < COST_LASER || (state.planets.length === 0 && !state.boss)) return;
    state.laserMode = true; updateHUD();
  }

  function fireLaserAt(wx, wy) {
    if (state.boss && Math.hypot(state.boss.x - wx, state.boss.y - wy) <= state.boss.r + 18) {
      state.laserMode = false; addEnergy(-COST_LASER); AudioFX.playLaser();
      damageBoss(2, WORLD_W / 2, 20, 'laser'); updateHUD(); return;
    }
    let targetIdx = -1, bestDist = Infinity;
    for (let i = 0; i < state.planets.length; i++) {
      const p = state.planets[i];
      const d = Math.hypot(p.x - wx, p.y - wy);
      if (d <= p.r + 14 && d < bestDist) { bestDist = d; targetIdx = i; }
    }
    if (targetIdx === -1) return;

    const target = state.planets[targetIdx];
    state.planets.splice(targetIdx, 1);
    state.laserMode = false; addEnergy(-COST_LASER);
    state.shakeTime = 0.22; state.shakeMag = 5; triggerHaptic(20); AudioFX.playLaser();

    state.laserBeams.push({ x1: WORLD_W / 2, y1: 20, x2: target.x, y2: target.y, life: 0.28, maxLife: 0.28 });
    const c1 = target.locked ? '#fb923c' : (target.tier < 0 ? '#38bdf8' : TIERS[target.tier].c1);
    spawnBurst(target.x, target.y, c1, '#f43f5e', 24);
    state.shockwaves.push({ x: target.x, y: target.y, r: 10, maxR: target.r * 2.2, alpha: 0.9, color: '#fb7185' });
    if (target.locked) addScore(200, target.x, target.y, '#f97316', isEn() ? '🎯 Rock cleared +200' : '🎯 สลายหินล็อก +200');
    else state.popups.push({ x: target.x, y: target.y, text: isEn() ? '🎯 Zapped!' : '🎯 สลายดาว!', color: '#f43f5e', life: 0.9, maxLife: 0.9 });
    updateHUD();
  }

  function triggerUltimate() {
    if (state.mode !== 'playing' || state.pulseCharge < COST_ULT_MIN || (state.planets.length === 0 && !state.boss)) return;
    AudioFX.unlock(); state.laserMode = false;

    const spent = state.pulseCharge;
    state.pulseCharge = 0;
    persistentStats.totalUlts += 1; saveStats();
    if (persistentStats.totalUlts >= 3) unlockAchievement('ult_master');

    const powerTier = spent >= 260 ? 3 : spent >= 180 ? 2 : 1;
    const maxPurgeTier = powerTier === 3 ? 3 : powerTier === 2 ? 2 : 1;
    const upgradeCount = powerTier >= 2 ? 2 : 1;

    state.dangerTimer = 0; state.windTimer = 0; state.gravTiltTimer = 0;
    state.hitStopTimer = 0.08; state.shakeTime = 0.55; state.shakeMag = 10; state.ultimateFlash = 0.9;
    triggerHaptic([35, 35, 65]); AudioFX.playUltimate();

    if (state.boss) damageBoss(3, WORLD_W / 2, WORLD_H * 0.55, 'ult');

    state.shockwaves.push({ x: WORLD_W / 2, y: WORLD_H * 0.55, r: 18, maxR: WORLD_W * 1.4, alpha: 1.0, color: '#fbbf24' });
    state.shockwaves.push({ x: WORLD_W / 2, y: WORLD_H * 0.55, r: 8, maxR: WORLD_W * 1.15, alpha: 0.95, color: '#e879f9' });

    let clearedCount = 0, bonusPts = 0;
    for (let i = state.planets.length - 1; i >= 0; i--) {
      const p = state.planets[i];
      if (p.locked || (p.tier >= 0 && p.tier <= maxPurgeTier)) {
        state.planets.splice(i, 1);
        clearedCount += 1;
        const c1 = p.locked ? '#fb923c' : TIERS[p.tier].c1;
        spawnBurst(p.x, p.y, c1, '#e879f9', 16);
        bonusPts += p.locked ? 250 : TIERS[p.tier].score * 2;
      }
    }

    const candidates = state.planets.filter(p => !p.locked && p.tier >= 0 && p.tier < TIERS.length - 1).sort((a, b) => b.tier - a.tier);
    const upgradedNames = [];
    for (let u = 0; u < Math.min(upgradeCount, candidates.length); u++) {
      const p = candidates[u];
      p.tier += 1;
      const nt = TIERS[p.tier];
      p.r = nt.r; p.mass = nt.r * nt.r;
      p.x = Math.max(WALL_PAD + p.r, Math.min(WORLD_W - WALL_PAD - p.r, p.x));
      p.y = Math.min(FLOOR_Y - p.r, p.y);
      p.vy = -95; p.scaleAnim = 1.3;
      if (p.tier > state.highestTier) state.highestTier = p.tier;
      if (!state.discovered.has(p.tier)) { state.discovered.add(p.tier); buildEvolutionBar(); }
      markTierUnlocked(p.tier);
      bonusPts += nt.score;
      upgradedNames.push(getTierName(p.tier));
      spawnBurst(p.x, p.y, nt.c1, '#fde047', 26);
      state.popups.push({ x: p.x, y: p.y - p.r * 0.5, text: `⬆ ${getTierName(p.tier)}!`, color: '#fde047', life: 1.25, maxLife: 1.25 });
      checkMissionProgress('tier', p.tier);
    }

    if (bonusPts > 0) addScore(bonusPts, WORLD_W / 2, WORLD_H * 0.42, '#f0abfc', `🌌 COSMIC NOVA +${bonusPts}`);
    showBanner(isEn()
      ? `🌌 Nova Lv.${powerTier}! Cleared ${clearedCount}${upgradedNames[0] ? ` & upgraded ${upgradedNames[0]}` : ''}`
      : `🌌 อัลติเมท Lv.${powerTier}! ล้าง ${clearedCount} ดวง${upgradedNames[0] ? ` & อัปเกรด ${upgradedNames[0]}` : ''}`,
      'bg-gradient-to-r from-amber-400 via-fuchsia-500 to-indigo-500 text-white border border-amber-200/80', 3.2);
    updateHUD();
  }

  function triggerGameOver(reason) {
    state.mode = 'gameover';
    state.laserMode = false;
    state.pointerActive = false;
    state.keys.left = false;
    state.keys.right = false;
    clearSavedRun();
    AudioFX.stopBGM();
    AudioFX.playGameOver();

    let isNewBest = false;
    if (state.score > state.bestScore) { state.bestScore = state.score; saveBest(); isNewBest = true; }
    const runSd = state.score >= 100 ? Math.max(5, Math.floor(state.score / 250)) : 0;
    state.lastRunStardust = runSd;
    awardStardust(runSd);

    let beatChallenge = false;
    if (state.gameMode === 'challenge' && state.challengeTarget > 0 && state.score > state.challengeTarget) {
      beatChallenge = true;
      state.challengeBeaten = true;
      unlockAchievement('challenge_win');
    }
    recordRunToLeaderboard();
    questEvent('game', 1);
    updateHUD();

    const loc = isEn() ? 'en-US' : 'th-TH';
    const mInfo = GAME_MODES[state.gameMode] || GAME_MODES.classic;
    gameOverTitle.textContent = reason === 'time_up' ? t('timeUp') : t('gameOver');
    gameOverSub.textContent = reason === 'time_up' ? t('timeUpSub') : t('overflowSub');
    newBestTag.classList.toggle('hidden', !isNewBest);
    challengeWinTag.classList.toggle('hidden', !beatChallenge);
    finalScoreEl.textContent = state.score.toLocaleString(loc);
    finalLevelEl.textContent = `${isEn() ? mInfo.nameEn : mInfo.name} • LV.${state.level}`;
    finalTierEl.textContent = getTierName(state.highestTier);
    finalMergesEl.textContent = `${state.totalMerges} / x${state.runBestCombo}`;
    if (finalBossRushRow) {
      finalBossRushRow.classList.toggle('hidden', state.gameMode !== 'boss_rush');
      finalBossRushVal.textContent = String(state.bossRushKills);
    }
    finalStardustEl.textContent = `+${runSd.toLocaleString(loc)} ✨`;
    gameOverOverlay.classList.remove('hidden');
  }

  function togglePause() {
    if (state.tutorialOpen) { closeTutorial(); return; }
    if (state.settingsOpen) { closeSettings(); return; }
    if (state.codexOpen) { closeCodex(); return; }
    if (state.mode === 'playing') {
      state.mode = 'paused'; state.laserMode = false; state.pointerActive = false; state.keys.left = false; state.keys.right = false;
      saveRunState();
      AudioFX.stopBGM();
      const mInfo = GAME_MODES[state.gameMode] || GAME_MODES.classic;
      pauseModeLabel.textContent = `${mInfo.icon} ${isEn() ? mInfo.nameEn : mInfo.name}`;
      updateHUD();
      pauseOverlay.classList.remove('hidden');
    } else if (state.mode === 'paused') {
      state.mode = 'playing';
      pauseOverlay.classList.add('hidden');
      lastTime = performance.now();
      if (AudioFX.isBgmEnabled()) AudioFX.startBGM();
      updateHUD();
    }
  }

  // ==========================================
  // 10. PHYSICS & MERGE FX LOOP
  // ==========================================
  function triggerShake(mag, dur) {
    if (state.a11y.reduceMotion) return;
    state.shakeMag = Math.max(state.shakeMag, mag);
    state.shakeTime = Math.max(state.shakeTime, dur);
  }

  function spawnBurst(x, y, color1, color2, count, forceShape) {
    const fxMode = persistentStats.mergeFx || 'classic';
    const maxP = state.ecoMode ? 18 : 44;
    if (state.particles.length >= maxP) return;
    const actualCount = state.ecoMode ? Math.max(4, Math.round(count * 0.45)) : Math.min(count, 18);
    const shape = forceShape || (fxMode === 'starburst' ? 'star' : 'sq');
    const prismColors = ['#f43f5e', '#fb923c', '#fde047', '#4ade80', '#38bdf8', '#a855f7'];
    for (let i = 0; i < actualCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 210;
      const col = fxMode === 'prism'
        ? prismColors[i % prismColors.length]
        : (fxMode === 'starburst' && i % 2 === 0 ? '#fde047' : (i % 2 === 0 ? color1 : color2));
      state.particles.push({
        x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        r: shape === 'star' ? (3.5 + Math.random() * 3) : (2 + Math.random() * 3),
        color: col, shape, life: 0.42 + Math.random() * 0.35, maxLife: 0.77
      });
    }
  }

  function announceCombo(rank, x, y) {
    const label = `${isEn() ? rank.en : rank.th} x${state.comboCount}`;
    state.popups.push({
      x: WORLD_W / 2, y: WORLD_H * 0.3 - Math.min(40, state.comboCount * 2), text: label,
      color: rank.color, life: 1.15, maxLife: 1.15, size: rank.size
    });
    spawnBurst(x, y, rank.color, '#ffffff', 10 + state.comboCount * 2, 'star');
    if (state.comboCount >= 5) {
      state.shockwaves.push({ x, y, r: 12, maxR: 150 + state.comboCount * 8, alpha: 0.9, color: rank.color });
      triggerHaptic([20, 20, 40]);
    }
    if (!state.a11y.reduceMotion) {
      state.comboGlow = Math.min(1, 0.45 + state.comboCount * 0.07);
      state.comboGlowColor = rank.color;
      if (state.comboCount >= 5) triggerShake(Math.min(8, 2 + state.comboCount * 0.6), 0.22);
    }
  }

  function addScore(points, x, y, color, label) {
    const finalPts = state.feverTimer > 0 ? points * 2 : points;
    state.score += finalPts;
    if (state.score > state.bestScore) { state.bestScore = state.score; saveBest(); }
    if (state.score >= 5000) unlockAchievement('score_5k');
    if (state.gameMode === 'daily' && state.score >= 1500) unlockAchievement('daily_hero');
    if (state.gameMode === 'zen' && state.score >= 3000) unlockAchievement('zen_3k');
    if (state.gameMode === 'meteor' && state.score >= 2000) unlockAchievement('meteor_2k');
    questEvent('score', state.score);
    state.popups.push({ x, y, text: label || `+${finalPts}`, color, life: 0.95, maxLife: 0.95 });
    checkLevelUp();
  }

  function stepPhysics(dt) {
    if (state.hitStopTimer > 0) {
      state.hitStopTimer = Math.max(0, state.hitStopTimer - dt);
      if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);
      if (state.ultimateFlash > 0) state.ultimateFlash = Math.max(0, state.ultimateFlash - dt * 1.8);
      return;
    }

    const moveSpeed = 340;
    if (!state.laserMode) {
      if (state.keys.left) state.aimX = clampAim(state.aimX - moveSpeed * dt);
      if (state.keys.right) state.aimX = clampAim(state.aimX + moveSpeed * dt);
    }

    if (state.dropTimer > 0) state.dropTimer = Math.max(0, state.dropTimer - dt);

    if (state.gameMode === 'time_attack') {
      state.timeRemaining = Math.max(0, state.timeRemaining - dt);
      updateHUD();
      if (state.timeRemaining <= 0) { triggerGameOver('time_up'); return; }
    }

    if (state.gameMode === 'meteor' && !state.boss) {
      state.meteorTimer -= dt;
      if (state.meteorTimer <= 0) {
        state.meteorTimer = Math.max(6, 11 - state.level * 0.6);
        spawnMeteorRock();
      }
    }

    if (state.gameMode === 'gravity_flip') {
      if (state.gravTiltTimer > 0) {
        state.gravTiltTimer = Math.max(0, state.gravTiltTimer - dt);
        if (state.gravTiltTimer === 0) state.gravTiltDir = 0;
        updateEventBanner();
      } else {
        state.gravFlipCooldown -= dt;
        if (state.gravFlipCooldown <= 0) {
          state.gravTiltDir = Math.random() < 0.5 ? -1 : 1;
          state.gravTiltTimer = 7.0;
          state.gravFlipCooldown = 22;
          AudioFX.playHazard();
          updateEventBanner();
        }
      }
    }

    if (state.gameMode === 'boss_rush' && !state.boss && state.bossRushCooldown > 0) {
      state.bossRushCooldown = Math.max(0, state.bossRushCooldown - dt);
      if (state.bossRushCooldown === 0) spawnCosmicBoss(state.bossRushKills + 1);
    }

    if (state.feverTimer > 0) { state.feverTimer = Math.max(0, state.feverTimer - dt); updateHUD(); }
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) { state.comboCount = 0; updateHUD(); }
    }
    if (state.bannerTimer > 0) {
      state.bannerTimer = Math.max(0, state.bannerTimer - dt);
      if (state.bannerTimer === 0) updateEventBanner();
    }
    if (state.windTimer > 0) {
      state.windTimer = Math.max(0, state.windTimer - dt);
      updateEventBanner();
    } else if (state.gameMode !== 'zen' && state.level >= 2) {
      state.hazardCooldown -= dt;
      if (state.hazardCooldown <= 0) {
        triggerRandomHazard();
        state.hazardCooldown = Math.max(18, 34 - state.level * 2.5);
      }
    }

    let bossLiftActive = false;
    if (state.boss) {
      const b = state.boss;
      b.x += b.dir * (b.speed || 52) * dt;
      if (b.x < WALL_PAD + b.r + 18) { b.x = WALL_PAD + b.r + 18; b.dir = 1; }
      if (b.x > WORLD_W - WALL_PAD - b.r - 18) { b.x = WORLD_W - WALL_PAD - b.r - 18; b.dir = -1; }
      b.y = 175 + Math.sin(state.time * (b.type === 'quantum' ? 3.8 : 2.4)) * 14;
      if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);

      if (b.type === 'gravity') {
        if (b.abilityActiveTimer > 0) { b.abilityActiveTimer = Math.max(0, b.abilityActiveTimer - dt); bossLiftActive = true; }
        else {
          b.abilityTimer -= dt;
          if (b.abilityTimer <= 0) { b.abilityActiveTimer = 1.8; b.abilityTimer = 6.5; showToast(isEn() ? '🌀 Black Hole gravity pull!' : '🌀 บอสหลุมดำดึงแรงโน้มถ่วงขึ้น!'); }
        }
      } else if (b.type === 'summoner') {
        b.abilityTimer -= dt;
        if (b.abilityTimer <= 0) {
          b.abilityTimer = 9.0;
          if (state.planets.filter(p => p.locked).length < 2) {
            const cands = state.planets.filter(p => !p.locked && p.tier >= 0 && p.tier <= 2);
            if (cands.length > 0) {
              const pick = cands[Math.floor(Math.random() * cands.length)];
              pick.locked = true;
              state.laserBeams.push({ x1: b.x, y1: b.y, x2: pick.x, y2: pick.y, life: 0.35, maxLife: 0.35 });
              spawnBurst(pick.x, pick.y, '#fb923c', '#fde047', 12);
              showToast(isEn() ? '☄️ Locked rock summoned!' : '☄️ จอมเวทอุกกาบาตเสกหินล็อก 1 ลูก!');
            }
          }
        }
      } else if (b.type === 'frost') {
        b.abilityTimer -= dt;
        if (b.abilityTimer <= 0) {
          b.abilityTimer = 8.5;
          state.freezeTimer = 2.2;
          spawnBurst(b.x, b.y, '#7dd3fc', '#f0f9ff', 16);
          showToast(isEn() ? '🧊 Frozen! Drops blocked briefly' : '🧊 โดนแช่แข็ง! หยอดดาวไม่ได้ชั่วครู่');
        }
      } else if (b.type === 'quantum') {
        b.abilityTimer -= dt;
        if (b.abilityTimer <= 0) {
          b.abilityTimer = 7.0;
          spawnBurst(b.x, b.y, '#f43f5e', '#fde047', 14);
          const tx = b.x < WORLD_W / 2 ? WORLD_W - WALL_PAD - b.r - 24 : WALL_PAD + b.r + 24;
          b.x = Math.max(WALL_PAD + b.r + 18, Math.min(WORLD_W - WALL_PAD - b.r - 18, tx));
          b.dir = b.x < WORLD_W / 2 ? 1 : -1;
          spawnBurst(b.x, b.y, '#38bdf8', '#fde047', 14);
        }
        if (b.hp <= b.maxHp / 2 && !b.enraged) {
          b.enraged = true;
          b.speed = (b.speed || 82) + 28;
          state.windTimer = 3.0;
          state.windDir = Math.random() < 0.5 ? -1 : 1;
          showBanner(isEn() ? '⚡ Quantum Boss enraged!' : '⚡ บอสควอนตัมคลั่ง! พายุพลังงานพัดแรง!',
            'bg-fuchsia-600 text-white border border-fuchsia-300/80', 2.8);
        }
      }
    }

    if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);
    if (state.ultimateFlash > 0) state.ultimateFlash = Math.max(0, state.ultimateFlash - dt * 1.8);
    if (state.comboGlow > 0) state.comboGlow = Math.max(0, state.comboGlow - dt * 1.6);
    if (state.freezeTimer > 0) state.freezeTimer = Math.max(0, state.freezeTimer - dt);

    const currentGravity = BASE_GRAVITY + Math.min(240, (state.level - 1) * 42);
    const tiltGravityX = state.gravTiltTimer > 0 ? state.gravTiltDir * 440 : 0;
    const SUBSTEPS = state.ecoMode ? 5 : 6;
    const subDt = dt / SUBSTEPS;
    const mergeQueue = [];
    const mergedIds = new Set();

    const airLinDamp = Math.exp(-0.18 * subDt);
    const airAngDamp = Math.exp(-0.42 * subDt);
    const floorRollDamp = Math.exp(-0.78 * subDt);

    for (let s = 0; s < SUBSTEPS; s++) {
      for (const p of state.planets) {
        p.vy += currentGravity * subDt;
        if (bossLiftActive && p.y < WORLD_H * 0.72) p.vy -= 260 * subDt;
        if (tiltGravityX !== 0) p.vx += tiltGravityX * subDt;
        if (state.windTimer > 0) p.vx += state.windDir * 220 * subDt;

        p.vx = clampNum(p.vx * airLinDamp, -MAX_VEL, MAX_VEL);
        p.vy = clampNum(p.vy * airLinDamp, -MAX_VEL, MAX_VEL);
        p.vAngle = clampNum(p.vAngle * airAngDamp, -MAX_VANGLE, MAX_VANGLE);

        p.x += p.vx * subDt; p.y += p.vy * subDt; p.angle += p.vAngle * subDt;
        if (p.angle > Math.PI) p.angle -= Math.PI * 2;
        if (p.angle < -Math.PI) p.angle += Math.PI * 2;

        if (s === 0) { p.age += dt; if (p.scaleAnim > 1) p.scaleAnim = Math.max(1, p.scaleAnim - dt * 3.5); }

        const invMass = 1 / p.mass;
        const invI = 2 / (p.mass * p.r * p.r);
        const leftBound = WALL_PAD + p.r;
        const rightBound = WORLD_W - WALL_PAD - p.r;

        if (p.x < leftBound) {
          p.x = leftBound;
          const impactVx = Math.max(0, -p.vx);
          if (impactVx > 75 && s === 0) AudioFX.playBounce(impactVx);
          const bounce = impactVx > 45 ? 0.30 : 0.0;
          const jn = (1 + bounce) * impactVx * p.mass;
          p.vx = impactVx * bounce;
          const vCy = p.vy - p.vAngle * p.r;
          const maxJt = 0.25 * (jn + p.mass * Math.abs(tiltGravityX) * subDt);
          const jt = clampNum(-vCy / (3 * invMass), -maxJt, maxJt);
          p.vy += jt * invMass;
          p.vAngle = clampNum(p.vAngle - (jt * p.r) * invI, -MAX_VANGLE, MAX_VANGLE);
        } else if (p.x > rightBound) {
          p.x = rightBound;
          const impactVx = Math.max(0, p.vx);
          if (impactVx > 75 && s === 0) AudioFX.playBounce(impactVx);
          const bounce = impactVx > 45 ? 0.30 : 0.0;
          const jn = (1 + bounce) * impactVx * p.mass;
          p.vx = -impactVx * bounce;
          const vCy = p.vy + p.vAngle * p.r;
          const maxJt = 0.25 * (jn + p.mass * Math.abs(tiltGravityX) * subDt);
          const jt = clampNum(-vCy / (3 * invMass), -maxJt, maxJt);
          p.vy += jt * invMass;
          p.vAngle = clampNum(p.vAngle + (jt * p.r) * invI, -MAX_VANGLE, MAX_VANGLE);
        }

        const floorBound = FLOOR_Y - p.r;
        if (p.y > floorBound) {
          p.y = floorBound;
          const impactVy = Math.max(0, p.vy);
          if (impactVy > 120 && s === 0) AudioFX.playBounce(impactVy);
          const bounce = impactVy > 55 ? 0.22 : 0.0;
          const jn = (1 + bounce) * impactVy * p.mass + p.mass * currentGravity * subDt;
          p.vy = -impactVy * bounce;
          const vBottom = p.vx - p.vAngle * p.r;
          const maxJt = 0.42 * jn;
          const jt = clampNum(-vBottom / (3 * invMass), -maxJt, maxJt);
          p.vx += jt * invMass;
          p.vAngle = clampNum(p.vAngle - (jt * p.r) * invI, -MAX_VANGLE, MAX_VANGLE);
          p.vx *= floorRollDamp; p.vAngle *= floorRollDamp;
          if (Math.abs(p.vx) < 1.5 && Math.abs(p.vAngle) < 0.05 && tiltGravityX === 0 && state.windTimer <= 0) {
            p.vx = 0; p.vAngle = 0;
          }
        }
      }

      const n = state.planets.length;
      for (let i = 0; i < n; i++) {
        const a = state.planets[i];
        if (mergedIds.has(a.id)) continue;
        for (let j = i + 1; j < n; j++) {
          const b = state.planets[j];
          if (mergedIds.has(b.id)) continue;
          const dx = b.x - a.x, dy = b.y - a.y;
          const minDist = a.r + b.r;
          const distSq = dx * dx + dy * dy;

          if (distSq < minDist * minDist) {
            if (a.bomb || b.bomb) {
              mergedIds.add(a.bomb ? a.id : b.id);
              mergeQueue.push([a.bomb ? a : b, a.bomb ? b : a, 'bomb']);
              continue;
            }
            if (a.wildcard || b.wildcard || a.magnet || b.magnet) {
              mergedIds.add(a.id); mergedIds.add(b.id);
              mergeQueue.push([a, b, (a.magnet || b.magnet) ? 'magnet' : 'wild']);
              continue;
            }
            if (!a.locked && !b.locked && a.tier === b.tier) {
              mergedIds.add(a.id); mergedIds.add(b.id);
              mergeQueue.push([a, b]);
              continue;
            }
            const dist = Math.sqrt(distSq) || 0.001;
            const nx = dx / dist, ny = dy / dist;
            const overlap = minDist - dist;
            const invMassA = 1 / a.mass, invMassB = 1 / b.mass;
            const invMassSum = invMassA + invMassB;
            const invIA = 2 / (a.mass * a.r * a.r);
            const invIB = 2 / (b.mass * b.r * b.r);

            if (overlap > 0.12) {
              const corrScale = ((overlap - 0.10) * 0.82) / invMassSum;
              a.x -= nx * corrScale * invMassA; a.y -= ny * corrScale * invMassA;
              b.x += nx * corrScale * invMassB; b.y += ny * corrScale * invMassB;
            }
            if (Math.abs(dx) < 0.4 && Math.abs(dy) > minDist * 0.5) {
              const nudge = ((a.id + b.id) % 2 === 0 ? 1 : -1) * 0.6;
              if (a.y < b.y) a.vx += nudge; else b.vx += nudge;
            }
            const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
            const velAlongNormal = rvx * nx + rvy * ny;
            let jImp = 0;
            if (velAlongNormal < 0) {
              const restitution = Math.abs(velAlongNormal) > 65 ? 0.22 : 0.0;
              jImp = -(1 + restitution) * velAlongNormal / invMassSum;
              a.vx -= jImp * nx * invMassA; a.vy -= jImp * ny * invMassA;
              b.vx += jImp * nx * invMassB; b.vy += jImp * ny * invMassB;
              if (s === 0 && Math.abs(velAlongNormal) > 140) AudioFX.playBounce(Math.abs(velAlongNormal));
            }
            const tx = -ny, ty = nx;
            const vt = (b.vx - a.vx) * tx + (b.vy - a.vy) * ty - (a.vAngle * a.r + b.vAngle * b.r);
            const invKt = 3 * invMassSum;
            const staticJn = (1 / invMassSum) * currentGravity * subDt * Math.abs(ny);
            const maxJt = 0.26 * Math.max(jImp, staticJn);
            const jt = clampNum(-vt / invKt, -maxJt, maxJt);
            a.vx -= jt * tx * invMassA; a.vy -= jt * ty * invMassA;
            b.vx += jt * tx * invMassB; b.vy += jt * ty * invMassB;
            a.vAngle = clampNum(a.vAngle - (jt * a.r) * invIA, -MAX_VANGLE, MAX_VANGLE);
            b.vAngle = clampNum(b.vAngle - (jt * b.r) * invIB, -MAX_VANGLE, MAX_VANGLE);
          }
        }
      }
    }

    for (const m of state.planets) {
      if (m.magnet && !mergedIds.has(m.id)) {
        for (const other of state.planets) {
          if (other.id === m.id || other.locked || other.bomb || other.magnet) continue;
          const dx = m.x - other.x, dy = m.y - other.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 10 && dist < 145) {
            const pull = (1 - dist / 145) * 320 * dt;
            other.vx += (dx / dist) * pull; other.vy += (dy / dist) * pull;
          }
        }
      }
      if (m.bomb && !mergedIds.has(m.id) && m.age > 1.25 && m.y >= FLOOR_Y - m.r - 4) {
        mergedIds.add(m.id); mergeQueue.push([m, null, 'bomb']);
      }
    }

    if (mergeQueue.length > 0) {
      state.planets = state.planets.filter(p => !mergedIds.has(p.id));
      const fxMode = persistentStats.mergeFx || 'classic';

      for (const entry of mergeQueue) {
        const a = entry[0], b = entry[1], kind = entry[2] || 'normal';
        if (kind === 'bomb') {
          const bx = a.x, by = a.y, blastR = 132;
          let cleared = 0;
          state.planets = state.planets.filter(p => {
            if (p.id === a.id) return false;
            const d = Math.hypot(p.x - bx, p.y - by);
            if (d < blastR && (p.locked || p.tier <= 2)) { cleared++; spawnBurst(p.x, p.y, '#fb923c', '#f43f5e', 10); return false; }
            if (d < blastR * 1.4 && d > 1) { p.vx += ((p.x - bx) / d) * 260; p.vy += ((p.y - by) / d) * 260 - 110; }
            return true;
          });
          state.shockwaves.push({ x: bx, y: by, r: 18, maxR: blastR, color: '#fb923c', alpha: 0.95 });
          spawnBurst(bx, by, '#fde047', '#f43f5e', 24);
          const bonus = 150 + cleared * 120;
          addScore(bonus, bx, by, '#fb923c', `💣 +${bonus}!`);
          addEnergy(18 + cleared * 6);
          triggerShake(10, 0.28); triggerHaptic([30, 20, 50]); state.hitStopTimer = 0.055;
          AudioFX.playUltimate();
          if (state.boss) damageBoss(2, bx, by, 'bomb');
          if (cleared > 0) unlockAchievement('bomb_blast');
          continue;
        }

        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        if (((a.wildcard || a.magnet) && b.locked) || ((b.wildcard || b.magnet) && a.locked)) {
          spawnBurst(mx, my, '#38bdf8', '#fb923c', 26);
          addScore(300, mx, my, '#fb923c', isEn() ? '🌈 Rock shattered +300!' : '🌈 สลายหินล็อก +300!');
          AudioFX.playMerge(4, 2);
          continue;
        }

        const aSpec = a.wildcard || a.magnet, bSpec = b.wildcard || b.magnet;
        if (a.magnet || b.magnet) unlockAchievement('magnet_pull');
        const baseTier = (aSpec && bSpec) ? 3 : aSpec ? b.tier : a.tier;
        const newTier = baseTier + 1;

        state.totalMerges += 1; persistentStats.totalMerges += 1;
        if (persistentStats.totalMerges >= 500) unlockAchievement('merge_500');
        questEvent('merge', 1);
        state.comboCount += 1; state.comboTimer = 1.8;
        if (state.comboCount > state.runBestCombo) state.runBestCombo = state.comboCount;
        if (state.comboCount > persistentStats.bestCombo) persistentStats.bestCombo = state.comboCount;
        saveStats();
        if (state.comboCount >= 8) unlockAchievement('combo_8');
        questEvent('combo', state.comboCount);
        const crossedRank = CORE.comboRankCrossed(state.comboCount);
        if (crossedRank) announceCombo(crossedRank, mx, my);

        if (state.comboCount >= 4 && state.feverTimer <= 0) {
          const feverDur = 8.0 + getUpgradeLevel('feverExtend') * 2;
          state.feverTimer = feverDur; AudioFX.playFever(); triggerHaptic([25, 30, 45]);
          unlockAchievement('combo_fever');
          showBanner(isEn() ? `🔥 COSMIC FEVER! x2 score for ${feverDur}s!` : `🔥 COSMIC FEVER! แต้ม x2 & ชาร์จพลังไว ${feverDur} วินาที!`,
            'bg-gradient-to-r from-amber-500 via-fuchsia-500 to-cyan-500 text-white border border-amber-200', 2.6);
        }

        if (state.comboCount >= 3) {
          if (state.boss) {
            state.lightningArcs.push({ x1: mx, y1: my, x2: state.boss.x, y2: state.boss.y, life: 0.32, maxLife: 0.32, color: '#38bdf8' });
            damageBoss(1, mx, my, 'merge');
          } else {
            const lt = state.planets.find(p => p.locked && !mergedIds.has(p.id));
            if (lt) {
              state.lightningArcs.push({ x1: mx, y1: my, x2: lt.x, y2: lt.y, life: 0.32, maxLife: 0.32, color: '#38bdf8' });
              state.planets = state.planets.filter(p => p.id !== lt.id);
              spawnBurst(lt.x, lt.y, '#38bdf8', '#fb923c', 16);
              addScore(250, lt.x, lt.y, '#38bdf8', '⚡ +250!');
            }
          }
        }

        const mult = Math.min(5, state.comboCount);
        addEnergy(9 + Math.max(0, baseTier) * 2.5);
        if (state.boss && (Math.hypot(state.boss.x - mx, state.boss.y - my) < 190 || newTier >= 5)) {
          damageBoss(newTier >= 5 ? 2 : 1, mx, my, 'merge');
        }

        const blastR = (newTier < TIERS.length ? TIERS[newTier].r : 110) + 46;
        for (let k = state.planets.length - 1; k >= 0; k--) {
          const p = state.planets[k];
          if (p.locked && Math.hypot(p.x - mx, p.y - my) <= blastR + p.r) {
            state.planets.splice(k, 1); spawnBurst(p.x, p.y, '#fb923c', '#fde047', 22);
            addScore(250, p.x, p.y, '#f97316', '💥 +250'); addEnergy(15);
          }
        }

        if (newTier >= TIERS.length) {
          persistentStats.totalBigBangs += 1; saveStats();
          unlockAchievement('big_bang');
          const bonus = 5000 * mult;
          addScore(bonus, mx, my, '#d946ef', `✨ BIG BANG +${state.feverTimer > 0 ? bonus * 2 : bonus}`);
          spawnBurst(mx, my, '#ffffff', '#e879f9', 42);
          state.shockwaves.push({ x: mx, y: my, r: 20, maxR: 260, alpha: 1, color: '#e879f9' });
          state.hitStopTimer = 0.08; triggerShake(9, 0.4); triggerHaptic([40, 35, 70]);
          AudioFX.playMerge(TIERS.length - 1, state.comboCount + 2);
        } else {
          const ti = TIERS[newTier];
          const cx = Math.max(WALL_PAD + ti.r, Math.min(WORLD_W - WALL_PAD - ti.r, mx));
          const cy = Math.min(FLOOR_Y - ti.r, my);
          state.planets.push({
            id: state.nextId++, tier: newTier, locked: false, wildcard: false,
            x: cx, y: cy, vx: clampNum((a.vx + b.vx) * 0.3, -300, 300),
            vy: clampNum(Math.min((a.vy + b.vy) * 0.3, -65), -300, 200),
            r: ti.r, mass: ti.r * ti.r, angle: 0, vAngle: 0, age: 0.6, scaleAnim: 1.22
          });
          if (newTier > state.highestTier) state.highestTier = newTier;
          if (!state.discovered.has(newTier)) { state.discovered.add(newTier); buildEvolutionBar(); }
          markTierUnlocked(newTier);

          const pts = ti.score * mult;
          const shown = state.feverTimer > 0 ? pts * 2 : pts;
          const isWildMerge = a.wildcard || b.wildcard;
          const label = isWildMerge ? `🌈 +${shown}` : (mult > 1 ? `+${shown} x${mult}` : `+${shown}`);
          addScore(pts, cx, cy - ti.r * 0.4, state.theme === 'light' ? ti.c2 : ti.c1, label);
          spawnBurst(cx, cy, ti.c1, isWildMerge ? '#e879f9' : ti.c2, 14 + newTier * 2);

          if (fxMode === 'prism') {
            state.shockwaves.push({ x: cx, y: cy, r: ti.r * 0.5, maxR: ti.r * 2.4, alpha: 0.85, color: '#38bdf8' });
            state.shockwaves.push({ x: cx, y: cy, r: ti.r * 0.3, maxR: ti.r * 1.9, alpha: 0.85, color: '#f0abfc' });
            state.shockwaves.push({ x: cx, y: cy, r: ti.r * 0.2, maxR: ti.r * 1.5, alpha: 0.85, color: '#fde047' });
          } else {
            state.shockwaves.push({ x: cx, y: cy, r: ti.r * 0.6, maxR: ti.r * 2.1, alpha: 0.78, color: fxMode === 'starburst' ? '#fde047' : ti.c1 });
          }
          if (newTier >= 6) { state.hitStopTimer = 0.045; triggerShake(Math.min(7, newTier - 2), 0.2); triggerHaptic(26); }
          else triggerHaptic(12);
          AudioFX.playMerge(newTier, state.comboCount);
        }

        checkMissionProgress('merge', 1);
        checkMissionProgress('tier', newTier);
        questEvent('tier', newTier);
        checkMissionProgress('combo', state.comboCount);
      }
      updateHUD();
    }

    let inDanger = false;
    for (const p of state.planets) { if (p.age > 1.15 && (p.y - p.r) < DANGER_Y) { inDanger = true; break; } }
    if (inDanger) { state.dangerTimer += dt; if (state.dangerTimer >= 3.0) triggerGameOver('overflow'); }
    else state.dangerTimer = Math.max(0, state.dangerTimer - dt * 2.2);

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i]; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vx *= 0.96; pt.vy *= 0.96; pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.shockwaves.length - 1; i >= 0; i--) {
      const sw = state.shockwaves[i]; sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 8); sw.alpha -= dt * 2.1;
      if (sw.alpha <= 0) state.shockwaves.splice(i, 1);
    }
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i]; pop.y -= 42 * dt; pop.life -= dt;
      if (pop.life <= 0) state.popups.splice(i, 1);
    }
    for (let i = state.laserBeams.length - 1; i >= 0; i--) { state.laserBeams[i].life -= dt; if (state.laserBeams[i].life <= 0) state.laserBeams.splice(i, 1); }
    for (let i = state.lightningArcs.length - 1; i >= 0; i--) { state.lightningArcs[i].life -= dt; if (state.lightningArcs[i].life <= 0) state.lightningArcs.splice(i, 1); }
  }

  // ==========================================
  // 11. 10-SKIN, ARENA THEME, SMART AIM & BOSS RENDERER
  // ==========================================
  const planetSpriteCache = new Map();

  function drawArenaBackground(c, isLight) {
    const themeId = persistentStats.arenaTheme || 'nebula';
    if (themeId === 'aurora') {
      const g1 = c.createLinearGradient(0, 0, WORLD_W, WORLD_H * 0.7);
      g1.addColorStop(0, isLight ? 'rgba(16,185,129,0.16)' : 'rgba(16,185,129,0.22)');
      g1.addColorStop(0.5, isLight ? 'rgba(14,165,233,0.12)' : 'rgba(45,212,191,0.14)');
      g1.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g1; c.fillRect(0, 0, WORLD_W, WORLD_H);
      if (!state.ecoMode) {
        c.save(); c.globalAlpha = isLight ? 0.16 : 0.2;
        c.fillStyle = '#34d399';
        c.beginPath();
        const wave = Math.sin(state.time * 0.9) * 18;
        c.moveTo(0, 120 + wave);
        c.bezierCurveTo(140, 60 - wave, 280, 170 + wave, WORLD_W, 90 - wave);
        c.lineTo(WORLD_W, 210); c.lineTo(0, 220); c.closePath(); c.fill();
        c.restore();
      }
    } else if (themeId === 'cybergrid') {
      c.save();
      c.strokeStyle = isLight ? 'rgba(99,102,241,0.18)' : 'rgba(217,70,239,0.18)';
      c.lineWidth = 1;
      for (let x = WALL_PAD; x < WORLD_W - WALL_PAD; x += 36) {
        c.beginPath(); c.moveTo(x, DANGER_Y); c.lineTo(x, FLOOR_Y); c.stroke();
      }
      for (let y = DANGER_Y; y <= FLOOR_Y; y += 36) {
        c.beginPath(); c.moveTo(WALL_PAD, y); c.lineTo(WORLD_W - WALL_PAD, y); c.stroke();
      }
      c.restore();
    } else if (themeId === 'voidgold') {
      c.save();
      c.strokeStyle = isLight ? 'rgba(202,138,4,0.22)' : 'rgba(250,204,21,0.16)';
      c.lineWidth = 1.5;
      c.beginPath(); c.arc(WORLD_W / 2, WORLD_H * 0.56, 130, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.arc(WORLD_W / 2, WORLD_H * 0.56, 165, 0, Math.PI * 2); c.stroke();
      if (!state.ecoMode) {
        c.save(); c.translate(WORLD_W / 2, WORLD_H * 0.56); c.rotate(state.time * 0.12);
        c.setLineDash([6, 10]); c.beginPath(); c.arc(0, 0, 148, 0, Math.PI * 2); c.stroke();
        c.restore();
      }
      c.restore();
    }
  }

  function getCachedPlanetBody(tierIdx, r, skin, theme, eco) {
    const key = `${skin}_${theme}_${tierIdx}_${Math.round(r)}_${eco ? 1 : 0}`;
    const hit = planetSpriteCache.get(key);
    if (hit) return hit;
    const pad = eco ? 6 : 12;
    const size = Math.ceil((r + pad) * 2);
    const off = document.createElement('canvas');
    off.width = Math.max(2, Math.ceil(size * dpr));
    off.height = Math.max(2, Math.ceil(size * dpr));
    const oc = off.getContext('2d');
    oc.scale(dpr, dpr); oc.translate(size / 2, size / 2);
    const ti = TIERS[tierIdx];
    const col = getTierColors(tierIdx, skin);

    if (skin === 'neon') {
      if (!eco) { oc.beginPath(); oc.arc(0, 0, r + 4, 0, Math.PI * 2); oc.fillStyle = ti.nc; oc.globalAlpha = 0.22; oc.fill(); oc.globalAlpha = 1; }
      oc.beginPath(); oc.arc(0, 0, r, 0, Math.PI * 2); oc.fillStyle = '#070b18'; oc.fill();
      oc.strokeStyle = ti.nc; oc.lineWidth = Math.max(2, r * 0.09); oc.stroke();
      const polySides = Math.min(8, 3 + Math.floor(tierIdx / 2));
      oc.strokeStyle = ti.nc; oc.globalAlpha = 0.65; oc.lineWidth = Math.max(1.2, r * 0.045);
      oc.beginPath();
      for (let k = 0; k < polySides; k++) {
        const ang = (Math.PI * 2 / polySides) * k - Math.PI / 2;
        const hx = Math.cos(ang) * r * 0.68, hy = Math.sin(ang) * r * 0.68;
        if (k === 0) oc.moveTo(hx, hy); else oc.lineTo(hx, hy);
      }
      oc.closePath(); oc.stroke();
      if (tierIdx >= 5) { oc.beginPath(); oc.arc(0, 0, r * 0.42, 0, Math.PI * 2); oc.stroke(); }
      oc.globalAlpha = 1;
    } else if (skin === 'pixel') {
      const px = Math.max(3, Math.round(r * 0.22));
      oc.fillStyle = ti.c2;
      oc.fillRect(-r * 0.92, -r * 0.56, r * 1.84, r * 1.12);
      oc.fillRect(-r * 0.56, -r * 0.92, r * 1.12, r * 1.84);
      oc.fillRect(-r * 0.76, -r * 0.76, r * 1.52, r * 1.52);
      oc.fillStyle = ti.c1; oc.fillRect(-r * 0.72, -r * 0.72, r * 1.22, r * 1.22);
      oc.fillStyle = 'rgba(255,255,255,0.72)'; oc.fillRect(-r * 0.58, -r * 0.58, px, px);
      oc.fillStyle = 'rgba(15,23,42,0.35)';
      oc.fillRect(r * 0.38, -r * 0.45, px * 0.9, r * 1.0);
      oc.fillRect(-r * 0.45, r * 0.38, r * 1.0, px * 0.9);
    } else if (skin === 'crystal') {
      if (!eco) { oc.beginPath(); oc.arc(0, 0, r + 4, 0, Math.PI * 2); oc.fillStyle = col.glow; oc.fill(); }
      const sides = 8;
      const drawPoly = (rad) => {
        oc.beginPath();
        for (let k = 0; k < sides; k++) {
          const ang = (Math.PI * 2 / sides) * k - Math.PI / 8;
          const px = Math.cos(ang) * rad, py = Math.sin(ang) * rad;
          if (k === 0) oc.moveTo(px, py); else oc.lineTo(px, py);
        }
        oc.closePath();
      };
      const grad = oc.createLinearGradient(-r, -r, r, r);
      grad.addColorStop(0, col.c1); grad.addColorStop(1, col.c2);
      drawPoly(r * 0.98); oc.fillStyle = grad; oc.fill();
      for (let k = 0; k < sides; k++) {
        const a1 = (Math.PI * 2 / sides) * k - Math.PI / 8;
        const a2 = (Math.PI * 2 / sides) * (k + 1) - Math.PI / 8;
        oc.beginPath();
        oc.moveTo(Math.cos(a1) * r * 0.54, Math.sin(a1) * r * 0.54);
        oc.lineTo(Math.cos(a1) * r * 0.98, Math.sin(a1) * r * 0.98);
        oc.lineTo(Math.cos(a2) * r * 0.98, Math.sin(a2) * r * 0.98);
        oc.lineTo(Math.cos(a2) * r * 0.54, Math.sin(a2) * r * 0.54);
        oc.closePath();
        oc.fillStyle = k % 2 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.18)'; oc.fill();
      }
      drawPoly(r * 0.54); oc.fillStyle = 'rgba(255,255,255,0.34)'; oc.fill();
      oc.strokeStyle = 'rgba(255,255,255,0.8)'; oc.lineWidth = Math.max(1.2, r * 0.045); oc.stroke();
      drawPoly(r * 0.96); oc.stroke();
    } else {
      if (!eco) { oc.beginPath(); oc.arc(0, 0, r + (tierIdx >= 8 ? 6 : 3.5), 0, Math.PI * 2); oc.fillStyle = col.glow; oc.fill(); }
      const grad = oc.createRadialGradient(-r * 0.32, -r * 0.34, r * 0.12, 0, 0, r);
      grad.addColorStop(0, col.c1); grad.addColorStop(1, col.c2);
      oc.beginPath(); oc.arc(0, 0, r, 0, Math.PI * 2); oc.fillStyle = grad; oc.fill();

      oc.save(); oc.beginPath(); oc.arc(0, 0, r, 0, Math.PI * 2); oc.clip();

      if (skin === 'frost') {
        oc.fillStyle = 'rgba(255,255,255,0.92)';
        oc.beginPath(); oc.ellipse(0, -r * 0.98, r * 0.86, r * 0.34, 0, 0, Math.PI * 2); oc.fill();
        oc.fillStyle = 'rgba(255,255,255,0.8)';
        [[-0.55, -0.45, 0.07], [0.5, -0.2, 0.06], [-0.35, 0.45, 0.05], [0.45, 0.5, 0.07], [0.05, 0.2, 0.04]].forEach(([sx, sy, sr]) => {
          oc.beginPath(); oc.arc(sx * r, sy * r, Math.max(1, r * sr), 0, Math.PI * 2); oc.fill();
        });
      }
      if (skin === 'fruit') {
        if (tierIdx === 1) {
          oc.fillStyle = '#22c55e'; oc.beginPath(); oc.ellipse(0, -r * 0.88, r * 0.58, r * 0.22, 0, 0, Math.PI * 2); oc.fill();
          oc.fillStyle = '#fef08a';
          [[-0.35,-0.1],[0.35,-0.1],[0,0.15],[-0.25,0.4],[0.25,0.4],[0,-0.35]].forEach(([sx, sy]) => {
            oc.beginPath(); oc.ellipse(sx * r, sy * r, r * 0.055, r * 0.085, 0, 0, Math.PI * 2); oc.fill();
          });
        } else if (tierIdx === 2) {
          oc.fillStyle = 'rgba(255,255,255,0.28)';
          oc.beginPath(); oc.arc(-r * 0.32, -r * 0.32, r * 0.22, 0, Math.PI * 2); oc.arc(r * 0.24, -r * 0.28, r * 0.16, 0, Math.PI * 2); oc.fill();
        } else if (tierIdx === 3) {
          oc.fillStyle = 'rgba(154,52,18,0.22)';
          [[-0.45,-0.35],[0.4,-0.25],[-0.3,0.45],[0.45,0.35],[0.1,-0.55]].forEach(([sx, sy]) => {
            oc.beginPath(); oc.arc(sx * r, sy * r, r * 0.05, 0, Math.PI * 2); oc.fill();
          });
        } else if (tierIdx === 6) {
          oc.strokeStyle = 'rgba(190,24,93,0.35)'; oc.lineWidth = Math.max(1.5, r * 0.05);
          oc.beginPath(); oc.arc(r * 0.18, 0, r * 0.72, -1.1, 1.1); oc.stroke();
        } else if (tierIdx === 7) {
          oc.strokeStyle = 'rgba(161,98,7,0.42)'; oc.lineWidth = Math.max(1.5, r * 0.045);
          for (let k = -2; k <= 2; k++) {
            oc.beginPath(); oc.moveTo(-r, k * r * 0.42 - r * 0.4); oc.lineTo(r, k * r * 0.42 + r * 0.6); oc.stroke();
            oc.beginPath(); oc.moveTo(-r, k * r * 0.42 + r * 0.6); oc.lineTo(r, k * r * 0.42 - r * 0.4); oc.stroke();
          }
        } else if (tierIdx === 8) {
          oc.strokeStyle = 'rgba(255,255,255,0.32)'; oc.lineWidth = Math.max(1.2, r * 0.03);
          for (let k = -2; k <= 2; k++) {
            oc.beginPath(); oc.moveTo(-r, k * r * 0.4); oc.lineTo(r, k * r * 0.4 + r * 0.3); oc.stroke();
            oc.beginPath(); oc.moveTo(k * r * 0.4, -r); oc.lineTo(k * r * 0.4 - r * 0.3, r); oc.stroke();
          }
        } else if (tierIdx === 9) {
          oc.strokeStyle = 'rgba(20,83,45,0.68)'; oc.lineWidth = r * 0.12;
          for (let k = -2; k <= 2; k++) { oc.beginPath(); oc.moveTo(k * r * 0.36, -r); oc.quadraticCurveTo(k * r * 0.22, 0, k * r * 0.36, r); oc.stroke(); }
        }
        oc.fillStyle = 'rgba(255,255,255,0.34)'; oc.beginPath(); oc.ellipse(-r * 0.34, -r * 0.42, r * 0.24, r * 0.12, -0.5, 0, Math.PI * 2); oc.fill();
      } else if (skin === 'cat') {
        if (tierIdx === 3 || tierIdx === 7) {
          oc.fillStyle = 'rgba(124,45,18,0.35)';
          oc.beginPath(); oc.arc(-r * 0.52, -r * 0.42, r * 0.34, 0, Math.PI * 2); oc.fill();
          oc.fillStyle = 'rgba(15,23,42,0.3)';
          oc.beginPath(); oc.arc(r * 0.55, r * 0.38, r * 0.32, 0, Math.PI * 2); oc.fill();
        } else if (tierIdx === 5) {
          oc.fillStyle = 'rgba(68,64,60,0.36)';
          oc.beginPath(); oc.ellipse(0, r * 0.05, r * 0.54, r * 0.38, 0, 0, Math.PI * 2); oc.fill();
        }
        oc.fillStyle = 'rgba(15,23,42,0.24)';
        oc.fillRect(-r * 0.22, -r * 0.94, r * 0.09, r * 0.34);
        oc.fillRect(-r * 0.045, -r * 0.98, r * 0.09, r * 0.40);
        oc.fillRect(r * 0.13, -r * 0.94, r * 0.09, r * 0.34);
        oc.fillStyle = 'rgba(255,255,255,0.38)'; oc.beginPath(); oc.ellipse(0, r * 0.45, r * 0.48, r * 0.34, 0, 0, Math.PI * 2); oc.fill();
        oc.fillStyle = 'rgba(251,113,133,0.42)';
        oc.beginPath(); oc.arc(-r * 0.48, r * 0.14, r * 0.14, 0, Math.PI * 2); oc.arc(r * 0.48, r * 0.14, r * 0.14, 0, Math.PI * 2); oc.fill();
      } else if (skin === 'sushi') {
        if (tierIdx === 0) {
          oc.fillStyle = '#0f172a'; oc.fillRect(-r * 0.26, -r, r * 0.52, r * 2);
        } else if (tierIdx === 1) {
          oc.fillStyle = '#0f172a';
          oc.beginPath(); oc.moveTo(-r * 0.55, r); oc.lineTo(r * 0.55, r); oc.lineTo(r * 0.38, r * 0.25); oc.lineTo(-r * 0.38, r * 0.25); oc.closePath(); oc.fill();
          oc.fillStyle = '#334155';
          [[-0.3,-0.3],[0.28,-0.22],[0,-0.48]].forEach(([sx, sy]) => { oc.beginPath(); oc.arc(sx * r, sy * r, r * 0.055, 0, Math.PI * 2); oc.fill(); });
        } else if (tierIdx === 2) {
          oc.fillStyle = '#0f172a'; oc.beginPath(); oc.arc(0, 0, r, 0, Math.PI * 2); oc.fill();
          oc.fillStyle = '#f8fafc'; oc.beginPath(); oc.arc(0, 0, r * 0.78, 0, Math.PI * 2); oc.fill();
          oc.fillStyle = '#22c55e'; oc.fillRect(-r * 0.34, -r * 0.34, r * 0.68, r * 0.68);
        } else if (tierIdx === 3) {
          oc.strokeStyle = 'rgba(255,255,255,0.78)'; oc.lineWidth = Math.max(1.8, r * 0.08);
          for (let k = -2; k <= 2; k++) { oc.beginPath(); oc.moveTo(-r, k * r * 0.36 - r * 0.2); oc.lineTo(r, k * r * 0.36 + r * 0.35); oc.stroke(); }
        } else if (tierIdx === 6) {
          oc.fillStyle = '#451a03';
          oc.beginPath(); oc.arc(0, -r * 0.35, r * 0.85, 0, Math.PI * 2); oc.fill();
          oc.strokeStyle = '#fef9c3'; oc.lineWidth = Math.max(1.8, r * 0.07);
          oc.beginPath(); oc.moveTo(-r * 0.65, -r * 0.25); oc.lineTo(-r * 0.25, -r * 0.55); oc.lineTo(r * 0.15, -r * 0.2); oc.lineTo(r * 0.6, -r * 0.5); oc.stroke();
          oc.fillStyle = '#22c55e';
          [[-0.2,-0.55],[0.22,-0.45],[0,-0.22],[-0.35,-0.2]].forEach(([sx, sy]) => { oc.fillRect(sx * r, sy * r, r * 0.09, r * 0.09); });
        } else if (tierIdx === 9) {
          oc.fillStyle = '#991b1b'; oc.beginPath(); oc.arc(0, 0, r, 0, Math.PI * 2); oc.fill();
          oc.fillStyle = '#f59e0b'; oc.beginPath(); oc.arc(0, 0, r * 0.84, 0, Math.PI * 2); oc.fill();
          oc.strokeStyle = '#fef08a'; oc.lineWidth = Math.max(2, r * 0.05);
          for (let k = -1; k <= 1; k++) { oc.beginPath(); oc.arc(0, k * r * 0.28, r * 0.58, 0.2, Math.PI - 0.2); oc.stroke(); }
          oc.fillStyle = '#ffffff'; oc.beginPath(); oc.arc(-r * 0.34, -r * 0.22, r * 0.24, 0, Math.PI * 2); oc.fill();
          oc.strokeStyle = '#ec4899'; oc.lineWidth = Math.max(1.5, r * 0.045); oc.beginPath(); oc.arc(-r * 0.34, -r * 0.22, r * 0.12, 0, Math.PI * 1.6); oc.stroke();
          oc.fillStyle = '#ffffff'; oc.beginPath(); oc.ellipse(r * 0.34, -r * 0.18, r * 0.24, r * 0.19, 0.3, 0, Math.PI * 2); oc.fill();
          oc.fillStyle = '#ea580c'; oc.beginPath(); oc.arc(r * 0.34, -r * 0.18, r * 0.11, 0, Math.PI * 2); oc.fill();
          oc.fillStyle = '#22c55e';
          [[0,0.35],[-0.2,0.42],[0.22,0.38],[0.05,-0.5]].forEach(([sx, sy]) => { oc.beginPath(); oc.arc(sx * r, sy * r, r * 0.07, 0, Math.PI * 2); oc.fill(); });
        } else {
          oc.fillStyle = 'rgba(15,23,42,0.78)'; oc.fillRect(-r * 0.22, -r, r * 0.44, r * 2);
          oc.fillStyle = 'rgba(255,255,255,0.65)';
          oc.beginPath(); oc.ellipse(-r * 0.52, -r * 0.22, r * 0.1, r * 0.06, 0.4, 0, Math.PI * 2);
          oc.ellipse(r * 0.52, r * 0.25, r * 0.1, r * 0.06, -0.4, 0, Math.PI * 2); oc.fill();
        }
      } else if (skin === 'slime') {
        oc.strokeStyle = 'rgba(255,255,255,0.52)'; oc.lineWidth = Math.max(2, r * 0.12);
        oc.beginPath(); oc.arc(0, 0, r * 0.86, 0, Math.PI * 2); oc.stroke();
        oc.fillStyle = 'rgba(255,255,255,0.58)'; oc.beginPath(); oc.ellipse(-r * 0.32, -r * 0.44, r * 0.34, r * 0.16, -0.45, 0, Math.PI * 2); oc.fill();
        oc.fillStyle = 'rgba(255,255,255,0.38)'; oc.beginPath(); oc.arc(r * 0.36, r * 0.3, r * 0.14, 0, Math.PI * 2); oc.fill();
      } else if (skin === 'dessert') {
        // Frosting scallop drip + colorful sprinkles!
        oc.fillStyle = tierIdx === 3 ? '#fff7ed' : 'rgba(255,255,255,0.72)';
        oc.beginPath(); oc.arc(0, -r * 0.42, r * 0.96, 0, Math.PI * 2); oc.fill();
        const sprColors = ['#f43f5e', '#38bdf8', '#fde047', '#a855f7', '#4ade80'];
        [[-0.42,-0.45],[0.38,-0.48],[0,-0.62],[-0.2,-0.25],[0.22,-0.22]].forEach(([sx, sy], idx) => {
          oc.fillStyle = sprColors[(idx + tierIdx) % sprColors.length];
          oc.fillRect(sx * r, sy * r, r * 0.16, r * 0.06);
        });
        if (tierIdx === 3) {
          oc.fillStyle = '#451a03'; oc.beginPath(); oc.arc(0, 0, r * 0.24, 0, Math.PI * 2); oc.fill();
        }
      } else if (skin === 'dragon') {
        // Layered elemental dragon scales + glowing rune core
        oc.strokeStyle = 'rgba(255,255,255,0.28)'; oc.lineWidth = Math.max(1.2, r * 0.05);
        for (let row = -1; row <= 1; row++) {
          for (let colIdx = -1; colIdx <= 1; colIdx++) {
            oc.beginPath();
            oc.arc(colIdx * r * 0.42, row * r * 0.38, r * 0.26, 0, Math.PI);
            oc.stroke();
          }
        }
        const core = oc.createRadialGradient(0, -r * 0.2, 0, 0, 0, r * 0.65);
        core.addColorStop(0, 'rgba(255,255,255,0.45)'); core.addColorStop(1, 'rgba(255,255,255,0)');
        oc.fillStyle = core; oc.beginPath(); oc.arc(0, 0, r * 0.65, 0, Math.PI * 2); oc.fill();
      } else {
        if (ti.type === 'rock' || ti.type === 'moon' || ti.type === 'crater') {
          oc.fillStyle = 'rgba(15,23,42,0.22)';
          oc.beginPath(); oc.arc(-r * 0.28, -r * 0.15, r * 0.22, 0, Math.PI * 2); oc.fill();
          oc.beginPath(); oc.arc(r * 0.3, r * 0.22, r * 0.16, 0, Math.PI * 2); oc.fill();
        } else if (ti.type === 'mars') {
          oc.fillStyle = 'rgba(255,255,255,0.42)';
          oc.beginPath(); oc.ellipse(0, -r * 0.85, r * 0.48, r * 0.22, 0, 0, Math.PI * 2); oc.fill();
        } else if (ti.type === 'earth') {
          oc.fillStyle = 'rgba(34,197,94,0.78)';
          oc.beginPath(); oc.ellipse(-r * 0.28, -r * 0.12, r * 0.38, r * 0.22, -0.4, 0, Math.PI * 2); oc.fill();
          oc.beginPath(); oc.ellipse(r * 0.32, r * 0.28, r * 0.3, r * 0.2, 0.5, 0, Math.PI * 2); oc.fill();
        } else if (ti.type === 'ice') {
          oc.strokeStyle = 'rgba(255,255,255,0.32)'; oc.lineWidth = r * 0.12;
          oc.beginPath(); oc.moveTo(-r, -r * 0.22); oc.lineTo(r, -r * 0.14); oc.stroke();
          oc.beginPath(); oc.moveTo(-r, r * 0.25); oc.lineTo(r, r * 0.18); oc.stroke();
        } else if (ti.type === 'jupiter') {
          oc.fillStyle = 'rgba(180,83,9,0.34)';
          oc.fillRect(-r, -r * 0.48, r * 2, r * 0.18); oc.fillRect(-r, r * 0.08, r * 2, r * 0.2);
          oc.fillStyle = 'rgba(225,29,72,0.58)';
          oc.beginPath(); oc.ellipse(r * 0.28, r * 0.18, r * 0.22, r * 0.13, 0, 0, Math.PI * 2); oc.fill();
        } else if (ti.type === 'supernova') {
          const core = oc.createRadialGradient(0, 0, 0, 0, 0, r * 0.72);
          core.addColorStop(0, 'rgba(255,255,255,0.95)'); core.addColorStop(0.5, 'rgba(240,171,252,0.55)'); core.addColorStop(1, 'rgba(217,70,239,0)');
          oc.fillStyle = core; oc.beginPath(); oc.arc(0, 0, r * 0.72, 0, Math.PI * 2); oc.fill();
        }
      }
      oc.restore();
      oc.strokeStyle = 'rgba(255,255,255,0.28)'; oc.lineWidth = Math.max(1.2, r * 0.04);
      oc.beginPath(); oc.arc(0, 0, r - 0.5, 0, Math.PI * 2); oc.stroke();
    }
    const entry = { canvas: off, half: size / 2 };
    if (planetSpriteCache.size > 200) planetSpriteCache.clear();
    planetSpriteCache.set(key, entry);
    return entry;
  }

  function drawPlanetArt(c, x, y, r, tierIdx, angle, time, isPreview, isLocked, isWildcard, forceSkin) {
    c.save(); c.translate(x, y);

    if (isWildcard === -3 || isWildcard === -4 || isWildcard === -2 || isWildcard === true) {
      const grad = c.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      let sym = '★', strokeCol = '#ffffff';
      if (isWildcard === -3) {
        grad.addColorStop(0, '#475569'); grad.addColorStop(0.65, '#1e293b'); grad.addColorStop(1, '#7f1d1d');
        sym = '💣'; strokeCol = Math.sin(time * 14) > 0 ? '#fde047' : '#fb923c';
      } else if (isWildcard === -4) {
        grad.addColorStop(0, '#bae6fd'); grad.addColorStop(0.55, '#0284c7'); grad.addColorStop(1, '#1e3a8a');
        sym = '🧲'; strokeCol = '#7dd3fc';
      } else {
        const hue = (time * 140) % 360;
        grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.45, `hsl(${hue}, 95%, 65%)`); grad.addColorStop(1, `hsl(${(hue + 140) % 360}, 90%, 50%)`);
      }
      c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fillStyle = grad; c.fill();
      c.strokeStyle = strokeCol; c.lineWidth = 2; c.stroke();
      c.fillStyle = '#ffffff'; c.font = `800 ${Math.round(r * 0.88)}px Prompt, Inter, sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(sym, 0, 1);
      c.restore(); return;
    }

    if (isLocked) {
      const grad = c.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
      grad.addColorStop(0, '#475569'); grad.addColorStop(0.65, '#1e293b'); grad.addColorStop(1, '#0f172a');
      c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fillStyle = grad; c.fill();
      c.strokeStyle = '#fb923c'; c.lineWidth = 2; c.stroke();
      c.fillStyle = '#fde68a'; c.font = '700 13px Prompt, Inter, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('✕', 0, 0.5);
      c.restore(); return;
    }

    const ti = TIERS[tierIdx];
    const skin = forceSkin || state.skin;
    const sp = getCachedPlanetBody(tierIdx, ti.r, skin, state.theme, isPreview ? true : state.ecoMode);
    const scaleRatio = r / ti.r;
    c.save();
    if (Math.abs(scaleRatio - 1) > 0.004) c.scale(scaleRatio, scaleRatio);

    if (skin === 'cosmic' && (ti.type === 'sun' || ti.type === 'supernova') && (!state.ecoMode || isPreview)) {
      const rays = ti.type === 'supernova' ? 10 : 8;
      c.save(); c.rotate(time * 0.5);
      c.fillStyle = ti.type === 'supernova' ? 'rgba(217,70,239,0.5)' : 'rgba(245,158,11,0.5)';
      for (let i = 0; i < rays; i++) {
        c.rotate((Math.PI * 2) / rays);
        c.beginPath(); c.moveTo(ti.r * 0.92, -ti.r * 0.13); c.lineTo(ti.r * 1.15, 0); c.lineTo(ti.r * 0.92, ti.r * 0.13); c.closePath(); c.fill();
      }
      c.restore();
    }

    c.save(); c.rotate(angle);
    if (skin === 'cat' || skin === 'dragon') {
      const colC = getTierColors(tierIdx, skin);
      c.fillStyle = skin === 'dragon' ? '#fde047' : colC.c2;
      c.beginPath(); c.moveTo(-ti.r * 0.72, -ti.r * 0.45); c.lineTo(-ti.r * 0.56, -ti.r * 1.18); c.lineTo(-ti.r * 0.14, -ti.r * 0.85); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(ti.r * 0.72, -ti.r * 0.45); c.lineTo(ti.r * 0.56, -ti.r * 1.18); c.lineTo(ti.r * 0.14, -ti.r * 0.85); c.closePath(); c.fill();
      if (skin === 'cat') {
        c.fillStyle = '#fda4af';
        c.beginPath(); c.moveTo(-ti.r * 0.62, -ti.r * 0.56); c.lineTo(-ti.r * 0.52, -ti.r * 1.0); c.lineTo(-ti.r * 0.22, -ti.r * 0.82); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(ti.r * 0.62, -ti.r * 0.56); c.lineTo(ti.r * 0.52, -ti.r * 1.0); c.lineTo(ti.r * 0.22, -ti.r * 0.82); c.closePath(); c.fill();
        if (tierIdx === 9) {
          c.fillStyle = '#facc15';
          c.beginPath();
          c.moveTo(-ti.r * 0.26, -ti.r * 0.94); c.lineTo(-ti.r * 0.32, -ti.r * 1.2); c.lineTo(-ti.r * 0.1, -ti.r * 1.04);
          c.lineTo(0, -ti.r * 1.24); c.lineTo(ti.r * 0.1, -ti.r * 1.04); c.lineTo(ti.r * 0.32, -ti.r * 1.2); c.lineTo(ti.r * 0.26, -ti.r * 0.94);
          c.closePath(); c.fill();
        }
      }
    }
    c.drawImage(sp.canvas, -sp.half, -sp.half, sp.half * 2, sp.half * 2);

    if (skin === 'fruit') {
      if (tierIdx === 7) {
        c.fillStyle = '#16a34a';
        c.beginPath();
        c.moveTo(-ti.r * 0.32, -ti.r * 0.9); c.lineTo(-ti.r * 0.42, -ti.r * 1.18); c.lineTo(-ti.r * 0.14, -ti.r * 0.96);
        c.lineTo(0, -ti.r * 1.24); c.lineTo(ti.r * 0.14, -ti.r * 0.96); c.lineTo(ti.r * 0.42, -ti.r * 1.18); c.lineTo(ti.r * 0.32, -ti.r * 0.9);
        c.closePath(); c.fill();
      } else {
        c.strokeStyle = '#78350f'; c.lineWidth = Math.max(1.8, ti.r * 0.06);
        c.beginPath(); c.moveTo(0, -ti.r * 0.92); c.lineTo(ti.r * 0.06, -ti.r * 1.12); c.stroke();
        c.fillStyle = '#22c55e';
        c.beginPath(); c.ellipse(ti.r * 0.2, -ti.r * 1.02, ti.r * 0.24, ti.r * 0.11, -0.45, 0, Math.PI * 2); c.fill();
      }
    }
    if (skin === 'dessert' && tierIdx >= 8) {
      c.fillStyle = '#e11d48'; c.beginPath(); c.arc(0, -ti.r * 1.0, ti.r * 0.18, 0, Math.PI * 2); c.fill();
    }
    if (ti.r >= 18 && skin !== 'crystal' && skin !== 'sushi') {
      if (skin === 'neon') {
        c.fillStyle = ti.nc;
        c.fillRect(-ti.r * 0.34, -ti.r * 0.12, ti.r * 0.22, ti.r * 0.11);
        c.fillRect(ti.r * 0.12, -ti.r * 0.12, ti.r * 0.22, ti.r * 0.11);
      } else if (skin === 'pixel') {
        const es = Math.max(3, Math.round(ti.r * 0.17));
        c.fillStyle = '#0f172a';
        c.fillRect(-ti.r * 0.36, -ti.r * 0.12, es, es); c.fillRect(ti.r * 0.18, -ti.r * 0.12, es, es);
        c.fillRect(-ti.r * 0.16, ti.r * 0.22, ti.r * 0.32, Math.max(2, Math.round(es * 0.5)));
      } else if (skin === 'cat') {
        const eo = ti.r * 0.28, er = Math.max(2, ti.r * 0.095);
        c.fillStyle = '#0f172a';
        c.beginPath(); c.arc(-eo, -ti.r * 0.08, er, 0, Math.PI * 2); c.arc(eo, -ti.r * 0.08, er, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#ffffff';
        c.beginPath(); c.arc(-eo - er * 0.25, -ti.r * 0.08 - er * 0.25, er * 0.38, 0, Math.PI * 2);
        c.arc(eo - er * 0.25, -ti.r * 0.08 - er * 0.25, er * 0.38, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fb7185';
        c.beginPath(); c.moveTo(-ti.r * 0.08, ti.r * 0.04); c.lineTo(ti.r * 0.08, ti.r * 0.04); c.lineTo(0, ti.r * 0.13); c.closePath(); c.fill();
        c.strokeStyle = '#0f172a'; c.lineWidth = Math.max(1.4, ti.r * 0.045); c.lineCap = 'round';
        c.beginPath(); c.arc(-ti.r * 0.09, ti.r * 0.15, ti.r * 0.09, 0, Math.PI * 0.9); c.stroke();
        c.beginPath(); c.arc(ti.r * 0.09, ti.r * 0.15, ti.r * 0.09, Math.PI * 0.1, Math.PI); c.stroke();
        c.strokeStyle = 'rgba(15,23,42,0.55)'; c.lineWidth = Math.max(1.1, ti.r * 0.032);
        c.beginPath();
        c.moveTo(-ti.r * 0.48, ti.r * 0.05); c.lineTo(-ti.r * 0.82, -ti.r * 0.02);
        c.moveTo(-ti.r * 0.48, ti.r * 0.16); c.lineTo(-ti.r * 0.82, ti.r * 0.2);
        c.moveTo(ti.r * 0.48, ti.r * 0.05); c.lineTo(ti.r * 0.82, -ti.r * 0.02);
        c.moveTo(ti.r * 0.48, ti.r * 0.16); c.lineTo(ti.r * 0.82, ti.r * 0.2);
        c.stroke();
      } else if (skin === 'dragon') {
        c.fillStyle = '#fef08a';
        c.beginPath(); c.moveTo(-ti.r * 0.36, -ti.r * 0.14); c.lineTo(-ti.r * 0.12, -ti.r * 0.02); c.lineTo(-ti.r * 0.34, ti.r * 0.1); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(ti.r * 0.36, -ti.r * 0.14); c.lineTo(ti.r * 0.12, -ti.r * 0.02); c.lineTo(ti.r * 0.34, ti.r * 0.1); c.closePath(); c.fill();
      } else {
        const eo = ti.r * 0.26, er = Math.max(1.8, ti.r * 0.085);
        c.fillStyle = 'rgba(15,23,42,0.88)';
        c.beginPath(); c.arc(-eo, -ti.r * 0.06, er, 0, Math.PI * 2); c.arc(eo, -ti.r * 0.06, er, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#ffffff';
        c.beginPath(); c.arc(-eo - er * 0.25, -ti.r * 0.06 - er * 0.25, er * 0.38, 0, Math.PI * 2);
        c.arc(eo - er * 0.25, -ti.r * 0.06 - er * 0.25, er * 0.38, 0, Math.PI * 2); c.fill();
        c.strokeStyle = 'rgba(15,23,42,0.8)'; c.lineWidth = Math.max(1.4, ti.r * 0.045); c.lineCap = 'round';
        c.beginPath(); c.arc(0, ti.r * 0.05, ti.r * 0.14, 0.18 * Math.PI, 0.82 * Math.PI); c.stroke();
      }
    }
    c.restore();

    if (skin === 'cosmic' && ti.type === 'saturn') {
      c.save(); c.rotate(angle - 0.25);
      c.strokeStyle = state.theme === 'light' ? 'rgba(202,138,4,0.8)' : 'rgba(254,240,138,0.78)';
      c.lineWidth = Math.max(2.5, ti.r * 0.12);
      c.beginPath(); c.ellipse(0, 0, ti.r * 1.38, ti.r * 0.32, 0, -0.15, Math.PI + 0.15); c.stroke();
      c.restore();
    }
    c.restore(); c.restore();
  }

  function drawTierNumber(c, x, y, r, n) {
    c.save();
    c.font = `800 ${Math.max(11, Math.round(r * 0.62))}px Inter, Prompt, sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineJoin = 'round'; c.lineWidth = Math.max(3, r * 0.14);
    c.strokeStyle = 'rgba(2,6,23,0.9)'; c.strokeText(String(n), x, y);
    c.fillStyle = '#ffffff'; c.fillText(String(n), x, y);
    c.restore();
  }

  function drawCosmicBoss(c, b) {
    c.save(); c.translate(b.x, b.y);
    const r = b.r * (1 + 0.06 * Math.sin(state.time * 6));
    const c1 = b.c1 || '#4c0519', c2 = b.c2 || '#be123c', accent = b.accent || '#fde047';

    if (b.type === 'gravity') {
      c.save(); c.rotate(state.time * (b.abilityActiveTimer > 0 ? 4.2 : 1.8));
      c.strokeStyle = b.abilityActiveTimer > 0 ? '#e879f9' : accent; c.lineWidth = 2.5; c.setLineDash([8, 6]);
      c.beginPath(); c.arc(0, 0, r + (b.abilityActiveTimer > 0 ? 12 : 6), 0, Math.PI * 2); c.stroke();
      c.restore();
    } else if (b.type === 'aegis' && b.shield > 0) {
      c.save(); c.rotate(-state.time * 1.1); c.strokeStyle = '#67e8f9'; c.lineWidth = 2.8;
      c.beginPath();
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3;
        const px = Math.cos(ang) * (r + 9), py = Math.sin(ang) * (r + 9);
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.closePath(); c.stroke(); c.restore();
    } else if (b.type === 'summoner') {
      c.fillStyle = '#fde047';
      for (let i = 0; i < 5; i++) {
        const ang = -Math.PI + 0.4 + (i * (Math.PI - 0.8)) / 4;
        c.beginPath();
        c.moveTo(Math.cos(ang) * (r + 10), Math.sin(ang) * (r + 10));
        c.lineTo(Math.cos(ang) * (r + 1) - 4, Math.sin(ang) * (r + 1) + 2);
        c.lineTo(Math.cos(ang) * (r + 1) + 4, Math.sin(ang) * (r + 1) + 2);
        c.closePath(); c.fill();
      }
    } else if (b.type === 'frost') {
      c.save(); c.rotate(state.time * 0.6); c.fillStyle = b.freezeFlash ? '#ffffff' : '#bae6fd';
      for (let i = 0; i < 8; i++) {
        c.rotate(Math.PI / 4);
        c.beginPath(); c.moveTo(r - 2, -5); c.lineTo(r + 13, 0); c.lineTo(r - 2, 5); c.closePath(); c.fill();
      }
      c.restore();
    } else if (b.type === 'quantum') {
      for (let i = 0; i < 2; i++) {
        const ang = state.time * (b.enraged ? 6.5 : 3.8) + i * Math.PI;
        c.beginPath(); c.arc(Math.cos(ang) * (r + 10), Math.sin(ang) * (r + 10), 4.5, 0, Math.PI * 2);
        c.fillStyle = i === 0 ? '#fde047' : '#38bdf8'; c.fill();
      }
    }

    const grad = c.createRadialGradient(0, 0, r * 0.15, 0, 0, r);
    grad.addColorStop(0, b.hitFlash > 0 ? '#ffffff' : c1);
    grad.addColorStop(0.62, c2); grad.addColorStop(1, '#0f172a');
    c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fillStyle = grad; c.fill();

    c.fillStyle = accent;
    c.beginPath(); c.moveTo(-12, -5); c.lineTo(-3, -1); c.lineTo(-10, 3); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(12, -5); c.lineTo(3, -1); c.lineTo(10, 3); c.closePath(); c.fill();

    c.font = '700 9.5px Prompt, Inter, sans-serif'; c.textAlign = 'center';
    c.fillStyle = 'rgba(248,250,252,0.94)'; c.fillText(`${b.icon || '👾'} ${b.name || 'Boss'}`, 0, -r - 22);

    const bw = 60, bh = 7;
    c.fillStyle = 'rgba(15,23,42,0.85)'; c.beginPath(); c.roundRect(-bw / 2, -r - 17, bw, bh, 4); c.fill();
    c.fillStyle = b.shield > 0 ? '#22d3ee' : '#fb7185';
    c.beginPath(); c.roundRect(-bw / 2, -r - 17, bw * Math.max(0, b.hp / b.maxHp), bh, 4); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 1;
    c.beginPath(); c.roundRect(-bw / 2, -r - 17, bw, bh, 4); c.stroke();

    if (b.shield > 0) {
      for (let i = 0; i < b.shield; i++) {
        const px = -((b.shield - 1) * 9) / 2 + i * 9;
        c.beginPath(); c.arc(px, -r - 32, 3.2, 0, Math.PI * 2);
        c.fillStyle = '#67e8f9'; c.fill(); c.strokeStyle = '#0e7490'; c.lineWidth = 1; c.stroke();
      }
    }
    c.restore();
  }

  function render() {
    const isLight = state.theme === 'light';
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offsetX, dpr * offsetY);

    if (state.shakeTime > 0 && !state.a11y.reduceMotion) {
      const mag = state.shakeMag * (state.shakeTime / 0.35);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    drawArenaBackground(ctx, isLight);

    if (state.feverTimer > 0 && state.mode === 'playing') {
      const pulse = 0.09 + 0.05 * Math.sin(state.time * 7);
      const fGrad = ctx.createLinearGradient(0, 0, WORLD_W, WORLD_H);
      fGrad.addColorStop(0, `rgba(251,191,36,${pulse.toFixed(2)})`);
      fGrad.addColorStop(0.5, `rgba(217,70,239,${pulse.toFixed(2)})`);
      fGrad.addColorStop(1, `rgba(56,189,248,${pulse.toFixed(2)})`);
      ctx.fillStyle = fGrad; ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }

    const starCount = state.ecoMode ? 18 : stars.length;
    ctx.fillStyle = isLight ? '#4f46e5' : '#e2e8f0';
    for (let i = 0; i < starCount; i++) {
      const st = stars[i];
      const alpha = state.ecoMode ? 0.32 : (0.2 + 0.5 * (0.5 + 0.5 * Math.sin(state.time * st.speed + st.phase)));
      ctx.globalAlpha = isLight ? alpha * 0.35 : alpha;
      ctx.fillRect(st.x - st.r, st.y - st.r, st.r * 1.8, st.r * 1.8);
    }
    ctx.globalAlpha = 1;

    if ((state.windTimer > 0 || state.gravTiltTimer > 0) && state.mode === 'playing') {
      const dir = state.gravTiltTimer > 0 ? state.gravTiltDir : state.windDir;
      ctx.save();
      ctx.strokeStyle = state.gravTiltTimer > 0
        ? 'rgba(217, 70, 239, 0.28)'
        : (isLight ? 'rgba(217, 119, 6, 0.35)' : 'rgba(251, 191, 36, 0.26)');
      ctx.lineWidth = 2;
      for (let i = 0; i < 9; i++) {
        const y = 140 + i * 48;
        const offset = ((state.time * 280 * dir + i * 90) % WORLD_W + WORLD_W) % WORLD_W;
        ctx.beginPath();
        ctx.moveTo(offset, y);
        ctx.lineTo(offset + 48 * dir, y + (state.gravTiltTimer > 0 ? 18 : 0));
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.strokeStyle = isLight ? 'rgba(99,102,241,0.25)' : 'rgba(125,211,252,0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(WALL_PAD, DANGER_Y); ctx.lineTo(WALL_PAD, FLOOR_Y);
    ctx.lineTo(WORLD_W - WALL_PAD, FLOOR_Y); ctx.lineTo(WORLD_W - WALL_PAD, DANGER_Y);
    ctx.stroke();

    const dangerAlpha = state.dangerTimer > 0 ? 0.5 + 0.45 * Math.sin(state.time * 12) : 0.28;
    ctx.save(); ctx.setLineDash([7, 7]);
    ctx.strokeStyle = state.dangerTimer > 0 ? `rgba(225,29,72,${dangerAlpha.toFixed(2)})` : (isLight ? 'rgba(100,116,139,0.28)' : 'rgba(148,163,184,0.28)');
    ctx.lineWidth = state.dangerTimer > 0 ? 2.2 : 1.3;
    ctx.beginPath(); ctx.moveTo(WALL_PAD, DANGER_Y); ctx.lineTo(WORLD_W - WALL_PAD, DANGER_Y); ctx.stroke();
    ctx.restore();

    if (state.dangerTimer > 0.15 && state.mode === 'playing') {
      const rem = Math.max(0, 3.0 - state.dangerTimer).toFixed(1);
      ctx.save(); ctx.fillStyle = 'rgba(225,29,72,0.92)';
      ctx.beginPath(); ctx.roundRect(WORLD_W / 2 - 56, DANGER_Y - 12, 112, 23, 12); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '700 11.5px Prompt, Inter, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`${isEn() ? 'DANGER!' : 'อันตราย!'} ${rem}s`, WORLD_W / 2, DANGER_Y - 0.5);
      ctx.restore();
    }

    // SMART AIM LANDING PREVIEW
    if (state.mode === 'playing' && state.dropTimer <= 0 && !state.laserMode) {
      const ax = clampAim(state.aimX);
      const curR = getCurrentRadius();
      const landing = computeAimLanding(ax, curR);
      const spec = state.currentTier < 0 ? state.currentTier : 0;

      ctx.save();
      ctx.setLineDash([5, 6]);
      ctx.strokeStyle = landing.willMerge
        ? 'rgba(250, 204, 21, 0.72)'
        : (isLight ? 'rgba(2, 132, 199, 0.35)' : 'rgba(125, 211, 252, 0.32)');
      ctx.lineWidth = landing.willMerge ? 2.2 : 1.6;
      ctx.beginPath(); ctx.moveTo(ax, SPAWN_Y + curR); ctx.lineTo(ax, Math.max(SPAWN_Y + curR, landing.y)); ctx.stroke();
      ctx.restore();

      // Ghost preview circle at exact landing spot
      ctx.save();
      ctx.globalAlpha = landing.willMerge ? 0.55 : 0.28;
      ctx.beginPath(); ctx.arc(ax, landing.y, curR, 0, Math.PI * 2);
      ctx.fillStyle = landing.willMerge ? 'rgba(250, 204, 21, 0.3)' : (isLight ? 'rgba(14,165,233,0.18)' : 'rgba(125,211,252,0.18)');
      ctx.fill();
      ctx.strokeStyle = landing.willMerge ? '#fde047' : (isLight ? '#0284c7' : '#7dd3fc');
      ctx.lineWidth = landing.willMerge ? 2.4 : 1.5;
      ctx.stroke();
      ctx.restore();

      if (state.currentTier === -3) {
        ctx.save();
        ctx.setLineDash([6, 6]);
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.52)';
        ctx.fillStyle = 'rgba(251, 146, 60, 0.08)';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(ax, landing.y, 132, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      }

      if (landing.willMerge && landing.hitPlanet) {
        const pulse = 1 + 0.08 * Math.sin(state.time * 10);
        ctx.save();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(landing.hitPlanet.x, landing.hitPlanet.y, landing.hitPlanet.r * pulse + 3, 0, Math.PI * 2); ctx.stroke();
        ctx.font = '800 10px Prompt, Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.fillText(`✨ ${t('mergeHint')}`, ax, Math.max(DANGER_Y + 12, landing.y - curR - 6));
        ctx.restore();
      }

      drawPlanetArt(ctx, ax, SPAWN_Y, curR, spec ? 0 : state.currentTier, 0, state.time, false, false, spec);
    }

    for (const sw of state.shockwaves) {
      ctx.save(); ctx.strokeStyle = sw.color; ctx.globalAlpha = Math.max(0, sw.alpha); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }

    for (const p of state.planets) {
      const pSpec = p.bomb ? -3 : (p.magnet ? -4 : (p.wildcard ? -2 : 0));
      drawPlanetArt(ctx, p.x, p.y, p.r * p.scaleAnim, pSpec ? 0 : p.tier, p.angle, state.time, false, p.locked, pSpec);
      if (state.a11y.tierNumbers && !p.locked && !pSpec && p.tier >= 0) drawTierNumber(ctx, p.x, p.y + 1, p.r * p.scaleAnim, p.tier + 1);
      if (state.laserMode && state.mode === 'playing') {
        ctx.save(); ctx.strokeStyle = 'rgba(225,29,72,0.85)'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 4, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
    }

    if (state.boss) drawCosmicBoss(ctx, state.boss);

    for (const lb of state.laserBeams) {
      ctx.save(); ctx.globalAlpha = Math.max(0, lb.life / lb.maxLife);
      ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(lb.x1, lb.y1); ctx.lineTo(lb.x2, lb.y2); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore();
    }

    for (const la of state.lightningArcs) {
      ctx.save(); ctx.globalAlpha = Math.max(0, la.life / la.maxLife);
      ctx.strokeStyle = la.color; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(la.x1, la.y1);
      ctx.lineTo((la.x1 + la.x2) / 2 + (Math.random() - 0.5) * 28, (la.y1 + la.y2) / 2 + (Math.random() - 0.5) * 28);
      ctx.lineTo(la.x2, la.y2); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
    }

    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      if (pt.shape === 'star') {
        const s = pt.r * 1.4;
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y - s); ctx.lineTo(pt.x + s * 0.3, pt.y - s * 0.3);
        ctx.lineTo(pt.x + s, pt.y); ctx.lineTo(pt.x + s * 0.3, pt.y + s * 0.3);
        ctx.lineTo(pt.x, pt.y + s); ctx.lineTo(pt.x - s * 0.3, pt.y + s * 0.3);
        ctx.lineTo(pt.x - s, pt.y); ctx.lineTo(pt.x - s * 0.3, pt.y - s * 0.3);
        ctx.closePath(); ctx.fill();
      } else {
        ctx.fillRect(pt.x - pt.r, pt.y - pt.r, pt.r * 1.9, pt.r * 1.9);
      }
    }
    ctx.globalAlpha = 1;

    if (state.comboGlow > 0 && !state.a11y.reduceMotion) {
      const g = ctx.createRadialGradient(WORLD_W / 2, WORLD_H / 2, WORLD_H * 0.28, WORLD_W / 2, WORLD_H / 2, WORLD_H * 0.75);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, state.comboGlowColor);
      ctx.save(); ctx.globalAlpha = Math.min(0.55, state.comboGlow * 0.55);
      ctx.fillStyle = g; ctx.fillRect(0, 0, WORLD_W, WORLD_H); ctx.restore();
    }

    if (state.freezeTimer > 0) {
      ctx.save(); ctx.globalAlpha = Math.min(0.4, state.freezeTimer * 0.3);
      ctx.fillStyle = '#7dd3fc'; ctx.fillRect(0, 0, WORLD_W, SPAWN_Y + 36);
      ctx.globalAlpha = 1; ctx.font = '800 15px Prompt, Inter, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#f0f9ff'; ctx.fillText(isEn() ? '🧊 FROZEN' : '🧊 แช่แข็ง!', WORLD_W / 2, SPAWN_Y - 22);
      ctx.restore();
    }

    if (state.ultimateFlash > 0 && !state.a11y.reduceMotion) {
      const flashGrad = ctx.createRadialGradient(WORLD_W / 2, WORLD_H * 0.55, 10, WORLD_W / 2, WORLD_H * 0.55, WORLD_W);
      flashGrad.addColorStop(0, `rgba(254,240,138,${(state.ultimateFlash * 0.72).toFixed(2)})`);
      flashGrad.addColorStop(0.55, `rgba(217,70,239,${(state.ultimateFlash * 0.45).toFixed(2)})`);
      flashGrad.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = flashGrad; ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }

    for (const pop of state.popups) {
      ctx.save(); ctx.globalAlpha = Math.min(1, pop.life / (pop.maxLife * 0.5));
      ctx.font = `700 ${pop.size || 14}px Prompt, Inter, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = isLight ? 'rgba(255,255,255,0.85)' : 'rgba(2,6,23,0.78)';
      ctx.fillText(pop.text, pop.x + 1, pop.y + 1.5);
      ctx.fillStyle = pop.color; ctx.fillText(pop.text, pop.x, pop.y); ctx.restore();
    }

    ctx.restore();
  }

  // ==========================================
  // 12. MAIN LOOP, CONTROLS & INIT
  // ==========================================
  let lastRenderTime = 0;
  let lowFpsMs = 0;
  let autoEcoTriggered = false;
  function loop(now) {
    rafId = requestAnimationFrame(loop);
    if (document.hidden) { lastTime = now; return; }
    if (state.mode !== 'playing') {
      if (now - lastRenderTime >= 1000) { lastRenderTime = now; render(); }
      lastTime = now; return;
    }
    const minFrameMs = state.ecoMode ? 28.5 : 15.8;
    if (now - lastRenderTime < minFrameMs) return;
    const rawMs = now - lastTime;
    if (state.a11y.autoEco && !state.ecoMode && !autoEcoTriggered && rawMs < 250) {
      lowFpsMs = rawMs > 26 ? lowFpsMs + rawMs : Math.max(0, lowFpsMs - rawMs * 2);
      if (lowFpsMs > 4500) {
        autoEcoTriggered = true;
        applyEcoMode(true, true);
        showToast(isEn() ? '🌿 Device is slow — Eco Mode enabled (change in Settings)' : '🌿 เครื่องค่อนข้างช้า เปิดโหมดเย็นให้แล้ว (ปิดได้ในตั้งค่า)');
      }
    }
    const dt = Math.min(0.035, Math.max(0.001, rawMs / 1000));
    lastTime = now; lastRenderTime = now;
    state.time += dt;
    stepPhysics(dt);
    render();
  }

  function startLoop() {
    if (rafId !== null) cancelAnimationFrame(rafId);
    lastTime = performance.now(); lastRenderTime = 0;
    render();
    rafId = requestAnimationFrame(loop);
  }

  function applyEcoMode(enabled, silent) {
    state.ecoMode = !!enabled;
    try { localStorage.setItem(KEYS.ECO, state.ecoMode ? '1' : '0'); } catch (_) {}
    if (ecoSettingsVal) ecoSettingsVal.textContent = state.ecoMode ? (isEn() ? 'ON (35fps)' : 'เปิด (35fps)') : (isEn() ? 'OFF (60fps)' : 'ปิด (60fps)');
    planetSpriteCache.clear();
    resizeCanvas();
    if (!silent) showToast(state.ecoMode ? (isEn() ? '🌿 Eco Mode ON (35fps)' : '🌿 เปิดโหมดเย็นแล้ว (35fps)') : (isEn() ? '⚡ Smooth 60fps Mode' : '⚡ กลับสู่โหมดลื่นไหล 60fps'));
  }

  function toggleMute() {
    const nextMuted = !AudioFX.isMuted();
    AudioFX.setMuted(nextMuted);
    soundOnIcon.classList.toggle('hidden', nextMuted);
    soundOffIcon.classList.toggle('hidden', !nextMuted);
  }

  function toggleBgm() {
    const nextOn = !AudioFX.isBgmEnabled();
    AudioFX.setBgmEnabled(nextOn, state.mode === 'playing');
    applyBgmUI(nextOn);
    try { localStorage.setItem(KEYS.BGM, nextOn ? '1' : '0'); } catch (_) {}
    if (nextOn && state.mode === 'playing') { AudioFX.unlock(); AudioFX.startBGM(); }
  }

  function clientToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - offsetX) / Math.max(0.001, scale),
      y: (clientY - rect.top - offsetY) / Math.max(0.001, scale)
    };
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (state.mode !== 'playing') return;
    AudioFX.unlock();
    const pt = clientToWorld(e.clientX, e.clientY);
    if (state.laserMode) { fireLaserAt(pt.x, pt.y); return; }
    state.pointerActive = true;
    state.aimX = clampAim(pt.x);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (state.mode !== 'playing' || state.laserMode) return;
    if (e.pointerType === 'mouse' || state.pointerActive) state.aimX = clampAim(clientToWorld(e.clientX, e.clientY).x);
  });
  window.addEventListener('pointerup', (e) => {
    if (!state.pointerActive) return;
    state.pointerActive = false;
    if (state.mode !== 'playing' || state.laserMode) return;
    state.aimX = clampAim(clientToWorld(e.clientX, e.clientY).x);
    dropCurrentPlanet();
  });

  window.addEventListener('keydown', (e) => {
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.code === 'KeyM') { toggleMute(); return; }
    if (e.code === 'KeyB') { toggleBgm(); return; }
    if (e.code === 'KeyT') { applyTheme(state.theme === 'dark' ? 'light' : 'dark'); return; }
    if (e.code === 'KeyL') { AudioFX.unlock(); applyEcoMode(!state.ecoMode, false); return; }
    if (e.code === 'Escape' && state.tutorialOpen) { e.preventDefault(); closeTutorial(); return; }
    if (e.code === 'Escape' && state.settingsOpen) { e.preventDefault(); closeSettings(); return; }
    if (e.code === 'Escape' && state.codexOpen) { e.preventDefault(); closeCodex(); return; }
    if (e.code === 'Escape' && !shareModal.classList.contains('hidden')) { e.preventDefault(); shareModal.classList.add('hidden'); return; }
    if (e.code === 'Escape' && state.laserMode) { e.preventDefault(); state.laserMode = false; updateHUD(); return; }
    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (state.mode === 'playing' || state.mode === 'paused') { e.preventDefault(); togglePause(); }
      return;
    }
    if (state.mode !== 'playing') return;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { e.preventDefault(); state.keys.left = true; }
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); state.keys.right = true; }
    else if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'Enter') { e.preventDefault(); dropCurrentPlanet(); }
    else if (e.code === 'KeyC') { e.preventDefault(); triggerHoldSwap(); }
    else if (e.code === 'KeyQ' || e.code === 'Digit1') { e.preventDefault(); triggerSwapHelper(); }
    else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'Digit2') { e.preventDefault(); triggerCosmicPulse(); }
    else if (e.code === 'KeyE' || e.code === 'Digit3') { e.preventDefault(); toggleLaserMode(); }
    else if (e.code === 'KeyR' || e.code === 'Digit4') { e.preventDefault(); triggerUltimate(); }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') state.keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') state.keys.right = false;
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { state.pointerActive = false; saveRunState(); AudioFX.stopBGM(); }
    else { lastTime = performance.now(); if (state.mode === 'playing' && AudioFX.isBgmEnabled()) AudioFX.startBGM(); render(); }
  });
  window.addEventListener('pagehide', () => saveRunState());

  // Wire UI Events
  document.querySelectorAll('.mode-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      state.gameMode = btn.dataset.mode || 'classic';
      if (state.gameMode !== 'challenge') {
        state.activeSeed = '';
        state.challengeTarget = 0;
      }
      syncModePillsUI();
      updateChallengeBannerUI();
    });
  });
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeCodexTab = btn.dataset.tab || 'codex';
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b === btn));
      renderCodexTab();
    });
  });

  if (holdBtn) holdBtn.addEventListener('click', triggerHoldSwap);
  themeBtn.addEventListener('click', () => applyTheme(state.theme === 'dark' ? 'light' : 'dark'));
  bgmBtn.addEventListener('click', toggleBgm);
  muteBtn.addEventListener('click', toggleMute);
  pauseBtn.addEventListener('click', togglePause);
  restartBtn.addEventListener('click', () => { AudioFX.unlock(); resetGame(true); });
  startBtn.addEventListener('click', () => { AudioFX.unlock(); resetGame(true); });
  resumeBtn.addEventListener('click', togglePause);
  pauseRestartBtn.addEventListener('click', () => { AudioFX.unlock(); resetGame(true); });
  backToMenuBtn.addEventListener('click', () => { saveRunState(); resetGame(false); });
  playAgainBtn.addEventListener('click', () => { AudioFX.unlock(); resetGame(true); });
  overToMenuBtn.addEventListener('click', () => resetGame(false));

  if (resumeSavedBtn) resumeSavedBtn.addEventListener('click', restoreSavedRun);
  if (challengeToggleBtn && challengePanel) challengeToggleBtn.addEventListener('click', () => challengePanel.classList.toggle('hidden'));
  if (cancelChallengeBtn) {
    cancelChallengeBtn.addEventListener('click', () => {
      state.activeSeed = ''; state.challengeTarget = 0; state.gameMode = 'classic';
      syncModePillsUI(); updateChallengeBannerUI();
      try { history.replaceState(null, '', location.pathname); } catch (_) {}
      showToast(isEn() ? 'Duel mode canceled' : 'ยกเลิกโหมดท้าดวลแล้ว');
    });
  }
  if (playSeedBtn && seedInput) {
    playSeedBtn.addEventListener('click', () => {
      const clean = sanitizeSeed(seedInput.value);
      if (!clean) { showToast(isEn() ? '⚠️ Enter a duel code first' : '⚠️ กรุณาใส่รหัสท้าดวลก่อนนะ'); return; }
      state.activeSeed = clean; state.challengeTarget = 0; state.gameMode = 'challenge';
      challengePanel.classList.add('hidden'); AudioFX.unlock(); resetGame(true);
    });
  }
  if (createChallengeBtn) {
    createChallengeBtn.addEventListener('click', () => {
      const code = generateChallengeCode();
      state.activeSeed = code; state.challengeTarget = 0; state.gameMode = 'challenge';
      if (seedInput) seedInput.value = code;
      syncModePillsUI(); updateChallengeBannerUI();
      copyText(buildChallengeUrl(code, 0), isEn() ? `🔗 Duel link #${code} copied!` : `🔗 คัดลอกลิงก์ท้าดวล #${code} แล้ว!`);
    });
  }
  if (copyChallengeLinkBtn) {
    copyChallengeLinkBtn.addEventListener('click', () => {
      const code = state.activeSeed || generateChallengeCode();
      copyText(buildChallengeUrl(code, state.score), isEn() ? `🔗 Duel link #${code} copied!` : `🔗 คัดลอกลิงก์ท้าดวล #${code} แล้ว!`);
    });
  }

  openSkinsStartBtn.addEventListener('click', () => openCodex('skins'));
  openShopStartBtn.addEventListener('click', () => openCodex('shop'));
  openCodexStartBtn.addEventListener('click', () => openCodex('leaderboard'));
  openCodexPauseBtn.addEventListener('click', () => openCodex('skins'));
  openCodexOverBtn.addEventListener('click', () => openCodex('leaderboard'));
  codexStripBtn.addEventListener('click', () => openCodex('codex'));
  closeCodexBtn.addEventListener('click', closeCodex);

  settingsBtn.addEventListener('click', openSettings);
  openSettingsStartBtn.addEventListener('click', openSettings);
  openSettingsPauseBtn.addEventListener('click', openSettings);
  closeSettingsBtn.addEventListener('click', () => closeSettings(false));

  langQuickBtn.addEventListener('click', () => applyLanguage(state.lang === 'th' ? 'en' : 'th'));
  langThBtn.addEventListener('click', () => applyLanguage('th'));
  langEnBtn.addEventListener('click', () => applyLanguage('en'));

  let lastSfxPreviewTime = 0;
  sfxVolSlider.addEventListener('input', () => {
    const pct = Number(sfxVolSlider.value);
    sfxVolLabel.textContent = `${pct}%`;
    AudioFX.setSfxVolume(pct / 100);
    saveAudioPrefs();
    const now = performance.now();
    if (pct > 0 && now - lastSfxPreviewTime > 180) {
      lastSfxPreviewTime = now;
      AudioFX.unlock();
      AudioFX.playSwap();
    }
  });
  bgmVolSlider.addEventListener('input', () => {
    const pct = Number(bgmVolSlider.value);
    bgmVolLabel.textContent = `${pct}%`;
    AudioFX.unlock();
    AudioFX.setBgmVolume(pct / 100);
    saveAudioPrefs();
  });
  themeSettingsBtn.addEventListener('click', () => applyTheme(state.theme === 'dark' ? 'light' : 'dark'));
  ecoSettingsBtn.addEventListener('click', () => { AudioFX.unlock(); applyEcoMode(!state.ecoMode, false); });
  if (tierNumBtn) tierNumBtn.addEventListener('click', () => toggleA11y('tierNumbers'));
  if (reduceMotionBtn) reduceMotionBtn.addEventListener('click', () => toggleA11y('reduceMotion'));
  if (autoEcoBtn) autoEcoBtn.addEventListener('click', () => toggleA11y('autoEco'));
  if (questStartBtn) questStartBtn.addEventListener('click', () => { AudioFX.unlock(); openCodex('quests'); });
  openTutorialBtn.addEventListener('click', openTutorial);

  resetSaveBtn.addEventListener('click', () => handleResetClick('save', resetSaveBtn, resetSaveLabel, () => {
    clearSavedRun();
    showToast(isEn() ? '💾 Saved run cleared' : '💾 ล้างเซฟเกมค้างอยู่แล้ว');
  }));
  resetRefundBtn.addEventListener('click', () => handleResetClick('refund', resetRefundBtn, resetRefundLabel, refundAllUpgrades));
  resetAllBtn.addEventListener('click', () => handleResetClick('all', resetAllBtn, resetAllLabel, factoryResetAllData));

  tutSkipBtn.addEventListener('click', closeTutorial);
  tutBackBtn.addEventListener('click', () => { if (tutStep > 0) { tutStep--; renderTutorialStep(); } });
  tutNextBtn.addEventListener('click', () => {
    const len = (TUTORIAL_STEPS[state.lang] || TUTORIAL_STEPS.th).length;
    if (tutStep < len - 1) { tutStep++; renderTutorialStep(); }
    else closeTutorial();
  });

  shareCardBtn.addEventListener('click', openShareCard);
  closeShareBtn.addEventListener('click', () => shareModal.classList.add('hidden'));
  copyScoreBtn.addEventListener('click', copyScoreText);
  downloadCardBtn.addEventListener('click', () => {
    if (!lastShareDataUrl) return;
    const a = document.createElement('a');
    a.href = lastShareDataUrl; a.download = `cosmic-merge-${state.score}.png`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    showToast(isEn() ? '💾 PNG saved!' : '💾 บันทึกภาพการ์ดคะแนนแล้ว!');
  });

  swapBtn.addEventListener('click', triggerSwapHelper);
  pulseBtn.addEventListener('click', triggerCosmicPulse);
  laserBtn.addEventListener('click', toggleLaserMode);
  ultBtn.addEventListener('click', triggerUltimate);

  // Prevent iOS Safari zoom gestures
  document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('gesturechange', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('gestureend', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('touchstart', (e) => { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });
  document.addEventListener('touchmove', (e) => { if ((e.touches && e.touches.length > 1) || (typeof e.scale === 'number' && e.scale !== 1)) e.preventDefault(); }, { passive: false });
  let lastTouchEndTime = 0;
  document.addEventListener('touchend', (e) => {
    const now = Date.now();
    const allow = e.target && e.target.closest && e.target.closest('button, a, input, select, textarea, #codexContent, #settingsModal, #tutorialModal');
    if (now - lastTouchEndTime <= 300 && !allow) e.preventDefault();
    lastTouchEndTime = now;
  }, { passive: false });
  document.addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });

  window.addEventListener('resize', resizeCanvas);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', resizeCanvas);
  window.addEventListener('orientationchange', () => setTimeout(resizeCanvas, 150));
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => resizeCanvas()).observe(canvasShell);

  function init() {
    loadSavedPrefs();
    let savedEco = false; try { savedEco = localStorage.getItem(KEYS.ECO) === '1'; } catch (_) {}
    applyEcoMode(savedEco, true);

    let hasSeed = false;
    try {
      const params = new URLSearchParams(location.search);
      const rawSeed = sanitizeSeed(params.get('seed'));
      if (rawSeed) {
        hasSeed = true;
        state.activeSeed = rawSeed;
        const tVal = parseInt(params.get('target') || '0', 10);
        state.challengeTarget = !Number.isNaN(tVal) && tVal > 0 ? tVal : 0;
        state.gameMode = 'challenge';
      }
    } catch (_) {}

    resetGame(false);
    resizeCanvas();
    startLoop();

    // First-time quick tutorial (skip when arriving directly from a friend challenge link)
    try {
      if (!hasSeed && localStorage.getItem(KEYS.TUTORIAL) !== '1') {
        openTutorial();
      }
    } catch (_) {}

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('./sw.js').then((reg) => {
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              showToast(isEn() ? '✨ Update ready — refresh to apply' : '✨ มีเวอร์ชันใหม่พร้อมใช้งาน รีเฟรชหน้าเพื่ออัปเดต');
            }
          });
        });
      }).catch(() => {});
    }
  }

  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', init);
  else init();
})();
