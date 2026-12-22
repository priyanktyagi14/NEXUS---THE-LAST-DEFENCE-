import type { EngineScenario, MissionConfig, ValidationResult } from '../types/engine';

export function validateScenario(scenario: EngineScenario<unknown, unknown>, index?: number): ValidationResult {
  const errors: string[] = [];
  const label = index !== undefined ? `Scenario[${index}]` : `Scenario(${scenario?.id ?? 'unknown'})`;

  if (!scenario || typeof scenario !== 'object') {
    return { valid: false, errors: [`${label}: must be an object.`] };
  }

  if (typeof scenario.id !== 'string' || scenario.id.trim().length === 0) {
    errors.push(`${label}: missing or empty unique scenario ID.`);
  }
  if (typeof scenario.title !== 'string' || scenario.title.trim().length === 0) {
    errors.push(`${label}: missing or empty title.`);
  }
  if (typeof scenario.shortStory !== 'string' || scenario.shortStory.trim().length === 0) {
    errors.push(`${label}: missing or empty shortStory.`);
  }
  if (typeof scenario.instructions !== 'string' || scenario.instructions.trim().length === 0) {
    errors.push(`${label}: missing or empty instructions.`);
  }
  if (
    typeof scenario.difficulty !== 'number' ||
    !Number.isInteger(scenario.difficulty) ||
    scenario.difficulty < 1 ||
    scenario.difficulty > 5
  ) {
    errors.push(`${label}: difficulty must be an integer between 1 and 5.`);
  }
  if (scenario.challengeData === undefined || scenario.challengeData === null) {
    errors.push(`${label}: missing challengeData.`);
  }
  if (scenario.correctDecision === undefined) {
    errors.push(`${label}: missing correctDecision.`);
  }
  if (typeof scenario.correctExplanation !== 'string' || scenario.correctExplanation.trim().length === 0) {
    errors.push(`${label}: missing or empty correctExplanation.`);
  }
  if (
    typeof scenario.commonMistakesExplanation !== 'string' ||
    scenario.commonMistakesExplanation.trim().length === 0
  ) {
    errors.push(`${label}: missing or empty commonMistakesExplanation.`);
  }
  if (typeof scenario.xpReward !== 'number' || !Number.isFinite(scenario.xpReward) || scenario.xpReward < 0) {
    errors.push(`${label}: xpReward must be a non-negative finite number.`);
  }
  if (
    scenario.timeLimit !== undefined &&
    (typeof scenario.timeLimit !== 'number' || !Number.isFinite(scenario.timeLimit) || scenario.timeLimit <= 0)
  ) {
    errors.push(`${label}: timeLimit must be a positive number when specified.`);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function validateMissionConfig<TChallengeData, TDecision>(
  config: MissionConfig<TChallengeData, TDecision>,
): ValidationResult {
  const errors: string[] = [];

  if (!config || typeof config !== 'object') {
    return { valid: false, errors: ['MissionConfig must be an object.'] };
  }
  if (typeof config.missionId !== 'string' || config.missionId.trim().length === 0) {
    errors.push('MissionConfig: missing or empty missionId.');
  }
  if (!Array.isArray(config.scenarios) || config.scenarios.length === 0) {
    errors.push(`MissionConfig(${config.missionId}): scenarios must be a non-empty array.`);
    return { valid: false, errors };
  }

  const seenIds = new Set<string>();
  config.scenarios.forEach((scenario, index) => {
    const res = validateScenario(scenario as EngineScenario<unknown, unknown>, index);
    if (!res.valid) {
      errors.push(...res.errors);
    }
    if (scenario?.id) {
      if (seenIds.has(scenario.id)) {
        errors.push(`MissionConfig(${config.missionId}): duplicate scenario ID "${scenario.id}".`);
      } else {
        seenIds.add(scenario.id);
      }
    }
  });

  return {
    valid: errors.length === 0,
    errors,
  };
}
