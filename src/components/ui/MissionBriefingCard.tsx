import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Gamepad2,
  HelpCircle,
  Play,
  RotateCcw,
  ShieldAlert,
  Target,
} from 'lucide-react';
import React from 'react';
import type { MissionBriefing } from '../../data/missionBriefings';
import { CyberButton } from './CyberButton';
import { GlassPanel } from './GlassPanel';

interface MissionBriefingCardProps {
  briefing: MissionBriefing;
  missionLabel: string;
  missionTitle: string;
  mode?: 'pre-mission' | 'in-mission';
  onStart?: () => void;
  onClose?: () => void;
  onReplayTutorial?: () => void;
}

const ACCENT_STYLES: Record<
  MissionBriefing['accent'],
  { pill: string; icon: string; termBox: string; btn: 'cyan' | 'purple' | 'magenta' | 'amber' | 'emerald' | 'danger' }
> = {
  cyan: {
    pill: 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200',
    icon: 'text-cyan-300',
    termBox: 'border-cyan-500/35 bg-cyan-500/10',
    btn: 'cyan',
  },
  purple: {
    pill: 'border-purple-400/50 bg-purple-500/15 text-purple-200',
    icon: 'text-purple-300',
    termBox: 'border-purple-500/35 bg-purple-500/10',
    btn: 'purple',
  },
  magenta: {
    pill: 'border-pink-400/50 bg-pink-500/15 text-pink-200',
    icon: 'text-pink-300',
    termBox: 'border-pink-500/35 bg-pink-500/10',
    btn: 'magenta',
  },
  amber: {
    pill: 'border-amber-400/50 bg-amber-500/15 text-amber-200',
    icon: 'text-amber-300',
    termBox: 'border-amber-500/35 bg-amber-500/10',
    btn: 'amber',
  },
  emerald: {
    pill: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200',
    icon: 'text-emerald-300',
    termBox: 'border-emerald-500/35 bg-emerald-500/10',
    btn: 'emerald',
  },
  red: {
    pill: 'border-rose-500/55 bg-rose-500/18 text-rose-200',
    icon: 'text-rose-300',
    termBox: 'border-rose-500/35 bg-rose-500/10',
    btn: 'danger',
  },
};

export const MissionBriefingCard: React.FC<MissionBriefingCardProps> = ({
  briefing,
  missionLabel,
  missionTitle,
  mode = 'pre-mission',
  onStart,
  onClose,
  onReplayTutorial,
}) => {
  const style = ACCENT_STYLES[briefing.accent];
  const isCompact = mode === 'in-mission';

  return (
    <GlassPanel
      accent={briefing.accent}
      corners={!isCompact}
      padding={isCompact ? 'md' : 'lg'}
      className={isCompact ? 'mb-4' : 'mx-auto max-w-3xl'}
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span
            className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-[0.2em] uppercase ${style.pill}`}
          >
            <BookOpen className="h-3 w-3" aria-hidden="true" />
            {missionLabel} // {briefing.conceptBadge}
          </span>
          <h1
            className={`font-display mt-2 font-black tracking-wide text-white ${
              isCompact ? 'text-lg sm:text-xl' : 'text-2xl sm:text-3xl'
            }`}
          >
            {missionTitle}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onReplayTutorial && (
            <button
              type="button"
              onClick={onReplayTutorial}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-cyan-500/40 bg-cyan-500/12 px-2.5 py-1.5 font-mono text-[10px] font-bold text-cyan-200 uppercase transition hover:border-cyan-300 hover:bg-cyan-500/20"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Replay Tutorial
            </button>
          )}
          {isCompact && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded border border-slate-700 bg-slate-900/70 px-3 py-1.5 font-mono text-[10px] font-bold text-slate-200 uppercase transition hover:border-cyan-400/60 hover:text-white"
            >
              Hide Help
            </button>
          )}
        </div>
      </div>

      {/* Plain-English Key Concept */}
      <div className={`mt-3.5 rounded-md border px-3.5 py-2.5 ${style.termBox}`}>
        <p className="text-xs leading-relaxed text-slate-100 sm:text-sm">
          <strong className={`font-mono uppercase tracking-wide ${style.icon}`}>
            {briefing.conceptTerm}:{' '}
          </strong>
          {briefing.conceptExplanation}
        </p>
      </div>

      {/* Structured 5-Point Briefing */}
      <div className={`mt-4 grid gap-3 ${isCompact ? 'sm:grid-cols-2' : 'md:grid-cols-2'}`}>
        {/* 1. What is happening? */}
        <div className="rounded-md border border-slate-800/90 bg-slate-950/65 p-3">
          <div className="flex items-center gap-2 font-mono text-[11px] font-bold tracking-wider text-slate-200 uppercase">
            <HelpCircle className={`h-4 w-4 shrink-0 ${style.icon}`} aria-hidden="true" />
            1. What Is Happening?
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300 sm:text-[13px]">
            {briefing.whatsHappening}
          </p>
        </div>

        {/* 2. Why is it dangerous? */}
        <div className="rounded-md border border-slate-800/90 bg-slate-950/65 p-3">
          <div className="flex items-center gap-2 font-mono text-[11px] font-bold tracking-wider text-rose-200 uppercase">
            <ShieldAlert className="h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
            2. Why Is It Dangerous?
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300 sm:text-[13px]">
            {briefing.whyItMatters}
          </p>
        </div>

        {/* 3. What exactly should you do? */}
        <div className="rounded-md border border-slate-800/90 bg-slate-950/65 p-3 sm:col-span-2 md:col-span-2">
          <div className="flex items-center gap-2 font-mono text-[11px] font-bold tracking-wider text-slate-200 uppercase">
            <Target className={`h-4 w-4 shrink-0 ${style.icon}`} aria-hidden="true" />
            3. What Should You Do?
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-200 sm:text-[13px]">
            {briefing.yourGoal}
          </p>
        </div>

        {/* 4. What actions are available? */}
        <div className="rounded-md border border-slate-800/90 bg-slate-950/65 p-3 sm:col-span-2 md:col-span-2">
          <div className="flex items-center gap-2 font-mono text-[11px] font-bold tracking-wider text-slate-200 uppercase">
            <Gamepad2 className={`h-4 w-4 shrink-0 ${style.icon}`} aria-hidden="true" />
            4. Available Actions
          </div>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {briefing.availableActions.map((act) => (
              <div
                key={act.label}
                className="flex items-start gap-2 rounded border border-slate-800/80 bg-slate-900/55 px-2.5 py-2 text-xs leading-snug"
              >
                <CheckCircle2 className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${style.icon}`} aria-hidden="true" />
                <div>
                  <strong className="font-mono text-[10px] font-bold text-white uppercase">
                    {act.label}:{' '}
                  </strong>
                  <span className="text-slate-300">{act.description}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 5. What happens if you make the wrong decision? */}
      <div className="mt-3 flex items-start gap-2.5 rounded-md border border-amber-500/35 bg-amber-500/8 px-3.5 py-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
        <p className="text-xs leading-relaxed text-amber-50 sm:text-[13px]">
          <strong className="font-mono text-[10px] font-bold tracking-wider text-amber-300 uppercase">
            5. If You Pick Wrong:{' '}
          </strong>
          {briefing.wrongDecisionConsequence}
        </p>
      </div>

      {/* Pre-Mission Start CTA */}
      {!isCompact && onStart && (
        <div className="mt-5 flex flex-col items-center justify-between gap-3 border-t border-slate-800/80 pt-4 sm:flex-row">
          <p className="font-mono text-[11px] text-slate-400">
            Timer stays paused until you start. Hint &amp; Help stay ready inside every round.
          </p>
          <CyberButton
            variant={style.btn}
            size="lg"
            onClick={onStart}
            icon={<Play className="h-4 w-4 fill-current" />}
            className="w-full shrink-0 sm:w-auto"
          >
            {briefing.startLabel}
          </CyberButton>
        </div>
      )}
    </GlassPanel>
  );
};
