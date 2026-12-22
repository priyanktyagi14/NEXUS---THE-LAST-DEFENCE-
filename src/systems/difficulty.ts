import { DIFFICULTIES, getMissionMeta } from '../data/missions.ts';
import type { MissionConfig } from '../types/engine.ts';
import type { DifficultyId, MissionId } from '../types/game.ts';

/**
 * Adapts a base campaign mission config to the player's chosen Difficulty Mode:
 * - EASY (cadet): Fewer complex scenarios (drops the hardest level-5 scenario, leaving 4),
 *   ascending complexity, generous 50% pass threshold, 4 shields, +45% time.
 * - NORMAL (sentinel): Standard 5-scenario ascending escalation, 60% pass threshold, 3 shields.
 * - HARD (zero-day): All 5 scenarios ordered hardest-first so complex decisions come immediately,
 *   strict 80% accuracy threshold, 2 shields, -28% time.
 *
 * The Final Boss keeps all 5 coordinated waves on every difficulty; its balance scales via
 * timer multiplier, shield/damage values, and accuracy rules.
 */
export function getMissionConfigForDifficulty<TChallengeData, TDecision>(
  baseConfig: MissionConfig<TChallengeData, TDecision>,
  difficulty: DifficultyId,
): MissionConfig<TChallengeData, TDecision> {
  const diff = DIFFICULTIES[difficulty];

  if (baseConfig.missionId === 'boss') {
    return {
      ...baseConfig,
      passAccuracyThreshold: diff.passAccuracyThreshold,
    };
  }

  let scenarios = [...baseConfig.scenarios];

  if (diff.complexityOrder === 'hardest-first') {
    scenarios.sort((a, b) => b.difficulty - a.difficulty);
  } else {
    scenarios.sort((a, b) => a.difficulty - b.difficulty);
  }

  if (diff.scenarioLimit !== undefined && scenarios.length > diff.scenarioLimit) {
    scenarios = scenarios.slice(0, diff.scenarioLimit);
  }

  return {
    ...baseConfig,
    passAccuracyThreshold: diff.passAccuracyThreshold,
    scenarios,
  };
}

export function getEffectiveScenarioCount(missionId: MissionId, difficulty: DifficultyId): number {
  const meta = getMissionMeta(missionId);
  if (missionId === 'boss') return meta.scenarioCount;
  const limit = DIFFICULTIES[difficulty].scenarioLimit;
  return limit !== undefined ? Math.min(meta.scenarioCount, limit) : meta.scenarioCount;
}
