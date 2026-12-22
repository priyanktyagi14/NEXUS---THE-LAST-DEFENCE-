import { AnimatePresence, motion } from 'framer-motion';
import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { InteractiveTutorialOverlay } from '../components/tutorial/InteractiveTutorialOverlay';
import { NemoGuidanceBar } from '../components/tutorial/NemoGuidanceBar';
import { ObjectiveChecklist } from '../components/tutorial/ObjectiveChecklist';
import { TutorialSpotlight } from '../components/tutorial/TutorialSpotlight';
import { FeedbackBanner } from '../components/ui/FeedbackBanner';
import { MissionBriefingCard } from '../components/ui/MissionBriefingCard';
import { ThreatAlertBanner } from '../components/ui/ThreatAlertBanner';
import { TopHudBar } from '../components/ui/TopHudBar';
import {
  buildObjectiveChecklist,
  getContextualGuidance,
  type GameplayProgress,
} from '../data/guidanceContent';
import { MISSION_BRIEFINGS } from '../data/missionBriefings';
import { DIFFICULTIES, getMissionMeta } from '../data/missions';
import { getScenarioHint } from '../data/scenarioHints';
import { getMissionConfig } from '../data/scenarioRegistry';
import { useGameEngine } from '../engine/useGameEngine';
import { useGame } from '../state/GameContext';
import { audio } from '../systems/audio';
import { getMissionConfigForDifficulty } from '../systems/difficulty';
import type {
  DeepfakeScenario,
  MissionId,
  PermissionsScenario,
  PoisonedMemoryScenario,
  PromptInjectionScenario,
  VulnerableCodeScenario,
} from '../types/game';

const DeepfakeGame = lazy(() =>
  import('./DeepfakeGame').then((m) => ({ default: m.DeepfakeGame })),
);
const PermissionsGame = lazy(() =>
  import('./PermissionsGame').then((m) => ({ default: m.PermissionsGame })),
);
const PoisonedMemoryGame = lazy(() =>
  import('./PoisonedMemoryGame').then((m) => ({ default: m.PoisonedMemoryGame })),
);
const PromptInjectionGame = lazy(() =>
  import('./PromptInjectionGame').then((m) => ({ default: m.PromptInjectionGame })),
);
const VulnerableCodeGame = lazy(() =>
  import('./VulnerableCodeGame').then((m) => ({ default: m.VulnerableCodeGame })),
);

const ScenarioLoadingFallback: React.FC = () => (
  <div className="glass-surface flex min-h-[260px] items-center justify-center rounded-lg border border-cyan-500/25 p-8">
    <div className="flex flex-col items-center gap-3 text-center">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-cyan-400/25 border-t-cyan-300" />
      <span className="font-mono text-xs tracking-widest text-cyan-200 uppercase">
        Loading defense module...
      </span>
    </div>
  </div>
);

interface MissionShellProps {
  missionId: MissionId;
}

export const MissionShell: React.FC<MissionShellProps> = ({ missionId }) => {
  const {
    state,
    paused,
    settingsOpen,
    tutorialActive,
    togglePause,
    completeMission,
    completeTutorial,
    skipTutorial,
    startTutorial,
    markMechanicGuideSeen,
  } = useGame();
  const mission = getMissionMeta(missionId);
  const diff = DIFFICULTIES[state.settings.difficulty];

  const isGuidedTutorialRun = tutorialActive && missionId === 'mission-1';

  const baseConfig = useMemo(() => getMissionConfig(missionId), [missionId]);
  const missionConfig = useMemo(() => {
    const adapted = getMissionConfigForDifficulty(baseConfig, state.settings.difficulty);
    if (!isGuidedTutorialRun) return adapted;
    // Guarantee m1-s1 comes first during the interactive tutorial even on HARD mode
    const sorted = [...adapted.scenarios].sort((a, b) => a.difficulty - b.difficulty);
    return {
      ...adapted,
      scenarios: sorted,
    };
  }, [baseConfig, isGuidedTutorialRun, state.settings.difficulty]);

  const initOptions = useMemo(
    () => ({
      difficulty: state.settings.difficulty,
      maxMistakes: diff.lives,
      timeMultiplier: diff.timeMultiplier,
      scoreMultiplier: diff.scoreMultiplier,
      xpMultiplier: diff.xpMultiplier,
      isFirstCompletion: !state.missions[missionId].completed,
      // Pause countdown during interactive tutorial so beginners never feel rushed
      timed: mission.timed && !isGuidedTutorialRun,
    }),
    [
      diff.lives,
      diff.scoreMultiplier,
      diff.timeMultiplier,
      diff.xpMultiplier,
      isGuidedTutorialRun,
      mission.timed,
      missionId,
      state.missions,
      state.settings.difficulty,
    ],
  );

  const [shake, setShake] = useState(false);
  // Jump straight into the interactive NEMO tutorial without stacking a dense briefing wall first
  const [hasStarted, setHasStarted] = useState(() => isGuidedTutorialRun);
  const [showGuide, setShowGuide] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);
  const [progress, setProgress] = useState<GameplayProgress>({});
  const [idleSeconds, setIdleSeconds] = useState(0);
  const lowTimeAlertedRef = useRef<string | null>(null);
  const completedRef = useRef(false);
  const briefing = MISSION_BRIEFINGS[missionId];

  const handleTimeout = useCallback(() => {
    audio.playWrong();
    setShake(true);
    window.setTimeout(() => setShake(false), 380);
  }, []);

  const { snapshot, resolveDecision, advance, setTimed } = useGameEngine({
    config: missionConfig,
    initOptions,
    paused: paused || !hasStarted,
    onTimeout: handleTimeout,
  });

  const currentScenario = snapshot.currentScenario;
  const isTutorialScenario =
    isGuidedTutorialRun && currentScenario?.id === 'm1-s1';

  // Turn timer back on automatically once the player moves past the tutorial scenario
  useEffect(() => {
    if (!mission.timed) return;
    if (isTutorialScenario) {
      setTimed(false);
    } else if (hasStarted) {
      setTimed(true);
    }
  }, [hasStarted, isTutorialScenario, mission.timed, setTimed]);

  // Track gentle idle timer so NEMO can nudge confused players after ~14 seconds
  useEffect(() => {
    if (!hasStarted || paused || Boolean(snapshot.feedback) || isTutorialScenario) return;
    const id = window.setInterval(() => {
      setIdleSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [hasStarted, isTutorialScenario, paused, snapshot.feedback]);

  const handleProgressChange = useCallback((next: GameplayProgress) => {
    setProgress(next);
    setIdleSeconds(0);
  }, []);

  const handleResolve = useCallback(
    (correct: boolean, detailNote: string, bonusPoints = 0) => {
      if (snapshot.feedback) return;
      if (correct) {
        audio.playCorrect();
      } else {
        audio.playWrong();
        setShake(true);
        window.setTimeout(() => setShake(false), 380);
      }
      resolveDecision({ correct, detailNote, bonusPoints });
    },
    [resolveDecision, snapshot.feedback],
  );

  const handleContinue = () => {
    if (completedRef.current) return;
    audio.playClick();
    if (isTutorialScenario) {
      completeTutorial();
    }
    setProgress({});
    setHintOpen(false);
    setIdleSeconds(0);
    const { completed, result } = advance();
    if (completed && result) {
      completedRef.current = true;
      completeMission(result);
    }
  };

  const isLowTime =
    snapshot.timed &&
    !snapshot.feedback &&
    snapshot.timeRemaining > 0 &&
    snapshot.timeRemaining <= 12;
  const isLastShield =
    !snapshot.feedback &&
    snapshot.mistakesRemaining === 1 &&
    snapshot.maxMistakes > 1;

  useEffect(() => {
    if (!currentScenario || !isLowTime) return;
    if (lowTimeAlertedRef.current !== currentScenario.id) {
      lowTimeAlertedRef.current = currentScenario.id;
      audio.playThreatAlert();
    }
  }, [currentScenario, isLowTime]);

  const checklistItems = useMemo(
    () =>
      buildObjectiveChecklist(
        mission.threatType,
        progress,
        Boolean(snapshot.feedback),
      ),
    [mission.threatType, progress, snapshot.feedback],
  );

  const guidance = useMemo(
    () =>
      getContextualGuidance({
        missionId,
        threatType: mission.threatType,
        scenarioDifficulty: currentScenario?.difficulty ?? 1,
        difficultyMode: state.settings.difficulty,
        progress,
        seenMechanicGuides: state.seenMechanicGuides,
        idleSeconds,
        submitted: Boolean(snapshot.feedback),
      }),
    [
      currentScenario?.difficulty,
      idleSeconds,
      mission.threatType,
      missionId,
      progress,
      snapshot.feedback,
      state.seenMechanicGuides,
      state.settings.difficulty,
    ],
  );

  // Mark one-time mechanic spotlights as seen after the player interacts past them
  useEffect(() => {
    if (!hasStarted || isTutorialScenario) return;
    if (mission.threatType === 'prompt-injection' && progress.xrayUsed) {
      markMechanicGuideSeen('prompt-xray');
    } else if (mission.threatType === 'excessive-permissions' && progress.permissionsChanged) {
      markMechanicGuideSeen('permissions-switches');
    } else if (mission.threatType === 'deepfake' && (progress.revealedCluesCount ?? 0) > 0) {
      markMechanicGuideSeen('deepfake-clues');
    } else if (mission.threatType === 'vulnerable-code' && progress.selectedLine !== null && progress.selectedLine !== undefined) {
      markMechanicGuideSeen('code-diff');
    } else if (mission.threatType === 'poisoned-memory' && (progress.memoryActionsUsed ?? 0) > 0) {
      markMechanicGuideSeen('memory-budget');
    }
  }, [
    hasStarted,
    isTutorialScenario,
    markMechanicGuideSeen,
    mission.threatType,
    progress.memoryActionsUsed,
    progress.permissionsChanged,
    progress.revealedCluesCount,
    progress.selectedLine,
    progress.xrayUsed,
  ]);

  if (!currentScenario) return null;

  const activeOneTimeSpotlight =
    !isTutorialScenario &&
    !snapshot.feedback &&
    hasStarted &&
    state.settings.showHints &&
    guidance.highlightSelector &&
    state.settings.difficulty !== 'zero-day'
      ? guidance.highlightSelector
      : undefined;

  return (
    <div className="relative z-10 min-h-[100dvh] pb-12 safe-bottom">
      <TopHudBar
        missionLabel={isTutorialScenario ? 'GUIDED TUTORIAL' : `MISSION ${mission.number}`}
        missionTitle={isTutorialScenario ? 'FIRST DEFENSE WITH NEMO' : mission.title}
        difficulty={snapshot.difficulty}
        stepIndex={snapshot.scenarioIndex}
        totalSteps={snapshot.totalScenarios}
        lives={snapshot.mistakesRemaining}
        maxLives={snapshot.maxMistakes}
        score={snapshot.score}
        combo={snapshot.combo}
        timeRemaining={snapshot.timed ? snapshot.timeRemaining : undefined}
        timeLimit={snapshot.timed ? snapshot.timeLimit : undefined}
        onPause={togglePause}
      />

      <main className={`mx-auto max-w-5xl px-4 pt-4 sm:px-6 ${shake ? 'animate-threat-shake' : ''}`}>
        {/* Pre-Mission 5-Point Briefing (skipped only during the interactive NEMO tutorial launch) */}
        {!hasStarted ? (
          <div className="py-2 sm:py-4">
            <MissionBriefingCard
              briefing={briefing}
              missionLabel={`MISSION ${mission.number}`}
              missionTitle={mission.title}
              mode="pre-mission"
              onStart={() => {
                audio.playClick();
                setHasStarted(true);
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
              onReplayTutorial={missionId === 'mission-1' ? startTutorial : undefined}
            />
          </div>
        ) : (
          <>
            {/* Focused Scenario Header (decluttered) */}
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="font-mono text-[10px] tracking-widest text-cyan-400 uppercase">
                  Round {snapshot.scenarioIndex + 1} of {snapshot.totalScenarios} •{' '}
                  {briefing.conceptBadge}
                </div>
                <h1 className="font-display text-lg font-bold tracking-wide text-white sm:text-xl">
                  {currentScenario.title}
                </h1>
              </div>
              <div className="flex shrink-0 items-center gap-2 font-mono text-[10px]">
                <span className="rounded border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 font-bold text-amber-300">
                  +{currentScenario.xpReward} XP
                </span>
                <span className="rounded border border-slate-700 bg-slate-900/70 px-2 py-0.5 font-bold text-slate-300">
                  LVL {currentScenario.difficulty}/5
                </span>
              </div>
            </div>

            {/* Interactive Step-by-Step NEMO Tutorial (Mission 1 Scenario 1) */}
            {isTutorialScenario ? (
              <InteractiveTutorialOverlay
                progress={progress}
                submitted={Boolean(snapshot.feedback)}
                lastCorrect={snapshot.feedback?.correct}
                onComplete={completeTutorial}
                onSkip={skipTutorial}
              />
            ) : (
              /* Regular Rounds: Single Compact Guidance Row + Objective Checklist */
              <div className="mb-3 grid gap-2.5 lg:grid-cols-12 lg:items-start">
                <div className="lg:col-span-8">
                  <NemoGuidanceBar
                    guidance={guidance}
                    hintText={getScenarioHint(currentScenario.id)}
                    hintOpen={hintOpen}
                    showHintsButton={state.settings.showHints && !snapshot.feedback}
                    onToggleHint={() => setHintOpen((o) => !o)}
                    onToggleHelp={() => setShowGuide((g) => !g)}
                    helpOpen={showGuide}
                  />
                </div>
                <div className="lg:col-span-4">
                  <ObjectiveChecklist items={checklistItems} />
                </div>
              </div>
            )}

            {/* One-time gentle highlight on newly introduced mechanics */}
            {activeOneTimeSpotlight && (
              <TutorialSpotlight
                selector={activeOneTimeSpotlight}
                label={guidance.actionHint}
                accent={guidance.tone ?? 'cyan'}
                autoScroll={false}
              />
            )}

            {/* Re-openable 5-Point Help Guide */}
            <AnimatePresence initial={false}>
              {showGuide && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                >
                  <MissionBriefingCard
                    briefing={briefing}
                    missionLabel={`MISSION ${mission.number}`}
                    missionTitle={mission.title}
                    mode="in-mission"
                    onClose={() => setShowGuide(false)}
                    onReplayTutorial={startTutorial}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Accessible Threat Alert Strip */}
            <ThreatAlertBanner
              visible={isLowTime || isLastShield}
              severity={isLastShield ? 'critical' : 'warning'}
              label={isLastShield ? 'LAST SHIELD REMAINING' : 'TIME RUNNING LOW'}
              message={
                isLastShield
                  ? 'You have one shield left — double-check your choice before submitting.'
                  : 'Submit your answer before the round timer runs out.'
              }
              detail={
                isLowTime
                  ? `${Math.max(0, Math.ceil(snapshot.timeRemaining))}s LEFT`
                  : `${snapshot.mistakesRemaining}/${snapshot.maxMistakes} SHIELD`
              }
            />

            {/* Dynamic Threat Arena */}
            <AnimatePresence mode="wait">
              <motion.div
                key={currentScenario.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.22 }}
              >
                <Suspense fallback={<ScenarioLoadingFallback />}>
                  {missionId === 'mission-1' && (
                    <PromptInjectionGame
                      scenario={currentScenario.challengeData as PromptInjectionScenario}
                      disabled={Boolean(snapshot.feedback)}
                      onResolve={handleResolve}
                      onProgressChange={handleProgressChange}
                    />
                  )}
                  {missionId === 'mission-2' && (
                    <PermissionsGame
                      scenario={currentScenario.challengeData as PermissionsScenario}
                      disabled={Boolean(snapshot.feedback)}
                      onResolve={handleResolve}
                      onProgressChange={handleProgressChange}
                    />
                  )}
                  {missionId === 'mission-3' && (
                    <DeepfakeGame
                      scenario={currentScenario.challengeData as DeepfakeScenario}
                      disabled={Boolean(snapshot.feedback)}
                      onResolve={handleResolve}
                      onProgressChange={handleProgressChange}
                    />
                  )}
                  {missionId === 'mission-4' && (
                    <VulnerableCodeGame
                      scenario={currentScenario.challengeData as VulnerableCodeScenario}
                      disabled={Boolean(snapshot.feedback)}
                      timeRemaining={snapshot.timed ? snapshot.timeRemaining : undefined}
                      timeLimit={snapshot.timed ? snapshot.timeLimit : undefined}
                      onResolve={handleResolve}
                      onProgressChange={handleProgressChange}
                    />
                  )}
                  {missionId === 'mission-5' && (
                    <PoisonedMemoryGame
                      scenario={currentScenario.challengeData as PoisonedMemoryScenario}
                      disabled={Boolean(snapshot.feedback)}
                      onResolve={handleResolve}
                      onProgressChange={handleProgressChange}
                    />
                  )}
                </Suspense>
              </motion.div>
            </AnimatePresence>

            {/* Educational Debrief Banner */}
            {snapshot.feedback && (
              <FeedbackBanner
                correct={snapshot.feedback.correct}
                pointsEarned={snapshot.feedback.pointsEarned}
                combo={snapshot.feedback.combo}
                comboMultiplier={snapshot.feedback.comboMultiplier}
                lessonTitle={snapshot.feedback.lessonTitle}
                lessonBody={snapshot.feedback.lessonBody}
                keyTakeaway={snapshot.feedback.keyTakeaway}
                detailNote={snapshot.feedback.detailNote}
                isLastStep={snapshot.feedback.isLastStep}
                keyboardDisabled={paused || settingsOpen}
                onContinue={handleContinue}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
};
