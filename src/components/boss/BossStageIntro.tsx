import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  Code2,
  Database,
  Eye,
  Fingerprint,
  Lock,
  Shield,
  Skull,
  Sparkles,
  Timer,
  Wrench,
  Zap,
} from 'lucide-react';
import React from 'react';
import type { BossStageMeta } from '../../data/bossScenarios';
import { MISSION_BRIEFINGS } from '../../data/missionBriefings';
import { useGame } from '../../state/GameContext';
import { getRankInfo } from '../../systems/scoring';
import { CyberButton } from '../ui/CyberButton';
import { GlassPanel } from '../ui/GlassPanel';
import { GlitchText } from '../ui/GlitchText';
import { NexusCore } from '../ui/NexusCore';

interface BossStageIntroProps {
  stages: BossStageMeta[];
  startingRepairCharges: number;
  startingTimeLocks: number;
  masteredCount: number;
  onEngage: () => void;
  onBack: () => void;
}

function renderStageIcon(waveNumber: number, className = 'h-4 w-4') {
  switch (waveNumber) {
    case 1:
      return <Eye className={className} />;
    case 2:
      return <Lock className={className} />;
    case 3:
      return <Fingerprint className={className} />;
    case 4:
      return <Code2 className={className} />;
    case 5:
    default:
      return <Database className={className} />;
  }
}

export const BossStageIntro: React.FC<BossStageIntroProps> = ({
  stages,
  startingRepairCharges,
  startingTimeLocks,
  masteredCount,
  onEngage,
  onBack,
}) => {
  const { state } = useGame();
  const rank = getRankInfo(state.xp);
  const diff = state.settings.difficulty.toUpperCase();

  return (
    <div className="relative z-10 mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Dramatic Hazard Ribbon */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-md border border-rose-500/55 bg-rose-950/45 px-4 py-2 font-mono text-[11px] font-bold tracking-[0.22em] text-rose-200 uppercase"
        style={{
          backgroundImage:
            'repeating-linear-gradient(-45deg, rgba(255,51,85,0.09), rgba(255,51,85,0.09) 12px, transparent 12px, transparent 24px)',
        }}
      >
        <span className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 animate-pulse text-rose-400" />
          OMEGA ALERT // CRITICAL SYSTEM BREACH IN PROGRESS
        </span>
        <span className="text-rose-300">DIFFICULTY: {diff}</span>
      </motion.div>

      <GlassPanel
        accent="red"
        corners
        padding="lg"
        className="relative overflow-hidden shadow-[0_0_60px_rgba(255,51,85,0.2)]"
      >
        {/* Top Hero: Massive Animated NEXUS Core + Story */}
        <div className="flex flex-col items-center gap-8 lg:flex-row lg:items-center lg:gap-10">
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex shrink-0 flex-col items-center"
          >
            <NexusCore mode="critical" size="xl" />
            <div className="mt-3 flex items-center gap-2 rounded-full border border-rose-500/55 bg-slate-950/85 px-3 py-1 font-mono text-[10px] font-bold tracking-[0.2em] text-rose-300 uppercase">
              <span className="h-2 w-2 animate-ping rounded-full bg-rose-500" />
              CORE UNDER SIEGE // 70% BREACHED
            </div>
          </motion.div>

          <div className="flex-1 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 rounded border border-rose-500/45 bg-rose-500/15 px-3 py-1 font-mono text-[10px] font-bold tracking-[0.24em] text-rose-200 uppercase">
              <Skull className="h-3.5 w-3.5" />
              PHASE 06 // FINAL BOSS ENCOUNTER
            </div>

            <h1 className="font-display mt-3 text-3xl font-black tracking-wider text-white sm:text-5xl">
              <GlitchText text="THE GHOST PROTOCOL" intense />
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
              This is the final challenge! THE GHOST is sending five tricky attacks at NEMO — a
              hidden-instruction email, an AI helper with too much access, a fake video call, an
              unsafe line of code, and false recovery notes. You already know how to beat every one
              of them!
            </p>

            {/* Beginner-Friendly 5-Point Briefing Summary */}
            <div className="mt-4 grid gap-2 text-left sm:grid-cols-2">
              <div className="rounded-md border border-slate-800/90 bg-slate-950/70 p-2.5">
                <div className="font-mono text-[10px] font-bold tracking-wider text-cyan-300 uppercase">
                  1. What Is Happening?
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-200">
                  {MISSION_BRIEFINGS.boss.whatsHappening}
                </p>
              </div>
              <div className="rounded-md border border-slate-800/90 bg-slate-950/70 p-2.5">
                <div className="font-mono text-[10px] font-bold tracking-wider text-rose-300 uppercase">
                  2. Why Is It Dangerous?
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-200">
                  {MISSION_BRIEFINGS.boss.whyItMatters}
                </p>
              </div>
              <div className="rounded-md border border-slate-800/90 bg-slate-950/70 p-2.5">
                <div className="font-mono text-[10px] font-bold tracking-wider text-emerald-300 uppercase">
                  3. What Should You Do?
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-200">
                  {MISSION_BRIEFINGS.boss.yourGoal}
                </p>
              </div>
              <div className="rounded-md border border-amber-500/35 bg-amber-500/8 p-2.5">
                <div className="font-mono text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                  4–5. Controls &amp; Stakes
                </div>
                <p className="mt-1 text-xs leading-relaxed text-amber-50/95">
                  Use <strong>HEAL NEMO</strong>, <strong>PAUSE TIMER</strong>, and{' '}
                  <strong>Hint</strong> anytime. Mistakes lower core health — hit 0% and you can
                  retry immediately!
                </p>
              </div>
            </div>

            {/* Player Progression Loadout Summary */}
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-md border border-purple-500/35 bg-slate-950/75 p-2.5 text-left">
                <div className="flex items-center gap-1 font-mono text-[9px] text-purple-300">
                  <Zap className="h-3 w-3" /> YOUR RANK
                </div>
                <div className="font-display mt-0.5 text-sm font-bold text-white">
                  LVL {rank.level}
                </div>
                <div className="truncate font-mono text-[9px] text-slate-400">{rank.title}</div>
              </div>

              <div className="rounded-md border border-amber-500/35 bg-slate-950/75 p-2.5 text-left">
                <div className="flex items-center gap-1 font-mono text-[9px] text-amber-300">
                  <Sparkles className="h-3 w-3" /> MASTERED
                </div>
                <div className="font-display mt-0.5 text-sm font-bold text-white">
                  {masteredCount} / 5
                </div>
                <div className="font-mono text-[9px] text-slate-400">3★ BONUS READY</div>
              </div>

              <div className="rounded-md border border-emerald-500/35 bg-slate-950/75 p-2.5 text-left">
                <div className="flex items-center gap-1 font-mono text-[9px] text-emerald-300">
                  <Wrench className="h-3 w-3" /> HEALTH FIXES
                </div>
                <div className="font-display mt-0.5 text-sm font-bold text-white">
                  {startingRepairCharges}x
                </div>
                <div className="font-mono text-[9px] text-slate-400">+22% HEALTH</div>
              </div>

              <div className="rounded-md border border-cyan-500/35 bg-slate-950/75 p-2.5 text-left">
                <div className="flex items-center gap-1 font-mono text-[9px] text-cyan-300">
                  <Timer className="h-3 w-3" /> TIMER PAUSES
                </div>
                <div className="font-display mt-0.5 text-sm font-bold text-white">
                  {startingTimeLocks}x
                </div>
                <div className="font-mono text-[9px] text-slate-400">+12s EXTRA TIME</div>
              </div>
            </div>
          </div>
        </div>

        {/* 5-Stage Coordinated Attack Sequence Preview */}
        <div className="mt-8 border-t border-rose-500/25 pt-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-bold tracking-[0.2em] text-rose-300 uppercase">
              Incoming Attack Sequence // 5 Vectors
            </span>
            <span className="font-mono text-[10px] text-slate-400">
              Correct hits push THE GHOST back • Mistakes accelerate core failure
            </span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            {stages.map((stage, idx) => {
              const prog = state.missions[stage.linkedMissionId];
              const mastered = prog?.bestStars >= 3;
              return (
                <motion.div
                  key={stage.waveNumber}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.12 + idx * 0.06 }}
                  className="flex flex-col justify-between rounded-md border border-slate-700/75 bg-slate-950/75 p-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-[10px] font-bold text-rose-300">
                        0{stage.waveNumber}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                          stage.timedSurge
                            ? 'border-rose-500/55 bg-rose-500/18 text-rose-200'
                            : 'border-cyan-500/40 bg-cyan-500/12 text-cyan-200'
                        }`}
                      >
                        {stage.timedSurge ? <Clock className="h-2.5 w-2.5" /> : <Shield className="h-2.5 w-2.5" />}
                        {stage.timedSurge ? 'SURGE' : 'TACTICAL'}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center gap-1.5 text-white">
                      {renderStageIcon(stage.waveNumber, 'h-4 w-4 shrink-0 text-rose-300')}
                      <span className="font-display text-[11px] font-bold leading-tight">
                        {stage.fullTitle}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-slate-800/90 pt-2 font-mono text-[9px]">
                    <span className="truncate text-slate-400">{stage.moduleName}</span>
                    {mastered ? (
                      <span className="shrink-0 font-bold text-amber-300">MASTERED</span>
                    ) : (
                      <span className="shrink-0 text-emerald-300">ONLINE</span>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Actions */}
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CyberButton
            variant="ghost"
            size="md"
            onClick={onBack}
            icon={<ArrowLeft className="h-4 w-4" />}
          >
            MISSION MAP
          </CyberButton>

          <CyberButton
            variant="danger"
            size="lg"
            onClick={onEngage}
            icon={<Skull className="h-5 w-5" />}
            className="shadow-[0_0_28px_rgba(255,51,85,0.45)]"
          >
            INITIATE DEFENSE
          </CyberButton>
        </div>
      </GlassPanel>
    </div>
  );
};
