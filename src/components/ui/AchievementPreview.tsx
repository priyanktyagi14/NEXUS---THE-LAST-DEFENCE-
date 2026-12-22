import { Award, ChevronRight, Lock, UserCheck } from 'lucide-react';
import React from 'react';
import { ACHIEVEMENTS, RARITY_STYLES } from '../../data/achievements';
import { useGame } from '../../state/GameContext';
import { audio } from '../../systems/audio';
import { getRankInfo } from '../../systems/scoring';
import { BadgeIcon } from './BadgeIcon';
import { CyberButton } from './CyberButton';
import { GlassPanel } from './GlassPanel';

export const AchievementPreview: React.FC = () => {
  const { state, navigate, setSettingsOpen } = useGame();
  const rank = getRankInfo(state.xp);
  const unlockedSet = new Set(state.unlockedAchievements);

  // Show up to 4 badges: unlocked first, then next upcoming locked badges
  const sortedPreview = [...ACHIEVEMENTS]
    .sort((a, b) => Number(unlockedSet.has(b.id)) - Number(unlockedSet.has(a.id)))
    .slice(0, 4);

  const badgePct = Math.round((state.unlockedAchievements.length / ACHIEVEMENTS.length) * 100);

  return (
    <GlassPanel accent="purple" corners padding="md" className="flex h-full flex-col justify-between gap-5">
      {/* Operator Identity */}
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-purple-400/60 bg-purple-500/18 text-purple-200 shadow-[0_0_20px_rgba(168,85,247,0.22)]">
              <UserCheck className="h-5 w-5" />
              <span className="absolute -right-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full border border-cyan-300/70 bg-[#050a18] font-display text-[10px] font-black text-cyan-200">
                {rank.level}
              </span>
            </div>
            <div className="min-w-0">
              <div className="font-mono text-[10px] tracking-[0.2em] text-purple-300 uppercase">
                Active Operator
              </div>
              <div className="font-display truncate text-base font-bold tracking-wide text-white">
                {state.playerName}
              </div>
              <div className="font-mono truncate text-[11px] text-cyan-300">
                {rank.title}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              audio.playClick();
              setSettingsOpen(true);
            }}
            className="shrink-0 cursor-pointer rounded border border-slate-700/80 bg-slate-900/65 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider text-slate-300 uppercase transition hover:border-cyan-400/60 hover:text-cyan-200"
          >
            Edit
          </button>
        </div>

        {/* XP Bar */}
        <div className="mt-4 rounded-md border border-slate-800/80 bg-slate-950/60 p-3">
          <div className="mb-1.5 flex items-center justify-between font-mono text-[10px]">
            <span className="text-slate-300">
              <strong className="text-cyan-300">{state.xp.toLocaleString()}</strong> TOTAL XP
            </span>
            <span className="text-slate-400">
              LVL {rank.level + 1} IN {rank.nextLevelXp - rank.currentXp} XP
            </span>
          </div>
          <div className="bar-shimmer h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 transition-all duration-500"
              style={{ width: `${Math.max(4, rank.progressPct)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Achievement Preview Grid */}
      <div className="border-t border-slate-800/80 pt-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-amber-300" />
            <h3 className="font-display text-xs font-bold tracking-wider text-white uppercase">
              Achievement Preview
            </h3>
          </div>
          <span className="font-mono text-[11px] font-semibold text-amber-300">
            {state.unlockedAchievements.length}/{ACHIEVEMENTS.length} ({badgePct}%)
          </span>
        </div>

        <div className="flex flex-col gap-2">
          {sortedPreview.map((badge) => {
            const unlocked = unlockedSet.has(badge.id);
            return (
              <button
                key={badge.id}
                type="button"
                onClick={() => {
                  audio.playClick();
                  navigate('achievements');
                }}
                className={[
                  'flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-md border px-3 py-2 text-left transition-all',
                  unlocked
                    ? 'border-amber-400/45 bg-amber-500/10 hover:border-amber-300/75'
                    : 'border-slate-800/90 bg-slate-950/60 opacity-85 hover:border-slate-600 hover:opacity-100',
                ].join(' ')}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded border ${
                      unlocked
                        ? 'border-amber-400/55 bg-amber-500/15'
                        : 'border-slate-800 bg-slate-900/70'
                    }`}
                  >
                    {unlocked ? (
                      <BadgeIcon icon={badge.icon} unlocked className="h-4 w-4" />
                    ) : (
                      <Lock className="h-3.5 w-3.5 text-slate-600" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="font-display truncate text-[11px] font-bold tracking-wide text-slate-100">
                      {badge.title}
                    </div>
                    <div className="font-mono text-[9px] text-slate-400">
                      +{badge.xpReward} XP
                    </div>
                  </div>
                </div>
                <span
                  className={`font-mono shrink-0 rounded border px-1.5 py-0.5 text-[8px] font-bold uppercase ${RARITY_STYLES[badge.rarity]}`}
                >
                  {badge.rarity}
                </span>
              </button>
            );
          })}
        </div>

        <CyberButton
          variant="amber"
          size="sm"
          fullWidth
          className="mt-4"
          onClick={() => navigate('achievements')}
          icon={<ChevronRight className="h-3.5 w-3.5" />}
        >
          OPEN BADGE VAULT
        </CyberButton>
      </div>
    </GlassPanel>
  );
};
