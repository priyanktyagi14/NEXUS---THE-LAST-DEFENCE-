import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Home, Lock, Play, ShieldAlert } from 'lucide-react';
import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BossCommandHud,
  type CombatCallout,
  type StageOutcomeStatus,
} from '../components/boss/BossCommandHud';
import { BossDefeatScreen } from '../components/boss/BossDefeatScreen';
import { BossStageIntro } from '../components/boss/BossStageIntro';
import { BossStageTransition } from '../components/boss/BossStageTransition';
import { BossVictorySequence } from '../components/boss/BossVictorySequence';
import { CyberButton } from '../components/ui/CyberButton';
import { FeedbackBanner } from '../components/ui/FeedbackBanner';
import { GlassPanel } from '../components/ui/GlassPanel';
import { HintToggle } from '../components/ui/HintToggle';
import { MissionBriefingCard } from '../components/ui/MissionBriefingCard';
import { NexusCore, type NexusCoreMode } from '../components/ui/NexusCore';
import { ThreatAlertBanner } from '../components/ui/ThreatAlertBanner';
import { TopHudBar } from '../components/ui/TopHudBar';
import { BOSS_STAGE_META, BOSS_WAVES } from '../data/bossScenarios';
import { MISSION_BRIEFINGS } from '../data/missionBriefings';
import { DIFFICULTIES, MAIN_MISSION_IDS, getMissionMeta } from '../data/missions';
import { getMissionConfig } from '../data/scenarioRegistry';
import { useGameEngine } from '../engine/useGameEngine';
import { useGame } from '../state/GameContext';
import { audio } from '../systems/audio';
import { getRankInfo } from '../systems/scoring';
import type { BossWave, MissionResult } from '../types/game';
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

const BossModuleFallback: React.FC = () => (
  <div className="glass-surface flex min-h-[260px] items-center justify-center rounded-lg border border-rose-500/35 p-8">
    <div className="flex flex-col items-center gap-3 text-center">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-rose-400/25 border-t-rose-300" />
      <span className="font-mono text-xs tracking-widest text-rose-200 uppercase">
        Synchronizing attack wave...
      </span>
    </div>
  </div>
);

type BossPhase = 'intro' | 'transition' | 'battle' | 'victory' | 'defeat';

const DAMAGE_BY_DIFFICULTY = {
  cadet: 22,
  sentinel: 28,
  'zero-day': 35,
} as const;

export const BossBattleScreen: React.FC = () => {
  const {
    state,
    paused,
    settingsOpen,
    togglePause,
    completeMission,
    restartActiveMission,
    startMission,
    navigate,
    canPlayMission,
  } = useGame();

  const bossUnlocked = canPlayMission('boss');
  const diff = DIFFICULTIES[state.settings.difficulty];
  const rank = getRankInfo(state.xp);

  // Progression-linked module mastery (from Missions 1-5)
  const masteredFlags = useMemo(
    () =>
      BOSS_STAGE_META.map(
        (stage) => (state.missions[stage.linkedMissionId]?.bestStars ?? 0) >= 3,
      ),
    [state.missions],
  );
  const masteredCount = useMemo(
    () => masteredFlags.filter(Boolean).length,
    [masteredFlags],
  );

  // Progression-driven limited recovery charges
  const maxRepairCharges = useMemo(() => {
    if (state.settings.difficulty === 'cadet') return 2;
    if (state.settings.difficulty === 'zero-day') return masteredCount >= 4 ? 2 : 1;
    return masteredCount >= 2 || rank.level >= 4 ? 2 : 1;
  }, [masteredCount, rank.level, state.settings.difficulty]);

  const initialTimeLocks = useMemo(() => (rank.level >= 5 ? 2 : 1), [rank.level]);

  const damagePerMistake = DAMAGE_BY_DIFFICULTY[state.settings.difficulty];

  const bossConfig = useMemo(() => getMissionConfig('boss'), []);
  const initOptions = useMemo(
    () => ({
      difficulty: state.settings.difficulty,
      // Let Boss Integrity / Ghost Threat meters govern defeat instead of rigid default lives
      maxMistakes: 5,
      timeMultiplier: diff.timeMultiplier,
      scoreMultiplier: diff.scoreMultiplier,
      xpMultiplier: diff.xpMultiplier,
      isFirstCompletion: !state.missions.boss.completed,
      timed: false, // Controlled per-stage (tactical vs timed surge)
    }),
    [diff.scoreMultiplier, diff.timeMultiplier, diff.xpMultiplier, state.missions.boss.completed, state.settings.difficulty],
  );

  const [phase, setPhase] = useState<BossPhase>('intro');
  const [integrity, setIntegrity] = useState(100);
  const [ghostProgress, setGhostProgress] = useState(70);
  const [repairCharges, setRepairCharges] = useState(maxRepairCharges);
  const [timeLockCharges, setTimeLockCharges] = useState(initialTimeLocks);
  const [timeFrozenSec, setTimeFrozenSec] = useState(0);
  const [shake, setShake] = useState(false);
  const [flash, setFlash] = useState<'none' | 'hit' | 'purge' | 'repair'>('none');
  const [callout, setCallout] = useState<CombatCallout | null>(null);
  const [finalResult, setFinalResult] = useState<MissionResult | null>(null);
  const [showHelp, setShowHelp] = useState(false);

  const integrityRef = useRef(100);
  const ghostRef = useRef(70);
  const calloutSeq = useRef(0);
  const bufferedStagesRef = useRef<Set<number>>(new Set());
  const completedRef = useRef(false);

  const showCallout = useCallback((label: string, tone: CombatCallout['tone']) => {
    calloutSeq.current += 1;
    const id = calloutSeq.current;
    setCallout({ id, label, tone });
    window.setTimeout(() => {
      setCallout((prev) => (prev?.id === id ? null : prev));
    }, 2000);
  }, []);

  const triggerFlash = useCallback((kind: 'hit' | 'purge' | 'repair') => {
    setFlash(kind);
    window.setTimeout(() => setFlash('none'), 360);
  }, []);

  const applyHitEffects = useCallback(() => {
    const nextIntegrity = Math.max(0, integrityRef.current - damagePerMistake);
    const nextGhost = Math.min(100, ghostRef.current + 16);
    integrityRef.current = nextIntegrity;
    ghostRef.current = nextGhost;
    setIntegrity(nextIntegrity);
    setGhostProgress(nextGhost);
    setShake(true);
    triggerFlash('hit');
    showCallout(`BREACH HIT -${damagePerMistake}% • +16% THREAT`, 'rose');
    audio.playBossHit();
    if (nextIntegrity <= 35 && nextIntegrity > 0) {
      window.setTimeout(() => audio.playCriticalAlarm(), 220);
    }
    window.setTimeout(() => setShake(false), 420);
    return { nextIntegrity, nextGhost };
  }, [damagePerMistake, showCallout, triggerFlash]);

  const handleTimeout = useCallback(() => {
    applyHitEffects();
  }, [applyHitEffects]);

  // Freeze engine timer outside active battle or while Time Lock is engaged
  const enginePaused = paused || phase !== 'battle' || timeFrozenSec > 0;

  const { snapshot, resolveDecision, advance, finalizeWithExtras, setTimed, addTime } =
    useGameEngine({
      config: bossConfig,
      initOptions,
      paused: enginePaused,
      onTimeout: handleTimeout,
    });

  const activeStageIndex = snapshot.scenarioIndex;
  const activeStageMeta = BOSS_STAGE_META[activeStageIndex] ?? BOSS_STAGE_META[0];
  const activeModuleMastered = masteredFlags[activeStageIndex] ?? false;

  // Keep per-stage timed vs tactical flag synchronized
  useEffect(() => {
    if (!bossUnlocked) return;
    setTimed(activeStageMeta.timedSurge);
  }, [activeStageMeta.timedSurge, bossUnlocked, setTimed]);

  // Countdown active Time Lock freeze duration
  useEffect(() => {
    if (timeFrozenSec <= 0 || paused || phase !== 'battle') return;
    const id = window.setInterval(() => {
      setTimeFrozenSec((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [paused, phase, timeFrozenSec]);

  // Derive 5-stage pipeline statuses cleanly from engine outcomes
  const stageStatuses = useMemo<StageOutcomeStatus[]>(() => {
    return BOSS_STAGE_META.map((_, idx) => {
      const outcome = snapshot.outcomes[idx];
      if (outcome) return outcome.correct ? 'neutralized' : 'breached';
      if (idx === activeStageIndex && (phase === 'battle' || phase === 'transition')) {
        return 'active';
      }
      return 'pending';
    });
  }, [activeStageIndex, phase, snapshot.outcomes]);

  // Dramatic breach audio on opening Boss screen
  useEffect(() => {
    if (bossUnlocked) {
      audio.playBossAlert();
    }
  }, [bossUnlocked]);

  const handleStartBattle = useCallback(() => {
    audio.playStageTransition();
    setPhase('transition');
  }, []);

  const handleEnterStage = useCallback(() => {
    audio.playClick();
    setTimeFrozenSec(0);
    setPhase('battle');
    // Mastered module bonus: +6s surge buffer once per timed surge stage
    if (
      activeStageMeta.timedSurge &&
      activeModuleMastered &&
      !bufferedStagesRef.current.has(activeStageIndex)
    ) {
      bufferedStagesRef.current.add(activeStageIndex);
      addTime(6);
      showCallout(`${activeStageMeta.moduleName} +6s BUFFER`, 'amber');
    }
  }, [activeModuleMastered, activeStageIndex, activeStageMeta, addTime, showCallout]);

  const handleRepair = useCallback(() => {
    if (
      repairCharges <= 0 ||
      integrityRef.current <= 0 ||
      integrityRef.current >= 100 ||
      ghostRef.current >= 100 ||
      phase !== 'battle'
    ) {
      return;
    }
    audio.playRepair();
    const nextIntegrity = Math.min(100, integrityRef.current + 22);
    const nextGhost = Math.max(0, ghostRef.current - 6);
    integrityRef.current = nextIntegrity;
    ghostRef.current = nextGhost;
    setIntegrity(nextIntegrity);
    setGhostProgress(nextGhost);
    setRepairCharges((c) => c - 1);
    triggerFlash('repair');
    showCallout('CORE REPAIRED +22% • -6% THREAT', 'emerald');
  }, [phase, repairCharges, showCallout, triggerFlash]);

  const handleTimeLock = useCallback(() => {
    if (
      timeLockCharges <= 0 ||
      !activeStageMeta.timedSurge ||
      timeFrozenSec > 0 ||
      phase !== 'battle' ||
      Boolean(snapshot.feedback)
    ) {
      return;
    }
    audio.playTimeFreeze();
    setTimeLockCharges((c) => c - 1);
    setTimeFrozenSec(12);
    addTime(4);
    triggerFlash('purge');
    showCallout('SURGE TIMER LOCKED (12s)', 'cyan');
  }, [activeStageMeta.timedSurge, addTime, phase, showCallout, snapshot.feedback, timeFrozenSec, timeLockCharges, triggerFlash]);

  const handleResolve = useCallback(
    (correct: boolean, detailNote: string, bonusPoints = 0) => {
      if (snapshot.feedback) return;

      if (correct) {
        audio.playCorrect();
        const threatReduction = activeModuleMastered ? 16 : 14;
        const nextGhost = Math.max(0, ghostRef.current - threatReduction);
        ghostRef.current = nextGhost;
        setGhostProgress(nextGhost);

        // Reward streaks with minor core stabilization
        const willBeCombo = snapshot.combo + 1;
        if (willBeCombo >= 2 && integrityRef.current < 100) {
          const stabilized = Math.min(100, integrityRef.current + 4);
          integrityRef.current = stabilized;
          setIntegrity(stabilized);
          showCallout(`COUNTER-STRIKE -${threatReduction}% • +4% CORE`, 'emerald');
        } else {
          showCallout(`COUNTER-STRIKE -${threatReduction}% THREAT`, 'emerald');
        }
        triggerFlash('purge');
      } else {
        applyHitEffects();
      }

      const masteryBonus = correct && activeModuleMastered ? 100 : 0;
      resolveDecision({
        correct,
        detailNote,
        bonusPoints: bonusPoints + (correct ? 120 + masteryBonus : 0),
      });
    },
    [
      activeModuleMastered,
      applyHitEffects,
      resolveDecision,
      showCallout,
      snapshot.combo,
      snapshot.feedback,
      triggerFlash,
    ],
  );

  // Compute live end-of-boss condition from latest refs
  const isFinalWave = activeStageIndex >= BOSS_WAVES.length - 1;
  const criticalDefeat = integrity <= 0 || ghostProgress >= 100;
  const bossEnded = Boolean(snapshot.feedback) && (isFinalWave || criticalDefeat);

  const handleContinue = useCallback(() => {
    if (completedRef.current) return;
    audio.playClick();
    if (bossEnded) {
      completedRef.current = true;
      const finalIntegrity = integrityRef.current;
      const finalGhost = ghostRef.current;
      const didWin =
        finalIntegrity > 0 && finalGhost < 100 && snapshot.correctCount >= 3;

      const rawResult = finalizeWithExtras({
        bossIntegrityRemaining: finalIntegrity,
        ghostProgressRemaining: didWin ? 0 : finalGhost,
        passedOverride: didWin,
      });

      const persisted = completeMission(rawResult, { stayOnScreen: true });
      setFinalResult(persisted);
      if (didWin) {
        setGhostProgress(0);
        setPhase('victory');
      } else {
        audio.playMissionFail();
        setPhase('defeat');
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    advance();
    audio.playStageTransition();
    setPhase('transition');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [advance, bossEnded, completeMission, finalizeWithExtras, snapshot.correctCount]);

  // Dynamic visual intensity (0..1) rising as integrity drops / Ghost advances
  const compromiseLevel = useMemo(
    () =>
      Math.min(
        1,
        Math.max(0, ((100 - integrity) * 0.65 + (ghostProgress - 35) * 0.55) / 100),
      ),
    [ghostProgress, integrity],
  );

  const coreMode: NexusCoreMode = useMemo(() => {
    if (phase === 'victory') return 'purified';
    if (integrity <= 38 || ghostProgress >= 80) return 'critical';
    if (integrity <= 72 || ghostProgress >= 50) return 'alert';
    return 'nominal';
  }, [ghostProgress, integrity, phase]);

  // ------------------------------------------------------------
  // STRICT UNLOCK GUARD: All 5 regular missions must be completed
  // ------------------------------------------------------------
  if (!bossUnlocked) {
    const completedCount = MAIN_MISSION_IDS.filter(
      (id) => state.missions[id].completed,
    ).length;

    return (
      <div className="relative z-10 flex min-h-[100dvh] items-center justify-center px-4 py-12 safe-top safe-bottom">
        <GlassPanel accent="red" corners padding="lg" className="max-w-xl text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-rose-500/60 bg-rose-500/15 text-rose-300">
            <Lock className="h-8 w-8" />
          </div>
          <div className="font-mono text-[11px] font-bold tracking-[0.25em] text-rose-300 uppercase">
            OMEGA GATE SEALED // {completedCount} / 5 SECTORS CLEARED
          </div>
          <h1 className="font-display mt-2 text-2xl font-black tracking-wider text-white sm:text-3xl">
            THE GHOST PROTOCOL LOCKED
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            Complete all five primary defense missions to unlock the final confrontation with THE GHOST.
          </p>

          <div className="mt-6 space-y-2 text-left">
            {MAIN_MISSION_IDS.map((id) => {
              const meta = getMissionMeta(id);
              const done = state.missions[id].completed;
              return (
                <div
                  key={id}
                  className={`flex items-center justify-between gap-2 rounded-md border px-3 py-2 ${
                    done
                      ? 'border-emerald-500/40 bg-emerald-500/10'
                      : 'border-slate-800 bg-slate-950/70'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                    ) : (
                      <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
                    )}
                    <span className="truncate font-mono text-xs text-slate-200">
                      M-{meta.number}: {meta.title}
                    </span>
                  </div>
                  {!done && (
                    <button
                      type="button"
                      onClick={() => startMission(id)}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded border border-cyan-400/50 bg-cyan-500/15 px-2.5 py-1 font-mono text-[10px] font-bold text-cyan-200 uppercase hover:bg-cyan-500/28"
                    >
                      <Play className="h-2.5 w-2.5 fill-current" /> Deploy
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex justify-center gap-3">
            <CyberButton
              variant="cyan"
              onClick={() => navigate('mission-select')}
              icon={<Home className="h-4 w-4" />}
            >
              MISSION MAP
            </CyberButton>
          </div>
        </GlassPanel>
      </div>
    );
  }

  // ------------------------------------------------------------
  // PHASE: INTRO
  // ------------------------------------------------------------
  if (phase === 'intro') {
    return (
      <div className="relative z-10 min-h-[100dvh]">
        <div
          className="pointer-events-none fixed inset-0 z-0"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, transparent 38%, rgba(255, 51, 85, 0.2) 100%)',
          }}
        />
        <BossStageIntro
          stages={BOSS_STAGE_META}
          startingRepairCharges={maxRepairCharges}
          startingTimeLocks={initialTimeLocks}
          masteredCount={masteredCount}
          onEngage={handleStartBattle}
          onBack={() => navigate('mission-select')}
        />
      </div>
    );
  }

  // ------------------------------------------------------------
  // PHASE: VICTORY (Cinematic Recovery Sequence + Debrief)
  // ------------------------------------------------------------
  if (phase === 'victory' && finalResult) {
    return (
      <div className="relative z-10 min-h-[100dvh]">
        <div
          className="pointer-events-none fixed inset-0 z-0"
          style={{
            background:
              'radial-gradient(circle at 50% 35%, rgba(16, 185, 129, 0.16), transparent 58%)',
          }}
        />
        <BossVictorySequence
          result={finalResult}
          totalPlayerXp={state.xp}
          onCampaignVictory={() => navigate('campaign-complete')}
          onRematch={restartActiveMission}
          onCommandCenter={() => navigate('command-center')}
        />
      </div>
    );
  }

  // ------------------------------------------------------------
  // PHASE: DEFEAT (Core Failure + Mistake Recovery Screen)
  // ------------------------------------------------------------
  if (phase === 'defeat' && finalResult) {
    return (
      <div className="relative z-10 min-h-[100dvh]">
        <div
          className="pointer-events-none fixed inset-0 z-0"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, transparent 35%, rgba(255, 51, 85, 0.28) 100%)',
          }}
        />
        <BossDefeatScreen
          result={finalResult}
          stages={BOSS_STAGE_META}
          onRetry={restartActiveMission}
          onPracticeMission={(id) => startMission(id)}
          onMissionMap={() => navigate('mission-select')}
          onCommandCenter={() => navigate('command-center')}
        />
      </div>
    );
  }

  const wave = snapshot.currentScenario?.challengeData as BossWave | undefined;
  if (!wave) return null;

  const livesDisplay = Math.max(0, Math.ceil((integrity / 100) * 3));
  const canRepair =
    repairCharges > 0 &&
    integrity > 0 &&
    integrity < 100 &&
    ghostProgress < 100 &&
    phase === 'battle';
  const canTimeLock =
    timeLockCharges > 0 &&
    activeStageMeta.timedSurge &&
    timeFrozenSec === 0 &&
    phase === 'battle' &&
    !snapshot.feedback;

  return (
    <div className="relative z-10 min-h-[100dvh] pb-14 safe-bottom">
      {/* Reactive Visual Intensity Edge Vignette */}
      <div
        className={`pointer-events-none fixed inset-0 z-0 transition-opacity duration-500 ${
          integrity <= 35 ? 'animate-pulse' : ''
        }`}
        style={{
          opacity: 0.2 + compromiseLevel * 0.65,
          background:
            'radial-gradient(circle at 50% 50%, transparent 45%, rgba(255, 32, 74, 0.36) 100%)',
        }}
        aria-hidden="true"
      />

      {/* Transient Combat Flash Overlay */}
      <AnimatePresence>
        {flash !== 'none' && (
          <motion.div
            key={flash}
            initial={{ opacity: 0.32 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.34 }}
            className="pointer-events-none fixed inset-0 z-40"
            style={{
              background:
                flash === 'hit'
                  ? 'rgba(255, 32, 74, 0.32)'
                  : flash === 'repair'
                    ? 'rgba(16, 185, 129, 0.24)'
                    : 'rgba(0, 240, 255, 0.22)',
            }}
          />
        )}
      </AnimatePresence>

      {/* Cinematic Inter-Stage Transition */}
      <AnimatePresence>
        {phase === 'transition' && (
          <BossStageTransition
            stageMeta={activeStageMeta}
            ghostTaunt={wave.ghostTaunt}
            coreMode={coreMode}
            timeLimitSec={activeStageMeta.timedSurge ? snapshot.timeLimit : undefined}
            moduleMastered={activeModuleMastered}
            onProceed={handleEnterStage}
          />
        )}
      </AnimatePresence>

      {/* Sticky Top HUD */}
      <TopHudBar
        missionLabel="FINAL BOSS"
        missionTitle={`THE GHOST PROTOCOL — ${activeStageMeta.shortTitle}`}
        difficulty={snapshot.difficulty}
        stepIndex={snapshot.scenarioIndex}
        totalSteps={snapshot.totalScenarios}
        lives={livesDisplay}
        maxLives={3}
        score={snapshot.score}
        combo={snapshot.combo}
        timeRemaining={activeStageMeta.timedSurge ? snapshot.timeRemaining : undefined}
        timeLimit={activeStageMeta.timedSurge ? snapshot.timeLimit : undefined}
        danger
        onPause={togglePause}
      />

      {/* Battle Arena */}
      <main
        className={`relative z-10 mx-auto max-w-5xl px-4 pt-5 sm:px-6 ${
          shake ? 'animate-threat-shake' : ''
        }`}
      >
        <BossCommandHud
          integrity={integrity}
          ghostProgress={ghostProgress}
          compromiseLevel={compromiseLevel}
          coreMode={coreMode}
          stages={BOSS_STAGE_META}
          stageStatuses={stageStatuses}
          activeStageIndex={activeStageIndex}
          activeStageMeta={activeStageMeta}
          activeModuleMastered={activeModuleMastered}
          ghostTaunt={wave.ghostTaunt}
          repairCharges={repairCharges}
          maxRepairCharges={maxRepairCharges}
          timeLockCharges={timeLockCharges}
          canRepair={canRepair}
          canTimeLock={canTimeLock}
          timeFrozenSec={timeFrozenSec}
          callout={callout}
          onRepair={handleRepair}
          onTimeLock={handleTimeLock}
        />

        {/* Time Lock Active Ribbon */}
        <AnimatePresence>
          {timeFrozenSec > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mb-4 flex items-center justify-center gap-2 rounded-md border border-cyan-400/60 bg-cyan-950/60 px-4 py-1.5 font-mono text-xs font-bold tracking-widest text-cyan-200 uppercase"
            >
              <NexusCore mode="nominal" size="xs" />
              SURGE TIMER FROZEN — {timeFrozenSec}s REMAINING
            </motion.div>
          )}
        </AnimatePresence>

        {/* Optional Contextual Hint & Help during Boss Round */}
        {!snapshot.feedback && phase === 'battle' && (
          <div className="mb-3 flex flex-wrap items-start gap-2">
            {state.settings.showHints && (
              <HintToggle key={wave.scenario.id} scenarioId={wave.scenario.id} />
            )}
            <button
              type="button"
              onClick={() => {
                audio.playClick();
                setShowHelp((v) => !v);
              }}
              aria-expanded={showHelp}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-500/12 px-3 py-1.5 font-mono text-[11px] font-bold tracking-wider text-cyan-200 uppercase transition hover:border-cyan-300 hover:bg-cyan-500/20"
            >
              {showHelp ? 'Hide Help' : 'Help'}
            </button>
          </div>
        )}

        <AnimatePresence initial={false}>
          {showHelp && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
            >
              <MissionBriefingCard
                briefing={MISSION_BRIEFINGS.boss}
                missionLabel="FINAL BOSS"
                missionTitle="THE GHOST PROTOCOL"
                mode="in-mission"
                onClose={() => setShowHelp(false)}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Clear Accessible Threat Alert */}
        <ThreatAlertBanner
          visible={
            !snapshot.feedback &&
            (integrity <= 35 ||
              ghostProgress >= 75 ||
              (activeStageMeta.timedSurge && snapshot.timeRemaining > 0 && snapshot.timeRemaining <= 12))
          }
          severity={integrity <= 35 || ghostProgress >= 75 ? 'critical' : 'surge'}
          label={
            integrity <= 35
              ? 'CORE INTEGRITY CRITICAL'
              : ghostProgress >= 75
                ? 'GHOST BREACH IMMINENT'
                : 'TIMED SURGE EXPIRING'
          }
          message={
            integrity <= 35
              ? 'Use CORE REPAIR if available or neutralize this stage to avoid total collapse.'
              : ghostProgress >= 75
                ? 'THE GHOST is nearing 100% control. Stop the active vector immediately.'
                : 'Respond quickly or engage TIME LOCK to freeze the surge countdown.'
          }
          detail={
            integrity <= 35
              ? `${integrity}% CORE`
              : ghostProgress >= 75
                ? `${ghostProgress}% THREAT`
                : `${Math.max(0, Math.ceil(snapshot.timeRemaining))}s LEFT`
          }
        />

        {/* Active Attack Sequence Challenge */}
        <AnimatePresence mode="wait">
          <motion.div
            key={wave.scenario.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ duration: 0.24 }}
          >
            <Suspense fallback={<BossModuleFallback />}>
              {wave.threatType === 'prompt-injection' && (
                <PromptInjectionGame
                  scenario={wave.scenario}
                  disabled={Boolean(snapshot.feedback) || phase !== 'battle'}
                  onResolve={handleResolve}
                />
              )}
              {wave.threatType === 'excessive-permissions' && (
                <PermissionsGame
                  scenario={wave.scenario}
                  disabled={Boolean(snapshot.feedback) || phase !== 'battle'}
                  onResolve={handleResolve}
                />
              )}
              {wave.threatType === 'deepfake' && (
                <DeepfakeGame
                  scenario={wave.scenario}
                  disabled={Boolean(snapshot.feedback) || phase !== 'battle'}
                  onResolve={handleResolve}
                />
              )}
              {wave.threatType === 'vulnerable-code' && (
                <VulnerableCodeGame
                  scenario={wave.scenario}
                  disabled={Boolean(snapshot.feedback) || phase !== 'battle'}
                  timeRemaining={activeStageMeta.timedSurge ? snapshot.timeRemaining : undefined}
                  timeLimit={activeStageMeta.timedSurge ? snapshot.timeLimit : undefined}
                  onResolve={handleResolve}
                />
              )}
              {wave.threatType === 'poisoned-memory' && (
                <PoisonedMemoryGame
                  scenario={wave.scenario}
                  disabled={Boolean(snapshot.feedback) || phase !== 'battle'}
                  onResolve={handleResolve}
                />
              )}
            </Suspense>
          </motion.div>
        </AnimatePresence>

        {/* Stage Feedback Banner */}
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
            isLastStep={bossEnded}
            keyboardDisabled={paused || settingsOpen}
            onContinue={handleContinue}
          />
        )}
      </main>
    </div>
  );
};
