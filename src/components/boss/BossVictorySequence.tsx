import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  CheckCircle2,
  Clock,
  Crown,
  Home,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Zap,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { getAchievementById, RARITY_STYLES } from '../../data/achievements';
import { audio } from '../../systems/audio';
import { getRankInfo } from '../../systems/scoring';
import type { MissionResult } from '../../types/game';
import { AnimatedCounter } from '../ui/AnimatedCounter';
import { CyberButton } from '../ui/CyberButton';
import { GlassPanel } from '../ui/GlassPanel';
import { NexusCore, type NexusCoreMode } from '../ui/NexusCore';

interface BossVictorySequenceProps {
  result: MissionResult;
  totalPlayerXp: number;
  onCampaignVictory: () => void;
  onRematch: () => void;
  onCommandCenter: () => void;
}

const RECOVERY_STEPS = [
  {
    id: 'purge',
    label: 'PURGING GHOST INTRUSION NODES',
    detail: 'Isolating rogue relays and terminating active command hijacks...',
    coreMode: 'alert' as NexusCoreMode,
  },
  {
    id: 'seal',
    label: 'SEALING ALL FIVE ATTACK VECTORS',
    detail: 'Prompt firewall, least privilege, identity, code, and memory locks engaged.',
    coreMode: 'nominal' as NexusCoreMode,
  },
  {
    id: 'restore',
    label: 'NEXUS SYSTEM RECOVERY COMPLETE',
    detail: 'Cryptographic trust verified. THE GHOST PROTOCOL permanently neutralized.',
    coreMode: 'purified' as NexusCoreMode,
  },
];

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${String(s).padStart(2, '0')}s` : `${s}s`;
}

export const BossVictorySequence: React.FC<BossVictorySequenceProps> = ({
  result,
  totalPlayerXp,
  onCampaignVictory,
  onRematch,
  onCommandCenter,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [showSummary, setShowSummary] = useState(false);

  useEffect(() => {
    audio.playVictoryPurge();
    const t1 = window.setTimeout(() => setStepIdx(1), 1100);
    const t2 = window.setTimeout(() => setStepIdx(2), 2200);
    const t3 = window.setTimeout(() => setShowSummary(true), 3300);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, []);

  const currentStep = RECOVERY_STEPS[stepIdx];
  const rank = getRankInfo(totalPlayerXp);
  const finalAchievement = getAchievementById('ghost-breaker');
  const otherAchievements = result.newlyUnlockedAchievements
    .filter((id) => id !== 'ghost-breaker')
    .map((id) => getAchievementById(id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));
  const newlyUnlockedGhostBreaker = result.newlyUnlockedAchievements.includes('ghost-breaker');

  return (
    <div className="relative z-10 mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <AnimatePresence mode="wait">
        {!showSummary ? (
          <motion.div
            key="cinematic-recovery"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.35 }}
            className="flex min-h-[75vh] flex-col items-center justify-center text-center"
          >
            {/* Expanding emerald purification shockwave */}
            <motion.div
              key={currentStep.id}
              initial={{ scale: 0.6, opacity: 0.8 }}
              animate={{ scale: 2.2, opacity: 0 }}
              transition={{ duration: 1.05, ease: 'easeOut' }}
              className={`pointer-events-none fixed h-48 w-48 rounded-full border-2 ${
                stepIdx === 2
                  ? 'border-emerald-400'
                  : stepIdx === 1
                    ? 'border-cyan-400'
                    : 'border-pink-400'
              }`}
            />

            <NexusCore mode={currentStep.coreMode} size="xl" />

            <motion.div
              key={`label-${currentStep.id}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="mt-8"
            >
              <div className="font-mono text-xs font-bold tracking-[0.28em] text-emerald-300 uppercase">
                SYSTEM RECOVERY // PHASE {stepIdx + 1} OF 3
              </div>
              <h2 className="font-display mt-2 text-2xl font-black tracking-wider text-white sm:text-4xl">
                {currentStep.label}
              </h2>
              <p className="mx-auto mt-2 max-w-xl text-sm text-slate-300">
                {currentStep.detail}
              </p>
            </motion.div>

            {/* Step progress indicators */}
            <div className="mt-6 flex items-center gap-2">
              {RECOVERY_STEPS.map((s, idx) => (
                <div
                  key={s.id}
                  className={`h-1.5 w-16 rounded-full transition-all duration-500 ${
                    idx <= stepIdx
                      ? idx === 2
                        ? 'bg-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.7)]'
                        : 'bg-cyan-400 shadow-[0_0_10px_rgba(0,240,255,0.6)]'
                      : 'bg-slate-800'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowSummary(true)}
              className="mt-6 cursor-pointer font-mono text-[11px] tracking-widest text-slate-400 uppercase transition hover:text-cyan-200"
            >
              Skip Sequence →
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="victory-summary"
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <GlassPanel
              accent="emerald"
              corners
              padding="lg"
              className="shadow-[0_0_60px_rgba(16,185,129,0.2)]"
            >
              <div className="flex flex-col items-center text-center">
                <NexusCore mode="purified" size="md" />

                <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-400/60 bg-emerald-500/18 px-3.5 py-1 font-mono text-[11px] font-bold tracking-[0.24em] text-emerald-200 uppercase">
                  <ShieldCheck className="h-4 w-4" />
                  THE GHOST PROTOCOL // ERADICATED
                </div>

                <h1
                  className="font-display mt-3 text-3xl font-black tracking-wider text-white sm:text-5xl"
                  style={{ textShadow: '0 0 28px rgba(16,185,129,0.35)' }}
                >
                  NEXUS RECOVERED
                </h1>

                <p className="mt-2 max-w-2xl text-sm text-slate-300">
                  Every coordinated attack vector has been neutralized. System core stability is
                  restored and all AI subsystems are back under verified human defense.
                </p>

                {/* Stars */}
                <div className="mt-4 flex items-center gap-2">
                  {[0, 1, 2].map((i) => (
                    <motion.div
                      key={i}
                      initial={{ scale: 0, rotate: -25 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ delay: 0.15 + i * 0.12 }}
                    >
                      <Star
                        className={`h-8 w-8 ${
                          i < result.stars
                            ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_10px_rgba(245,158,11,0.65)]'
                            : 'text-slate-700'
                        }`}
                      />
                    </motion.div>
                  ))}
                </div>

                {result.isNewBest && (
                  <div className="mt-3 rounded-full border border-cyan-400/50 bg-cyan-500/15 px-3 py-0.5 font-mono text-[10px] font-bold tracking-widest text-cyan-200 uppercase">
                    ★ New Personal Best Score
                  </div>
                )}

                {/* Required Victory Metrics Grid */}
                <div className="mt-6 grid w-full grid-cols-2 gap-3 sm:grid-cols-5">
                  <div className="rounded-md border border-slate-800 bg-slate-950/75 p-3">
                    <div className="flex items-center justify-center gap-1 font-mono text-[9px] tracking-widest text-slate-300">
                      <Target className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                      <span>FINAL SCORE</span>
                    </div>
                    <div className="font-display mt-1.5 text-lg font-black text-cyan-300 sm:text-xl">
                      <AnimatedCounter value={result.score} durationMs={860} />
                    </div>
                  </div>
                  <div className="rounded-md border border-slate-800 bg-slate-950/75 p-3">
                    <div className="flex items-center justify-center gap-1 font-mono text-[9px] tracking-widest text-slate-300">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      <span>INTEGRITY LEFT</span>
                    </div>
                    <div className="font-display mt-1.5 text-lg font-black text-emerald-300 sm:text-xl">
                      <AnimatedCounter value={result.bossIntegrityRemaining ?? 0} durationMs={720} suffix="%" />
                    </div>
                  </div>
                  <div className="rounded-md border border-slate-800 bg-slate-950/75 p-3">
                    <div className="flex items-center justify-center gap-1 font-mono text-[9px] tracking-widest text-slate-300">
                      <CheckCircle2 className="h-3.5 w-3.5 text-purple-400" aria-hidden="true" />
                      <span>ACCURACY</span>
                    </div>
                    <div className="font-display mt-1.5 text-lg font-black text-purple-300 sm:text-xl">
                      <AnimatedCounter value={result.accuracy} durationMs={680} suffix="%" />
                    </div>
                  </div>
                  <div className="rounded-md border border-slate-800 bg-slate-950/75 p-3">
                    <div className="flex items-center justify-center gap-1 font-mono text-[9px] tracking-widest text-slate-300">
                      <Clock className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                      <span>COMPLETION TIME</span>
                    </div>
                    <div className="font-display tabular-nums mt-1.5 text-lg font-black text-sky-300 sm:text-xl">
                      {formatTime(result.timeTakenSec)}
                    </div>
                  </div>
                  <div className="rounded-md border border-amber-400/35 bg-amber-950/25 p-3">
                    <div className="flex items-center justify-center gap-1 font-mono text-[9px] tracking-widest text-amber-200">
                      <Zap className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                      <span>XP EARNED</span>
                    </div>
                    <div className="font-display mt-1.5 text-lg font-black text-amber-300 sm:text-xl">
                      <AnimatedCounter value={result.xpEarned} durationMs={920} prefix="+" />
                    </div>
                  </div>
                </div>

                {/* Final Achievement Spotlight */}
                {finalAchievement && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.35 }}
                    className="mt-6 w-full rounded-lg border border-amber-400/60 bg-gradient-to-r from-amber-500/15 via-slate-950/85 to-purple-500/15 p-4 text-left"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-3.5">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-amber-400/70 bg-amber-500/20 text-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.35)]">
                          <Crown className="h-6 w-6" />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-amber-300 uppercase">
                              {newlyUnlockedGhostBreaker
                                ? 'FINAL ACHIEVEMENT UNLOCKED'
                                : 'FINAL ACHIEVEMENT EARNED'}
                            </span>
                            <span
                              className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold ${RARITY_STYLES[finalAchievement.rarity]}`}
                            >
                              {finalAchievement.rarity}
                            </span>
                          </div>
                          <div className="font-display text-lg font-black tracking-wide text-white">
                            {finalAchievement.title}
                          </div>
                          <p className="text-xs text-slate-300">{finalAchievement.description}</p>
                        </div>
                      </div>
                      <div className="shrink-0 font-mono text-sm font-black text-amber-300">
                        +{finalAchievement.xpReward} XP
                      </div>
                    </div>

                    {otherAchievements.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2 border-t border-amber-400/25 pt-3">
                        <span className="flex items-center gap-1 font-mono text-[10px] text-amber-200/80 uppercase">
                          <Sparkles className="h-3 w-3" /> Also Unlocked:
                        </span>
                        {otherAchievements.map((ach) => (
                          <span
                            key={ach.id}
                            className="inline-flex items-center gap-1 rounded border border-purple-400/50 bg-purple-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-purple-200"
                          >
                            <Award className="h-3 w-3" />
                            {ach.title} (+{ach.xpReward} XP)
                          </span>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}

                {/* Rank Progress Bar */}
                <div className="mt-4 w-full rounded-md border border-slate-800 bg-slate-950/65 px-4 py-3 text-left">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="font-bold text-purple-300">
                      LVL {rank.level} // {rank.title}
                    </span>
                    <span className="text-slate-400">
                      {rank.currentXp} / {rank.nextLevelXp} XP
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-purple-500"
                      style={{ width: `${rank.progressPct}%` }}
                    />
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="mt-6 flex w-full flex-col gap-2.5 sm:flex-row sm:justify-center">
                  <CyberButton
                    variant="amber"
                    size="lg"
                    onClick={onCampaignVictory}
                    icon={<Crown className="h-4 w-4" />}
                  >
                    VIEW CAMPAIGN VICTORY
                  </CyberButton>
                  <CyberButton
                    variant="cyan"
                    size="lg"
                    onClick={onRematch}
                    icon={<RotateCcw className="h-4 w-4" />}
                  >
                    REMATCH BOSS
                  </CyberButton>
                  <CyberButton
                    variant="ghost"
                    size="lg"
                    onClick={onCommandCenter}
                    icon={<Home className="h-4 w-4" />}
                  >
                    COMMAND CENTER
                  </CyberButton>
                </div>
              </div>
            </GlassPanel>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
