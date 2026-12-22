import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ACHIEVEMENTS } from '../data/achievements.ts';
import { DIFFICULTIES } from '../data/missions.ts';
import { getMissionConfig } from '../data/scenarioRegistry.ts';
import {
  applyDailyResultToState,
  DAILY_FIRST_COMPLETION_BONUS_XP,
  DAILY_PB_BONUS_XP,
  getDailyChallenge,
  getDailyChallengePoolSize,
  getDailyChallengeStatus,
  getLocalDateKey,
} from './dailyChallenge.ts';
import { getEffectiveScenarioCount, getMissionConfigForDifficulty } from './difficulty.ts';
import { createInitialState, loadState, saveState, STORAGE_KEY } from './persistence.ts';
import {
  applyMissionResultToState,
  getCampaignStats,
  PERSONAL_BEST_BONUS_XP,
} from './progression.ts';
import { formatDuration, getComboMultiplier, getRankInfo, getRankLadder } from './scoring.ts';
import type { MissionId, MissionResult } from '../types/game.ts';

function makeMissionResult(
  missionId: MissionId,
  overrides: Partial<Omit<MissionResult, 'isNewBest' | 'newlyUnlockedAchievements'>> = {},
): Omit<MissionResult, 'isNewBest' | 'newlyUnlockedAchievements'> {
  const totalCount = overrides.totalCount ?? 5;
  const correctCount = overrides.correctCount ?? totalCount;
  const mistakes = overrides.mistakes ?? Math.max(0, totalCount - correctCount);
  const accuracy = overrides.accuracy ?? Math.round((correctCount / totalCount) * 100);
  return {
    missionId,
    difficulty: 'sentinel',
    passed: true,
    score: 1800,
    xpEarned: 250,
    accuracy,
    correctCount,
    mistakes,
    totalCount,
    maxCombo: correctCount,
    timeTakenSec: 80,
    livesRemaining: 3 - mistakes,
    stars: accuracy >= 100 ? 3 : accuracy >= 80 ? 2 : 1,
    outcomes: Array.from({ length: totalCount }, (_, i) => ({
      scenarioId: `${missionId}-s${i + 1}`,
      title: `Scenario ${i + 1}`,
      correct: i < correctCount,
      pointsEarned: i < correctCount ? 300 : 0,
      lessonTitle: 'Lesson',
      keyTakeaway: 'Takeaway',
    })),
    ...overrides,
  };
}

function installMockWindow() {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'window', {
    value: {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
      },
      matchMedia: () => ({ matches: false }),
    },
    configurable: true,
    writable: true,
  });
  return store;
}

describe('Phase 7: Player Levels & Combo Multipliers', () => {
  it('computes progressive XP ranks and detects level-ups cleanly', () => {
    const r0 = getRankInfo(0);
    assert.equal(r0.level, 1);
    assert.equal(r0.title, 'RECRUIT ANALYST');
    assert.equal(r0.nextLevelXp, 200);

    const r1 = getRankInfo(200);
    assert.equal(r1.level, 2);
    assert.equal(r1.currentXp, 0);
    assert.equal(r1.nextLevelXp, 300);

    const ladder = getRankLadder();
    assert.equal(ladder.length, 10);
    assert.equal(ladder[0].minXp, 0);
    for (let i = 1; i < ladder.length; i++) {
      assert.ok(ladder[i].minXp > ladder[i - 1].minXp);
    }

    const rMax = getRankInfo(99999);
    assert.equal(rMax.isMaxRank, true);
    assert.equal(rMax.title, 'THE LAST DEFENSE');
  });

  it('scales combo multipliers smoothly with consecutive correct decisions', () => {
    assert.equal(getComboMultiplier(0), 1);
    assert.equal(getComboMultiplier(1), 1);
    assert.equal(getComboMultiplier(2), 1.25);
    assert.equal(getComboMultiplier(3), 1.5);
    assert.equal(getComboMultiplier(4), 1.75);
    assert.equal(getComboMultiplier(5), 2.0);
    assert.ok(getComboMultiplier(10) > getComboMultiplier(5));
    assert.equal(getComboMultiplier(20), 2.5);
  });

  it('formats durations cleanly across seconds, minutes, and hours', () => {
    assert.equal(formatDuration(45), '45s');
    assert.equal(formatDuration(95), '1m 35s');
    assert.equal(formatDuration(3665), '1h 01m');
  });
});

describe('Phase 7: Difficulty Modes (Easy / Normal / Hard)', () => {
  it('exposes EASY, NORMAL, and HARD labels with distinct time, shield, and complexity rules', () => {
    assert.equal(DIFFICULTIES.cadet.label, 'EASY');
    assert.equal(DIFFICULTIES.sentinel.label, 'NORMAL');
    assert.equal(DIFFICULTIES['zero-day'].label, 'HARD');

    // Easy has more time and more shields than Normal; Hard has less time and fewer shields
    assert.ok(DIFFICULTIES.cadet.timeMultiplier > DIFFICULTIES.sentinel.timeMultiplier);
    assert.ok(DIFFICULTIES.sentinel.timeMultiplier > DIFFICULTIES['zero-day'].timeMultiplier);
    assert.ok(DIFFICULTIES.cadet.lives > DIFFICULTIES.sentinel.lives);
    assert.ok(DIFFICULTIES.sentinel.lives > DIFFICULTIES['zero-day'].lives);
    assert.ok(DIFFICULTIES['zero-day'].passAccuracyThreshold > DIFFICULTIES.sentinel.passAccuracyThreshold);
  });

  it('filters fewer complex scenarios on Easy and front-loads hardest scenarios on Hard', () => {
    const base = getMissionConfig('mission-1');
    const easy = getMissionConfigForDifficulty(base, 'cadet');
    const normal = getMissionConfigForDifficulty(base, 'sentinel');
    const hard = getMissionConfigForDifficulty(base, 'zero-day');

    assert.equal(easy.scenarios.length, 4);
    assert.equal(getEffectiveScenarioCount('mission-1', 'cadet'), 4);
    assert.ok(easy.scenarios.every((s) => s.difficulty <= 4));

    assert.equal(normal.scenarios.length, 5);
    assert.equal(normal.scenarios[0].difficulty, 1);
    assert.equal(normal.scenarios[4].difficulty, 5);

    assert.equal(hard.scenarios.length, 5);
    assert.equal(hard.scenarios[0].difficulty, 5);
    assert.equal(hard.scenarios[4].difficulty, 1);
    assert.equal(hard.passAccuracyThreshold, 0.8);

    // Final boss keeps all 5 waves across every difficulty
    const bossHard = getMissionConfigForDifficulty(getMissionConfig('boss'), 'zero-day');
    assert.equal(bossHard.scenarios.length, 5);
  });
});

describe('Phase 7: Deterministic Daily Challenge', () => {
  it('returns the exact same scenario for a given date across repeated calls and rotates threat types daily', () => {
    assert.equal(getDailyChallengePoolSize(), 25);
    const today = getLocalDateKey(new Date('2026-12-22T10:00:00'));
    assert.equal(today, '2026-12-22');

    const first = getDailyChallenge('2026-12-22');
    const second = getDailyChallenge('2026-12-22');
    assert.equal(first.scenario.id, second.scenario.id);
    assert.equal(first.missionId, second.missionId);
    assert.equal(first.threatType, second.threatType);

    // Consecutive 5 days must cover all 5 distinct threat types
    const threats = new Set<string>();
    for (const key of ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24']) {
      threats.add(getDailyChallenge(key).threatType);
    }
    assert.equal(threats.size, 5);
  });

  it('completes once per day, awards daily bonus only once, allows score improvement, and tracks daily streak', () => {
    let state = createInitialState();
    const day1 = getDailyChallenge('2026-12-21');
    const day2 = getDailyChallenge('2026-12-22');

    // First completion on day 1
    const res1 = applyDailyResultToState(state, {
      dateKey: day1.dateKey,
      entry: day1,
      difficulty: 'sentinel',
      passed: true,
      score: 400,
      accuracy: 100,
      mistakes: 0,
      timeTakenSec: 32,
      scenarioXp: 80,
      detailNote: 'Clean!',
      lessonTitle: 'L',
      lessonBody: 'B',
      keyTakeaway: 'K',
    });
    state = res1.nextState;
    assert.equal(res1.result.isFirstCompletionToday, true);
    assert.equal(res1.result.dailyBonusXp, DAILY_FIRST_COMPLETION_BONUS_XP);
    assert.equal(res1.result.dailyStreak, 1);
    assert.equal(state.dailyChallenge.totalCompleted, 1);
    assert.ok(state.unlockedAchievements.includes('daily-defender'));
    assert.ok(state.unlockedAchievements.includes('zero-mistakes-daily'));

    // Second run same day with higher score & faster time -> improves PB without duplicating daily bonus
    const res1Improve = applyDailyResultToState(state, {
      dateKey: day1.dateKey,
      entry: day1,
      difficulty: 'zero-day',
      passed: true,
      score: 720,
      accuracy: 100,
      mistakes: 0,
      timeTakenSec: 18,
      scenarioXp: 110,
      detailNote: 'Even faster!',
      lessonTitle: 'L',
      lessonBody: 'B',
      keyTakeaway: 'K',
    });
    state = res1Improve.nextState;
    assert.equal(res1Improve.result.isFirstCompletionToday, false);
    assert.equal(res1Improve.result.dailyBonusXp, 0);
    assert.equal(res1Improve.result.personalBestBonusXp, DAILY_PB_BONUS_XP);
    assert.equal(res1Improve.result.isNewBestScore, true);
    assert.equal(res1Improve.result.isNewBestTime, true);
    assert.equal(state.dailyChallenge.totalCompleted, 1); // still counted once for day 1
    assert.equal(state.dailyChallenge.records[day1.dateKey].bestScore, 720);
    assert.equal(state.dailyChallenge.records[day1.dateKey].bestTimeSec, 18);

    // Worse retry same day preserves best score & best time
    const res1Worse = applyDailyResultToState(state, {
      dateKey: day1.dateKey,
      entry: day1,
      difficulty: 'sentinel',
      passed: false,
      score: 0,
      accuracy: 0,
      mistakes: 1,
      timeTakenSec: 55,
      scenarioXp: 0,
      detailNote: 'Missed',
      lessonTitle: 'L',
      lessonBody: 'B',
      keyTakeaway: 'K',
    });
    state = res1Worse.nextState;
    const status1 = getDailyChallengeStatus(state, day1.dateKey);
    assert.equal(status1.completedToday, true);
    assert.equal(status1.record?.bestScore, 720);
    assert.equal(status1.record?.bestTimeSec, 18);
    assert.equal(status1.attemptsToday, 3);

    // Next consecutive day increments streak to 2
    const res2 = applyDailyResultToState(state, {
      dateKey: day2.dateKey,
      entry: day2,
      difficulty: 'sentinel',
      passed: true,
      score: 500,
      accuracy: 100,
      mistakes: 0,
      timeTakenSec: 25,
      scenarioXp: 90,
      detailNote: 'Streak!',
      lessonTitle: 'L',
      lessonBody: 'B',
      keyTakeaway: 'K',
    });
    state = res2.nextState;
    assert.equal(res2.result.dailyStreak, 2);
    assert.equal(state.dailyChallenge.bestStreak, 2);
    assert.equal(state.dailyChallenge.totalCompleted, 2);
  });
});

describe('Phase 7: Personal Records, Replay Safety, Achievements & Campaign Stats', () => {
  it('tracks best score, fastest time, highest accuracy, and preserves all progress on worse or failed replays', () => {
    let state = createInitialState();

    // First clear on Mission 1 (4/5 = 80%, 95s, 1400 pts)
    const run1 = applyMissionResultToState(
      state,
      makeMissionResult('mission-1', { score: 1400, correctCount: 4, mistakes: 1, accuracy: 80, timeTakenSec: 95 }),
    );
    state = run1.nextState;
    assert.equal(run1.finalResult.isNewBest, true);
    assert.equal(run1.finalResult.isNewBestTime, true);
    assert.equal(run1.finalResult.personalBestBonusXp, 0);
    assert.ok((run1.finalResult.newLevel ?? 0) > (run1.finalResult.previousLevel ?? 0));
    assert.equal(state.missions['mission-1'].bestScore, 1400);
    assert.equal(state.missions['mission-1'].bestTimeSec, 95);
    assert.equal(state.missions['mission-1'].bestAccuracy, 80);

    const xpBeforeWorseReplay = state.xp;
    const badgesBefore = [...state.unlockedAchievements];

    // Failed replay must NOT erase completed status, best score, fastest time, accuracy, stars, or badges
    const failReplay = applyMissionResultToState(
      state,
      makeMissionResult('mission-1', { passed: false, score: 200, correctCount: 1, mistakes: 3, totalCount: 5, accuracy: 20, timeTakenSec: 30, stars: 0 }),
    );
    state = failReplay.nextState;
    assert.equal(state.missions['mission-1'].completed, true);
    assert.equal(state.missions['mission-1'].bestScore, 1400);
    assert.equal(state.missions['mission-1'].bestTimeSec, 95);
    assert.equal(state.missions['mission-1'].bestAccuracy, 80);
    assert.equal(state.missions['mission-1'].bestStars, 2);
    assert.ok(state.xp >= xpBeforeWorseReplay);
    assert.deepEqual(state.unlockedAchievements, badgesBefore);

    // Improved replay awards Personal Best Bonus XP and updates all personal records
    const pbReplay = applyMissionResultToState(
      state,
      makeMissionResult('mission-1', { score: 2150, correctCount: 5, mistakes: 0, accuracy: 100, timeTakenSec: 62, maxCombo: 5 }),
    );
    state = pbReplay.nextState;
    assert.equal(pbReplay.finalResult.isNewBest, true);
    assert.equal(pbReplay.finalResult.isNewBestTime, true);
    assert.equal(pbReplay.finalResult.isNewBestAccuracy, true);
    assert.equal(pbReplay.finalResult.personalBestBonusXp, PERSONAL_BEST_BONUS_XP);
    assert.equal(state.missions['mission-1'].bestScore, 2150);
    assert.equal(state.missions['mission-1'].bestTimeSec, 62);
    assert.equal(state.missions['mission-1'].bestAccuracy, 100);
    assert.equal(state.missions['mission-1'].bestStars, 3);
    assert.equal(state.missions['mission-1'].bestMistakes, 0);
  });

  it('unlocks all required Phase 7 achievements and computes full campaign stats including bestBossScore', () => {
    let state = createInitialState();

    // Complete missions 1..5 cleanly (100% accuracy, 0 mistakes -> unbroken streak reaches 25!)
    for (const id of ['mission-1', 'mission-2', 'mission-3', 'mission-4', 'mission-5'] as const) {
      state = applyMissionResultToState(
        state,
        makeMissionResult(id, { score: 2000, correctCount: 5, mistakes: 0, accuracy: 100, timeTakenSec: 50, maxCombo: 5 }),
      ).nextState;
    }

    // Complete boss on Hard
    state = applyMissionResultToState(
      state,
      makeMissionResult('boss', {
        difficulty: 'zero-day',
        score: 3600,
        correctCount: 5,
        mistakes: 0,
        accuracy: 100,
        timeTakenSec: 110,
        maxCombo: 5,
        bossIntegrityRemaining: 100,
        ghostProgressRemaining: 0,
      }),
    ).nextState;

    const requiredBadges = [
      'prompt-warden',
      'least-privilege',
      'truth-seeker',
      'patch-architect',
      'memory-purifier',
      'flawless-run',
      'clean-sweep',
      'ghost-breaker',
      'combo-chain',
      'unbroken-streak',
      'zero-day-victor',
      'nexus-guardian',
    ];
    for (const badgeId of requiredBadges) {
      assert.ok(
        state.unlockedAchievements.includes(badgeId),
        `Expected achievement "${badgeId}" to be unlocked`,
      );
    }

    const stats = getCampaignStats(state);
    assert.equal(stats.avgAccuracy, 100);
    assert.equal(stats.totalCompleted, 6);
    assert.equal(stats.totalMissions, 6);
    assert.equal(stats.bestBossScore, 3600);
    assert.equal(stats.bestBossTimeSec, 110);
    assert.equal(stats.achievementsTotal, ACHIEVEMENTS.length);
    assert.equal(stats.campaignCleared, true);
    assert.ok(state.xp > 2000);
    assert.ok(state.highestStreakEver >= 8);
  });

  it('persists and migrates v2 saves into v3 with dailyChallenge, streaks, and personal records', () => {
    const store = installMockWindow();
    store.set(
      STORAGE_KEY,
      JSON.stringify({
        version: 2,
        xp: 420,
        highestComboEver: 5,
        missions: {
          'mission-1': { completed: true, bestScore: 1500, bestAccuracy: 80, bestStars: 2, bestCombo: 4, attempts: 1 },
        },
      }),
    );

    const migrated = loadState();
    assert.equal(migrated.version, 3);
    assert.equal(migrated.highestStreakEver, 5);
    assert.equal(migrated.currentStreak, 0);
    assert.equal(migrated.dailyChallenge.totalCompleted, 0);
    assert.equal(migrated.missions['mission-1'].bestScore, 1500);

    const day = getDailyChallenge('2026-12-22');
    const afterDaily = applyDailyResultToState(migrated, {
      dateKey: day.dateKey,
      entry: day,
      difficulty: 'sentinel',
      passed: true,
      score: 550,
      accuracy: 100,
      mistakes: 0,
      timeTakenSec: 22,
      scenarioXp: 90,
      detailNote: 'Saved',
      lessonTitle: 'L',
      lessonBody: 'B',
      keyTakeaway: 'K',
    }).nextState;

    assert.equal(saveState(afterDaily), true);
    const reloaded = loadState();
    assert.equal(reloaded.dailyChallenge.totalCompleted, 1);
    assert.equal(reloaded.dailyChallenge.records['2026-12-22'].bestScore, 550);
    assert.equal(reloaded.dailyChallenge.records['2026-12-22'].bestTimeSec, 22);
  });
});
