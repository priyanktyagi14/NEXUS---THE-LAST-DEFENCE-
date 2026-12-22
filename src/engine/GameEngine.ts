import { DIFFICULTIES } from '../data/missions.ts';
import {
  calculateScenarioScore,
  calculateStars,
  getComboMultiplier,
} from '../systems/scoring.ts';
import type {
  DecisionEvaluation,
  EngineInitOptions,
  EngineScenario,
  GameEngineSnapshot,
  GameEngineStatus,
  MissionConfig,
  PendingFeedbackState,
} from '../types/engine.ts';
import type { DifficultyId, MissionId, MissionResult, ScenarioOutcome } from '../types/game.ts';
import { validateMissionConfig } from './validator.ts';

type Listener<TChallengeData, TDecision> = (
  snapshot: GameEngineSnapshot<TChallengeData, TDecision>,
) => void;

function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((val, idx) => deepEqual(val, b[idx]));
  }
  if (typeof a === 'object' && typeof b === 'object') {
    const aKeys = Object.keys(a as Record<string, unknown>);
    const bKeys = Object.keys(b as Record<string, unknown>);
    if (aKeys.length !== bKeys.length) return false;
    return aKeys.every((key) =>
      deepEqual(
        (a as Record<string, unknown>)[key],
        (b as Record<string, unknown>)[key],
      ),
    );
  }
  return false;
}

/**
 * Reusable, framework-agnostic Core Gameplay Engine.
 * Supports:
 * 1. Mission initialization & validation
 * 2. Scenario loading
 * 3. Player decision submission & evaluation
 * 4. Correct / incorrect answer handling
 * 5. Score calculation
 * 6. XP rewards (scenario-level + completion/difficulty/accuracy/combo bonuses)
 * 7. Combo multipliers
 * 8. Mistake limits
 * 9. Timers (countdown, pause/resume, active elapsed time, timeout handling)
 * 10. Mission completion
 * 11. Results generation & replay functionality
 */
export class GameEngine<TChallengeData = unknown, TDecision = unknown> {
  private config: MissionConfig<TChallengeData, TDecision> | null = null;
  private initOptions: Required<EngineInitOptions> = {
    difficulty: 'sentinel',
    maxMistakes: DIFFICULTIES.sentinel.lives,
    timeMultiplier: DIFFICULTIES.sentinel.timeMultiplier,
    scoreMultiplier: DIFFICULTIES.sentinel.scoreMultiplier,
    xpMultiplier: DIFFICULTIES.sentinel.xpMultiplier,
    isFirstCompletion: true,
    timed: true,
  };

  private status: GameEngineStatus = 'idle';
  private scenarioIndex = 0;
  private score = 0;
  private xpAccumulated = 0;
  private combo = 0;
  private maxCombo = 0;
  private mistakes = 0;
  private correctCount = 0;
  private timeLimit = 60;
  private timeRemaining = 60;
  private scenarioElapsedSec = 0;
  private elapsedTimeSec = 0;
  private feedback: PendingFeedbackState | null = null;
  private outcomes: ScenarioOutcome[] = [];
  private result: Omit<MissionResult, 'isNewBest' | 'newlyUnlockedAchievements'> | null = null;
  private lastError: string | null = null;
  private previousStatusBeforePause: GameEngineStatus = 'playing';

  private intervalId: ReturnType<typeof setInterval> | null = null;
  private listeners = new Set<Listener<TChallengeData, TDecision>>();
  private timeoutListeners = new Set<() => void>();

  // ------------------------------------------------------------
  // 1. MISSION INITIALIZATION
  // ------------------------------------------------------------
  public initialize(
    config: MissionConfig<TChallengeData, TDecision>,
    options: EngineInitOptions = {},
  ): GameEngineSnapshot<TChallengeData, TDecision> {
    const validation = validateMissionConfig(config);
    if (!validation.valid) {
      const msg = `Invalid mission config: ${validation.errors.join(' | ')}`;
      this.lastError = msg;
      throw new Error(msg);
    }

    const difficulty: DifficultyId = options.difficulty ?? 'sentinel';
    const diffCfg = DIFFICULTIES[difficulty];

    this.config = config;
    this.initOptions = {
      difficulty,
      maxMistakes: options.maxMistakes ?? diffCfg.lives,
      timeMultiplier: options.timeMultiplier ?? diffCfg.timeMultiplier,
      scoreMultiplier: options.scoreMultiplier ?? diffCfg.scoreMultiplier,
      xpMultiplier: options.xpMultiplier ?? diffCfg.xpMultiplier,
      isFirstCompletion: options.isFirstCompletion ?? true,
      timed: options.timed ?? true,
    };

    this.resetRunState();
    this.emit();
    return this.getSnapshot();
  }

  private resetRunState(): void {
    this.stopTimer();
    this.status = this.config ? 'playing' : 'idle';
    this.previousStatusBeforePause = 'playing';
    this.scenarioIndex = 0;
    this.score = 0;
    this.xpAccumulated = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.mistakes = 0;
    this.correctCount = 0;
    this.elapsedTimeSec = 0;
    this.scenarioElapsedSec = 0;
    this.feedback = null;
    this.outcomes = [];
    this.result = null;
    this.lastError = null;
    this.applyScenarioTimer(0);
  }

  // ------------------------------------------------------------
  // 2. SCENARIO LOADING
  // ------------------------------------------------------------
  public getCurrentScenario(): EngineScenario<TChallengeData, TDecision> | null {
    if (!this.config) return null;
    return this.config.scenarios[this.scenarioIndex] ?? null;
  }

  public loadScenario(index: number): EngineScenario<TChallengeData, TDecision> {
    if (!this.config) {
      throw new Error('GameEngine must be initialized before loading scenarios.');
    }
    if (index < 0 || index >= this.config.scenarios.length) {
      throw new RangeError(`Scenario index ${index} out of bounds (0..${this.config.scenarios.length - 1}).`);
    }
    this.scenarioIndex = index;
    this.feedback = null;
    this.scenarioElapsedSec = 0;
    this.status = 'playing';
    this.applyScenarioTimer(index);
    this.emit();
    return this.config.scenarios[index];
  }

  private applyScenarioTimer(index: number): void {
    if (!this.config) {
      this.timeLimit = 60;
      this.timeRemaining = 60;
      return;
    }
    const scenario = this.config.scenarios[index];
    const baseLimit = scenario?.timeLimit ?? this.config.defaultTimeLimitSec ?? 60;
    const effective = Math.max(5, Math.round(baseLimit * this.initOptions.timeMultiplier));
    this.timeLimit = effective;
    this.timeRemaining = effective;
  }

  // ------------------------------------------------------------
  // 3. PLAYER DECISIONS & 4. ANSWER HANDLING
  // ------------------------------------------------------------
  public submitDecision(decision: TDecision): DecisionEvaluation {
    if (!this.config || this.status !== 'playing') {
      throw new Error(`Cannot submit decision while engine status is "${this.status}".`);
    }
    const scenario = this.getCurrentScenario();
    if (!scenario) {
      throw new Error('No active scenario loaded.');
    }

    const evaluation = this.config.evaluator
      ? this.config.evaluator(scenario, decision)
      : this.defaultEvaluate(scenario, decision);

    this.resolveDecision(evaluation);
    return evaluation;
  }

  private defaultEvaluate(
    scenario: EngineScenario<TChallengeData, TDecision>,
    decision: TDecision,
  ): DecisionEvaluation {
    const correct = deepEqual(decision, scenario.correctDecision);
    return {
      correct,
      detailNote: correct
        ? scenario.correctExplanation
        : scenario.commonMistakesExplanation,
    };
  }

  /**
   * Resolves the current scenario using a pre-evaluated outcome.
   * Useful for rich interactive mini-games that compute detailed diagnostic notes
   * and bonus points directly from UI interactions.
   */
  public resolveDecision(evaluation: DecisionEvaluation): PendingFeedbackState | null {
    if (!this.config || this.status !== 'playing') return null;
    const scenario = this.getCurrentScenario();
    if (!scenario) return null;

    const { correct, detailNote, bonusPoints = 0, xpOverride } = evaluation;

    // 7. Combo multipliers
    const nextCombo = correct ? this.combo + 1 : 0;
    const nextMaxCombo = Math.max(this.maxCombo, nextCombo);

    // 5. Score calculation
    const pointsEarned = calculateScenarioScore({
      correct,
      combo: nextCombo,
      timeRemaining: this.timeRemaining,
      timeLimit: this.timeLimit,
      difficulty: this.initOptions.difficulty,
      bonusPoints,
    });

    // 6. Scenario XP reward
    const scenarioXp = correct
      ? Math.max(0, Math.round((xpOverride ?? scenario.xpReward) * this.initOptions.xpMultiplier))
      : 0;

    // 8. Mistake tracking
    const nextMistakes = correct ? this.mistakes : this.mistakes + 1;
    const nextCorrectCount = correct ? this.correctCount + 1 : this.correctCount;

    this.combo = nextCombo;
    this.maxCombo = nextMaxCombo;
    this.score += pointsEarned;
    this.xpAccumulated += scenarioXp;
    this.mistakes = nextMistakes;
    this.correctCount = nextCorrectCount;

    const outcome: ScenarioOutcome = {
      scenarioId: scenario.id,
      title: scenario.title,
      correct,
      pointsEarned,
      xpReward: scenarioXp,
      lessonTitle: scenario.lessonTitle ?? scenario.title,
      keyTakeaway: scenario.keyTakeaway ?? scenario.correctExplanation,
      correctExplanation: scenario.correctExplanation,
      commonMistakesExplanation: scenario.commonMistakesExplanation,
      detailNote,
      timeRemaining: Math.round(this.timeRemaining),
      timeSpentSec: Math.round(this.scenarioElapsedSec),
    };
    this.outcomes = [...this.outcomes, outcome];

    const earlyEnd = this.config.shouldEndEarly?.({
      scenarioIndex: this.scenarioIndex,
      totalScenarios: this.config.scenarios.length,
      mistakes: this.mistakes,
      maxMistakes: this.initOptions.maxMistakes,
      correctCount: this.correctCount,
      lastCorrect: correct,
    });

    const isLastStep =
      this.scenarioIndex >= this.config.scenarios.length - 1 ||
      this.mistakes >= this.initOptions.maxMistakes ||
      Boolean(earlyEnd);

    this.feedback = {
      scenarioId: scenario.id,
      correct,
      pointsEarned,
      xpEarned: scenarioXp,
      combo: this.combo,
      comboMultiplier: getComboMultiplier(this.combo),
      detailNote,
      lessonTitle: scenario.lessonTitle ?? scenario.title,
      lessonBody: scenario.lessonBody ?? (correct ? scenario.correctExplanation : scenario.commonMistakesExplanation),
      keyTakeaway: scenario.keyTakeaway ?? scenario.correctExplanation,
      correctExplanation: scenario.correctExplanation,
      commonMistakesExplanation: scenario.commonMistakesExplanation,
      isLastStep,
    };

    this.status = 'feedback';
    this.emit();
    return this.feedback;
  }

  // ------------------------------------------------------------
  // 9. TIMERS & PAUSE / RESUME
  // ------------------------------------------------------------
  public tick(deltaSec = 1): void {
    if (!this.config || this.status !== 'playing') return;
    if (deltaSec <= 0) return;

    this.elapsedTimeSec += deltaSec;
    this.scenarioElapsedSec += deltaSec;

    if (!this.initOptions.timed) {
      this.emit();
      return;
    }

    this.timeRemaining = Math.max(0, this.timeRemaining - deltaSec);
    if (this.timeRemaining <= 0) {
      this.resolveDecision({
        correct: false,
        detailNote:
          'Time expired before a defense decision was submitted. Stay calm and scan key indicators first.',
      });
      this.timeoutListeners.forEach((cb) => cb());
      return;
    }
    this.emit();
  }

  public startTimer(intervalMs = 1000): void {
    this.stopTimer();
    this.intervalId = setInterval(() => {
      this.tick(intervalMs / 1000);
    }, intervalMs);
  }

  public stopTimer(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  public pause(): void {
    if (this.status === 'paused' || this.status === 'completed' || this.status === 'idle') return;
    this.previousStatusBeforePause = this.status;
    this.status = 'paused';
    this.emit();
  }

  public resume(): void {
    if (this.status !== 'paused') return;
    this.status = this.previousStatusBeforePause;
    this.emit();
  }

  public togglePause(): void {
    if (this.status === 'paused') {
      this.resume();
    } else {
      this.pause();
    }
  }

  /**
   * Adjusts active countdown state per stage (e.g. Boss tactical vs. surge waves).
   */
  public setTimed(timed: boolean): void {
    this.initOptions.timed = timed;
    this.emit();
  }

  /**
   * Adds or overrides remaining seconds on the active scenario timer (e.g. Boss Time-Lock recovery).
   */
  public addTime(seconds: number): void {
    if (!this.config || this.status === 'completed' || this.status === 'idle') return;
    if (seconds <= 0) return;
    this.timeRemaining = this.timeRemaining + seconds;
    if (this.timeRemaining > this.timeLimit) {
      this.timeLimit = Math.round(this.timeRemaining);
    }
    this.emit();
  }

  // ------------------------------------------------------------
  // 10. MISSION COMPLETION & 11. RESULTS / REPLAY
  // ------------------------------------------------------------
  public advance(): { completed: boolean; result: Omit<MissionResult, 'isNewBest' | 'newlyUnlockedAchievements'> | null } {
    if (!this.config) {
      return { completed: false, result: null };
    }
    if (this.status === 'completed') {
      return { completed: true, result: this.result };
    }
    if (this.status !== 'feedback' || !this.feedback) {
      return { completed: false, result: null };
    }

    if (this.feedback.isLastStep) {
      const result = this.finalizeMission();
      return { completed: true, result };
    }

    this.loadScenario(this.scenarioIndex + 1);
    return { completed: false, result: null };
  }

  private finalizeMission(extra?: {
    bossIntegrityRemaining?: number;
    ghostProgressRemaining?: number;
    passedOverride?: boolean;
  }): Omit<MissionResult, 'isNewBest' | 'newlyUnlockedAchievements'> {
    if (!this.config) {
      throw new Error('Cannot finalize an uninitialized mission.');
    }
    this.stopTimer();

    const totalCount = this.config.scenarios.length;
    const correctCount = this.correctCount;
    const mistakes = this.mistakes;
    const accuracy = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
    const livesRemaining = Math.max(0, this.initOptions.maxMistakes - mistakes);
    const passThreshold = this.config.passAccuracyThreshold ?? 0.6;

    const passed =
      typeof extra?.passedOverride === 'boolean'
        ? extra.passedOverride
        : this.config.evaluatePassed
          ? this.config.evaluatePassed({
              correctCount,
              totalCount,
              mistakes,
              maxMistakes: this.initOptions.maxMistakes,
              accuracy,
            })
          : livesRemaining > 0 && correctCount >= Math.ceil(totalCount * passThreshold);

    const stars = calculateStars(accuracy, passed);
    const xpEarned = this.calculateFinalXp({ passed, accuracy });
    const timeTakenSec = Math.max(1, Math.round(this.elapsedTimeSec));

    this.result = {
      missionId: this.config.missionId as MissionId,
      difficulty: this.initOptions.difficulty,
      passed,
      score: this.score,
      xpEarned,
      accuracy,
      correctCount,
      mistakes,
      totalCount,
      maxCombo: this.maxCombo,
      timeTakenSec,
      livesRemaining,
      maxMistakes: this.initOptions.maxMistakes,
      stars,
      outcomes: [...this.outcomes],
      ...(extra?.bossIntegrityRemaining !== undefined
        ? { bossIntegrityRemaining: extra.bossIntegrityRemaining }
        : {}),
      ...(extra?.ghostProgressRemaining !== undefined
        ? { ghostProgressRemaining: extra.ghostProgressRemaining }
        : {}),
    };

    this.status = 'completed';
    this.emit();
    return this.result;
  }

  public finalizeWithExtras(extra: {
    bossIntegrityRemaining?: number;
    ghostProgressRemaining?: number;
    passedOverride?: boolean;
  }): Omit<MissionResult, 'isNewBest' | 'newlyUnlockedAchievements'> {
    return this.finalizeMission(extra);
  }

  private calculateFinalXp(params: { passed: boolean; accuracy: number }): number {
    const scenarioXpTotal = this.xpAccumulated;
    const baseMissionXp = this.config?.baseXp ?? 0;

    if (!params.passed) {
      // Consolation learning XP: keep earned scenario XP + small effort buffer
      return Math.max(
        15,
        Math.round(scenarioXpTotal * 0.6 + baseMissionXp * 0.1 * (params.accuracy / 100) + 15),
      );
    }

    const completionMult = this.initOptions.isFirstCompletion ? 1.0 : 0.55;
    const accuracyBonus = params.accuracy >= 100 ? 0.35 : params.accuracy >= 80 ? 0.15 : 0;
    const comboBonus = Math.min(0.25, this.maxCombo * 0.04);

    // Combine earned scenario XP rewards with completion/accuracy/combo bonus scaled by difficulty
    const bonusMultiplier = completionMult + accuracyBonus + comboBonus;
    const fromScenarios = scenarioXpTotal * (0.65 + (params.accuracy >= 100 ? 0.35 : params.accuracy >= 80 ? 0.15 : 0) + comboBonus);
    const fromMissionBase = baseMissionXp > 0 ? baseMissionXp * 0.35 * bonusMultiplier * this.initOptions.xpMultiplier : 0;
    const replayScale = this.initOptions.isFirstCompletion ? 1.0 : 0.65;

    return Math.max(1, Math.round((fromScenarios + fromMissionBase) * replayScale));
  }

  public replay(): GameEngineSnapshot<TChallengeData, TDecision> {
    if (!this.config) {
      throw new Error('Cannot replay before initializing a mission.');
    }
    this.resetRunState();
    this.emit();
    return this.getSnapshot();
  }

  public getResult(): Omit<MissionResult, 'isNewBest' | 'newlyUnlockedAchievements'> | null {
    return this.result;
  }

  public getSnapshot(): GameEngineSnapshot<TChallengeData, TDecision> {
    const currentScenario = this.getCurrentScenario();
    const mistakesRemaining = Math.max(0, this.initOptions.maxMistakes - this.mistakes);
    return {
      status: this.status,
      missionId: this.config?.missionId ?? null,
      difficulty: this.initOptions.difficulty,
      scenarioIndex: this.scenarioIndex,
      totalScenarios: this.config?.scenarios.length ?? 0,
      currentScenario,
      score: this.score,
      xpAccumulated: this.xpAccumulated,
      combo: this.combo,
      comboMultiplier: getComboMultiplier(this.combo),
      maxCombo: this.maxCombo,
      mistakes: this.mistakes,
      maxMistakes: this.initOptions.maxMistakes,
      mistakesRemaining,
      correctCount: this.correctCount,
      timeLimit: this.timeLimit,
      timeRemaining: this.timeRemaining,
      elapsedTimeSec: Math.round(this.elapsedTimeSec),
      timed: this.initOptions.timed,
      feedback: this.feedback,
      outcomes: [...this.outcomes],
      result: this.result,
      lastError: this.lastError,
    };
  }

  public subscribe(listener: Listener<TChallengeData, TDecision>): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public onTimeout(listener: () => void): () => void {
    this.timeoutListeners.add(listener);
    return () => {
      this.timeoutListeners.delete(listener);
    };
  }

  private emit(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((listener) => listener(snap));
  }

  public destroy(): void {
    this.stopTimer();
    this.listeners.clear();
    this.timeoutListeners.clear();
  }
}
