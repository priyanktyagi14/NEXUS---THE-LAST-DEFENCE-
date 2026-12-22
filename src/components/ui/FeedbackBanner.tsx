import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, ShieldAlert, Sparkles, Zap } from 'lucide-react';
import React, { memo, useEffect } from 'react';
import { AnimatedCounter } from './AnimatedCounter';
import { CyberButton } from './CyberButton';

interface FeedbackBannerProps {
  correct: boolean;
  pointsEarned: number;
  combo?: number;
  comboMultiplier?: number;
  lessonTitle: string;
  lessonBody: string;
  keyTakeaway: string;
  detailNote?: string;
  isLastStep: boolean;
  keyboardDisabled?: boolean;
  onContinue: () => void;
}

const FeedbackBannerInner: React.FC<FeedbackBannerProps> = ({
  correct,
  pointsEarned,
  combo,
  comboMultiplier,
  lessonTitle,
  lessonBody,
  keyTakeaway,
  detailNote,
  isLastStep,
  keyboardDisabled = false,
  onContinue,
}) => {
  // Keyboard accessibility: press Enter to continue to the next scenario quickly
  useEffect(() => {
    if (keyboardDisabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'A') return;
      e.preventDefault();
      onContinue();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [keyboardDisabled, onContinue]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className={[
        'glass-surface mt-5 rounded-lg border p-4 sm:p-6',
        correct
          ? 'border-emerald-400/60 shadow-[0_0_28px_rgba(16,217,144,0.16)]'
          : 'border-rose-500/65 shadow-[0_0_28px_rgba(255,59,92,0.18)]',
      ].join(' ')}
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div
            className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-md border ${
              correct
                ? 'border-emerald-400/55 bg-emerald-500/15 text-emerald-300'
                : 'border-rose-500/55 bg-rose-500/15 text-rose-300'
            }`}
            aria-hidden="true"
          >
            {correct ? <CheckCircle2 className="h-5 w-5" /> : <ShieldAlert className="h-5 w-5" />}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`font-display text-sm font-bold tracking-wider uppercase sm:text-base ${
                  correct ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {correct ? '✓ NICE CATCH!' : '✕ NOT QUITE — HERE’S WHY'}
              </span>
              {correct && pointsEarned > 0 && (
                <motion.span
                  initial={{ scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                  className="font-mono rounded border border-emerald-400/50 bg-emerald-500/20 px-2 py-0.5 text-xs font-bold text-emerald-100"
                >
                  +<AnimatedCounter value={pointsEarned} durationMs={480} /> PTS
                </motion.span>
              )}
              {correct && combo !== undefined && combo >= 2 && comboMultiplier !== undefined && (
                <motion.span
                  initial={{ scale: 0.75, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 18, delay: 0.08 }}
                  className="font-mono inline-flex items-center gap-1 rounded border border-purple-400/55 bg-purple-500/20 px-2 py-0.5 text-xs font-bold text-purple-100"
                >
                  <Zap className="h-3 w-3 text-amber-300" aria-hidden="true" />
                  {combo} COMBO ({comboMultiplier.toFixed(2).replace(/\.00$/, '')}x)
                </motion.span>
              )}
            </div>
            <h4 className="mt-1 text-sm font-semibold text-white">{lessonTitle}</h4>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-200">{lessonBody}</p>
            {detailNote && (
              <p className="font-mono mt-2 rounded border border-slate-700/75 bg-slate-950/65 px-3 py-2 text-xs text-slate-200">
                {detailNote}
              </p>
            )}
            <div className="mt-3 flex items-start gap-2 rounded border border-cyan-500/30 bg-cyan-500/10 px-3 py-2">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300" aria-hidden="true" />
              <p className="text-xs leading-relaxed text-cyan-50">
                <strong className="font-mono uppercase tracking-wider text-cyan-300">Remember: </strong>
                {keyTakeaway}
              </p>
            </div>
          </div>
        </div>

        <div className="shrink-0 sm:self-end">
          <CyberButton
            variant={correct ? 'emerald' : 'cyan'}
            onClick={onContinue}
            icon={<ArrowRight className="h-4 w-4" />}
            fullWidth
            className="sm:w-auto"
          >
            {isLastStep ? 'SEE RESULTS' : 'NEXT ROUND'}
          </CyberButton>
          <p className="mt-1.5 hidden text-right font-mono text-[10px] text-slate-400 sm:block">
            Press <kbd className="rounded border border-slate-600 bg-slate-900 px-1 py-0.5 text-[9px] text-slate-200">Enter</kbd> to continue
          </p>
        </div>
      </div>
    </motion.div>
  );
};

export const FeedbackBanner = memo(FeedbackBannerInner);
