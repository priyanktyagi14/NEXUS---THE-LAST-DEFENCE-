import { AnimatePresence, motion } from 'framer-motion';
import { Trophy, X } from 'lucide-react';
import React from 'react';
import { useGame } from '../../state/GameContext';

export const BadgeToast: React.FC = () => {
  const { toasts, dismissToast } = useGame();

  return (
    <div
      className="pointer-events-none fixed right-3 bottom-3 z-50 flex flex-col gap-2.5 safe-bottom sm:right-6 sm:bottom-6"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, x: 40, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40, scale: 0.95 }}
            className="pointer-events-auto glass-surface flex items-center gap-3 rounded-lg border border-amber-400/55 px-4 py-3 shadow-[0_0_24px_rgba(245,158,11,0.22)]"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-amber-400/50 bg-amber-500/20 text-amber-300">
              <Trophy className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="font-mono text-[10px] font-bold tracking-widest text-amber-300 uppercase">
                Achievement Unlocked
              </div>
              <div className="font-display truncate text-xs font-bold text-white sm:text-sm">
                {toast.title}
              </div>
              <div className="font-mono text-[11px] text-emerald-300">+{toast.xpReward} XP</div>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="ml-2 cursor-pointer text-slate-400 hover:text-white"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
