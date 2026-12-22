import { AnimatePresence, motion } from 'framer-motion';
import { Bot, BookOpen, Lightbulb, X } from 'lucide-react';
import React from 'react';
import type { GuidanceMessage } from '../../data/guidanceContent';
import { audio } from '../../systems/audio';

interface NemoGuidanceBarProps {
  guidance: GuidanceMessage;
  hintText?: string;
  hintOpen: boolean;
  showHintsButton: boolean;
  onToggleHint: () => void;
  onToggleHelp: () => void;
  helpOpen: boolean;
  className?: string;
}

const TONE_MAP: Record<
  NonNullable<GuidanceMessage['tone']>,
  { border: string; iconWrap: string; label: string; hintPill: string }
> = {
  cyan: {
    border: 'border-cyan-500/35 bg-cyan-950/25',
    iconWrap: 'border-cyan-400/50 bg-cyan-500/15 text-cyan-300',
    label: 'text-cyan-300',
    hintPill: 'border-cyan-400/40 bg-cyan-500/12 text-cyan-200',
  },
  purple: {
    border: 'border-purple-500/35 bg-purple-950/25',
    iconWrap: 'border-purple-400/50 bg-purple-500/15 text-purple-300',
    label: 'text-purple-300',
    hintPill: 'border-purple-400/40 bg-purple-500/12 text-purple-200',
  },
  amber: {
    border: 'border-amber-500/40 bg-amber-950/20',
    iconWrap: 'border-amber-400/50 bg-amber-500/15 text-amber-300',
    label: 'text-amber-300',
    hintPill: 'border-amber-400/40 bg-amber-500/12 text-amber-200',
  },
  emerald: {
    border: 'border-emerald-500/35 bg-emerald-950/20',
    iconWrap: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300',
    label: 'text-emerald-300',
    hintPill: 'border-emerald-400/40 bg-emerald-500/12 text-emerald-200',
  },
  rose: {
    border: 'border-rose-500/40 bg-rose-950/25',
    iconWrap: 'border-rose-400/50 bg-rose-500/15 text-rose-300',
    label: 'text-rose-300',
    hintPill: 'border-rose-400/40 bg-rose-500/12 text-rose-200',
  },
};

/**
 * Compact, single-line contextual NEMO guidance bar.
 * Keeps one clear instruction on screen at a time alongside Hint and Help controls.
 */
export const NemoGuidanceBar: React.FC<NemoGuidanceBarProps> = ({
  guidance,
  hintText,
  hintOpen,
  showHintsButton,
  onToggleHint,
  onToggleHelp,
  helpOpen,
  className = '',
}) => {
  const tone = TONE_MAP[guidance.tone ?? 'cyan'];

  return (
    <div className={className}>
      <div
        className={`flex flex-col gap-2.5 rounded-lg border px-3 py-2.5 backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between ${tone.border}`}
      >
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          <span
            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border ${tone.iconWrap}`}
            aria-hidden="true"
          >
            <Bot className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`font-mono text-[10px] font-bold tracking-[0.18em] uppercase ${tone.label}`}
              >
                NEMO Guidance
              </span>
              {guidance.actionHint && (
                <span
                  className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${tone.hintPill}`}
                >
                  {guidance.actionHint}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs leading-snug text-slate-100 sm:text-[13px]">
              {guidance.text}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 pl-9 sm:pl-0">
          {showHintsButton && (
            <button
              type="button"
              onClick={() => {
                audio.playClick();
                onToggleHint();
              }}
              aria-expanded={hintOpen}
              className={`inline-flex cursor-pointer items-center gap-1 rounded border px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase transition ${
                hintOpen
                  ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                  : 'border-amber-400/45 bg-amber-500/12 text-amber-200 hover:border-amber-300 hover:bg-amber-500/20'
              }`}
            >
              <Lightbulb className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              {hintOpen ? 'Hide Hint' : 'Hint'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              audio.playClick();
              onToggleHelp();
            }}
            aria-expanded={helpOpen}
            className={`inline-flex cursor-pointer items-center gap-1 rounded border px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase transition ${
              helpOpen
                ? 'border-cyan-300 bg-cyan-500/22 text-cyan-100'
                : 'border-slate-700 bg-slate-900/75 text-slate-200 hover:border-cyan-400/60 hover:text-cyan-100'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
            {helpOpen ? 'Hide Help' : 'Help'}
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {hintOpen && hintText && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            role="note"
            className="mt-2 flex items-start justify-between gap-3 rounded-md border border-amber-400/45 bg-amber-950/35 px-3.5 py-2.5 text-xs leading-relaxed text-amber-50 sm:text-sm"
          >
            <div className="flex items-start gap-2">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
              <p>
                <strong className="font-mono text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                  Simple Hint:{' '}
                </strong>
                {hintText}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                audio.playClick();
                onToggleHint();
              }}
              aria-label="Close hint"
              className="shrink-0 cursor-pointer rounded p-0.5 text-amber-200/80 transition hover:bg-amber-500/20 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
