import type { DifficultyId, MissionId, MissionResult, ScenarioOutcome } from './game';

export type EngineDifficulty = 1 | 2 | 3 | 4 | 5;

export type GameEngineStatus = 'idle' | 'playing' | 'feedback' | 'paused' | 'completed';

/**
 * Structured, reusable scenario schema required by Phase 2.
 * Supports any interactive challenge payload and decision type so new scenarios
 * and threat types can be added without modifying the gameplay engine.
 */
export interface EngineScenario<TChallengeData = unknown, TDecision = unknown> {
  /** Unique scenario ID */
  id: string;
  /** Scenario title */
  title: string;
  /** Short narrative story setting the context */
  shortStory: string;
  /** Clear player instructions */
  instructions: string;
  /** Difficulty rating from 1 (intro) to 5 (expert) */
  difficulty: EngineDifficulty;
  /** Interactive challenge payload rendered by the scenario view */
  challengeData: TChallengeData;
  /** Expected correct decision (used by evaluators and validation) */
  correctDecision: TDecision;
  /** Explanation of why the correct decision is right */
  correctExplanation: string;
  /** Explanation of common mistakes players make on this scenario */
  commonMistakesExplanation: string;
  /** XP awarded for solving this scenario correctly */
  xpReward: number;

  // Optional tactical/display metadata
  timeLimit?: number;
  lessonTitle?: string;
  lessonBody?: string;
  keyTakeaway?: string;
  tags?: string[];
}

export interface DecisionEvaluation {
  correct: boolean;
  detailNote: string;
  bonusPoints?: number;
  xpOverride?: number;
}

export type ScenarioEvaluator<TChallengeData = unknown, TDecision = unknown> = (
  scenario: EngineScenario<TChallengeData, TDecision>,
  decision: TDecision,
) => DecisionEvaluation;

export interface MissionConfig<TChallengeData = unknown, TDecision = unknown> {
  missionId: MissionId | string;
  title?: string;
  subtitle?: string;
  baseXp?: number;
  defaultTimeLimitSec?: number;
  passAccuracyThreshold?: number; // 0..1 ratio, default 0.6
  scenarios: EngineScenario<TChallengeData, TDecision>[];
  evaluator?: ScenarioEvaluator<TChallengeData, TDecision>;
  /**
   * Optional predicate allowing custom end conditions (e.g. boss integrity hit 0).
   */
  shouldEndEarly?: (context: {
    scenarioIndex: number;
    totalScenarios: number;
    mistakes: number;
    maxMistakes: number;
    correctCount: number;
    lastCorrect: boolean;
  }) => boolean;
  /**
   * Optional pass override (e.g. boss requires integrity > 0 && ghostProgress < 100).
   */
  evaluatePassed?: (context: {
    correctCount: number;
    totalCount: number;
    mistakes: number;
    maxMistakes: number;
    accuracy: number;
  }) => boolean;
}

export interface EngineInitOptions {
  difficulty?: DifficultyId;
  maxMistakes?: number;
  timeMultiplier?: number;
  scoreMultiplier?: number;
  xpMultiplier?: number;
  isFirstCompletion?: boolean;
  timed?: boolean;
}

export interface PendingFeedbackState {
  scenarioId: string;
  correct: boolean;
  pointsEarned: number;
  xpEarned: number;
  combo: number;
  comboMultiplier: number;
  detailNote: string;
  lessonTitle: string;
  lessonBody: string;
  keyTakeaway: string;
  correctExplanation: string;
  commonMistakesExplanation: string;
  isLastStep: boolean;
}

export interface GameEngineSnapshot<TChallengeData = unknown, TDecision = unknown> {
  status: GameEngineStatus;
  missionId: string | null;
  difficulty: DifficultyId;
  scenarioIndex: number;
  totalScenarios: number;
  currentScenario: EngineScenario<TChallengeData, TDecision> | null;
  score: number;
  xpAccumulated: number;
  combo: number;
  comboMultiplier: number;
  maxCombo: number;
  mistakes: number;
  maxMistakes: number;
  mistakesRemaining: number;
  correctCount: number;
  timeLimit: number;
  timeRemaining: number;
  elapsedTimeSec: number;
  timed: boolean;
  feedback: PendingFeedbackState | null;
  outcomes: ScenarioOutcome[];
  result: Omit<MissionResult, 'isNewBest' | 'newlyUnlockedAchievements'> | null;
  lastError: string | null;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}
