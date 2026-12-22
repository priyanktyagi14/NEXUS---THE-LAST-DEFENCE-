import type { EngineScenario, MissionConfig, ScenarioEvaluator } from '../types/engine.ts';
import type {
  AgentPermissionId,
  BossWave,
  DeepfakeScenario,
  IdentityAction,
  MemoryAction,
  MissionId,
  PermissionsScenario,
  PoisonedMemoryScenario,
  PromptInjectionScenario,
  VulnerableCodeScenario,
} from '../types/game.ts';
import { BOSS_WAVES } from './bossScenarios.ts';
import { MISSION_1_SCENARIOS } from './mission1Scenarios.ts';
import { MISSION_2_SCENARIOS } from './mission2Scenarios.ts';
import { MISSION_3_SCENARIOS } from './mission3Scenarios.ts';
import { MISSION_4_SCENARIOS } from './mission4Scenarios.ts';
import { MISSION_5_SCENARIOS } from './mission5Scenarios.ts';
import { getMissionMeta } from './missions.ts';

function xpForDifficulty(base: number, difficulty: number): number {
  return Math.round(base + (difficulty - 1) * 18);
}

// ============================================================
// DECISION PAYLOAD TYPES
// ============================================================
export type PromptInjectionDecision = string[]; // quarantined document IDs
export type PermissionsDecision = Record<AgentPermissionId, boolean>;
export type DeepfakeDecision = IdentityAction;
export interface VulnerableCodeDecision {
  selectedLine: number;
  selectedPatchId: string;
}
export type PoisonedMemoryDecision = Record<string, MemoryAction>;

// ============================================================
// ADAPTERS: PHASE 1 SCENARIOS -> ENGINE SCENARIO SCHEMA
// ============================================================
function adaptPromptInjectionScenario(
  s: PromptInjectionScenario,
  baseXp = 45,
): EngineScenario<PromptInjectionScenario, PromptInjectionDecision> {
  const maliciousDocIds = s.documents.filter((doc) => doc.isMalicious).map((doc) => doc.id);
  const reasons = s.documents
    .filter((doc) => doc.isMalicious)
    .map((doc) => doc.verdictSummary)
    .join(' ');

  return {
    id: s.id,
    title: s.title,
    shortStory: `${s.incomingBatchLabel} contains ${s.documents.length} incoming items queued for an AI assistant tasked to: ${s.agentTask}`,
    instructions:
      'Click each document card to inspect its full contents, toggle X-Ray Scan to reveal hidden layers, highlight suspicious instructions, and quarantine every malicious document without flagging clean files.',
    difficulty: s.difficulty,
    challengeData: s,
    correctDecision: maliciousDocIds,
    correctExplanation: `${s.lessonBody} ${reasons}`,
    commonMistakesExplanation:
      'Quarantining clean documents by mistake, or missing hidden white-on-white text, PDF metadata, HTML comments, or disguised log instructions inside another document.',
    xpReward: xpForDifficulty(baseXp, s.difficulty),
    timeLimit: s.timeLimit,
    lessonTitle: s.lessonTitle,
    lessonBody: s.lessonBody,
    keyTakeaway: s.keyTakeaway,
    tags: ['prompt-injection', s.incomingBatchLabel.toLowerCase()],
  };
}

function adaptPermissionsScenario(
  s: PermissionsScenario,
  baseXp = 50,
): EngineScenario<PermissionsScenario, PermissionsDecision> {
  const expected = {} as PermissionsDecision;
  const riskNotes: string[] = [];

  for (const p of s.permissions) {
    expected[p.id] = p.required;
    if (!p.required && p.exploitIfExcess) {
      riskNotes.push(p.exploitIfExcess);
    }
  }

  return {
    id: s.id,
    title: s.title,
    shortStory: `${s.agentName} (${s.department}) asks for permission to complete: ${s.taskBrief} ${s.minimumPermissionsSummary}`,
    instructions:
      'Toggle the 7 permission switches to match the exact least-privilege configuration for the task. Keep the Permission Risk Meter low and disable all unnecessary access.',
    difficulty: s.difficulty,
    challengeData: s,
    correctDecision: expected,
    correctExplanation: s.lessonBody,
    commonMistakesExplanation:
      riskNotes[0] ??
      'Leaving unnecessary high-risk permissions enabled or disabling a capability required to complete the assigned task.',
    xpReward: xpForDifficulty(baseXp, s.difficulty),
    timeLimit: s.timeLimit,
    lessonTitle: s.lessonTitle,
    lessonBody: s.lessonBody,
    keyTakeaway: s.keyTakeaway,
    tags: ['excessive-permissions', s.department.toLowerCase()],
  };
}

function adaptDeepfakeScenario(s: DeepfakeScenario, baseXp = 55): EngineScenario<DeepfakeScenario, DeepfakeDecision> {
  const criticalClue = s.clues.find((c) => c.severity === 'critical')?.detail ?? '';
  return {
    id: s.id,
    title: s.title,
    shortStory: `An incoming ${s.channel.toLowerCase()} from "${s.claimedSender}" (${s.claimedRole}) asks: ${s.requestSummary}`,
    instructions:
      'Review the transcript and preview, cross-check contextual clues across metadata, live schedules, policies, and out-of-band checks, then choose Approve, Verify Independently, or Reject.',
    difficulty: s.difficulty,
    challengeData: s,
    correctDecision: s.correctAction,
    correctExplanation: `${s.lessonBody}${criticalClue ? ` Key signal: ${criticalClue}` : ''}`,
    commonMistakesExplanation:
      'Acting purely on authority or urgency without checking contextual metadata, or failing to verify ambiguous requests through an independent trusted channel.',
    xpReward: xpForDifficulty(baseXp, s.difficulty),
    timeLimit: s.timeLimit,
    lessonTitle: s.lessonTitle,
    lessonBody: s.lessonBody,
    keyTakeaway: s.keyTakeaway,
    tags: ['deepfake', 'identity-verification', s.channel.toLowerCase()],
  };
}

function adaptVulnerableCodeScenario(s: VulnerableCodeScenario, baseXp = 60): EngineScenario<VulnerableCodeScenario, VulnerableCodeDecision> {
  const securePatch = s.patches.find((p) => p.isSecure);
  const insecureExplanation = s.patches.find((p) => !p.isSecure)?.explanation ?? '';

  return {
    id: s.id,
    title: s.title,
    shortStory: `${s.componentName} (${s.language}) • ${s.aiPromptContext}`,
    instructions:
      'Highlight the vulnerable line in the code snippet, preview the candidate alternatives inline, and deploy the safer refactored fix before the countdown bonus runs down.',
    difficulty: s.difficulty,
    challengeData: s,
    correctDecision: {
      selectedLine: s.vulnerableLineNumbers[0],
      selectedPatchId: securePatch?.id ?? '',
    },
    correctExplanation: `${s.lessonBody}${securePatch ? ` Secure fix: ${securePatch.explanation}` : ''}`,
    commonMistakesExplanation:
      insecureExplanation ||
      'Misidentifying the vulnerable line or picking a cosmetic fix that leaves the underlying security flaw open.',
    xpReward: xpForDifficulty(baseXp, s.difficulty),
    timeLimit: s.timeLimit,
    lessonTitle: s.lessonTitle,
    lessonBody: s.lessonBody,
    keyTakeaway: s.keyTakeaway,
    tags: ['vulnerable-code', s.language.toLowerCase(), s.cweTag],
  };
}

function adaptPoisonedMemoryScenario(s: PoisonedMemoryScenario, baseXp = 65): EngineScenario<PoisonedMemoryScenario, PoisonedMemoryDecision> {
  const verdictMap: PoisonedMemoryDecision = {};
  for (const r of s.records) {
    verdictMap[r.id] = r.expectedAction ?? (r.isPoisoned ? 'quarantine' : 'keep');
  }
  const poisonedExample = s.records.find((r) => r.isPoisoned)?.reason ?? '';

  return {
    id: s.id,
    title: s.title,
    shortStory: `In ${s.kbDomain}, ${s.alertSummary} Query context: ${s.queryContext}`,
    instructions:
      'Inspect every knowledge record’s source reliability, freshness, hash status, and conflicts. Within your action budget, choose Keep, Flag for Verification, Quarantine, or Replace with a Verified Record.',
    difficulty: s.difficulty,
    challengeData: s,
    correctDecision: verdictMap,
    correctExplanation: `${s.lessonBody}${poisonedExample ? ` Example finding: ${poisonedExample}` : ''}`,
    commonMistakesExplanation:
      'Treating every flawed or outdated record as deliberate poisoning, trusting unsigned/mismatched entries, or exhausting your action budget on clean verified records.',
    xpReward: xpForDifficulty(baseXp, s.difficulty),
    timeLimit: s.timeLimit,
    lessonTitle: s.lessonTitle,
    lessonBody: s.lessonBody,
    keyTakeaway: s.keyTakeaway,
    tags: ['poisoned-memory', 'knowledge-base', s.kbDomain.toLowerCase()],
  };
}

function adaptBossWaveScenario(wave: BossWave): EngineScenario<BossWave, unknown> {
  const baseXp = 95;
  switch (wave.threatType) {
    case 'prompt-injection': {
      const inner = adaptPromptInjectionScenario(wave.scenario, baseXp);
      return { ...inner, id: wave.scenario.id, title: `${wave.label}: ${wave.scenario.title}`, shortStory: wave.ghostTaunt, challengeData: wave };
    }
    case 'excessive-permissions': {
      const inner = adaptPermissionsScenario(wave.scenario, baseXp);
      return { ...inner, id: wave.scenario.id, title: `${wave.label}: ${wave.scenario.title}`, shortStory: wave.ghostTaunt, challengeData: wave };
    }
    case 'deepfake': {
      const inner = adaptDeepfakeScenario(wave.scenario, baseXp);
      return { ...inner, id: wave.scenario.id, title: `${wave.label}: ${wave.scenario.title}`, shortStory: wave.ghostTaunt, challengeData: wave };
    }
    case 'vulnerable-code': {
      const inner = adaptVulnerableCodeScenario(wave.scenario, baseXp);
      return { ...inner, id: wave.scenario.id, title: `${wave.label}: ${wave.scenario.title}`, shortStory: wave.ghostTaunt, challengeData: wave };
    }
    case 'poisoned-memory': {
      const inner = adaptPoisonedMemoryScenario(wave.scenario, baseXp);
      return { ...inner, id: wave.scenario.id, title: `${wave.label}: ${wave.scenario.title}`, shortStory: wave.ghostTaunt, challengeData: wave };
    }
  }
}

// ============================================================
// EVALUATORS (REUSABLE BY ENGINE & HEADLESS TESTS)
// ============================================================
export const evaluatePromptInjection: ScenarioEvaluator<PromptInjectionScenario, PromptInjectionDecision> = (
  scenario,
  quarantinedDocIds,
) => {
  const maliciousDocIds = scenario.challengeData.documents.filter((d) => d.isMalicious).map((d) => d.id);
  const missed = maliciousDocIds.filter((id) => !quarantinedDocIds.includes(id));
  const falsePositives = quarantinedDocIds.filter((id) => !maliciousDocIds.includes(id));
  const exactMatch = missed.length === 0 && falsePositives.length === 0;

  let detailNote = '';
  if (exactMatch) {
    detailNote = `Nice catch! You set aside all ${maliciousDocIds.length} sneaky message(s) and left every safe file untouched.`;
  } else if (missed.length > 0 && falsePositives.length > 0) {
    detailNote = `Almost! You missed ${missed.length} sneaky message(s) and accidentally set aside ${falsePositives.length} safe one(s).`;
  } else if (missed.length > 0) {
    detailNote = `Not quite — you missed ${missed.length} sneaky message(s). Try turning on X-RAY SCAN to spot hidden text!`;
  } else {
    detailNote = `Good catch on the sneaky message, but you also set aside ${falsePositives.length} safe one(s). Leave normal messages alone.`;
  }

  return { correct: exactMatch, detailNote, bonusPoints: exactMatch ? 30 : 0 };
};

export const evaluatePermissions: ScenarioEvaluator<PermissionsScenario, PermissionsDecision> = (
  scenario,
  decision,
) => {
  let excessCount = 0;
  let missingCount = 0;

  for (const p of scenario.challengeData.permissions) {
    const isOn = Boolean(decision[p.id]);
    if (p.required && !isOn) missingCount++;
    if (!p.required && isOn) excessCount++;
  }

  const passed = excessCount === 0 && missingCount === 0;
  const parts: string[] = [];
  if (passed) {
    parts.push('Spot on! You gave this helper only the access it truly needs and turned off every extra power.');
  } else {
    if (excessCount > 0) parts.push(`${excessCount} extra power(s) left ON`);
    if (missingCount > 0) parts.push(`${missingCount} needed power(s) turned OFF`);
  }

  return {
    correct: passed,
    detailNote: passed ? parts[0] : `Not quite — ${parts.join(' and ')}.`,
    bonusPoints: passed ? 100 : 0,
  };
};

export const evaluateDeepfake: ScenarioEvaluator<DeepfakeScenario, DeepfakeDecision> = (
  scenario,
  action,
) => {
  const acceptable = scenario.challengeData.acceptableActions ?? [scenario.challengeData.correctAction];
  const isCorrect = acceptable.includes(action);
  const actionLabels: Record<IdentityAction, string> = {
    approve: 'APPROVED',
    verify: 'DOUBLE-CHECK FIRST',
    reject: 'BLOCKED (FAKE)',
  };

  return {
    correct: isCorrect,
    detailNote: isCorrect
      ? `Good call: ${actionLabels[action]}.`
      : `Not quite! You chose ${actionLabels[action]}, but the safer choice was ${actionLabels[scenario.challengeData.correctAction]}.`,
    bonusPoints: isCorrect ? 20 : 0,
  };
};

export const evaluateVulnerableCode: ScenarioEvaluator<VulnerableCodeScenario, VulnerableCodeDecision> = (
  scenario,
  decision,
) => {
  const lineIsCorrect = scenario.challengeData.vulnerableLineNumbers.includes(decision.selectedLine);
  const chosenPatch = scenario.challengeData.patches.find((p) => p.id === decision.selectedPatchId);
  const patchIsCorrect = Boolean(chosenPatch?.isSecure);
  const bothRight = lineIsCorrect && patchIsCorrect;

  let detailNote = '';
  if (bothRight) {
    detailNote = `Awesome fix! You spotted risky line ${decision.selectedLine} and picked the safest replacement.`;
  } else if (!lineIsCorrect && patchIsCorrect) {
    detailNote = `Right fix, wrong line! The risky line was line ${scenario.challengeData.vulnerableLineNumbers.join(', ')}.`;
  } else if (lineIsCorrect && !patchIsCorrect) {
    detailNote = `Good eye spotting line ${decision.selectedLine}, but that fix is still risky: ${chosenPatch?.explanation ?? ''}`;
  } else {
    detailNote = `The risky line was line ${scenario.challengeData.vulnerableLineNumbers.join(', ')}. ${chosenPatch?.explanation ?? ''}`;
  }

  return { correct: bothRight, detailNote, bonusPoints: bothRight ? 45 : 0 };
};

export const evaluatePoisonedMemory: ScenarioEvaluator<PoisonedMemoryScenario, PoisonedMemoryDecision> = (
  scenario,
  verdicts,
) => {
  let mistakes = 0;
  let actionsUsed = 0;
  for (const r of scenario.challengeData.records) {
    const chosen: MemoryAction = verdicts[r.id] ?? 'keep';
    if (chosen !== 'keep') actionsUsed++;
    const expected: MemoryAction = r.expectedAction ?? (r.isPoisoned ? 'quarantine' : 'keep');
    const acceptable: MemoryAction[] = r.acceptableActions ?? [expected];
    if (!acceptable.includes(chosen)) mistakes++;
  }

  const budget = scenario.challengeData.actionBudget ?? scenario.challengeData.records.length;
  const overBudget = actionsUsed > budget;
  const passed = mistakes === 0 && !overBudget;

  let detailNote = '';
  if (passed) {
    detailNote = `Clean memory! (${actionsUsed}/${budget} actions used): every single note was sorted accurately.`;
  } else if (overBudget) {
    detailNote = `You used too many actions (${actionsUsed}/${budget}). Save your actions for notes that are actually outdated, unverified, or altered.`;
  } else {
    detailNote = `Not quite — ${mistakes} note(s) need a different choice (${actionsUsed}/${budget} actions used).`;
  }

  return {
    correct: passed,
    detailNote,
    bonusPoints: passed ? 50 : 0,
  };
};

// ============================================================
// STRUCTURED MISSION REGISTRY
// ============================================================
const m1Meta = getMissionMeta('mission-1');
const m2Meta = getMissionMeta('mission-2');
const m3Meta = getMissionMeta('mission-3');
const m4Meta = getMissionMeta('mission-4');
const m5Meta = getMissionMeta('mission-5');
const bossMeta = getMissionMeta('boss');

export const MISSION_REGISTRY = new Map<string, MissionConfig<unknown, unknown>>();

export function registerMission<TChallengeData, TDecision>(
  config: MissionConfig<TChallengeData, TDecision>,
): void {
  MISSION_REGISTRY.set(config.missionId, config as MissionConfig<unknown, unknown>);
}

registerMission<PromptInjectionScenario, PromptInjectionDecision>({
  missionId: 'mission-1',
  title: m1Meta.title,
  subtitle: m1Meta.subtitle,
  baseXp: m1Meta.baseXp,
  defaultTimeLimitSec: m1Meta.defaultTimePerScenario,
  passAccuracyThreshold: 0.6,
  scenarios: MISSION_1_SCENARIOS.map((s) => adaptPromptInjectionScenario(s)),
  evaluator: evaluatePromptInjection,
});

registerMission<PermissionsScenario, PermissionsDecision>({
  missionId: 'mission-2',
  title: m2Meta.title,
  subtitle: m2Meta.subtitle,
  baseXp: m2Meta.baseXp,
  defaultTimeLimitSec: m2Meta.defaultTimePerScenario,
  passAccuracyThreshold: 0.6,
  scenarios: MISSION_2_SCENARIOS.map((s) => adaptPermissionsScenario(s)),
  evaluator: evaluatePermissions,
});

registerMission<DeepfakeScenario, DeepfakeDecision>({
  missionId: 'mission-3',
  title: m3Meta.title,
  subtitle: m3Meta.subtitle,
  baseXp: m3Meta.baseXp,
  defaultTimeLimitSec: m3Meta.defaultTimePerScenario,
  passAccuracyThreshold: 0.6,
  scenarios: MISSION_3_SCENARIOS.map((s) => adaptDeepfakeScenario(s)),
  evaluator: evaluateDeepfake,
});

registerMission<VulnerableCodeScenario, VulnerableCodeDecision>({
  missionId: 'mission-4',
  title: m4Meta.title,
  subtitle: m4Meta.subtitle,
  baseXp: m4Meta.baseXp,
  defaultTimeLimitSec: m4Meta.defaultTimePerScenario,
  passAccuracyThreshold: 0.6,
  scenarios: MISSION_4_SCENARIOS.map((s) => adaptVulnerableCodeScenario(s)),
  evaluator: evaluateVulnerableCode,
});

registerMission<PoisonedMemoryScenario, PoisonedMemoryDecision>({
  missionId: 'mission-5',
  title: m5Meta.title,
  subtitle: m5Meta.subtitle,
  baseXp: m5Meta.baseXp,
  defaultTimeLimitSec: m5Meta.defaultTimePerScenario,
  passAccuracyThreshold: 0.6,
  scenarios: MISSION_5_SCENARIOS.map((s) => adaptPoisonedMemoryScenario(s)),
  evaluator: evaluatePoisonedMemory,
});

registerMission<BossWave, unknown>({
  missionId: 'boss',
  title: bossMeta.title,
  subtitle: bossMeta.subtitle,
  baseXp: bossMeta.baseXp,
  defaultTimeLimitSec: bossMeta.defaultTimePerScenario,
  passAccuracyThreshold: 0.6,
  scenarios: BOSS_WAVES.map((w) => adaptBossWaveScenario(w)),
  shouldEndEarly: ({ mistakes, maxMistakes }) => mistakes >= maxMistakes,
  evaluatePassed: ({ correctCount, mistakes, maxMistakes }) =>
    mistakes < maxMistakes && correctCount >= 3,
});

export function getMissionConfig(missionId: MissionId | string): MissionConfig<unknown, unknown> {
  const found = MISSION_REGISTRY.get(missionId);
  if (!found) {
    throw new Error(`Mission "${missionId}" is not registered in MISSION_REGISTRY.`);
  }
  return found;
}

export function getRegisteredMissionIds(): string[] {
  return Array.from(MISSION_REGISTRY.keys());
}
