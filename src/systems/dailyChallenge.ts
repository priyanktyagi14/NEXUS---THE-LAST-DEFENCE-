import { getMissionMeta, MAIN_MISSION_IDS } from '../data/missions.ts';
import { getMissionConfig } from '../data/scenarioRegistry.ts';
import type { EngineScenario } from '../types/engine.ts';
import type {
  DailyChallengeRecord,
  DailyChallengeResult,
  DifficultyId,
  MissionId,
  PersistentState,
  ThreatType,
} from '../types/game.ts';
import { advanceGlobalStreak, evaluateNewAchievements, getAchievementBonusXp } from './progression.ts';
import { getRankInfo } from './scoring.ts';

export const DAILY_FIRST_COMPLETION_BONUS_XP = 100;
export const DAILY_PB_BONUS_XP = 40;

export interface DailyChallengeEntry {
  dateKey: string;
  dayIndex: number;
  missionId: MissionId;
  missionNumber: string;
  missionTitle: string;
  threatType: ThreatType;
  threatLabel: string;
  color: 'cyan' | 'purple' | 'magenta' | 'amber' | 'emerald' | 'red';
  scenario: EngineScenario<unknown, unknown>;
  baseXp: number;
  timeLimit: number;
}

/**
 * Formats a Date into a stable local calendar key: YYYY-MM-DD.
 */
export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Parses YYYY-MM-DD into a deterministic integer day number (days since Unix epoch).
 */
export function dateKeyToDayIndex(dateKey: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) {
    return dateKeyToDayIndex(getLocalDateKey());
  }
  const y = Number(match[1]);
  const m = Number(match[2]) - 1;
  const d = Number(match[3]);
  return Math.floor(Date.UTC(y, m, d) / 86_400_000);
}

/**
 * Small deterministic hash for mixing date keys evenly without external dependencies.
 */
function deterministicOffset(dayIndex: number): number {
  let x = Math.imul(dayIndex ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35) >>> 0;
  x ^= x >>> 16;
  return x >>> 0;
}

/**
 * Builds the interleaved pool of all 25 campaign scenarios (5 threat vectors x 5 scenarios)
 * so consecutive days always rotate through different threat types!
 */
function buildDailyPool(): DailyChallengeEntry[] {
  const configs = MAIN_MISSION_IDS.map((id) => ({
    meta: getMissionMeta(id),
    scenarios: getMissionConfig(id).scenarios,
  }));

  const maxPerMission = Math.max(...configs.map((c) => c.scenarios.length));
  const pool: DailyChallengeEntry[] = [];

  for (let tier = 0; tier < maxPerMission; tier++) {
    for (const group of configs) {
      const scenario = group.scenarios[tier];
      if (!scenario) continue;
      pool.push({
        dateKey: '',
        dayIndex: 0,
        missionId: group.meta.id,
        missionNumber: group.meta.number,
        missionTitle: group.meta.title,
        threatType: group.meta.threatType,
        threatLabel: group.meta.threatLabel,
        color: group.meta.color,
        scenario,
        baseXp: Math.max(85, scenario.xpReward + 35),
        timeLimit: scenario.timeLimit ?? group.meta.defaultTimePerScenario ?? 65,
      });
    }
  }

  return pool;
}

const DAILY_POOL = buildDailyPool();

/**
 * Deterministically selects one daily scenario for the given dateKey (defaults to today local date).
 * Guaranteed identical across browser reloads/sessions for the same date, and rotates threat types daily.
 */
export function getDailyChallenge(dateKey = getLocalDateKey()): DailyChallengeEntry {
  const dayIndex = dateKeyToDayIndex(dateKey);
  // Advance cleanly by threat-type slot while offsetting the tier index deterministically per cycle
  const threatSlotCount = MAIN_MISSION_IDS.length;
  const cycleIndex = Math.floor(dayIndex / DAILY_POOL.length);
  const slotInDay = ((dayIndex % threatSlotCount) + threatSlotCount) % threatSlotCount;
  const tierOffset = (Math.floor(dayIndex / threatSlotCount) + deterministicOffset(cycleIndex)) % 5;
  const poolIdx = (tierOffset * threatSlotCount + slotInDay) % DAILY_POOL.length;

  const picked = DAILY_POOL[poolIdx];
  return {
    ...picked,
    dateKey,
    dayIndex,
  };
}

export function getDailyChallengePoolSize(): number {
  return DAILY_POOL.length;
}

export function getDailyChallengeStatus(state: PersistentState, dateKey = getLocalDateKey()) {
  const record = state.dailyChallenge?.records?.[dateKey] ?? null;
  return {
    dateKey,
    completedToday: Boolean(record?.completed),
    attemptsToday: record?.attempts ?? 0,
    record,
    currentStreak: state.dailyChallenge?.currentStreak ?? 0,
    bestStreak: state.dailyChallenge?.bestStreak ?? 0,
    totalCompleted: state.dailyChallenge?.totalCompleted ?? 0,
  };
}

function isConsecutiveDay(prevDateKey: string | undefined, nextDateKey: string): boolean {
  if (!prevDateKey) return false;
  return dateKeyToDayIndex(nextDateKey) - dateKeyToDayIndex(prevDateKey) === 1;
}

export interface DailySubmissionInput {
  dateKey: string;
  entry: DailyChallengeEntry;
  difficulty: DifficultyId;
  passed: boolean;
  score: number;
  accuracy: number;
  mistakes: number;
  timeTakenSec: number;
  scenarioXp: number;
  detailNote: string;
  lessonTitle: string;
  lessonBody: string;
  keyTakeaway: string;
}

/**
 * Pure reducer for Daily Challenge completion / score-improvement replays.
 * - Full daily completion bonus & streak increment are awarded ONLY once per dateKey.
 * - Subsequent passing plays on the same day update best score/time/accuracy and grant a fair PB bonus XP
 *   when the player beats their prior best.
 */
export function applyDailyResultToState(
  prev: PersistentState,
  input: DailySubmissionInput,
  nowIso = new Date().toISOString(),
): { nextState: PersistentState; result: DailyChallengeResult } {
  const dcPrev = prev.dailyChallenge ?? {
    currentStreak: 0,
    bestStreak: 0,
    totalCompleted: 0,
    records: {},
  };
  const existing = dcPrev.records[input.dateKey];
  const wasCompletedToday = Boolean(existing?.completed);
  const isFirstCompletionToday = input.passed && !wasCompletedToday;

  const isNewBestScore =
    input.passed && (!existing?.completed || input.score > existing.bestScore);
  const isNewBestTime =
    input.passed &&
    input.timeTakenSec > 0 &&
    (!existing?.completed || existing.bestTimeSec <= 0 || input.timeTakenSec < existing.bestTimeSec);

  const updatedRecord: DailyChallengeRecord = {
    dateKey: input.dateKey,
    scenarioId: input.entry.scenario.id,
    missionId: input.entry.missionId,
    completed: wasCompletedToday || input.passed,
    attempts: (existing?.attempts ?? 0) + 1,
    bestScore: input.passed
      ? Math.max(existing?.bestScore ?? 0, input.score)
      : existing?.bestScore ?? 0,
    bestAccuracy: input.passed
      ? Math.max(existing?.bestAccuracy ?? 0, input.accuracy)
      : existing?.bestAccuracy ?? 0,
    bestTimeSec: input.passed
      ? !existing?.completed || existing.bestTimeSec <= 0
        ? input.timeTakenSec
        : Math.min(existing.bestTimeSec, input.timeTakenSec)
      : existing?.bestTimeSec ?? 0,
    bestMistakes: input.passed
      ? !existing?.completed
        ? input.mistakes
        : Math.min(existing.bestMistakes, input.mistakes)
      : existing?.bestMistakes ?? input.mistakes,
    bestDifficulty:
      input.passed && (isNewBestScore || !existing?.completed)
        ? input.difficulty
        : existing?.bestDifficulty ?? input.difficulty,
    firstCompletedAt: existing?.firstCompletedAt ?? (input.passed ? nowIso : undefined),
    lastPlayedAt: nowIso,
  };

  let nextDailyStreak = dcPrev.currentStreak;
  let nextBestDailyStreak = dcPrev.bestStreak;
  let nextTotalCompleted = dcPrev.totalCompleted;
  let nextLastCompletedDate = dcPrev.lastCompletedDate;

  if (isFirstCompletionToday) {
    nextDailyStreak = isConsecutiveDay(dcPrev.lastCompletedDate, input.dateKey)
      ? dcPrev.currentStreak + 1
      : 1;
    nextBestDailyStreak = Math.max(dcPrev.bestStreak, nextDailyStreak);
    nextTotalCompleted = dcPrev.totalCompleted + 1;
    nextLastCompletedDate = input.dateKey;
  }

  const dailyBonusXp = isFirstCompletionToday ? DAILY_FIRST_COMPLETION_BONUS_XP : 0;
  const personalBestBonusXp =
    !isFirstCompletionToday && wasCompletedToday && input.passed && (isNewBestScore || isNewBestTime)
      ? DAILY_PB_BONUS_XP
      : 0;
  const earnedBaseXp = isFirstCompletionToday
    ? input.scenarioXp + dailyBonusXp
    : input.passed
      ? personalBestBonusXp + 15 // light practice XP for replay + PB bonus if improved
      : 15; // fair effort XP on failed attempt

  const streakUpdate = advanceGlobalStreak(
    prev.currentStreak ?? 0,
    prev.highestStreakEver ?? prev.highestComboEver,
    [input.passed],
  );

  const previousLevel = getRankInfo(prev.xp).level;

  const tempState: PersistentState = {
    ...prev,
    xp: prev.xp + earnedBaseXp,
    totalScenariosSolved: prev.totalScenariosSolved + (input.passed ? 1 : 0),
    totalScenariosAttempted: prev.totalScenariosAttempted + 1,
    totalMistakes: prev.totalMistakes + input.mistakes,
    totalTimePlayedSec: prev.totalTimePlayedSec + Math.max(1, Math.round(input.timeTakenSec)),
    currentStreak: streakUpdate.currentStreak,
    highestStreakEver: streakUpdate.highestStreakEver,
    dailyChallenge: {
      currentStreak: nextDailyStreak,
      bestStreak: nextBestDailyStreak,
      totalCompleted: nextTotalCompleted,
      lastCompletedDate: nextLastCompletedDate,
      records: {
        ...dcPrev.records,
        [input.dateKey]: updatedRecord,
      },
    },
  };

  const unlockedNow = evaluateNewAchievements(tempState, undefined, {
    dailyCompletedNow: input.passed,
    dailyFlawlessNow: input.passed && input.mistakes === 0,
  });
  const achievementBonusXp = getAchievementBonusXp(unlockedNow);
  const finalTotalXp = tempState.xp + achievementBonusXp;
  const newLevel = getRankInfo(finalTotalXp).level;

  const nextState: PersistentState = {
    ...tempState,
    xp: finalTotalXp,
    unlockedAchievements: [...prev.unlockedAchievements, ...unlockedNow],
  };

  const result: DailyChallengeResult = {
    dateKey: input.dateKey,
    scenarioId: input.entry.scenario.id,
    title: input.entry.scenario.title,
    missionId: input.entry.missionId,
    difficulty: input.difficulty,
    passed: input.passed,
    score: input.score,
    accuracy: input.accuracy,
    mistakes: input.mistakes,
    timeTakenSec: input.timeTakenSec,
    xpEarned: earnedBaseXp + achievementBonusXp,
    dailyBonusXp,
    personalBestBonusXp,
    isFirstCompletionToday,
    isNewBestScore,
    isNewBestTime,
    dailyStreak: nextDailyStreak,
    globalStreak: streakUpdate.currentStreak,
    previousLevel,
    newLevel,
    newlyUnlockedAchievements: unlockedNow,
    detailNote: input.detailNote,
    lessonTitle: input.lessonTitle,
    lessonBody: input.lessonBody,
    keyTakeaway: input.keyTakeaway,
  };

  return { nextState, result };
}
