import { ALL_MISSION_IDS } from '../data/missions.ts';
import type {
  DailyChallengeRecord,
  DailyChallengeState,
  DifficultyId,
  MissionId,
  MissionProgress,
  PersistentState,
} from '../types/game.ts';

export const STORAGE_KEY = 'nexus_last_defense_save_v1';
const CURRENT_VERSION = 3;

const VALID_DIFFICULTIES: DifficultyId[] = ['cadet', 'sentinel', 'zero-day'];

function emptyDailyChallengeState(): DailyChallengeState {
  return {
    currentStreak: 0,
    bestStreak: 0,
    totalCompleted: 0,
    records: {},
  };
}

function emptyMissionProgress(): MissionProgress {
  return {
    completed: false,
    bestScore: 0,
    bestAccuracy: 0,
    bestStars: 0,
    bestCombo: 0,
    attempts: 0,
  };
}

function asFiniteNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback;
}

export function createInitialState(): PersistentState {
  const prefersReduced =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const missions = {} as Record<MissionId, MissionProgress>;
  for (const id of ALL_MISSION_IDS) {
    missions[id] = emptyMissionProgress();
  }

  return {
    version: CURRENT_VERSION,
    playerName: 'DEFENDER-01',
    hasSeenIntro: false,
    hasCompletedTutorial: false,
    tutorialSkipped: false,
    seenMechanicGuides: [],
    xp: 0,
    missions,
    unlockedAchievements: [],
    settings: {
      soundEnabled: true,
      volume: 0.45,
      sfxVolume: 0.55,
      ambientEnabled: false, // Opt-in subtle background ambience; never autoplays
      ambientVolume: 0.3,
      reducedMotion: prefersReduced,
      difficulty: 'sentinel',
      showHints: true,
    },
    totalScenariosSolved: 0,
    totalScenariosAttempted: 0,
    totalMistakes: 0,
    totalTimePlayedSec: 0,
    highestComboEver: 0,
    currentStreak: 0,
    highestStreakEver: 0,
    perfectMissions: [],
    dailyChallenge: emptyDailyChallengeState(),
    lastResult: null,
  };
}

export function loadState(): PersistentState {
  const fallback = createInitialState();
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistentState>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    const mergedMissions = { ...fallback.missions };
    if (parsed.missions && typeof parsed.missions === 'object') {
      for (const id of ALL_MISSION_IDS) {
        const entry = parsed.missions[id];
        if (entry && typeof entry === 'object') {
          mergedMissions[id] = {
            ...emptyMissionProgress(),
            ...entry,
            completed: Boolean(entry.completed),
            bestScore: asFiniteNumber(entry.bestScore),
            bestAccuracy: Math.min(100, asFiniteNumber(entry.bestAccuracy)),
            bestStars: Math.min(3, Math.floor(asFiniteNumber(entry.bestStars))) as 0 | 1 | 2 | 3,
            bestCombo: asFiniteNumber(entry.bestCombo),
            bestTimeSec:
              typeof entry.bestTimeSec === 'number' && Number.isFinite(entry.bestTimeSec) && entry.bestTimeSec > 0
                ? entry.bestTimeSec
                : undefined,
            bestMistakes:
              typeof entry.bestMistakes === 'number' && Number.isFinite(entry.bestMistakes) && entry.bestMistakes >= 0
                ? entry.bestMistakes
                : undefined,
            bestDifficulty: VALID_DIFFICULTIES.includes(entry.bestDifficulty as DifficultyId)
              ? (entry.bestDifficulty as DifficultyId)
              : undefined,
            attempts: asFiniteNumber(entry.attempts),
          };
        }
      }
    }

    const totalScenariosSolved = asFiniteNumber(parsed.totalScenariosSolved);
    const totalScenariosAttempted = asFiniteNumber(parsed.totalScenariosAttempted);
    const inferredMistakes = Math.max(0, totalScenariosAttempted - totalScenariosSolved);

    const lastResult =
      parsed.lastResult &&
      typeof parsed.lastResult === 'object' &&
      typeof parsed.lastResult.missionId === 'string' &&
      Array.isArray(parsed.lastResult.outcomes)
        ? {
            ...parsed.lastResult,
            mistakes: asFiniteNumber(
              parsed.lastResult.mistakes,
              Math.max(0, asFiniteNumber(parsed.lastResult.totalCount) - asFiniteNumber(parsed.lastResult.correctCount)),
            ),
            timeTakenSec: asFiniteNumber(parsed.lastResult.timeTakenSec, 1),
          }
        : null;

    const mergedDaily: DailyChallengeState = emptyDailyChallengeState();
    if (parsed.dailyChallenge && typeof parsed.dailyChallenge === 'object') {
      const dc = parsed.dailyChallenge as Partial<DailyChallengeState>;
      mergedDaily.currentStreak = asFiniteNumber(dc.currentStreak);
      mergedDaily.bestStreak = asFiniteNumber(dc.bestStreak);
      mergedDaily.totalCompleted = asFiniteNumber(dc.totalCompleted);
      if (typeof dc.lastCompletedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dc.lastCompletedDate)) {
        mergedDaily.lastCompletedDate = dc.lastCompletedDate;
      }
      if (dc.records && typeof dc.records === 'object') {
        for (const [dateKey, rec] of Object.entries(dc.records)) {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !rec || typeof rec !== 'object') continue;
          const r = rec as Partial<DailyChallengeRecord>;
          if (typeof r.scenarioId !== 'string' || typeof r.missionId !== 'string') continue;
          mergedDaily.records[dateKey] = {
            dateKey,
            scenarioId: r.scenarioId,
            missionId: r.missionId as MissionId,
            completed: Boolean(r.completed),
            attempts: asFiniteNumber(r.attempts),
            bestScore: asFiniteNumber(r.bestScore),
            bestAccuracy: Math.min(100, asFiniteNumber(r.bestAccuracy)),
            bestTimeSec: asFiniteNumber(r.bestTimeSec, 1),
            bestMistakes: asFiniteNumber(r.bestMistakes),
            bestDifficulty: VALID_DIFFICULTIES.includes(r.bestDifficulty as DifficultyId)
              ? (r.bestDifficulty as DifficultyId)
              : 'sentinel',
            firstCompletedAt: typeof r.firstCompletedAt === 'string' ? r.firstCompletedAt : undefined,
            lastPlayedAt: typeof r.lastPlayedAt === 'string' ? r.lastPlayedAt : new Date().toISOString(),
          };
        }
      }
    }

    const highestComboEver = asFiniteNumber(parsed.highestComboEver);
    const hasExistingProgress =
      asFiniteNumber(parsed.xp) > 0 ||
      totalScenariosAttempted > 0 ||
      ALL_MISSION_IDS.some((id) => Boolean(mergedMissions[id]?.completed));

    return {
      ...fallback,
      ...parsed,
      version: CURRENT_VERSION,
      playerName:
        typeof parsed.playerName === 'string' && parsed.playerName.trim().length > 0
          ? parsed.playerName
          : fallback.playerName,
      hasCompletedTutorial:
        typeof parsed.hasCompletedTutorial === 'boolean'
          ? parsed.hasCompletedTutorial
          : hasExistingProgress,
      tutorialSkipped: Boolean(parsed.tutorialSkipped),
      seenMechanicGuides: Array.isArray(parsed.seenMechanicGuides)
        ? parsed.seenMechanicGuides.filter((id): id is string => typeof id === 'string')
        : [],
      xp: asFiniteNumber(parsed.xp),
      missions: mergedMissions,
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
        ? parsed.unlockedAchievements.filter((id): id is string => typeof id === 'string')
        : [],
      perfectMissions: Array.isArray(parsed.perfectMissions)
        ? parsed.perfectMissions.filter((id): id is MissionId =>
            ALL_MISSION_IDS.includes(id as MissionId),
          )
        : [],
      totalScenariosSolved,
      totalScenariosAttempted,
      totalMistakes: asFiniteNumber(parsed.totalMistakes, inferredMistakes),
      totalTimePlayedSec: asFiniteNumber(parsed.totalTimePlayedSec),
      highestComboEver,
      currentStreak: asFiniteNumber(parsed.currentStreak),
      highestStreakEver: Math.max(highestComboEver, asFiniteNumber(parsed.highestStreakEver)),
      dailyChallenge: mergedDaily,
      lastResult,
      settings: (() => {
        const rawSettings: Partial<PersistentState['settings']> =
          parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {};
        const legacyVol =
          typeof rawSettings.volume === 'number' && Number.isFinite(rawSettings.volume)
            ? Math.max(0, Math.min(1, rawSettings.volume))
            : fallback.settings.volume;
        const sfxVolume =
          typeof rawSettings.sfxVolume === 'number' && Number.isFinite(rawSettings.sfxVolume)
            ? Math.max(0, Math.min(1, rawSettings.sfxVolume))
            : legacyVol;
        const ambientVolume =
          typeof rawSettings.ambientVolume === 'number' &&
          Number.isFinite(rawSettings.ambientVolume)
            ? Math.max(0, Math.min(1, rawSettings.ambientVolume))
            : fallback.settings.ambientVolume;
        return {
          ...fallback.settings,
          ...rawSettings,
          volume: sfxVolume,
          sfxVolume,
          ambientEnabled: Boolean(rawSettings.ambientEnabled ?? fallback.settings.ambientEnabled),
          ambientVolume,
        };
      })(),
    };
  } catch {
    return fallback;
  }
}

export function saveState(state: PersistentState): boolean {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    // Ignore storage quota or private browsing errors
    return false;
  }
}

export function clearState(): void {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
