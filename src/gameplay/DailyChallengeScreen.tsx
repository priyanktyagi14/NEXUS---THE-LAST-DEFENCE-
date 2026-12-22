import { motion } from 'framer-motion';
import {
  ArrowUpCircle,
  BarChart3,
  Calendar,
  CheckCircle2,
  Flame,
  Home,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CyberButton } from '../components/ui/CyberButton';
import { GlassPanel } from '../components/ui/GlassPanel';
import { HintToggle } from '../components/ui/HintToggle';
import { ThreatAlertBanner } from '../components/ui/ThreatAlertBanner';
import { TopHudBar } from '../components/ui/TopHudBar';
import { getAchievementById } from '../data/achievements';
import { DIFFICULTIES } from '../data/missions';
import { useGame } from '../state/GameContext';
import { audio } from '../systems/audio';
import {
  getDailyChallenge,
  getDailyChallengeStatus,
  getLocalDateKey,
} from '../systems/dailyChallenge';
import {
  calculateScenarioScore,
  formatDuration,
  getComboMultiplier,
  getRankInfo,
} from '../systems/scoring';
import type {
  DailyChallengeResult,
  DeepfakeScenario,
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

const DailyModuleFallback: React.FC = () => (
  <div className="glass-surface flex min-h-[260px] items-center justify-center rounded-lg border border-amber-500/30 p-8">
    <div className="flex flex-col items-center gap-3 text-center">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-amber-400/25 border-t-amber-300" />
      <span className="font-mono text-xs tracking-widest text-amber-200 uppercase">
        Loading daily challenge...
      </span>
    </div>
  </div>
);

export const DailyChallengeScreen: React.FC = () => {
  const {
    state,
    paused,
    togglePause,
    completeDailyChallenge,
    restartActiveMission,
    navigate,
  } = useGame();

  const [dateKey] = useState(() => getLocalDateKey());
  const entry = useMemo(() => getDailyChallenge(dateKey), [dateKey]);
  const dailyStatus = getDailyChallengeStatus(state, dateKey);
  const diff = DIFFICULTIES[state.settings.difficulty];

  const effectiveTimeLimit = useMemo(
    () => Math.max(15, Math.round(entry.timeLimit * diff.timeMultiplier)),
    [diff.timeMultiplier, entry.timeLimit],
  );

  const [timeRemaining, setTimeRemaining] = useState(effectiveTimeLimit);
  const [result, setResult] = useState<DailyChallengeResult | null>(null);
  const [shake, setShake] = useState(false);
  const resolvedRef = useRef(false);
  const timeRemainingRef = useRef(effectiveTimeLimit);
  const elapsedRef = useRef(0);

  const finalizeRun = useCallback(
    (correct: boolean, detailNote: string, bonusPoints = 0) => {
      if (resolvedRef.current) return;
      resolvedRef.current = true;

      if (correct) {
        audio.playCorrect();
      } else {
        audio.playWrong();
        setShake(true);
        window.setTimeout(() => setShake(false), 380);
      }

      const activeStreak = correct ? (state.currentStreak ?? 0) + 1 : 0;
      const score = calculateScenarioScore({
        correct,
        combo: Math.max(1, activeStreak),
        timeRemaining: timeRemainingRef.current,
        timeLimit: effectiveTimeLimit,
        difficulty: state.settings.difficulty,
        bonusPoints,
      });

      const scenarioXp = correct
        ? Math.round(entry.baseXp * diff.xpMultiplier)
        : 0;

      const persisted = completeDailyChallenge({
        dateKey,
        entry,
        difficulty: state.settings.difficulty,
        passed: correct,
        score,
        accuracy: correct ? 100 : 0,
        mistakes: correct ? 0 : 1,
        timeTakenSec: Math.max(1, elapsedRef.current),
        scenarioXp,
        detailNote,
        lessonTitle: entry.scenario.lessonTitle ?? entry.scenario.title,
        lessonBody:
          entry.scenario.lessonBody ??
          (correct
            ? entry.scenario.correctExplanation
            : entry.scenario.commonMistakesExplanation),
        keyTakeaway:
          entry.scenario.keyTakeaway ?? entry.scenario.correctExplanation,
      });

      setResult(persisted);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [
      completeDailyChallenge,
      dateKey,
      diff.xpMultiplier,
      effectiveTimeLimit,
      entry,
      state.currentStreak,
      state.settings.difficulty,
    ],
  );

  // Countdown timer synced with Pause menu (single stable interval, zero drift, no updater side-effects)
  useEffect(() => {
    if (paused || result) return;
    const id = window.setInterval(() => {
      const nextElapsed = elapsedRef.current + 1;
      const nextRemaining = Math.max(0, timeRemainingRef.current - 1);
      elapsedRef.current = nextElapsed;
      timeRemainingRef.current = nextRemaining;
      setTimeRemaining(nextRemaining);
      if (nextRemaining <= 0) {
        window.clearInterval(id);
        finalizeRun(
          false,
          'Time expired before a defense decision was submitted. Retry to beat today’s challenge.',
        );
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [finalizeRun, paused, result]);

  const handleResolve = useCallback(
    (correct: boolean, detailNote: string, bonusPoints = 0) => {
      finalizeRun(correct, detailNote, bonusPoints);
    },
    [finalizeRun],
  );

  const rank = getRankInfo(state.xp);
  const currentComboMult = getComboMultiplier((state.currentStreak ?? 0) + 1);

  if (result) {
    const leveledUp = result.newLevel > result.previousLevel;
    return (
      <div className="relative z-10 min-h-[100dvh] px-4 py-8 safe-top safe-bottom sm:px-6">
        <div className="mx-auto max-w-3xl">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28 }}
          >
            <GlassPanel
              accent={result.passed ? 'amber' : 'red'}
              corners
              padding="lg"
            >
              <div className="flex flex-col items-center text-center">
                <div
                  className={`mb-3 flex h-14 w-14 items-center justify-center rounded-full border ${
                    result.passed
                      ? 'border-amber-400/60 bg-amber-500/15 text-amber-300'
                      : 'border-rose-500/60 bg-rose-500/15 text-rose-300'
                  }`}
                >
                  {result.passed ? (
                    <Calendar className="h-7 w-7" />
                  ) : (
                    <ShieldAlert className="h-7 w-7" />
                  )}
                </div>

                <div className="font-mono text-[10px] font-bold tracking-[0.25em] text-amber-300 uppercase">
                  DAILY CHALLENGE // {result.dateKey}
                </div>

                <h1
                  className={`font-display mt-1 text-2xl font-black tracking-wider sm:text-3xl ${
                    result.passed ? 'text-white' : 'text-rose-300'
                  }`}
                >
                  {result.passed
                    ? result.isFirstCompletionToday
                      ? 'DAILY SECURED!'
                      : 'SCORE RUN COMPLETE'
                    : 'DAILY BREACH DETECTED'}
                </h1>

                <p className="mt-1 text-sm text-slate-300">{result.title}</p>

                {/* Status Chips */}
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  {result.isFirstCompletionToday && (
                    <span className="font-mono inline-flex items-center gap-1 rounded-full border border-emerald-400/60 bg-emerald-500/15 px-3 py-0.5 text-[10px] font-bold text-emerald-200 uppercase">
                      <CheckCircle2 className="h-3 w-3" />
                      Completed Today (+{result.dailyBonusXp} Daily XP)
                    </span>
                  )}
                  {!result.isFirstCompletionToday && result.passed && (
                    <span className="font-mono inline-flex items-center gap-1 rounded-full border border-cyan-400/50 bg-cyan-500/15 px-3 py-0.5 text-[10px] font-bold text-cyan-200 uppercase">
                      Score Improvement Run
                    </span>
                  )}
                  {result.isNewBestScore && (
                    <span className="font-mono inline-flex items-center gap-1 rounded-full border border-amber-400/60 bg-amber-500/15 px-3 py-0.5 text-[10px] font-bold text-amber-200 uppercase">
                      ★ New Daily Best
                    </span>
                  )}
                  {result.isNewBestTime && (
                    <span className="font-mono inline-flex items-center gap-1 rounded-full border border-sky-400/60 bg-sky-500/15 px-3 py-0.5 text-[10px] font-bold text-sky-200 uppercase">
                      ⚡ Fastest Daily Time
                    </span>
                  )}
                </div>

                {/* Rank Up Callout */}
                {leveledUp && (
                  <motion.div
                    initial={{ scale: 0.92, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="mt-4 flex items-center gap-2 rounded-md border border-purple-400/70 bg-purple-500/20 px-4 py-2 font-mono text-xs font-bold text-purple-100"
                  >
                    <ArrowUpCircle className="h-4 w-4 text-purple-300" />
                    RANK UP! LEVEL {result.previousLevel} → LEVEL {result.newLevel} ({rank.title})
                  </motion.div>
                )}

                {/* Metrics */}
                <div className="mt-6 grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-md border border-slate-800 bg-slate-950/70 p-3">
                    <div className="font-mono text-[10px] text-slate-400">SCORE</div>
                    <div className="font-display mt-1 text-xl font-bold text-cyan-300">
                      {result.score.toLocaleString()}
                    </div>
                  </div>
                  <div className="rounded-md border border-slate-800 bg-slate-950/70 p-3">
                    <div className="font-mono text-[10px] text-slate-400">TIME</div>
                    <div className="font-display mt-1 text-xl font-bold text-sky-300">
                      {formatDuration(result.timeTakenSec)}
                    </div>
                  </div>
                  <div className="rounded-md border border-slate-800 bg-slate-950/70 p-3">
                    <div className="font-mono text-[10px] text-slate-400">DAILY STREAK</div>
                    <div className="font-display mt-1 flex items-center justify-center gap-1 text-xl font-bold text-amber-300">
                      <Flame className="h-4 w-4 text-amber-400" />
                      {result.dailyStreak}d
                    </div>
                  </div>
                  <div className="rounded-md border border-slate-800 bg-slate-950/70 p-3">
                    <div className="font-mono text-[10px] text-slate-400">XP EARNED</div>
                    <div className="font-display mt-1 text-xl font-bold text-emerald-300">
                      +{result.xpEarned}
                    </div>
                  </div>
                </div>

                {/* Global Streak & Today Best Comparison */}
                <div className="mt-4 flex w-full flex-wrap items-center justify-between gap-2 rounded-md border border-slate-800 bg-slate-950/60 px-4 py-2.5 font-mono text-[11px] text-slate-300">
                  <span>
                    TODAY&apos;S BEST:{' '}
                    <strong className="text-amber-300">
                      {dailyStatus.record?.completed
                        ? `${dailyStatus.record.bestScore.toLocaleString()} PTS`
                        : '--'}
                    </strong>
                    {dailyStatus.record?.completed && dailyStatus.record.bestTimeSec > 0
                      ? ` • ${formatDuration(dailyStatus.record.bestTimeSec)}`
                      : ''}
                  </span>
                  <span className="inline-flex items-center gap-1 text-purple-300">
                    <Zap className="h-3.5 w-3.5" />
                    ACTIVE STREAK: {state.currentStreak}
                  </span>
                </div>

                {/* Unlocked Badges */}
                {result.newlyUnlockedAchievements.length > 0 && (
                  <div className="mt-4 w-full rounded-md border border-amber-400/40 bg-amber-500/10 p-3 text-left">
                    <div className="font-mono mb-2 text-[10px] font-bold tracking-widest text-amber-300 uppercase">
                      New Achievement(s) Unlocked
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {result.newlyUnlockedAchievements.map((id) => {
                        const def = getAchievementById(id);
                        if (!def) return null;
                        return (
                          <span
                            key={id}
                            className="font-mono inline-flex items-center gap-1.5 rounded border border-amber-400/50 bg-slate-950/80 px-2.5 py-1 text-xs text-amber-200"
                          >
                            <Trophy className="h-3.5 w-3.5" />
                            {def.title} (+{def.xpReward} XP)
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Lesson Recap */}
                <div className="mt-5 w-full rounded-md border border-cyan-500/30 bg-cyan-500/8 p-4 text-left">
                  <div className="flex items-center gap-2 font-mono text-[10px] font-bold tracking-widest text-cyan-300 uppercase">
                    <Sparkles className="h-3.5 w-3.5" />
                    {result.lessonTitle}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                    {result.lessonBody}
                  </p>
                  {result.detailNote && (
                    <p className="mt-2 rounded border border-slate-700/70 bg-slate-950/60 px-3 py-1.5 font-mono text-[11px] text-slate-300">
                      {result.detailNote}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-cyan-100">
                    <strong className="font-mono text-cyan-300 uppercase">Takeaway: </strong>
                    {result.keyTakeaway}
                  </p>
                </div>

                {/* Actions */}
                <div className="mt-6 flex w-full flex-col gap-2.5 sm:flex-row sm:justify-center">
                  <CyberButton
                    variant="amber"
                    size="lg"
                    onClick={restartActiveMission}
                    icon={<RotateCcw className="h-4 w-4" />}
                  >
                    {result.passed ? 'IMPROVE SCORE' : 'RETRY DAILY'}
                  </CyberButton>
                  <CyberButton
                    variant="purple"
                    size="lg"
                    onClick={() => navigate('stats')}
                    icon={<BarChart3 className="h-4 w-4" />}
                  >
                    VIEW RECORDS
                  </CyberButton>
                  <CyberButton
                    variant="ghost"
                    size="lg"
                    onClick={() => navigate('command-center')}
                    icon={<Home className="h-4 w-4" />}
                  >
                    COMMAND CENTER
                  </CyberButton>
                </div>
              </div>
            </GlassPanel>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative z-10 min-h-[100dvh] pb-10 safe-bottom">
      <TopHudBar
        missionLabel={`DAILY // ${dateKey}`}
        missionTitle={entry.scenario.title}
        difficulty={state.settings.difficulty}
        stepIndex={0}
        totalSteps={1}
        lives={1}
        maxLives={1}
        score={dailyStatus.record?.bestScore ?? 0}
        combo={(state.currentStreak ?? 0) + 1}
        timeRemaining={timeRemaining}
        timeLimit={effectiveTimeLimit}
        onPause={togglePause}
      />

      <main className={`mx-auto max-w-5xl px-4 pt-5 sm:px-6 ${shake ? 'animate-threat-shake' : ''}`}>
        {/* Daily Briefing Header */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/35 bg-gradient-to-r from-amber-950/35 via-slate-950/75 to-slate-950/85 p-3.5 sm:p-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] tracking-widest uppercase">
              <span className="inline-flex items-center gap-1 font-bold text-amber-300">
                <Calendar className="h-3.5 w-3.5" />
                {dateKey}
              </span>
              <span className="text-slate-600">•</span>
              <span className="text-cyan-300">{entry.threatLabel}</span>
              {dailyStatus.completedToday && (
                <>
                  <span className="text-slate-600">•</span>
                  <span className="font-bold text-emerald-300">
                    BEST: {dailyStatus.record?.bestScore.toLocaleString()} PTS
                  </span>
                </>
              )}
            </div>
            <h1 className="font-display mt-1 text-lg font-bold tracking-wide text-white sm:text-2xl">
              {entry.scenario.title}
            </h1>
            <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-300">
              {entry.scenario.shortStory}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {currentComboMult > 1 && (
              <span className="font-mono rounded border border-purple-400/50 bg-purple-500/15 px-2.5 py-1 text-[10px] font-bold text-purple-200">
                STREAK x{currentComboMult.toFixed(2).replace(/\.00$/, '')}
              </span>
            )}
            <span className="font-mono rounded border border-amber-400/45 bg-amber-500/12 px-2.5 py-1 text-[10px] font-bold text-amber-200">
              {dailyStatus.completedToday
                ? 'SCORE IMPROVEMENT RUN'
                : `+${Math.round(entry.baseXp * diff.xpMultiplier) + 100} DAILY XP`}
            </span>
          </div>
        </div>

        {/* Optional Contextual Hint */}
        {state.settings.showHints && !result && (
          <div className="mb-3">
            <HintToggle key={entry.scenario.id} scenarioId={entry.scenario.id} />
          </div>
        )}

        {/* Low-Time Accessible Threat Alert */}
        <ThreatAlertBanner
          visible={!result && timeRemaining > 0 && timeRemaining <= 12}
          severity="warning"
          label="DAILY TIMER CRITICAL"
          message="Submit your defense decision before the clock reaches zero."
          detail={`${Math.max(0, Math.ceil(timeRemaining))}s LEFT`}
        />

        {/* Dynamic Challenge Component */}
        <Suspense fallback={<DailyModuleFallback />}>
          {entry.threatType === 'prompt-injection' && (
            <PromptInjectionGame
              scenario={entry.scenario.challengeData as PromptInjectionScenario}
              disabled={Boolean(result)}
              onResolve={handleResolve}
            />
          )}
          {entry.threatType === 'excessive-permissions' && (
            <PermissionsGame
              scenario={entry.scenario.challengeData as PermissionsScenario}
              disabled={Boolean(result)}
              onResolve={handleResolve}
            />
          )}
          {entry.threatType === 'deepfake' && (
            <DeepfakeGame
              scenario={entry.scenario.challengeData as DeepfakeScenario}
              disabled={Boolean(result)}
              onResolve={handleResolve}
            />
          )}
          {entry.threatType === 'vulnerable-code' && (
            <VulnerableCodeGame
              scenario={entry.scenario.challengeData as VulnerableCodeScenario}
              disabled={Boolean(result)}
              timeRemaining={timeRemaining}
              timeLimit={effectiveTimeLimit}
              onResolve={handleResolve}
            />
          )}
          {entry.threatType === 'poisoned-memory' && (
            <PoisonedMemoryGame
              scenario={entry.scenario.challengeData as PoisonedMemoryScenario}
              disabled={Boolean(result)}
              onResolve={handleResolve}
            />
          )}
        </Suspense>
      </main>
    </div>
  );
};
