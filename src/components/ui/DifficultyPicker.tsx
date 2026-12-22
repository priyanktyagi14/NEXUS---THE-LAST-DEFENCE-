import React from 'react';
import { DIFFICULTY_LIST } from '../../data/missions';
import { useGame } from '../../state/GameContext';
import type { DifficultyId } from '../../types/game';

interface DifficultyPickerProps {
  compact?: boolean;
}

const ACCENT_STYLES: Record<DifficultyId, { active: string; idle: string }> = {
  cadet: {
    active: 'border-emerald-400/80 bg-emerald-500/18 text-emerald-200',
    idle: 'border-slate-700/70 bg-slate-900/50 text-slate-400 hover:border-emerald-400/40 hover:text-emerald-200',
  },
  sentinel: {
    active: 'border-cyan-400/80 bg-cyan-500/18 text-cyan-200',
    idle: 'border-slate-700/70 bg-slate-900/50 text-slate-400 hover:border-cyan-400/40 hover:text-cyan-200',
  },
  'zero-day': {
    active: 'border-rose-500/80 bg-rose-500/20 text-rose-200',
    idle: 'border-slate-700/70 bg-slate-900/50 text-slate-400 hover:border-rose-500/40 hover:text-rose-200',
  },
};

export const DifficultyPicker: React.FC<DifficultyPickerProps> = ({ compact = false }) => {
  const { state, setDifficulty } = useGame();
  const current = state.settings.difficulty;

  return (
    <div className="flex flex-col gap-2">
      <div className="font-mono text-[10px] tracking-widest text-slate-400 uppercase">
        Defense Clearance / Difficulty
      </div>
      <div className="grid grid-cols-3 gap-2">
        {DIFFICULTY_LIST.map((diff) => {
          const isActive = current === diff.id;
          return (
            <button
              key={diff.id}
              type="button"
              onClick={() => setDifficulty(diff.id)}
              className={[
                'cursor-pointer rounded-md border px-2 py-2 text-center transition-all sm:px-2.5',
                compact ? 'text-center' : 'text-left',
                isActive ? ACCENT_STYLES[diff.id].active : ACCENT_STYLES[diff.id].idle,
              ].join(' ')}
              aria-pressed={isActive}
            >
              <div className="font-display whitespace-nowrap text-[10px] font-bold tracking-wider sm:text-[11px]">
                {diff.label}
              </div>
              <div className="font-mono text-[8px] tracking-widest opacity-65">
                {diff.codename}
              </div>
              {!compact && (
                <div className="font-mono mt-1 text-[10px] leading-tight opacity-85">
                  <div>{diff.lives} Shields • {Math.round(diff.timeMultiplier * 100)}% Time</div>
                  <div>{diff.complexityLabel}</div>
                  <div>{Math.round(diff.xpMultiplier * 100)}% XP</div>
                </div>
              )}
            </button>
          );
        })}
      </div>
      {!compact && (
        <p className="text-xs text-slate-400">
          {DIFFICULTY_LIST.find((d) => d.id === current)?.tagline}
        </p>
      )}
    </div>
  );
};
