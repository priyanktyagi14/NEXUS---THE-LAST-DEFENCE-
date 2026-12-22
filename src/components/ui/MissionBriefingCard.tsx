import { BookOpen, CheckCircle2, Heart, HelpCircle, Play, Target } from 'lucide-react';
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

        {isCompact && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded border border-slate-700 bg-slate-900/70 px-3 py-1.5 font-mono text-[10px] font-bold text-slate-200 uppercase transition hover:border-cyan-400/60 hover:text-white"
          >
            Hide Guide
          </button>
        )}
      </div>

      {/* Plain-English Key Term Callout */}
      <div className={`mt-4 rounded-md border px-3.5 py-2.5 ${style.termBox}`}>
        <p className="text-xs leading-relaxed text-slate-100 sm:text-sm">
          <strong className={`font-mono uppercase tracking-wide ${style.icon}`}>
            {briefing.conceptTerm}:{' '}
          </strong>
          {briefing.conceptExplanation}
        </p>
      </div>

      {/* 4 Structured Beginner Sections */}
      <div className={`mt-5 grid gap-4 ${isCompact ? 'sm:grid-cols-2' : 'md:grid-cols-2'}`}>
        <div className="rounded-md border border-slate-800/90 bg-slate-950/65 p-3.5">
          <div className="flex items-center gap-2 font-mono text-[11px] font-bold tracking-wider text-slate-200 uppercase">
            <HelpCircle className={`h-4 w-4 ${style.icon}`} aria-hidden="true" />
            What&apos;s Happening?
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
            {briefing.whatsHappening}
          </p>
        </div>

        <div className="rounded-md border border-slate-800/90 bg-slate-950/65 p-3.5">
          <div className="flex items-center gap-2 font-mono text-[11px] font-bold tracking-wider text-slate-200 uppercase">
            <Target className={`h-4 w-4 ${style.icon}`} aria-hidden="true" />
            Your Goal
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
            {briefing.yourGoal}
          </p>
        </div>

        <div className="rounded-md border border-slate-800/90 bg-slate-950/65 p-3.5 sm:col-span-2 md:col-span-2">
          <div className="flex items-center gap-2 font-mono text-[11px] font-bold tracking-wider text-slate-200 uppercase">
            <CheckCircle2 className={`h-4 w-4 ${style.icon}`} aria-hidden="true" />
            How To Play
          </div>
          <ul className="mt-2.5 grid gap-2 sm:grid-cols-2">
            {briefing.howToPlay.map((step, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 rounded border border-slate-800/70 bg-slate-900/50 px-3 py-2 text-xs leading-relaxed text-slate-200"
              >
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border font-mono text-[10px] font-bold ${style.pill}`}
                >
                  {idx + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Why It Matters */}
      <div className="mt-4 flex items-start gap-2.5 rounded-md border border-emerald-500/30 bg-emerald-500/8 px-3.5 py-2.5">
        <Heart className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
        <p className="text-xs leading-relaxed text-emerald-50 sm:text-sm">
          <strong className="font-mono text-[11px] font-bold tracking-wider text-emerald-300 uppercase">
            Why It Matters:{' '}
          </strong>
          {briefing.whyItMatters}
        </p>
      </div>

      {/* Pre-Mission Start CTA */}
      {!isCompact && onStart && (
        <div className="mt-6 flex flex-col items-center justify-between gap-3 border-t border-slate-800/80 pt-5 sm:flex-row">
          <p className="font-mono text-[11px] text-slate-400">
            The timer stays paused until you press Start. You can also open this guide or tap HINT anytime!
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
