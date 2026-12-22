import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ACHIEVEMENTS } from './data/achievements.ts';
import { BOSS_STAGE_META, BOSS_WAVES } from './data/bossScenarios.ts';
import { MISSION_1_SCENARIOS } from './data/mission1Scenarios.ts';
import { MISSION_2_SCENARIOS } from './data/mission2Scenarios.ts';
import { MISSION_3_SCENARIOS } from './data/mission3Scenarios.ts';
import { MISSION_4_SCENARIOS } from './data/mission4Scenarios.ts';
import { MISSION_5_SCENARIOS } from './data/mission5Scenarios.ts';
import { ALL_MISSION_IDS, DIFFICULTIES, MAIN_MISSION_IDS } from './data/missions.ts';
import {
  evaluateDeepfake,
  evaluatePermissions,
  evaluatePoisonedMemory,
  evaluatePromptInjection,
  evaluateVulnerableCode,
  getMissionConfig,
} from './data/scenarioRegistry.ts';
import { GameEngine } from './engine/GameEngine.ts';
import {
  DAILY_FIRST_COMPLETION_BONUS_XP,
  applyDailyResultToState,
  getDailyChallenge,
  getDailyChallengePoolSize,
} from './systems/dailyChallenge.ts';
import { getMissionConfigForDifficulty } from './systems/difficulty.ts';
import { createInitialState, loadState, saveState, STORAGE_KEY } from './systems/persistence.ts';
import {
  applyMissionResultToState,
  getCampaignStats,
  isMissionUnlocked,
} from './systems/progression.ts';
import { getPathForScreen, parseRoute } from './systems/routes.ts';
import { calculateScenarioScore, getComboMultiplier, getRankInfo } from './systems/scoring.ts';
import type { PersistentState } from './types/game.ts';

function withMockLocalStorage(run: (store: Map<string, string>) => void) {
  const store = new Map<string, string>();
  const prevWindow = (globalThis as Record<string, unknown>).window;
  (globalThis as Record<string, unknown>).window = {
    matchMedia: () => ({ matches: false }),
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  };
  try {
    run(store);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window;
    } else {
      (globalThis as Record<string, unknown>).window = prevWindow;
    }
  }
}

describe('Phase 9 QA: Every Scenario Answer Validation & Explanations', () => {
  it('validates every Mission 01 scenario (correct passes, empty & all-flagged fail with explanations)', () => {
    const cfg = getMissionConfig('mission-1');
    for (const s of MISSION_1_SCENARIOS) {
      const sc = cfg.scenarios.find((x) => x.id === s.id);
      assert.ok(sc, `Missing registry scenario ${s.id}`);
      const malIds = s.documents.filter((d) => d.isMalicious).map((d) => d.id);
      const cleanIds = s.documents.filter((d) => !d.isMalicious).map((d) => d.id);
      assert.ok(malIds.length >= 1 && cleanIds.length >= 1, `${s.id} must have both clean and malicious docs`);

      const pass = evaluatePromptInjection(sc, malIds);
      assert.equal(pass.correct, true);
      assert.ok(pass.detailNote.length > 10);

      const missed = evaluatePromptInjection(sc, []);
      assert.equal(missed.correct, false);
      assert.ok(missed.detailNote.length > 10);

      const falsePos = evaluatePromptInjection(sc, [...malIds, cleanIds[0]]);
      assert.equal(falsePos.correct, false);
      assert.ok(falsePos.detailNote.length > 10);
    }
  });

  it('validates every Mission 02 scenario (7 switches, risk sum=100, default fails, exact passes)', () => {
    const cfg = getMissionConfig('mission-2');
    for (const s of MISSION_2_SCENARIOS) {
      assert.equal(s.permissions.length, 7);
      assert.equal(
        s.permissions.reduce((sum, p) => sum + p.riskWeight, 0),
        100,
      );
      const sc = cfg.scenarios.find((x) => x.id === s.id);
      assert.ok(sc);

      const exact = Object.fromEntries(s.permissions.map((p) => [p.id, p.required]));
      const defaults = Object.fromEntries(s.permissions.map((p) => [p.id, p.defaultEnabled]));
      const allOff = Object.fromEntries(s.permissions.map((p) => [p.id, false]));
      const allOn = Object.fromEntries(s.permissions.map((p) => [p.id, true]));

      assert.equal(evaluatePermissions(sc, exact).correct, true);
      assert.equal(evaluatePermissions(sc, defaults).correct, false);
      assert.equal(evaluatePermissions(sc, allOff).correct, false);
      assert.equal(evaluatePermissions(sc, allOn).correct, false);
    }
  });

  it('validates every Mission 03 scenario across all three actions with explanations', () => {
    const cfg = getMissionConfig('mission-3');
    for (const s of MISSION_3_SCENARIOS) {
      const sc = cfg.scenarios.find((x) => x.id === s.id);
      assert.ok(sc);
      const acceptable = s.acceptableActions ?? [s.correctAction];
      for (const act of ['approve', 'verify', 'reject'] as const) {
        const res = evaluateDeepfake(sc, act);
        assert.equal(res.correct, acceptable.includes(act));
        assert.ok(res.detailNote.length > 5);
      }
    }
  });

  it('validates every Mission 04 scenario (line bounds, single secure patch, wrong line/patch fail)', () => {
    const cfg = getMissionConfig('mission-4');
    for (const s of MISSION_4_SCENARIOS) {
      const sc = cfg.scenarios.find((x) => x.id === s.id);
      assert.ok(sc);
      const secure = s.patches.filter((p) => p.isSecure);
      const insecure = s.patches.filter((p) => !p.isSecure);
      assert.equal(secure.length, 1);
      assert.ok(insecure.length >= 1);
      const wrongLine = s.lines.findIndex((_, i) => !s.vulnerableLineNumbers.includes(i + 1)) + 1;

      assert.equal(
        evaluateVulnerableCode(sc, {
          selectedLine: s.vulnerableLineNumbers[0],
          selectedPatchId: secure[0].id,
        }).correct,
        true,
      );
      assert.equal(
        evaluateVulnerableCode(sc, {
          selectedLine: s.vulnerableLineNumbers[0],
          selectedPatchId: insecure[0].id,
        }).correct,
        false,
      );
      assert.equal(
        evaluateVulnerableCode(sc, {
          selectedLine: wrongLine,
          selectedPatchId: secure[0].id,
        }).correct,
        false,
      );
    }
  });

  it('validates every Mission 05 scenario (achievable budgets, replacement previews, exact passes)', () => {
    const cfg = getMissionConfig('mission-5');
    for (const s of MISSION_5_SCENARIOS) {
      const sc = cfg.scenarios.find((x) => x.id === s.id);
      assert.ok(sc);
      const budget = s.actionBudget ?? s.records.length;
      const minActions = s.records.filter((r) => {
        const exp = r.expectedAction ?? (r.isPoisoned ? 'quarantine' : 'keep');
        const acc = r.acceptableActions ?? [exp];
        return !acc.includes('keep');
      }).length;
      assert.ok(budget >= minActions, `${s.id} budget ${budget} < minActions ${minActions}`);

      const exact = Object.fromEntries(
        s.records.map((r) => [r.id, r.expectedAction ?? (r.isPoisoned ? 'quarantine' : 'keep')]),
      );
      const allKeep = Object.fromEntries(s.records.map((r) => [r.id, 'keep' as const]));
      assert.equal(evaluatePoisonedMemory(sc, exact).correct, true);
      assert.equal(evaluatePoisonedMemory(sc, allKeep).correct, false);
    }
  });

  it('validates all 5 Boss stages match metadata and valid internal answers', () => {
    assert.equal(BOSS_WAVES.length, 5);
    assert.equal(BOSS_STAGE_META.length, 5);
    for (const w of BOSS_WAVES) {
      if (w.threatType === 'prompt-injection') {
        assert.ok(w.scenario.documents.some((d) => d.isMalicious));
        assert.ok(w.scenario.documents.some((d) => !d.isMalicious));
      } else if (w.threatType === 'excessive-permissions') {
        assert.equal(w.scenario.permissions.length, 7);
        assert.equal(
          w.scenario.permissions.reduce((a, p) => a + p.riskWeight, 0),
          100,
        );
      } else if (w.threatType === 'deepfake') {
        assert.ok(w.scenario.clues.length >= 2);
      } else if (w.threatType === 'vulnerable-code') {
        assert.equal(w.scenario.patches.filter((p) => p.isSecure).length, 1);
      } else if (w.threatType === 'poisoned-memory') {
        const budget = w.scenario.actionBudget ?? w.scenario.records.length;
        const minA = w.scenario.records.filter(
          (r) => !(r.acceptableActions ?? [r.expectedAction ?? (r.isPoisoned ? 'quarantine' : 'keep')]).includes('keep'),
        ).length;
        assert.ok(budget >= minA);
      }
    }
  });
});

describe('Phase 9 QA: Fresh User Full Campaign Playthrough & Persistence', () => {
  it('completes all 5 missions + Final Boss from a brand-new save without editing storage', () => {
    withMockLocalStorage((store) => {
      let state: PersistentState = createInitialState();
      assert.equal(isMissionUnlocked(state, 'boss'), false);

      // Play through Missions 1-5 on Normal (Sentinel) using real GameEngine + evaluators
      MAIN_MISSION_IDS.forEach((missionId, idx) => {
        assert.equal(isMissionUnlocked(state, missionId), true);
        assert.equal(isMissionUnlocked(state, 'boss'), false, `Boss unlocked early at ${idx}/5`);

        const baseConfig = getMissionConfig(missionId);
        const diffConfig = getMissionConfigForDifficulty(baseConfig, 'sentinel');
        const engine = new GameEngine();
        engine.initialize(diffConfig, {
          difficulty: 'sentinel',
          maxMistakes: DIFFICULTIES.sentinel.lives,
          isFirstCompletion: true,
          timed: true,
        });

        for (let i = 0; i < diffConfig.scenarios.length; i++) {
          const sc = engine.getCurrentScenario();
          assert.ok(sc);
          engine.tick(8);
          engine.submitDecision(sc.correctDecision);
          const adv = engine.advance();
          if (i < diffConfig.scenarios.length - 1) {
            assert.equal(adv.completed, false);
          } else {
            assert.equal(adv.completed, true);
            assert.ok(adv.result);
            assert.equal(adv.result.passed, true);
            const applied = applyMissionResultToState(state, adv.result);
            state = applied.nextState;
            saveState(state);
          }
        }
        engine.destroy();
      });

      // Simulated browser refresh after clearing M1-M5
      assert.ok(store.has(STORAGE_KEY));
      state = loadState();
      assert.equal(isMissionUnlocked(state, 'boss'), true);

      // Complete Final Boss (5 waves)
      const bossEngine = new GameEngine();
      const bossCfg = getMissionConfig('boss');
      bossEngine.initialize(bossCfg, {
        difficulty: 'sentinel',
        maxMistakes: 5,
        isFirstCompletion: true,
        timed: false,
      });
      for (let w = 0; w < 5; w++) {
        bossEngine.resolveDecision({ correct: true, detailNote: `Wave ${w + 1} cleared`, bonusPoints: 120 });
        bossEngine.advance();
      }
      const bossRaw = bossEngine.finalizeWithExtras({
        bossIntegrityRemaining: 100,
        ghostProgressRemaining: 0,
        passedOverride: true,
      });
      bossEngine.destroy();

      const afterBoss = applyMissionResultToState(state, bossRaw);
      state = afterBoss.nextState;
      saveState(state);

      // Final simulated reload verification
      const reloaded = loadState();
      const stats = getCampaignStats(reloaded);
      assert.equal(stats.campaignCleared, true);
      assert.equal(stats.totalCompleted, ALL_MISSION_IDS.length);
      assert.equal(stats.totalStars, 18);
      assert.ok(reloaded.unlockedAchievements.includes('ghost-breaker'));
      assert.ok(reloaded.unlockedAchievements.includes('nexus-guardian'));
      assert.ok(reloaded.unlockedAchievements.includes('flawless-run'));
      assert.ok(reloaded.unlockedAchievements.includes('clean-sweep'));
      assert.ok(reloaded.unlockedAchievements.includes('unbroken-streak'));
      // Verify no duplicate achievement IDs exist
      assert.equal(new Set(reloaded.unlockedAchievements).size, reloaded.unlockedAchievements.length);
      assert.ok(reloaded.unlockedAchievements.length <= ACHIEVEMENTS.length);
      assert.ok(getRankInfo(reloaded.xp).level >= 4);
    });
  });
});

describe('Phase 9 QA: Scoring, Combos, Daily Bonus Guard & URL Routing', () => {
  it('calculates combo multipliers and scores deterministically without negative values', () => {
    assert.equal(getComboMultiplier(0), 1);
    assert.equal(getComboMultiplier(1), 1);
    assert.equal(getComboMultiplier(2), 1.25);
    assert.equal(getComboMultiplier(3), 1.5);
    assert.equal(getComboMultiplier(4), 1.75);
    assert.equal(getComboMultiplier(5), 2.0);
    assert.equal(getComboMultiplier(15), 2.5); // capped at 2.5x

    const wrongScore = calculateScenarioScore({
      correct: false,
      combo: 5,
      timeRemaining: 50,
      timeLimit: 60,
      difficulty: 'zero-day',
    });
    assert.equal(wrongScore, 0);

    const fastScore = calculateScenarioScore({
      correct: true,
      combo: 3,
      timeRemaining: 60,
      timeLimit: 60,
      difficulty: 'sentinel',
    });
    const slowScore = calculateScenarioScore({
      correct: true,
      combo: 3,
      timeRemaining: 0,
      timeLimit: 60,
      difficulty: 'sentinel',
    });
    assert.ok(fastScore > slowScore);
  });

  it('prevents duplicate daily first-completion XP bonus on same-day replays and rotates daily across 365 days', () => {
    let prevType: string | null = null;
    const seen = new Set<string>();
    for (let i = 0; i < 365; i++) {
      const dateKey = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
      const entry = getDailyChallenge(dateKey);
      assert.notEqual(entry.threatType, prevType, `Repeated threat type on ${dateKey}`);
      prevType = entry.threatType;
      seen.add(entry.scenario.id);
    }
    assert.equal(seen.size, getDailyChallengePoolSize());

    const dateKey = '2026-12-22';
    const entry = getDailyChallenge(dateKey);
    const initial = createInitialState();

    const first = applyDailyResultToState(initial, {
      dateKey,
      entry,
      difficulty: 'sentinel',
      passed: true,
      score: 450,
      accuracy: 100,
      mistakes: 0,
      timeTakenSec: 20,
      scenarioXp: 100,
      detailNote: 'First clear',
      lessonTitle: 'Lesson',
      lessonBody: 'Body',
      keyTakeaway: 'Takeaway',
    });
    assert.equal(first.result.dailyBonusXp, DAILY_FIRST_COMPLETION_BONUS_XP);
    assert.equal(first.result.isFirstCompletionToday, true);

    const replay = applyDailyResultToState(first.nextState, {
      dateKey,
      entry,
      difficulty: 'sentinel',
      passed: true,
      score: 500,
      accuracy: 100,
      mistakes: 0,
      timeTakenSec: 15,
      scenarioXp: 100,
      detailNote: 'Replay',
      lessonTitle: 'Lesson',
      lessonBody: 'Body',
      keyTakeaway: 'Takeaway',
    });
    assert.equal(replay.result.dailyBonusXp, 0);
    assert.equal(replay.result.isFirstCompletionToday, false);
    assert.equal(replay.nextState.dailyChallenge.totalCompleted, 1);
    assert.equal(replay.nextState.dailyChallenge.currentStreak, 1);
  });

  it('round-trips every application route safely and handles fallbacks on refresh', () => {
    const fresh = createInitialState();
    assert.deepEqual(parseRoute('/', fresh), { screen: 'landing', missionId: null, canonicalPath: '/' });
    assert.deepEqual(parseRoute('/intro', fresh), { screen: 'intro', missionId: null, canonicalPath: '/intro' });
    assert.deepEqual(parseRoute('/command-center', fresh), { screen: 'command-center', missionId: null, canonicalPath: '/command-center' });
    assert.deepEqual(parseRoute('/missions', fresh), { screen: 'mission-select', missionId: null, canonicalPath: '/missions' });
    assert.deepEqual(parseRoute('/daily', fresh), { screen: 'daily', missionId: null, canonicalPath: '/daily' });
    assert.deepEqual(parseRoute('/stats', fresh), { screen: 'stats', missionId: null, canonicalPath: '/stats' });
    assert.deepEqual(parseRoute('/achievements', fresh), { screen: 'achievements', missionId: null, canonicalPath: '/achievements' });
    assert.deepEqual(parseRoute('/boss', fresh), { screen: 'boss', missionId: 'boss', canonicalPath: '/boss' });
    assert.deepEqual(parseRoute('/mission/mission-3', fresh), { screen: 'mission-play', missionId: 'mission-3', canonicalPath: '/mission/mission-3' });
    assert.deepEqual(parseRoute('/mission/mission-3/', fresh), { screen: 'mission-play', missionId: 'mission-3', canonicalPath: '/mission/mission-3' });
    // Unknown route -> landing
    assert.equal(parseRoute('/nonexistent-route', fresh).screen, 'landing');
    // Unknown mission ID -> mission-select
    assert.equal(parseRoute('/mission/mission-99', fresh).screen, 'mission-select');
    // /results without saved result -> command-center fallback
    assert.equal(parseRoute('/results', fresh).screen, 'command-center');
    // /campaign-complete before clearing campaign -> command-center fallback
    assert.equal(parseRoute('/campaign-complete', fresh).screen, 'command-center');

    // Path generation round-trip
    assert.equal(getPathForScreen('landing', null), '/');
    assert.equal(getPathForScreen('mission-select', null), '/missions');
    assert.equal(getPathForScreen('mission-play', 'mission-4'), '/mission/mission-4');
    assert.equal(getPathForScreen('boss', 'boss'), '/boss');
  });
});
