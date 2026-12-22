import { Calendar, CheckCircle2, Clock, Flame, Play, RotateCcw, Target } from 'lucide-react';
import React, { useMemo } from 'react';
import { DIFFICULTIES } from '../../data/missions';
import { useGame } from '../../state/GameContext';
import {
  DAILY_FIRST_COMPLETION_BONUS_XP,
  getDailyChallenge,
  getDailyChallengeStatus,
  getLocalDateKey,
} from '../../systems/dailyChallenge';
import { formatDuration } from '../../systems/scoring';
import { CyberButton } from './CyberButton';
import { GlassPanel } from './GlassPanel';

interface DailyChallengeCardProps {
  compact?: boolean;
}

export const DailyChallengeCard: React.FC<DailyChallengeCardProps> = ({ compact = false }) => {
  const { state, startDailyChallenge } = useGame();
  const dateKey = useMemo(() => getLocalDateKey(), []);
  const entry = useMemo(() => getDailyChallenge(dateKey), [dateKey]);
  const status = getDailyChallengeStatus(state, dateKey);
  const diff = DIFFICULTIES[state.settings.difficulty];

  const potentialXp = Math.round(entry.baseXp * diff.xpMultiplier) + DAILY_FIRST_COMPLETION_BONUS_XP;
  const effectiveTime = Math.max(15, Math.round(entry.timeLimit * diff.timeMultiplier));

  return (
    <GlassPanel
      accent={status.completedToday ? 'emerald' : 'amber'}
      corners={!compact}
      padding={compact ? 'md' : 'lg'}
      className="relative overflow-hidden"
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
        style={{
          background: status.completedToday
            ? 'linear-gradient(90deg, transparent, #10b981, transparent)'
            : 'linear-gradient(90deg, transparent, #f59e0b, #a855f7, transparent)',
        }}
      />

      <div className={`flex flex-col gap-4 ${compact ? '' : 'lg:flex-row lg:items-center lg:justify-between'}`}>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-[0.18em] uppercase ${
                status.completedToday
                  ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                  : 'border-amber-400/55 bg-amber-500/15 text-amber-200'
              }`}
            >
              <Calendar className="h-3 w-3" />
              DAILY CHALLENGE // {dateKey}
            </span>

            <span className="rounded border border-cyan-500/35 bg-cyan-500/12 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-200 uppercase">
              {entry.threatLabel}
            </span>

            {status.currentStreak > 0 && (
              <span className="inline-flex items-center gap-1 rounded border border-amber-400/45 bg-amber-500/12 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300 uppercase">
                <Flame className="h-3 w-3 text-amber-400" />
                {status.currentStreak}d Streak
              </span>
            )}
          </div>

          <h3 className={`font-display mt-2.5 font-black tracking-wide text-white ${compact ? 'text-base' : 'text-lg sm:text-xl'}`}>
            {entry.scenario.title}
          </h3>
          {!compact && (
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-300 sm:text-sm">
              {entry.scenario.shortStory}
            </p>
          )}

          {/* Telemetry Row */}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-[11px] text-slate-300">
            <span className="inline-flex items-center gap-1 text-slate-400">
              <Clock className="h-3.5 w-3.5 text-cyan-300" />
              {effectiveTime}s ({diff.label})
            </span>
            <span className="inline-flex items-center gap-1 text-slate-400">
              <Target className="h-3.5 w-3.5 text-purple-300" />
              LVL {entry.scenario.difficulty}/5
            </span>
            {status.completedToday && status.record ? (
              <span className="inline-flex items-center gap-1 font-bold text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                COMPLETED • BEST {status.record.bestScore.toLocaleString()} PTS
                {status.record.bestTimeSec > 0 ? ` • ${formatDuration(status.record.bestTimeSec)}` : ''}
              </span>
            ) : (
              <span className="font-bold text-amber-300">
                +{potentialXp} XP FIRST CLEAR
              </span>
            )}
          </div>
        </div>

        <div className={`flex shrink-0 flex-col gap-2 ${compact ? '' : 'lg:w-56'}`}>
          <CyberButton
            variant={status.completedToday ? 'emerald' : 'amber'}
            size={compact ? 'md' : 'lg'}
            fullWidth
            onClick={startDailyChallenge}
            icon={
              status.completedToday ? (
                <RotateCcw className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4 fill-current" />
              )
            }
          >
            {status.completedToday ? 'IMPROVE SCORE' : 'PLAY DAILY'}
          </CyberButton>
          <p className="text-center font-mono text-[9px] tracking-wider text-slate-400 uppercase">
            {status.completedToday
              ? `${status.attemptsToday} run(s) today • Same scenario until midnight`
              : 'One daily scenario • Deterministic by date'}
          </p>
        </div>
      </div>
    </GlassPanel>
  );
};
