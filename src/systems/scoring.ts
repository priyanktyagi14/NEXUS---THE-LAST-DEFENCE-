import { DIFFICULTIES } from '../data/missions.ts';
import type { DifficultyId } from '../types/game.ts';

export const BASE_SCENARIO_POINTS = 250;
export const MAX_TIME_BONUS = 150;

export function getComboMultiplier(combo: number): number {
  if (combo <= 1) return 1;
  if (combo === 2) return 1.25;
  if (combo === 3) return 1.5;
  if (combo === 4) return 1.75;
  return 2.0 + Math.min(0.5, (combo - 5) * 0.1);
}

export function calculateScenarioScore(params: {
  correct: boolean;
  combo: number;
  timeRemaining: number;
  timeLimit: number;
  difficulty: DifficultyId;
  bonusPoints?: number;
}): number {
  if (!params.correct) return 0;
  const diff = DIFFICULTIES[params.difficulty];
  const comboMult = getComboMultiplier(params.combo);
  const timeRatio =
    params.timeLimit > 0 ? Math.max(0, Math.min(1, params.timeRemaining / params.timeLimit)) : 0.5;
  const timeBonus = Math.round(MAX_TIME_BONUS * timeRatio);
  const raw = BASE_SCENARIO_POINTS + timeBonus + (params.bonusPoints ?? 0);
  return Math.round(raw * comboMult * diff.scoreMultiplier);
}

export function calculateStars(accuracy: number, passed: boolean): 0 | 1 | 2 | 3 {
  if (!passed) return 0;
  if (accuracy >= 100) return 3;
  if (accuracy >= 80) return 2;
  return 1;
}

export function calculateMissionXp(params: {
  baseXp: number;
  accuracy: number;
  passed: boolean;
  difficulty: DifficultyId;
  isFirstCompletion: boolean;
  maxCombo: number;
}): number {
  const diff = DIFFICULTIES[params.difficulty];
  if (!params.passed) {
    // Still reward learning effort without punishing players excessively
    return Math.round(params.baseXp * 0.2 * (params.accuracy / 100) + 15);
  }
  const completionMult = params.isFirstCompletion ? 1.0 : 0.55;
  const accuracyBonus = params.accuracy >= 100 ? 0.35 : params.accuracy >= 80 ? 0.15 : 0;
  const comboBonus = Math.min(0.25, params.maxCombo * 0.04);
  return Math.round(params.baseXp * (completionMult + accuracyBonus + comboBonus) * diff.xpMultiplier);
}

export interface RankInfo {
  level: number;
  title: string;
  currentXp: number;
  nextLevelXp: number;
  levelMinXp: number;
  nextLevelThreshold: number;
  progressPct: number;
  isMaxRank: boolean;
}

export interface RankTierDef {
  level: number;
  title: string;
  minXp: number;
  xpSpan: number;
}

export const RANK_TITLES = [
  'RECRUIT ANALYST',
  'PERIMETER WATCH',
  'PACKET SENTINEL',
  'CIPHER WARDEN',
  'THREAT HUNTER',
  'NEURAL GUARDIAN',
  'ZERO-DAY ARCHITECT',
  'NEXUS COMMANDER',
  'CYBER AEGIS',
  'THE LAST DEFENSE',
];

/**
 * Progressive XP required to advance from `level` to `level + 1`.
 * Early ranks unlock quickly for crisp arcade pacing while higher ranks feel prestigious.
 */
export function getXpForNextLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return 200 + (safeLevel - 1) * 100;
}

export function getRankLadder(): RankTierDef[] {
  const ladder: RankTierDef[] = [];
  let cursor = 0;
  for (let i = 0; i < RANK_TITLES.length; i++) {
    const level = i + 1;
    const span = getXpForNextLevel(level);
    ladder.push({
      level,
      title: RANK_TITLES[i],
      minXp: cursor,
      xpSpan: span,
    });
    cursor += span;
  }
  return ladder;
}

export function getRankInfo(totalXp: number): RankInfo {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  let remaining = safeXp;
  let levelMinXp = 0;

  while (true) {
    const needed = getXpForNextLevel(level);
    if (remaining < needed) {
      return {
        level,
        title: RANK_TITLES[Math.min(RANK_TITLES.length - 1, level - 1)],
        currentXp: remaining,
        nextLevelXp: needed,
        levelMinXp,
        nextLevelThreshold: levelMinXp + needed,
        progressPct: Math.min(100, Math.round((remaining / needed) * 100)),
        isMaxRank: level >= RANK_TITLES.length,
      };
    }
    remaining -= needed;
    levelMinXp += needed;
    level += 1;
  }
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  if (safe < 60) return `${safe}s`;
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  }
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}
