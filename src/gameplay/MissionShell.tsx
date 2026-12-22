import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen } from 'lucide-react';
import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FeedbackBanner } from '../components/ui/FeedbackBanner';
import { HintToggle } from '../components/ui/HintToggle';
import { MissionBriefingCard } from '../components/ui/MissionBriefingCard';
import { ThreatAlertBanner } from '../components/ui/ThreatAlertBanner';
import { TopHudBar } from '../components/ui/TopHudBar';
import { MISSION_BRIEFINGS } from '../data/missionBriefings';
import { DIFFICULTIES, getMissionMeta } from '../data/missions';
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
  const { state, paused, settingsOpen, togglePause, completeMission } = useGame();
  const mission = getMissionMeta(missionId);
  const diff = DIFFICULTIES[state.settings.difficulty];

  const baseConfig = useMemo(() => getMissionConfig(missionId), [missionId]);
  const missionConfig = useMemo(
    () => getMissionConfigForDifficulty(baseConfig, state.settings.difficulty),
    [baseConfig, state.settings.difficulty],
  );
  const initOptions = useMemo(
    () => ({
      difficulty: state.settings.difficulty,
      maxMistakes: diff.lives,
      timeMultiplier: diff.timeMultiplier,
      scoreMultiplier: diff.scoreMultiplier,
      xpMultiplier: diff.xpMultiplier,
      isFirstCompletion: !state.missions[missionId].completed,
      timed: mission.timed,
    }),
    [diff.lives, diff.scoreMultiplier, diff.timeMultiplier, diff.xpMultiplier, mission.timed, missionId, state.missions, state.settings.difficulty],
  );

  const [shake, setShake] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const lowTimeAlertedRef = useRef<string | null>(null);
  const completedRef = useRef(false);
  const briefing = MISSION_BRIEFINGS[missionId];

  const handleTimeout = useCallback(() => {
    audio.playWrong();
    setShake(true);
    window.setTimeout(() => setShake(false), 380);
  }, []);

  const { snapshot, resolveDecision, advance } = useGameEngine({
    config: missionConfig,
    initOptions,
    paused: paused || !hasStarted,
    onTimeout: handleTimeout,
  });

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
    const { completed, result } = advance();
    if (completed && result) {
      completedRef.current = true;
      completeMission(result);
    }
  };

  const currentScenario = snapshot.currentScenario;

  const isLowTime =
    snapshot.timed && !snapshot.feedback && snapshot.timeRemaining > 0 && snapshot.timeRemaining <= 12;
  const isLastShield = !snapshot.feedback && snapshot.mistakesRemaining === 1 && snapshot.maxMistakes > 1;

  useEffect(() => {
    if (!currentScenario || !isLowTime) return;
    if (lowTimeAlertedRef.current !== currentScenario.id) {
      lowTimeAlertedRef.current = currentScenario.id;
      audio.playThreatAlert();
    }
  }, [currentScenario, isLowTime]);

  if (!currentScenario) return null;

  return (
    <div className="relative z-10 min-h-[100dvh] pb-12 safe-bottom">
      <TopHudBar
        missionLabel={`MISSION ${mission.number}`}
        missionTitle={mission.title}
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

      <main className={`mx-auto max-w-5xl px-4 pt-5 sm:px-6 ${shake ? 'animate-threat-shake' : ''}`}>
        {/* Pre-Mission Simple Explanation (timer stays paused until Start is clicked) */}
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
            />
          </div>
        ) : (
          <>
            {/* Scenario Title Ribbon */}
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="font-mono text-[10px] tracking-widest text-cyan-400 uppercase">
                  Round {snapshot.scenarioIndex + 1} of {snapshot.totalScenarios} • {briefing.conceptBadge}
                </div>
                <h1 className="font-display text-lg font-bold tracking-wide text-white sm:text-2xl">
                  {currentScenario.title}
                </h1>
                <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-300 sm:text-sm">
                  {currentScenario.shortStory}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    audio.playClick();
                    setShowGuide((g) => !g);
                  }}
                  aria-expanded={showGuide}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-cyan-500/40 bg-cyan-500/12 px-2.5 py-1.5 font-mono text-[10px] font-bold text-cyan-200 uppercase transition hover:border-cyan-400 hover:bg-cyan-500/20"
                >
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  {showGuide ? 'Hide Guide' : 'How to Play'}
                </button>
                <span className="font-mono rounded border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-[10px] font-bold text-amber-300">
                  +{currentScenario.xpReward} XP
                </span>
                <span className="font-mono rounded border border-slate-700 bg-slate-900/70 px-2.5 py-1 text-[10px] font-bold text-slate-300">
                  LVL {currentScenario.difficulty}/5
                </span>
              </div>
            </div>

            {/* Optional Re-openable Mission Guide */}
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
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Optional Contextual Hint Button (never interrupts gameplay) */}
            {state.settings.showHints && !snapshot.feedback && (
              <div className="mb-3">
                <HintToggle key={currentScenario.id} scenarioId={currentScenario.id} />
              </div>
            )}

            {/* Accessible Threat Alert Strip (icon + label + pattern, never color-only) */}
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
                    />
                  )}
                  {missionId === 'mission-2' && (
                    <PermissionsGame
                      scenario={currentScenario.challengeData as PermissionsScenario}
                      disabled={Boolean(snapshot.feedback)}
                      onResolve={handleResolve}
                    />
                  )}
                  {missionId === 'mission-3' && (
                    <DeepfakeGame
                      scenario={currentScenario.challengeData as DeepfakeScenario}
                      disabled={Boolean(snapshot.feedback)}
                      onResolve={handleResolve}
                    />
                  )}
                  {missionId === 'mission-4' && (
                    <VulnerableCodeGame
                      scenario={currentScenario.challengeData as VulnerableCodeScenario}
                      disabled={Boolean(snapshot.feedback)}
                      timeRemaining={snapshot.timed ? snapshot.timeRemaining : undefined}
                      timeLimit={snapshot.timed ? snapshot.timeLimit : undefined}
                      onResolve={handleResolve}
                    />
                  )}
                  {missionId === 'mission-5' && (
                    <PoisonedMemoryGame
                      scenario={currentScenario.challengeData as PoisonedMemoryScenario}
                      disabled={Boolean(snapshot.feedback)}
                      onResolve={handleResolve}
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
