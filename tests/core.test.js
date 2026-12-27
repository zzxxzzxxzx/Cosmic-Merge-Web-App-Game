'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../js/core.js');

test('hashSeedString is deterministic and never 0', () => {
  assert.equal(core.hashSeedString('CM-ABCD'), core.hashSeedString('CM-ABCD'));
  assert.notEqual(core.hashSeedString('CM-ABCD'), core.hashSeedString('CM-ABCE'));
  assert.ok(core.hashSeedString('') > 0);
});

test('sanitizeSeed strips junk, uppercases, caps at 16 chars', () => {
  assert.equal(core.sanitizeSeed('  cm-4829!? '), 'CM-4829');
  assert.equal(core.sanitizeSeed('a'.repeat(40)).length, 16);
  assert.equal(core.sanitizeSeed(null), '');
});

test('seeded RNG: same seed → same sequence, values in [0,1)', () => {
  const a = core.createRng(12345), b = core.createRng(12345), c = core.createRng(54321);
  const sa = Array.from({ length: 50 }, a), sb = Array.from({ length: 50 }, b), sc = Array.from({ length: 50 }, c);
  assert.deepEqual(sa, sb);
  assert.notDeepEqual(sa, sc);
  assert.ok(sa.every(v => v >= 0 && v < 1));
});

test('seeded RNG: saving and restoring state resumes the sequence', () => {
  const a = core.createRng(777);
  for (let i = 0; i < 10; i++) a();
  const saved = a.getState();
  const expected = [a(), a(), a()];
  const b = core.createRng(1);
  b.setState(saved);
  assert.deepEqual([b(), b(), b()], expected);
});

test('mulberryNext matches createRng', () => {
  const rng = core.createRng(99);
  let st = 99;
  for (let i = 0; i < 5; i++) {
    const r = core.mulberryNext(st);
    st = r.state;
    assert.equal(r.value, rng());
  }
});

test('dateKey / yesterdayKey format and month rollover', () => {
  assert.equal(core.dateKey(new Date(2026, 0, 5)), '2026-01-05');
  assert.equal(core.yesterdayKey(new Date(2026, 2, 1)), '2026-02-28');
  assert.equal(core.yesterdayKey(new Date(2026, 0, 1)), '2025-12-31');
});

test('comboRank thresholds', () => {
  assert.equal(core.comboRank(2), null);
  assert.equal(core.comboRank(3).key, 'nice');
  assert.equal(core.comboRank(6).key, 'great');
  assert.equal(core.comboRank(10).key, 'legend');
  assert.equal(core.comboRank(99).key, 'cosmic');
});

test('comboRankCrossed only fires exactly at a threshold', () => {
  assert.equal(core.comboRankCrossed(3).key, 'nice');
  assert.equal(core.comboRankCrossed(4), null);
  assert.equal(core.comboRankCrossed(5).key, 'great');
  assert.equal(core.comboRankCrossed(7).key, 'amazing');
});

test('daily quests: deterministic per date, 3 distinct kinds', () => {
  const a = core.generateDailyQuests('2026-12-27');
  const b = core.generateDailyQuests('2026-12-27');
  assert.deepEqual(a, b);
  assert.equal(a.items.length, 3);
  assert.equal(new Set(a.items.map(q => q.type)).size, 3);
  assert.ok(a.items.every(q => q.target > 0 && q.reward > 0 && q.progress === 0 && !q.done));
});

test('daily quests vary across dates', () => {
  const sigs = new Set();
  for (let d = 1; d <= 28; d++) {
    const q = core.generateDailyQuests(`2026-02-${String(d).padStart(2, '0')}`);
    sigs.add(q.items.map(i => i.id).join(','));
  }
  assert.ok(sigs.size > 5);
});

test('applyQuestEvent: sum quests accumulate, max quests keep the best', () => {
  const q = { date: 'x', items: [
    { id: 'm', type: 'merge', mode: 'sum', target: 5, reward: 10, progress: 0, done: false },
    { id: 'c', type: 'combo', mode: 'max', target: 4, reward: 10, progress: 0, done: false }
  ] };
  assert.equal(core.applyQuestEvent(q, 'merge', 2).length, 0);
  assert.equal(q.items[0].progress, 2);
  const done = core.applyQuestEvent(q, 'merge', 10);
  assert.equal(done.length, 1);
  assert.equal(q.items[0].progress, 5, 'progress is clamped to target');
  assert.ok(q.items[0].done);

  core.applyQuestEvent(q, 'combo', 3);
  core.applyQuestEvent(q, 'combo', 2);
  assert.equal(q.items[1].progress, 3);
  assert.equal(core.applyQuestEvent(q, 'combo', 4).length, 1);
});

test('applyQuestEvent ignores completed quests, other types and bad values', () => {
  const q = { items: [{ id: 'm', type: 'merge', mode: 'sum', target: 1, reward: 1, progress: 0, done: false }] };
  assert.equal(core.applyQuestEvent(q, 'merge', 1).length, 1);
  assert.equal(core.applyQuestEvent(q, 'merge', 1).length, 0, 'no double completion');
  assert.equal(core.applyQuestEvent(q, 'boss', 1).length, 0);
  assert.equal(core.applyQuestEvent(q, 'merge', NaN).length, 0);
  assert.equal(core.applyQuestEvent(null, 'merge', 1).length, 0);
});

test('ensureQuests keeps valid same-day data, regenerates stale/corrupt data', () => {
  const fresh = core.generateDailyQuests('2026-12-27');
  fresh.items[0].progress = 1;
  assert.equal(core.ensureQuests(fresh, '2026-12-27'), fresh);
  assert.equal(core.ensureQuests(fresh, '2026-12-28').date, '2026-12-28');
  assert.equal(core.ensureQuests({ date: '2026-12-27', items: [{}] }, '2026-12-27').items.length, 3);
  assert.equal(core.ensureQuests(null, '2026-12-27').items.length, 3);
});

test('questsAllDone', () => {
  const q = core.generateDailyQuests('2026-12-27');
  assert.equal(core.questsAllDone(q), false);
  q.items.forEach(i => { i.done = true; });
  assert.equal(core.questsAllDone(q), true);
  assert.equal(core.questsAllDone(null), false);
});
