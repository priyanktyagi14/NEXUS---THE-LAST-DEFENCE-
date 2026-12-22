import { motion } from 'framer-motion';
import { Clock, Play, Shield, Skull } from 'lucide-react';
import React, { useEffect } from 'react';
import type { BossStageMeta } from '../../data/bossScenarios';
import { CyberButton } from '../ui/CyberButton';
import { GlitchText } from '../ui/GlitchText';
import { NexusCore, type NexusCoreMode } from '../ui/NexusCore';

interface BossStageTransitionProps {
  stageMeta: BossStageMeta;
  ghostTaunt: string;
  coreMode: NexusCoreMode;
  timeLimitSec?: number;
  moduleMastered: boolean;
  onProceed: () => void;
}

const TRANSITION_DURATION_MS = 2900;

export const BossStageTransition: React.FC<BossStageTransitionProps> = ({
  stageMeta,
  ghostTaunt,
  coreMode,
  timeLimitSec,
  moduleMastered,
  onProceed,
}) => {
  useEffect(() => {
    const id = window.setTimeout(() => {
      onProceed();
    }, TRANSITION_DURATION_MS);
    return () => window.clearTimeout(id);
  }, [onProceed]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-y-auto overscroll-contain bg-[#04050c]/95 px-4 py-8 backdrop-blur-md"
    >
      {/* Horizontal animated breach bars */}
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-x-0 top-[14%] h-[2px] bg-gradient-to-r from-transparent via-rose-500 to-transparent opacity-80"
      />
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-x-0 bottom-[14%] h-[2px] bg-gradient-to-r from-transparent via-pink-500 to-transparent opacity-80"
      />

      <motion.div
        initial={{ scale: 0.78, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col items-center text-center"
      >
        <NexusCore mode={coreMode} size="lg" />

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded border border-rose-500/60 bg-rose-500/20 px-3 py-1 font-mono text-[11px] font-bold tracking-[0.24em] text-rose-200 uppercase">
            <Skull className="h-3.5 w-3.5" />
            ATTACK SEQUENCE 0{stageMeta.waveNumber} / 05
          </span>

          <span
            className={`inline-flex items-center gap-1.5 rounded border px-3 py-1 font-mono text-[11px] font-bold tracking-widest uppercase ${
              stageMeta.timedSurge
                ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                : 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
            }`}
          >
            {stageMeta.timedSurge ? (
              <>
                <Clock className="h-3.5 w-3.5" />
                {stageMeta.surgeLabel} {timeLimitSec ? `• ${timeLimitSec}s` : ''}
              </>
            ) : (
              <>
                <Shield className="h-3.5 w-3.5" />
                {stageMeta.surgeLabel}
              </>
            )}
          </span>
        </div>

        <h2 className="font-display mt-4 text-2xl font-black tracking-wider text-white sm:text-4xl">
          <GlitchText text={stageMeta.fullTitle} intense />
        </h2>

        <p className="mt-2 max-w-xl text-sm text-slate-300 sm:text-base">
          {stageMeta.subtitle}
        </p>

        <blockquote className="mt-4 max-w-xl rounded-md border border-rose-500/35 bg-rose-950/35 px-4 py-2.5 font-mono text-xs italic text-rose-200">
          {ghostTaunt}
        </blockquote>

        {moduleMastered && (
          <div className="mt-3 rounded-full border border-amber-400/50 bg-amber-500/15 px-3 py-1 font-mono text-[10px] font-bold tracking-widest text-amber-200 uppercase">
            ★ {stageMeta.moduleName} MASTERED — BONUS ACTIVE
          </div>
        )}

        {/* Auto-advance progress bar */}
        <div className="mt-6 h-1 w-64 overflow-hidden rounded-full bg-slate-800 sm:w-80">
          <motion.div
            initial={{ width: '0%' }}
            animate={{ width: '100%' }}
            transition={{ duration: TRANSITION_DURATION_MS / 1000, ease: 'linear' }}
            className="h-full bg-gradient-to-r from-rose-500 via-pink-500 to-cyan-400"
          />
        </div>

        <CyberButton
          variant="danger"
          size="md"
          onClick={onProceed}
          icon={<Play className="h-3.5 w-3.5 fill-current" />}
          className="mt-5"
        >
          ENGAGE NOW
        </CyberButton>
      </motion.div>
    </motion.div>
  );
};
