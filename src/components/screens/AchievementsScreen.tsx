import { motion } from 'framer-motion';
import React, { useState } from 'react';
import { ACHIEVEMENTS, RARITY_STYLES } from '../../data/achievements';
import { useGame } from '../../state/GameContext';
import { audio } from '../../systems/audio';
import { BadgeIcon } from '../ui/BadgeIcon';
import { GlassPanel } from '../ui/GlassPanel';
import { NavHeader } from '../ui/NavHeader';

export const AchievementsScreen: React.FC = () => {
  const { state } = useGame();
  const [filter, setFilter] = useState<'ALL' | 'UNLOCKED' | 'LOCKED'>('ALL');

  const unlockedSet = new Set(state.unlockedAchievements);
  const filtered = ACHIEVEMENTS.filter((a) => {
    if (filter === 'UNLOCKED') return unlockedSet.has(a.id);
    if (filter === 'LOCKED') return !unlockedSet.has(a.id);
    return true;
  });

  const pct = Math.round((state.unlockedAchievements.length / ACHIEVEMENTS.length) * 100);

  return (
    <div className="relative z-10 min-h-[100dvh] pb-14 safe-bottom">
      <NavHeader active="achievements" subtitle="Service Record & Vault" />

      <main className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-amber-500/25 pb-5">
          <div>
            <div className="font-mono text-[10px] tracking-[0.22em] text-amber-300 uppercase">
              Operator: {state.playerName} // {state.unlockedAchievements.length} of{' '}
              {ACHIEVEMENTS.length} Unlocked ({pct}%)
            </div>
            <h1 className="font-display mt-1 text-2xl font-black tracking-wider text-white sm:text-3xl">
              ACHIEVEMENT VAULT
            </h1>
          </div>

          <div className="flex gap-1.5">
            {(['ALL', 'UNLOCKED', 'LOCKED'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  audio.playClick();
                  setFilter(tab);
                }}
                className={`font-mono cursor-pointer rounded border px-3 py-1.5 text-[11px] font-bold tracking-wider transition ${
                  filter === tab
                    ? 'border-amber-400/70 bg-amber-500/18 text-amber-200'
                    : 'border-slate-700/80 bg-slate-900/60 text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Progress Bar */}
        <GlassPanel accent="amber" padding="sm" className="mb-5">
          <div className="flex items-center justify-between font-mono text-xs text-slate-300">
            <span>COLLECTION COMPLETION</span>
            <span className="font-bold text-amber-300">{pct}%</span>
          </div>
          <div className="bar-shimmer mt-2 h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full bg-gradient-to-r from-amber-400 via-purple-400 to-cyan-400 transition-all duration-500"
              style={{ width: `${Math.max(2, pct)}%` }}
            />
          </div>
        </GlassPanel>

        {/* Badge Grid */}
        {filtered.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((badge, idx) => {
              const unlocked = unlockedSet.has(badge.id);
              return (
                <motion.div
                  key={badge.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.03 }}
                >
                  <GlassPanel
                    accent={unlocked ? 'amber' : 'slate'}
                    className={`h-full transition-all ${unlocked ? 'opacity-100' : 'opacity-65'}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-lg border ${
                          unlocked
                            ? 'border-amber-400/60 bg-amber-500/15 shadow-[0_0_16px_rgba(245,158,11,0.18)]'
                            : 'border-slate-700 bg-slate-950/70'
                        }`}
                      >
                        <BadgeIcon icon={badge.icon} unlocked={unlocked} />
                      </div>
                      <span
                        className={`font-mono rounded border px-2 py-0.5 text-[9px] font-bold uppercase ${RARITY_STYLES[badge.rarity]}`}
                      >
                        {badge.rarity}
                      </span>
                    </div>

                    <h2 className="font-display mt-4 text-sm font-bold tracking-wide text-white">
                      {badge.title}
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                      {badge.description}
                    </p>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3 font-mono text-[10px]">
                      <span className="text-slate-400">{badge.category}</span>
                      <span className={unlocked ? 'font-bold text-emerald-300' : 'text-slate-400'}>
                        {unlocked
                          ? `UNLOCKED • +${badge.xpReward} XP`
                          : `LOCKED • ${badge.xpReward} XP`}
                      </span>
                    </div>
                  </GlassPanel>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <GlassPanel accent="slate" padding="lg" className="text-center">
            <p className="font-mono text-xs text-slate-400 uppercase">
              No achievements found for filter: {filter}. Complete missions to unlock badges.
            </p>
          </GlassPanel>
        )}
      </main>
    </div>
  );
};
