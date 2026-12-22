import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpCircle,
  BarChart3,
  CheckCircle2,
  Crown,
  Home,
  RotateCcw,
  ShieldAlert,
  Star,
  Timer,
  Trophy,
  XCircle,
} from 'lucide-react';
import React from 'react';
import { getAchievementById } from '../../data/achievements';
import { DIFFICULTIES, getMissionMeta, MISSIONS } from '../../data/missions';
import { useGame } from '../../state/GameContext';
import { formatDuration, getRankInfo } from '../../systems/scoring';
import { AnimatedCounter } from '../ui/AnimatedCounter';
import { CyberButton } from '../ui/CyberButton';
import { GlassPanel } from '../ui/GlassPanel';

export const MissionResultsScreen: React.FC = () => {
  const { lastResult, state, startMission, navigate, canPlayMission } = useGame();

  if (!lastResult) {
    return (
      <div className="relative z-10 flex min-h-[100dvh] items-center justify-center p-6">
        <GlassPanel accent="cyan" padding="lg" className="text-center">
          <p className="text-sm text-slate-300">No recent mission debrief found.</p>
          <CyberButton className="mt-4" onClick={() => navigate('command-center')}>
            Command Center
          </CyberButton>
        </GlassPanel>
      </div>
    );
  }

  const mission = getMissionMeta(lastResult.missionId);
  const rank = getRankInfo(state.xp);
  const currentIdx = MISSIONS.findIndex((m) => m.id === lastResult.missionId);
  const nextMission =
    currentIdx >= 0 && currentIdx < MISSIONS.length - 1 ? MISSIONS[currentIdx + 1] : null;
  const canLaunchNext = Boolean(nextMission && canPlayMission(nextMission.id));
  const isBossVictory = lastResult.missionId === 'boss' && lastResult.passed;

  return (
    <div className="relative z-10 min-h-[100dvh] px-4 py-8 safe-top safe-bottom sm:px-6">
      <div className="mx-auto max-w-4xl">
        {/* Hero Result Banner */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <GlassPanel
            accent={lastResult.passed ? (isBossVictory ? 'amber' : 'emerald') : 'red'}
            corners
            padding="lg"
          >
            <div className="flex flex-col items-center text-center">
              <div
                className={`mb-3 flex h-14 w-14 items-center justify-center rounded-full border ${
                  lastResult.passed
                    ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-300'
                    : 'border-rose-500/60 bg-rose-500/15 text-rose-300'
                }`}
              >
                {isBossVictory ? (
                  <Crown className="h-7 w-7 text-amber-300" />
                ) : lastResult.passed ? (
                  <Trophy className="h-7 w-7" />
                ) : (
                  <ShieldAlert className="h-7 w-7" />
                )}
              </div>

              <div className="font-mono text-[11px] font-bold tracking-[0.25em] text-slate-400 uppercase">
                {mission.id === 'boss' ? 'FINAL BOSS DEBRIEF' : `MISSION ${mission.number} DEBRIEF`} •{' '}
                {DIFFICULTIES[lastResult.difficulty].label}
              </div>

              <h1
                className={`font-display mt-1 text-2xl font-black tracking-wider sm:text-4xl ${
                  lastResult.passed ? 'text-white' : 'text-rose-300'
                }`}
              >
                {isBossVictory
                  ? 'NEXUS SAVED!'
                  : lastResult.passed
                    ? 'SECTOR SECURED'
                    : 'BREACH NOT CONTAINED'}
              </h1>

              <p className="mt-1.5 text-sm text-slate-300">{mission.title}</p>

              {/* Stars */}
              <div className="mt-4 flex items-center gap-2">
                {[0, 1, 2].map((idx) => (
                  <motion.div
                    key={idx}
                    initial={{ scale: 0, rotate: -20 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ delay: 0.15 + idx * 0.1 }}
                  >
                    <Star
                      className={`h-8 w-8 ${
                        idx < lastResult.stars
                          ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_8px_rgba(245,158,11,0.5)]'
                          : 'text-slate-700'
                      }`}
                    />
                  </motion.div>
                ))}
              </div>

              {/* Personal Records Chips */}
              {(lastResult.isNewBest ||
                lastResult.isNewBestTime ||
                lastResult.isNewBestAccuracy) && (
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  {lastResult.isNewBest && (
                    <span className="font-mono rounded-full border border-cyan-400/50 bg-cyan-500/15 px-3 py-0.5 text-[11px] font-bold text-cyan-200 uppercase">
                      ★ New Best Score
                    </span>
                  )}
                  {lastResult.isNewBestTime && (
                    <span className="font-mono inline-flex items-center gap-1 rounded-full border border-sky-400/50 bg-sky-500/15 px-3 py-0.5 text-[11px] font-bold text-sky-200 uppercase">
                      <Timer className="h-3 w-3" /> Fastest Time
                    </span>
                  )}
                  {lastResult.isNewBestAccuracy && (
                    <span className="font-mono rounded-full border border-emerald-400/50 bg-emerald-500/15 px-3 py-0.5 text-[11px] font-bold text-emerald-200 uppercase">
                      ▲ High Accuracy
                    </span>
                  )}
                </div>
              )}

              {/* Rank Up Celebration */}
              {lastResult.newLevel !== undefined &&
                lastResult.previousLevel !== undefined &&
                lastResult.newLevel > lastResult.previousLevel && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="mt-3 inline-flex items-center gap-2 rounded-md border border-purple-400/70 bg-purple-500/20 px-4 py-2 font-mono text-xs font-bold text-purple-100"
                  >
                    <ArrowUpCircle className="h-4 w-4 text-purple-300" />
                    RANK UP! LVL {lastResult.previousLevel} → LVL {lastResult.newLevel} ({rank.title})
                  </motion.div>
                )}

              {(lastResult.personalBestBonusXp ?? 0) > 0 && (
                <div className="mt-2 font-mono text-[10px] text-amber-300">
                  +{lastResult.personalBestBonusXp} XP Personal Best Replay Bonus included
                </div>
              )}

              {/* Core Metrics Grid (Consistent across all missions & boss) */}
              <div className="mt-6 grid w-full grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                <div className="rounded-md border border-slate-800 bg-slate-950/75 p-3">
                  <div className="font-mono text-[10px] tracking-widest text-slate-400">
                    SCORE
                  </div>
                  <div className="font-display mt-1 text-lg font-bold text-cyan-300 sm:text-xl">
                    <AnimatedCounter value={lastResult.score} durationMs={760} />
                  </div>
                </div>
                <div className="rounded-md border border-slate-800 bg-slate-950/75 p-3">
                  <div className="font-mono text-[10px] tracking-widest text-slate-400">
                    ACCURACY
                  </div>
                  <div className="font-display mt-1 text-lg font-bold text-emerald-300 sm:text-xl">
                    <AnimatedCounter value={lastResult.accuracy} durationMs={640} suffix="%" />
                  </div>
                </div>
                <div className="rounded-md border border-slate-800 bg-slate-950/75 p-3">
                  <div className="font-mono text-[10px] tracking-widest text-slate-400">
                    TIME TAKEN
                  </div>
                  <div className="font-display tabular-nums mt-1 text-lg font-bold text-sky-300 sm:text-xl">
                    {formatDuration(lastResult.timeTakenSec)}
                  </div>
                </div>
                <div className="rounded-md border border-slate-800 bg-slate-950/75 p-3">
                  <div className="font-mono text-[10px] tracking-widest text-slate-400">
                    MISTAKES
                  </div>
                  <div
                    className={`font-display tabular-nums mt-1 text-lg font-bold sm:text-xl ${
                      (lastResult.mistakes ?? lastResult.totalCount - lastResult.correctCount) === 0
                        ? 'text-emerald-300'
                        : 'text-rose-300'
                    }`}
                  >
                    {lastResult.mistakes ?? Math.max(0, lastResult.totalCount - lastResult.correctCount)}
                  </div>
                </div>
                <div className="rounded-md border border-slate-800 bg-slate-950/75 p-3">
                  <div className="font-mono text-[10px] tracking-widest text-slate-400">
                    MAX COMBO
                  </div>
                  <div className="font-display tabular-nums mt-1 text-lg font-bold text-purple-300 sm:text-xl">
                    {lastResult.maxCombo}x
                  </div>
                </div>
                <div className="rounded-md border border-amber-400/35 bg-amber-950/25 p-3">
                  <div className="font-mono text-[10px] tracking-widest text-amber-200">
                    XP EARNED
                  </div>
                  <div className="font-display mt-1 text-lg font-bold text-amber-300 sm:text-xl">
                    <AnimatedCounter value={lastResult.xpEarned} durationMs={860} prefix="+" />
                  </div>
                </div>
              </div>

              {/* Boss extra telemetry */}
              {lastResult.missionId === 'boss' && (
                <div className="mt-3 flex flex-wrap justify-center gap-4 font-mono text-xs text-slate-300">
                  <span>
                    Integrity Left:{' '}
                    <strong className="text-cyan-300">
                      {lastResult.bossIntegrityRemaining ?? 0}%
                    </strong>
                  </span>
                  <span>
                    Ghost Progress:{' '}
                    <strong className="text-rose-300">
                      {lastResult.ghostProgressRemaining ?? 0}%
                    </strong>
                  </span>
                </div>
              )}

              {/* Operator Level Strip */}
              <div className="mt-5 w-full rounded-md border border-slate-800 bg-slate-950/60 px-4 py-3 text-left">
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="text-purple-300">
                    LVL {rank.level} // {rank.title}
                  </span>
                  <span className="text-slate-400">
                    {rank.currentXp} / {rank.nextLevelXp} XP
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-800">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(2, rank.progressPct)}%` }}
                    transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
                    className="bar-shimmer h-full bg-gradient-to-r from-cyan-400 to-purple-500"
                  />
                </div>
              </div>

              {/* Newly Unlocked Badges */}
              {lastResult.newlyUnlockedAchievements.length > 0 && (
                <div className="mt-5 w-full rounded-md border border-amber-400/40 bg-amber-500/10 p-3 text-left">
                  <div className="font-mono mb-2 text-[10px] font-bold tracking-widest text-amber-300 uppercase">
                    New Achievement(s) Unlocked
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {lastResult.newlyUnlockedAchievements.map((id) => {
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

              {/* Actions */}
              <div className="mt-6 flex w-full flex-col gap-2.5 sm:flex-row sm:justify-center">
                {isBossVictory ? (
                  <CyberButton
                    variant="amber"
                    size="lg"
                    onClick={() => navigate('campaign-complete')}
                    icon={<Crown className="h-4 w-4" />}
                  >
                    VIEW CAMPAIGN VICTORY
                  </CyberButton>
                ) : (
                  lastResult.passed &&
                  nextMission &&
                  canLaunchNext && (
                    <CyberButton
                      variant={nextMission.id === 'boss' ? 'danger' : 'cyan'}
                      size="lg"
                      onClick={() => startMission(nextMission.id)}
                      icon={<ArrowRight className="h-4 w-4" />}
                    >
                      {nextMission.id === 'boss'
                        ? 'ENTER FINAL BOSS'
                        : `NEXT: MISSION ${nextMission.number}`}
                    </CyberButton>
                  )
                )}

                <CyberButton
                  variant={lastResult.passed ? 'purple' : 'cyan'}
                  size="lg"
                  onClick={() => startMission(lastResult.missionId)}
                  icon={<RotateCcw className="h-4 w-4" />}
                >
                  {lastResult.passed ? 'REPLAY' : 'RETRY MISSION'}
                </CyberButton>

                <CyberButton
                  variant="ghost"
                  size="lg"
                  onClick={() => navigate('stats')}
                  icon={<BarChart3 className="h-4 w-4" />}
                >
                  STATS
                </CyberButton>

                <CyberButton
                  variant="ghost"
                  size="lg"
                  onClick={() => navigate('command-center')}
                  icon={<Home className="h-4 w-4" />}
                >
                  HUB
                </CyberButton>
              </div>
            </div>
          </GlassPanel>
        </motion.div>

        {/* Scenario Lessons Recap */}
        <GlassPanel accent="slate" padding="md" className="mt-5">
          <h2 className="font-display mb-3 text-xs font-bold tracking-widest text-slate-200 uppercase">
            Key Security Lessons Recap ({lastResult.correctCount}/{lastResult.totalCount} Passed)
          </h2>
          <div className="space-y-2.5">
            {lastResult.outcomes.map((out) => (
              <div
                key={out.scenarioId}
                className={`rounded-md border p-3 ${
                  out.correct
                    ? 'border-emerald-500/35 bg-emerald-500/8'
                    : 'border-rose-500/40 bg-rose-500/8'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {out.correct ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                    ) : (
                      <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                    )}
                    <span className="text-sm font-semibold text-white">{out.title}</span>
                  </div>
                  <span className="font-mono text-xs text-slate-300">
                    +{out.pointsEarned} PTS
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  <strong className="font-mono text-cyan-300 uppercase">Lesson Learned: </strong>
                  {out.keyTakeaway}
                </p>
                {!out.correct && out.commonMistakesExplanation && (
                  <p className="mt-1 text-xs leading-relaxed text-rose-200/90">
                    <strong className="font-mono text-rose-300 uppercase">Common Mistake: </strong>
                    {out.commonMistakesExplanation}
                  </p>
                )}
                {!out.correct && out.correctExplanation && (
                  <p className="mt-1 text-xs leading-relaxed text-emerald-200/90">
                    <strong className="font-mono text-emerald-300 uppercase">Why Correct: </strong>
                    {out.correctExplanation}
                  </p>
                )}
              </div>
            ))}
          </div>
        </GlassPanel>
      </div>
    </div>
  );
};
