import { AnimatePresence, motion } from 'framer-motion';
import { Lightbulb, X } from 'lucide-react';
import React, { useState } from 'react';
import { getScenarioHint } from '../../data/scenarioHints';
import { audio } from '../../systems/audio';

interface HintToggleProps {
  scenarioId: string;
  customHint?: string;
  className?: string;
}

/**
 * Optional, non-intrusive contextual hint button shown in every scenario.
 * Never interrupts gameplay and only reveals a gentle clue on click.
 */
export const HintToggle: React.FC<HintToggleProps> = ({
  scenarioId,
  customHint,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const hintText = customHint ?? getScenarioHint(scenarioId);

  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => {
          audio.playClick();
          setOpen((v) => !v);
        }}
        aria-expanded={open}
        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 font-mono text-[11px] font-bold tracking-wider uppercase transition ${
          open
            ? 'border-amber-400/75 bg-amber-500/20 text-amber-100'
            : 'border-amber-400/45 bg-amber-500/10 text-amber-200 hover:border-amber-300 hover:bg-amber-500/18'
        }`}
      >
        <Lightbulb className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
        <span>{open ? 'Hide Hint' : 'Hint'}</span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
            role="note"
            className="mt-2.5 flex items-start justify-between gap-3 rounded-md border border-amber-400/45 bg-amber-950/35 px-3.5 py-2.5 text-xs leading-relaxed text-amber-50 sm:text-sm"
          >
            <div className="flex items-start gap-2">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
              <p>
                <strong className="font-mono text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                  Friendly Clue:{' '}
                </strong>
                {hintText}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                audio.playClick();
                setOpen(false);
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
