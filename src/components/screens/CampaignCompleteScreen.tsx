import { motion } from 'framer-motion';
import { Award, BarChart3, Crown, Home, Play, ShieldCheck, Star, Target, Zap } from 'lucide-react';
import React from 'react';
import { ACHIEVEMENTS } from '../../data/achievements';
import { MISSIONS } from '../../data/missions';
import { useGame } from '../../state/GameContext';
import { getCampaignStats } from '../../systems/progression';
import { formatDuration, getRankInfo } from '../../systems/scoring';
import { AnimatedCounter } from '../ui/AnimatedCounter';
import { CyberButton } from '../ui/CyberButton';
import { GlassPanel } from '../ui/GlassPanel';

export const CampaignCompleteScreen: React.FC = () => {
  const { state, navigate, startMission } = useGame();
  const stats = getCampaignStats(state);
  const rank = getRankInfo(state.xp);

  const masteryLabel =
    stats.avgAccuracy >= 90
      ? 'LEGENDARY GUARDIAN'
      : stats.avgAccuracy >= 75
        ? 'ELITE SENTINEL'
        : 'DEFENDER OF NEXUS';

  return (
    <div className="relative z-10 min-h-[100dvh] px-4 py-8 safe-top safe-bottom sm:px-6">
      <div className="mx-auto max-w-4xl">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45 }}
        >
          <GlassPanel accent="cyan" corners padding="lg" className="text-center">
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full border border-amber-400/70 bg-amber-500/15 shadow-[0_0_36px_rgba(245,158,11,0.28)]">
              <Crown className="h-10 w-10 text-amber-300" />
            </div>

            <div className="font-mono text-xs font-bold tracking-[0.28em] text-emerald-300 uppercase">
              THE GHOST PROTOCOL // NEUTRALIZED
            </div>

            <h1
              className="font-display mt-2 text-3xl font-black tracking-wider text-white sm:text-5xl"
              style={{ textShadow: '0 0 28px rgba(0,240,255,0.28)' }}
            >
              NEXUS SAVED
            </h1>

            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Against hidden instructions, rogue permissions, synthetic deepfakes, insecure AI code,
              and poisoned memory—you held every line and restored digital trust for 2049.
            </p>

            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-cyan-400/50 bg-cyan-500/12 px-4 py-1 font-mono text-xs font-bold text-cyan-200">
              <ShieldCheck className="h-4 w-4" />
              RATING: {masteryLabel} • LVL {rank.level} ({rank.title})
            </div>

            {/* Campaign Totals */}
            <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-md border border-slate-800 bg-slate-950/75 p-3.5">
                <div className="flex items-center justify-center gap-1.5 font-mono text-[10px] text-slate-300">
                  <Target className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                  <span>CAMPAIGN SCORE</span>
                </div>
                <div className="font-display mt-1.5 text-lg font-bold text-cyan-200 sm:text-xl">
                  <AnimatedCounter value={stats.totalBestScore} durationMs={900} />
                </div>
              </div>
              <div className="rounded-md border border-slate-800 bg-slate-950/75 p-3.5">
                <div className="flex items-center justify-center gap-1.5 font-mono text-[10px] text-slate-300">
                  <Zap className="h-4 w-4 text-purple-300" aria-hidden="true" />
                  <span>TOTAL XP</span>
                </div>
                <div className="font-display mt-1.5 text-lg font-bold text-purple-200 sm:text-xl">
                  <AnimatedCounter value={state.xp} durationMs={950} />
                </div>
              </div>
              <div className="rounded-md border border-slate-800 bg-slate-950/75 p-3.5">
                <div className="flex items-center justify-center gap-1.5 font-mono text-[10px] text-slate-300">
                  <Star className="h-4 w-4 text-amber-300" aria-hidden="true" />
                  <span>MASTERY STARS</span>
                </div>
                <div className="font-display tabular-nums mt-1.5 text-lg font-bold text-amber-200 sm:text-xl">
                  {stats.totalStars} / {stats.maxStars}
                </div>
              </div>
              <div className="rounded-md border border-slate-800 bg-slate-950/75 p-3.5">
                <div className="flex items-center justify-center gap-1.5 font-mono text-[10px] text-slate-300">
                  <Award className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                  <span>BADGES</span>
                </div>
                <div className="font-display tabular-nums mt-1.5 text-lg font-bold text-emerald-200 sm:text-xl">
                  {state.unlockedAchievements.length} / {ACHIEVEMENTS.length}
                </div>
              </div>
            </div>

            {/* Per-Mission Breakdown */}
            <div className="mt-6 grid gap-2 text-left sm:grid-cols-2">
              {MISSIONS.map((m) => {
                const prog = state.missions[m.id];
                return (
                  <div
                    key={m.id}
                    className="flex items-center justify-between rounded-md border border-slate-800 bg-slate-950/60 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] text-cyan-400">
                        {m.id === 'boss' ? 'FINAL BOSS' : `MISSION ${m.number}`}
                      </div>
                      <div className="truncate text-xs font-semibold text-white">{m.title}</div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <div className="flex gap-0.5">
                        {[0, 1, 2].map((i) => (
                          <Star
                            key={i}
                            className={`h-3.5 w-3.5 ${
                              i < prog.bestStars
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-700'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="font-mono text-[11px] text-slate-300">
                        {prog.bestScore.toLocaleString()}
                      </span>
                      {prog.bestTimeSec && (
                        <span className="font-mono hidden text-[10px] text-sky-300 sm:inline">
                          {formatDuration(prog.bestTimeSec)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <CyberButton
                variant="cyan"
                size="lg"
                onClick={() => navigate('mission-select')}
                icon={<Play className="h-4 w-4 fill-current" />}
              >
                REPLAY FOR 3 STARS
              </CyberButton>
              <CyberButton
                variant="amber"
                size="lg"
                onClick={() => navigate('achievements')}
                icon={<Award className="h-4 w-4" />}
              >
                BADGE VAULT
              </CyberButton>
              <CyberButton
                variant="purple"
                size="lg"
                onClick={() => navigate('stats')}
                icon={<BarChart3 className="h-4 w-4" />}
              >
                STATS
              </CyberButton>
              <CyberButton
                variant="ghost"
                size="lg"
                onClick={() => startMission('boss')}
                icon={<Crown className="h-4 w-4" />}
              >
                REMATCH BOSS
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
          </GlassPanel>
        </motion.div>
      </div>
    </div>
  );
};
