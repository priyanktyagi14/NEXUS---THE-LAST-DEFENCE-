import { Check, ChevronDown, ChevronUp, ListChecks } from 'lucide-react';
import React, { useState } from 'react';
import type { ChecklistItem } from '../../data/guidanceContent';
import { audio } from '../../systems/audio';

interface ObjectiveChecklistProps {
  items: ChecklistItem[];
  className?: string;
}

/**
 * Compact, live-updating mission objective checklist.
 * Collapsible on small screens so it never blocks active gameplay.
 */
export const ObjectiveChecklist: React.FC<ObjectiveChecklistProps> = ({
  items,
  className = '',
}) => {
  const [open, setOpen] = useState(true);
  if (items.length === 0) return null;

  const doneCount = items.filter((item) => item.done).length;
  const requiredItems = items.filter((item) => !item.optional);
  const allRequiredDone = requiredItems.every((item) => item.done);

  return (
    <div
      className={`rounded-lg border border-cyan-500/30 bg-slate-950/75 px-3 py-2 backdrop-blur-sm ${className}`}
      aria-label="Mission objective checklist"
    >
      <button
        type="button"
        onClick={() => {
          audio.playClick();
          setOpen((v) => !v);
        }}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between gap-2 text-left"
      >
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] text-cyan-300 uppercase">
          <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
          Mission Objective
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-slate-300">
          <span className={allRequiredDone ? 'font-bold text-emerald-300' : 'text-cyan-200'}>
            {doneCount}/{items.length}
          </span>
          {open ? (
            <ChevronUp className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          )}
        </span>
      </button>

      {open && (
        <ul className="mt-2 space-y-1.5 border-t border-slate-800/80 pt-2">
          {items.map((item) => (
            <li
              key={item.id}
              className={`flex items-start gap-2 text-[11px] leading-snug transition-colors ${
                item.done ? 'text-emerald-200/90' : 'text-slate-300'
              }`}
            >
              <span
                className={`mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border transition-colors ${
                  item.done
                    ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200'
                    : 'border-slate-600 bg-slate-900/70'
                }`}
                aria-hidden="true"
              >
                {item.done && <Check className="h-2.5 w-2.5 stroke-[3]" />}
              </span>
              <span className={item.done ? 'line-through decoration-emerald-400/50' : ''}>
                {item.label}
                {item.optional && !item.done && (
                  <span className="ml-1 font-mono text-[9px] text-slate-500 uppercase">
                    (bonus)
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
