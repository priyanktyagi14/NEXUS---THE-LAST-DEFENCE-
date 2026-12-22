import { AlertTriangle, Clock, Pause, Shield, Volume2, VolumeX, Zap } from 'lucide-react';
import React, { memo } from 'react';
import { DIFFICULTIES } from '../../data/missions';
import { useGame } from '../../state/GameContext';
import { audio } from '../../systems/audio';
import { getComboMultiplier } from '../../systems/scoring';
import type { DifficultyId } from '../../types/game';
import { AnimatedCounter } from './AnimatedCounter';

interface TopHudBarProps {
  missionLabel: string;
  missionTitle: string;
  difficulty?: DifficultyId;
  stepIndex: number;
  totalSteps: number;
  lives: number;
  maxLives: number;
  score: number;
  combo: number;
  timeRemaining?: number;
  timeLimit?: number;
  danger?: boolean;
  onPause: () => void;
}

const DIFF_BADGE_STYLES: Record<DifficultyId, string> = {
  cadet: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-100',
  sentinel: 'border-cyan-400/45 bg-cyan-500/12 text-cyan-100',
  'zero-day': 'border-rose-500/60 bg-rose-500/18 text-rose-100',
};

const TopHudBarInner: React.FC<TopHudBarProps> = ({
  missionLabel,
  missionTitle,
  difficulty,
  stepIndex,
  totalSteps,
  lives,
  maxLives,
  score,
  combo,
  timeRemaining,
  timeLimit,
  danger = false,
  onPause,
}) => {
  const { state, updateSettings } = useGame();
  const mult = getComboMultiplier(combo);
  const lowTime = timeRemaining !== undefined && timeRemaining <= 12;

  return (
    <header
      className={[
        'sticky top-0 z-30 border-b backdrop-blur-md transition-colors safe-top',
        danger ? 'border-rose-500/40 bg-[#08050d]/90' : 'border-cyan-500/22 bg-[#050a16]/90',
      ].join(' ')}
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-3 pb-2.5 sm:px-5">
        {/* Left: Mission Title + Wave Progress */}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span
              className={`font-mono text-[10px] font-bold tracking-widest uppercase ${
                danger ? 'text-rose-300' : 'text-cyan-300'
              }`}
            >
              {missionLabel}
            </span>
            <span className="text-slate-500" aria-hidden="true">•</span>
            <span className="font-mono tabular-nums text-[10px] tracking-wider text-slate-300">
              {stepIndex + 1} / {totalSteps}
            </span>
            {difficulty && (
              <span
                className={`hidden rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider uppercase sm:inline-block ${DIFF_BADGE_STYLES[difficulty]}`}
              >
                {DIFFICULTIES[difficulty].label}
              </span>
            )}
          </div>
          <h2 className="font-display truncate text-xs font-bold tracking-wide text-slate-100 sm:text-sm">
            {missionTitle}
          </h2>
        </div>

        {/* Center/Right Stats */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-3">
          {/* Integrity / Lives (icon + numeric count so never color-only) */}
          <div
            className="flex items-center gap-1 rounded border border-slate-700/75 bg-slate-900/75 px-2 py-1"
            aria-label={`Integrity shields remaining: ${lives} of ${maxLives}`}
          >
            {Array.from({ length: maxLives }, (_, idx) => (
              <Shield
                key={idx}
                aria-hidden="true"
                className={`h-3.5 w-3.5 transition-colors sm:h-4 sm:w-4 ${
                  idx < lives
                    ? danger
                      ? 'fill-rose-500/40 text-rose-400'
                      : 'fill-cyan-400/35 text-cyan-300'
                    : 'text-slate-700'
                }`}
              />
            ))}
            <span className="font-mono ml-0.5 tabular-nums text-[10px] font-bold text-slate-200">
              {lives}/{maxLives}
            </span>
          </div>

          {/* Timer */}
          {timeRemaining !== undefined && (
            <div
              className={[
                'font-mono tabular-nums flex items-center gap-1 rounded border px-2 py-1 text-xs font-semibold sm:px-2.5 sm:text-sm',
                lowTime
                  ? 'animate-pulse border-rose-500/80 bg-rose-500/25 text-rose-100'
                  : 'border-slate-700/75 bg-slate-900/75 text-slate-100',
              ].join(' ')}
              aria-label={`Time remaining: ${Math.ceil(timeRemaining)} seconds${lowTime ? ' (low time warning)' : ''}`}
            >
              {lowTime ? (
                <AlertTriangle className="h-3.5 w-3.5 text-rose-300" aria-hidden="true" />
              ) : (
                <Clock className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
              )}
              <span>{String(Math.max(0, Math.ceil(timeRemaining))).padStart(2, '0')}s</span>
            </div>
          )}

          {/* Combo */}
          {combo >= 2 && (
            <div
              className={`font-mono flex items-center gap-1 rounded border px-2 py-1 text-xs font-bold ${
                combo >= 5
                  ? 'border-amber-400/75 bg-amber-500/22 text-amber-100 shadow-[0_0_12px_rgba(251,191,36,0.28)]'
                  : 'border-purple-400/55 bg-purple-500/18 text-purple-100'
              }`}
              title={`${combo} consecutive correct decisions (${mult.toFixed(2)}x score multiplier)`}
            >
              <Zap className={`h-3.5 w-3.5 ${combo >= 5 ? 'text-amber-300' : 'text-purple-300'}`} aria-hidden="true" />
              <span>
                {combo}x • {mult.toFixed(2).replace(/\.00$/, '')}x
              </span>
            </div>
          )}

          {/* Animated Score */}
          <div
            className="font-mono hidden rounded border border-slate-700/75 bg-slate-900/75 px-2.5 py-1 text-xs font-semibold text-cyan-200 sm:block sm:text-sm"
            aria-label={`Current score: ${score} points`}
          >
            <AnimatedCounter value={score} durationMs={420} /> PTS
          </div>

          {/* Audio Mute Toggle */}
          <button
            type="button"
            onClick={() => {
              audio.unlockFromGesture();
              const next = !state.settings.soundEnabled;
              updateSettings({ soundEnabled: next });
              if (next) audio.playClick();
            }}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded border border-slate-700/80 bg-slate-900/75 text-slate-200 transition hover:border-cyan-400/60 hover:text-cyan-200"
            aria-label={state.settings.soundEnabled ? 'Mute all audio' : 'Unmute audio'}
            aria-pressed={!state.settings.soundEnabled}
          >
            {state.settings.soundEnabled ? (
              <Volume2 className="h-4 w-4 text-cyan-300" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400" aria-hidden="true" />
            )}
          </button>

          {/* Pause */}
          <button
            type="button"
            onClick={onPause}
            className="flex h-9 cursor-pointer items-center gap-1 rounded border border-slate-700/80 bg-slate-900/75 px-2.5 text-xs font-medium text-slate-100 transition hover:border-cyan-400/60 hover:text-cyan-200"
            aria-label="Pause mission"
          >
            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">PAUSE</span>
          </button>
        </div>
      </div>

      {/* Slim countdown bar */}
      {timeRemaining !== undefined && timeLimit && timeLimit > 0 && (
        <div className="h-1 w-full bg-slate-900" aria-hidden="true">
          <div
            className={`h-full transition-all duration-300 ${
              lowTime ? 'bg-rose-500' : danger ? 'bg-pink-500' : 'bg-cyan-400'
            }`}
            style={{ width: `${Math.max(0, Math.min(100, (timeRemaining / timeLimit) * 100))}%` }}
          />
        </div>
      )}
    </header>
  );
};

export const TopHudBar = memo(TopHudBarInner);
