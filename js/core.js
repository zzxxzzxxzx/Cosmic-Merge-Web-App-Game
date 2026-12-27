/* ==========================================
   COSMIC MERGE — CORE (pure logic, no DOM)
   Loaded in the browser as window.CM_CORE and
   in Node (tests) via require('./js/core.js')
   ========================================== */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CM_CORE = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  // ---------- Dates ----------
  function pad2(n) { return String(n).padStart(2, '0'); }

  function dateKey(d) {
    const x = d instanceof Date ? d : new Date();
    return `${x.getFullYear()}-${pad2(x.getMonth() + 1)}-${pad2(x.getDate())}`;
  }

  function yesterdayKey(d) {
    const x = new Date(d instanceof Date ? d.getTime() : Date.now());
    x.setDate(x.getDate() - 1);
    return dateKey(x);
  }

  // ---------- Seeds & RNG ----------
  function hashSeedString(str) {
    let h = 2166136261 >>> 0;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h || 1;
  }

  function sanitizeSeed(raw) {
    return String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 16);
  }

  // One Mulberry32 step on an explicit state (so run state can be saved/restored).
  function mulberryNext(stateInt) {
    const a = ((stateInt >>> 0) + 0x6D2B79F5) | 0;
    const next = a >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return { value: ((x ^ (x >>> 14)) >>> 0) / 4294967296, state: next };
  }

  // Standalone seeded generator. getState()/setState() allow save & resume.
  function createRng(seedInt) {
    let st = (seedInt >>> 0) || 1;
    const fn = function () {
      const r = mulberryNext(st);
      st = r.state;
      return r.value;
    };
    fn.getState = () => st >>> 0;
    fn.setState = (v) => { st = (v >>> 0) || 1; };
    return fn;
  }

  // ---------- Combo ranks ----------
  const COMBO_RANKS = [
    { min: 15, key: 'cosmic', th: 'จักรวาลระเบิด!!', en: 'COSMIC!!', color: '#f0abfc', size: 30 },
    { min: 10, key: 'legend', th: 'ระดับตำนาน!', en: 'LEGENDARY!', color: '#fde047', size: 27 },
    { min: 7, key: 'amazing', th: 'สุดยอด!', en: 'AMAZING!', color: '#fb923c', size: 24 },
    { min: 5, key: 'great', th: 'เยี่ยมมาก!', en: 'GREAT!', color: '#4ade80', size: 21 },
    { min: 3, key: 'nice', th: 'ดีมาก!', en: 'NICE!', color: '#38bdf8', size: 18 }
  ];

  function comboRank(n) {
    for (const r of COMBO_RANKS) if (n >= r.min) return r;
    return null;
  }

  // Only announce when a combo count first crosses a rank threshold.
  function comboRankCrossed(n) {
    const r = comboRank(n);
    return r && r.min === n ? r : null;
  }

  // ---------- Daily quests ----------
  // mode 'sum' = accumulates over the day, 'max' = best single value (run-based / threshold)
  const QUEST_KINDS = [
    { type: 'merge', mode: 'sum', targets: [25, 45, 70], rewards: [14, 22, 32] },
    { type: 'combo', mode: 'max', targets: [3, 4, 6], rewards: [14, 22, 34] },
    { type: 'tier', mode: 'max', targets: [4, 5, 7], rewards: [14, 24, 36] },
    { type: 'score', mode: 'max', targets: [1500, 3000, 5500], rewards: [14, 24, 38] },
    { type: 'boss', mode: 'sum', targets: [1, 2, 3], rewards: [20, 34, 50] },
    { type: 'mission', mode: 'sum', targets: [1, 2, 4], rewards: [12, 20, 34] },
    { type: 'game', mode: 'sum', targets: [2, 3, 5], rewards: [10, 14, 22] }
  ];

  const QUEST_ALL_BONUS = 30;

  function generateDailyQuests(key) {
    const rng = createRng(hashSeedString(`${key}|quests`));
    const pool = QUEST_KINDS.slice();
    const items = [];
    for (let slot = 0; slot < 3; slot++) {
      const idx = Math.floor(rng() * pool.length);
      const kind = pool.splice(idx, 1)[0];
      // slot 0 easy, slot 1 medium/easy, slot 2 hard-ish
      const diff = Math.min(2, slot === 0 ? 0 : slot === 1 ? Math.floor(rng() * 2) + 1 : 2);
      items.push({
        id: `${kind.type}_${diff}`,
        type: kind.type,
        mode: kind.mode,
        target: kind.targets[diff],
        reward: kind.rewards[diff],
        progress: 0,
        done: false
      });
    }
    return { date: key, items, bonusClaimed: false };
  }

  // Validate untrusted (localStorage) quest data; regenerate if stale/corrupt.
  function ensureQuests(saved, key) {
    const ok = saved && typeof saved === 'object' && saved.date === key &&
      Array.isArray(saved.items) && saved.items.length === 3 &&
      saved.items.every(q => q && typeof q.type === 'string' && Number.isFinite(q.target) &&
        Number.isFinite(q.progress) && Number.isFinite(q.reward));
    return ok ? saved : generateDailyQuests(key);
  }

  // Apply a gameplay event. Returns the list of quests completed by this event.
  function applyQuestEvent(quests, type, value) {
    const completed = [];
    if (!quests || !Array.isArray(quests.items)) return completed;
    const v = Number(value);
    if (!Number.isFinite(v)) return completed;
    for (const q of quests.items) {
      if (q.done || q.type !== type) continue;
      q.progress = q.mode === 'sum' ? q.progress + v : Math.max(q.progress, v);
      if (q.progress >= q.target) {
        q.progress = q.target;
        q.done = true;
        completed.push(q);
      }
    }
    return completed;
  }

  function questsAllDone(quests) {
    return !!quests && Array.isArray(quests.items) && quests.items.length > 0 && quests.items.every(q => q.done);
  }

  return {
    dateKey, yesterdayKey, hashSeedString, sanitizeSeed, mulberryNext, createRng,
    COMBO_RANKS, comboRank, comboRankCrossed,
    QUEST_KINDS, QUEST_ALL_BONUS, generateDailyQuests, ensureQuests, applyQuestEvent, questsAllDone
  };
});
