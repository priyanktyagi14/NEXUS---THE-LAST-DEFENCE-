import { ACHIEVEMENTS } from '../data/achievements.ts';
import { getMissionMeta, MAIN_MISSION_IDS, MISSIONS } from '../data/missions.ts';
import type { MissionId, MissionResult, PersistentState } from '../types/game.ts';
import { getRankInfo } from './scoring.ts';

export const PERSONAL_BEST_BONUS_XP = 50;

export function isMissionUnlocked(state: PersistentState, missionId: MissionId): boolean {
  if (missionId === 'boss') {
    return MAIN_MISSION_IDS.every((id) => state.missions[id]?.completed ?? false);
  }
  const meta = getMissionMeta(missionId);
  if (!meta.unlockRequirement) return true;
  return state.missions[meta.unlockRequirement]?.completed ?? false;
}

export function getNextMissionId(state: PersistentState): MissionId {
  for (const m of MISSIONS) {
    if (isMissionUnlocked(state, m.id) && !state.missions[m.id].completed) {
      return m.id;
    }
  }
  return 'boss';
}

/**
 * Updates the player's cross-mission / daily consecutive correct-decision streak
 * from a chronological list of scenario correctness booleans.
 */
export function advanceGlobalStreak(
  currentStreak: number,
  highestStreakEver: number,
  correctFlags: boolean[],
): { currentStreak: number; highestStreakEver: number } {
  let streak = currentStreak;
  let best = highestStreakEver;
  for (const ok of correctFlags) {
    if (ok) {
      streak += 1;
      if (streak > best) best = streak;
    } else {
      streak = 0;
    }
  }
  return { currentStreak: streak, highestStreakEver: best };
}

export function evaluateNewAchievements(
  state: PersistentState,
  latestResult?: MissionResult,
  extra?: { dailyCompletedNow?: boolean; dailyFlawlessNow?: boolean },
): string[] {
  const unlocked = new Set(state.unlockedAchievements);
  const newly: string[] = [];

  const grant = (id: string, condition: boolean) => {
    if (condition && !unlocked.has(id)) {
      unlocked.add(id);
      newly.push(id);
    }
  };

  const completedAny = MISSIONS.some((m) => state.missions[m.id].completed);
  const completedAllMain = MAIN_MISSION_IDS.every((id) => state.missions[id].completed);
  const completedBoss = state.missions.boss.completed;
  const threeStarCount = MISSIONS.filter((m) => state.missions[m.id].bestStars >= 3).length;
  const dailyRecords = Object.values(state.dailyChallenge?.records ?? {});
  const hasAnyDailyCompleted =
    (state.dailyChallenge?.totalCompleted ?? 0) > 0 || Boolean(extra?.dailyCompletedNow);
  const hasFlawlessDaily =
    Boolean(extra?.dailyFlawlessNow) ||
    dailyRecords.some((r) => r.completed && r.bestMistakes === 0);

  grant('first-defense', completedAny);
  grant('prompt-warden', state.missions['mission-1'].completed);
  grant('least-privilege', state.missions['mission-2'].completed);
  grant('truth-seeker', state.missions['mission-3'].completed);
  grant('patch-architect', state.missions['mission-4'].completed);
  grant('memory-purifier', state.missions['mission-5'].completed);
  grant('ghost-breaker', completedBoss);
  grant('combo-chain', state.highestComboEver >= 5 || (latestResult?.maxCombo ?? 0) >= 5);
  grant('unbroken-streak', (state.highestStreakEver ?? 0) >= 8);
  grant(
    'flawless-run',
    state.perfectMissions.length > 0 ||
      Boolean(latestResult?.passed && latestResult.accuracy >= 100),
  );
  grant('clean-sweep', state.perfectMissions.length >= 3);
  grant('daily-defender', hasAnyDailyCompleted);
  grant('zero-mistakes-daily', hasFlawlessDaily);
  grant(
    'zero-day-victor',
    Boolean(latestResult?.passed && latestResult.difficulty === 'zero-day'),
  );
  grant('triple-star', threeStarCount >= 3);
  grant('nexus-guardian', completedAllMain && completedBoss);

  return newly;
}

export function getAchievementBonusXp(achievementIds: string[]): number {
  return achievementIds.reduce((sum, id) => {
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    return sum + (def?.xpReward ?? 0);
  }, 0);
}

/**
 * Pure progression reducer for completing (or replaying) any campaign mission or boss battle.
 * Guarantees:
 * - Completed missions can be replayed without EVER losing previously earned records, stars, XP, or badges.
 * - Tracks best score, fastest passing completion time, highest accuracy, best combo, and fewest mistakes.
 * - Awards fair Personal Best bonus XP when improving a previously completed mission.
 * - Tracks rank/level transitions and cross-mission combo streaks.
 */
export function applyMissionResultToState(
  prev: PersistentState,
  partial: Omit<MissionResult, 'isNewBest' | 'newlyUnlockedAchievements'>,
  nowIso = new Date().toISOString(),
): { nextState: PersistentState; finalResult: MissionResult } {
  const existing = prev.missions[partial.missionId];
  const hadPriorCompletion = existing.completed;

  const isNewBest = partial.passed && partial.score > existing.bestScore;
  const isNewBestTime =
    partial.passed &&
    partial.timeTakenSec > 0 &&
    (existing.bestTimeSec === undefined || partial.timeTakenSec < existing.bestTimeSec);
  const isNewBestAccuracy =
    partial.passed && partial.accuracy > existing.bestAccuracy;

  const updatedMission = {
    completed: existing.completed || partial.passed,
    bestScore: partial.passed ? Math.max(existing.bestScore, partial.score) : existing.bestScore,
    bestAccuracy: partial.passed
      ? Math.max(existing.bestAccuracy, partial.accuracy)
      : existing.bestAccuracy,
    bestStars: partial.passed
      ? (Math.max(existing.bestStars, partial.stars) as 0 | 1 | 2 | 3)
      : existing.bestStars,
    bestCombo: Math.max(existing.bestCombo, partial.maxCombo),
    bestTimeSec:
      partial.passed && partial.timeTakenSec > 0
        ? existing.bestTimeSec === undefined
          ? partial.timeTakenSec
          : Math.min(existing.bestTimeSec, partial.timeTakenSec)
        : existing.bestTimeSec,
    bestMistakes: partial.passed
      ? existing.bestMistakes === undefined
        ? partial.mistakes
        : Math.min(existing.bestMistakes, partial.mistakes)
      : existing.bestMistakes,
    bestDifficulty:
      partial.passed && (isNewBest || !existing.bestDifficulty)
        ? partial.difficulty
        : existing.bestDifficulty,
    attempts: existing.attempts + 1,
    lastCompletedAt: partial.passed ? nowIso : existing.lastCompletedAt,
  };

  // Fair replay incentive: reward beating a personal record on a replayed mission
  const personalBestBonusXp =
    hadPriorCompletion && partial.passed && (isNewBest || isNewBestTime || isNewBestAccuracy)
      ? PERSONAL_BEST_BONUS_XP
      : 0;

  const perfectMissions =
    partial.passed &&
    partial.accuracy >= 100 &&
    partial.mistakes === 0 &&
    !prev.perfectMissions.includes(partial.missionId)
      ? [...prev.perfectMissions, partial.missionId]
      : prev.perfectMissions;

  const streakUpdate =
    partial.outcomes.length > 0
      ? advanceGlobalStreak(
          prev.currentStreak ?? 0,
          prev.highestStreakEver ?? prev.highestComboEver,
          partial.outcomes.map((o) => o.correct),
        )
      : {
          currentStreak: prev.currentStreak ?? 0,
          highestStreakEver: Math.max(prev.highestStreakEver ?? 0, prev.highestComboEver, partial.maxCombo),
        };

  const previousLevel = getRankInfo(prev.xp).level;
  const baseXpGain = partial.xpEarned + personalBestBonusXp;

  const tempState: PersistentState = {
    ...prev,
    xp: prev.xp + baseXpGain,
    missions: {
      ...prev.missions,
      [partial.missionId]: updatedMission,
    },
    totalScenariosSolved: prev.totalScenariosSolved + partial.correctCount,
    totalScenariosAttempted: prev.totalScenariosAttempted + partial.totalCount,
    totalMistakes: prev.totalMistakes + partial.mistakes,
    totalTimePlayedSec: prev.totalTimePlayedSec + partial.timeTakenSec,
    highestComboEver: Math.max(prev.highestComboEver, partial.maxCombo),
    currentStreak: streakUpdate.currentStreak,
    highestStreakEver: Math.max(streakUpdate.highestStreakEver, partial.maxCombo),
    perfectMissions,
    campaignCompletedAt:
      partial.missionId === 'boss' && partial.passed
        ? prev.campaignCompletedAt ?? nowIso
        : prev.campaignCompletedAt,
  };

  const candidateResult: MissionResult = {
    ...partial,
    xpEarned: baseXpGain,
    personalBestBonusXp,
    isNewBest,
    isNewBestTime,
    isNewBestAccuracy,
    previousBestScore: existing.bestScore > 0 ? existing.bestScore : undefined,
    previousBestTimeSec: existing.bestTimeSec,
    previousBestAccuracy: existing.bestAccuracy > 0 ? existing.bestAccuracy : undefined,
    previousLevel,
    newLevel: getRankInfo(tempState.xp).level,
    newlyUnlockedAchievements: [],
  };

  const unlockedNow = evaluateNewAchievements(tempState, candidateResult);
  const achievementBonusXp = getAchievementBonusXp(unlockedNow);
  const finalTotalXp = tempState.xp + achievementBonusXp;
  const newLevel = getRankInfo(finalTotalXp).level;

  const finalResult: MissionResult = {
    ...candidateResult,
    xpEarned: baseXpGain + achievementBonusXp,
    previousLevel,
    newLevel,
    newlyUnlockedAchievements: unlockedNow,
  };

  const nextState: PersistentState = {
    ...tempState,
    xp: finalTotalXp,
    unlockedAchievements: [...prev.unlockedAchievements, ...unlockedNow],
    lastResult: finalResult,
  };

  return { nextState, finalResult };
}

export function getCampaignStats(state: PersistentState) {
  const mainCompleted = MAIN_MISSION_IDS.filter((id) => state.missions[id].completed).length;
  const totalCompleted = MISSIONS.filter((m) => state.missions[m.id].completed).length;
  const bossUnlocked = MAIN_MISSION_IDS.every((id) => state.missions[id].completed);
  const availableMissions =
    MAIN_MISSION_IDS.filter((id) => !state.missions[id].completed).length +
    (bossUnlocked && !state.missions.boss.completed ? 1 : 0);
  const totalStars = MISSIONS.reduce((sum, m) => sum + state.missions[m.id].bestStars, 0);
  const maxStars = MISSIONS.length * 3;
  const totalBestScore = MISSIONS.reduce((sum, m) => sum + state.missions[m.id].bestScore, 0);
  const avgAccuracy =
    state.totalScenariosAttempted > 0
      ? Math.round((state.totalScenariosSolved / state.totalScenariosAttempted) * 100)
      : 0;
  const threatNeutralizedPct = Math.round((totalCompleted / MISSIONS.length) * 100);
  const bossProg = state.missions.boss;
  const totalAttempts = MISSIONS.reduce((sum, m) => sum + state.missions[m.id].attempts, 0);

  return {
    mainCompleted,
    mainTotal: MAIN_MISSION_IDS.length,
    bossUnlocked,
    bossCompleted: bossProg.completed,
    bestBossScore: bossProg.bestScore,
    bestBossAccuracy: bossProg.bestAccuracy,
    bestBossTimeSec: bossProg.bestTimeSec,
    bestBossStars: bossProg.bestStars,
    availableMissions,
    totalCompleted,
    totalMissions: MISSIONS.length,
    totalStars,
    maxStars,
    totalBestScore,
    totalAttempts,
    avgAccuracy,
    threatNeutralizedPct,
    perfectCount: state.perfectMissions.length,
    dailyCompleted: state.dailyChallenge?.totalCompleted ?? 0,
    dailyStreak: state.dailyChallenge?.currentStreak ?? 0,
    dailyBestStreak: state.dailyChallenge?.bestStreak ?? 0,
    achievementsUnlocked: state.unlockedAchievements.length,
    achievementsTotal: ACHIEVEMENTS.length,
    campaignCleared: mainCompleted === MAIN_MISSION_IDS.length && bossProg.completed,
  };
}
