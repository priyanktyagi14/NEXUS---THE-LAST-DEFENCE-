import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  Code2,
  Database,
  Eye,
  Fingerprint,
  Lock,
  Shield,
  Skull,
  Sparkles,
  Timer,
  Wrench,
  XCircle,
} from 'lucide-react';
import React from 'react';
import type { BossStageMeta } from '../../data/bossScenarios';
import { GlassPanel } from '../ui/GlassPanel';
import { NexusCore, type NexusCoreMode } from '../ui/NexusCore';

export type StageOutcomeStatus = 'pending' | 'active' | 'neutralized' | 'breached';

export interface CombatCallout {
  id: number;
  label: string;
  tone: 'emerald' | 'cyan' | 'rose' | 'amber';
}

interface BossCommandHudProps {
  integrity: number;
  ghostProgress: number;
  compromiseLevel: number; // 0..1
  coreMode: NexusCoreMode;
  stages: BossStageMeta[];
  stageStatuses: StageOutcomeStatus[];
  activeStageIndex: number;
  activeStageMeta: BossStageMeta;
  activeModuleMastered: boolean;
  ghostTaunt: string;
  repairCharges: number;
  maxRepairCharges: number;
  timeLockCharges: number;
  canRepair: boolean;
  canTimeLock: boolean;
  timeFrozenSec: number;
  callout: CombatCallout | null;
  onRepair: () => void;
  onTimeLock: () => void;
}

function renderStageIcon(waveNumber: number, className = 'h-3.5 w-3.5') {
  switch (waveNumber) {
    case 1:
      return <Eye className={className} />;
    case 2:
      return <Lock className={className} />;
    case 3:
      return <Fingerprint className={className} />;
    case 4:
      return <Code2 className={className} />;
    case 5:
    default:
      return <Database className={className} />;
  }
}

export const BossCommandHud: React.FC<BossCommandHudProps> = ({
  integrity,
  ghostProgress,
  compromiseLevel,
  coreMode,
  stages,
  stageStatuses,
  activeStageIndex,
  activeStageMeta,
  activeModuleMastered,
  ghostTaunt,
  repairCharges,
  maxRepairCharges,
  timeLockCharges,
  canRepair,
  canTimeLock,
  timeFrozenSec,
  callout,
  onRepair,
  onTimeLock,
}) => {
  const integrityCritical = integrity <= 35;
  const integrityLow = integrity <= 60;
  const threatCritical = ghostProgress >= 75;

  const coreStatusLabel =
    coreMode === 'purified'
      ? 'PURIFIED'
      : coreMode === 'critical'
        ? 'CRITICAL'
        : coreMode === 'alert'
          ? 'COMPROMISED'
          : 'STABLE';

  const coreStatusColor =
    coreMode === 'purified'
      ? 'text-emerald-300 border-emerald-400/50 bg-emerald-500/15'
      : coreMode === 'critical'
        ? 'text-rose-300 border-rose-500/60 bg-rose-500/20 animate-pulse'
        : coreMode === 'alert'
          ? 'text-pink-300 border-pink-400/50 bg-pink-500/15'
          : 'text-cyan-300 border-cyan-400/50 bg-cyan-500/15';

  return (
    <GlassPanel
      accent={integrityCritical || threatCritical ? 'red' : 'red'}
      corners
      padding="md"
      className={`relative mb-5 overflow-hidden transition-shadow duration-500 ${
        integrityCritical
          ? 'shadow-[0_0_40px_rgba(255,51,85,0.34)]'
          : compromiseLevel > 0.35
            ? 'shadow-[0_0_26px_rgba(236,72,153,0.2)]'
            : ''
      }`}
    >
      {/* Floating combat feedback callout */}
      <AnimatePresence>
        {callout && (
          <motion.div
            key={callout.id}
            initial={{ opacity: 0, y: 8, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.95 }}
            className={`pointer-events-none absolute top-3 right-3 z-20 rounded border px-3 py-1 font-mono text-xs font-black tracking-wider uppercase shadow-lg ${
              callout.tone === 'emerald'
                ? 'border-emerald-400/70 bg-emerald-950/90 text-emerald-200'
                : callout.tone === 'cyan'
                  ? 'border-cyan-400/70 bg-cyan-950/90 text-cyan-200'
                  : callout.tone === 'amber'
                    ? 'border-amber-400/70 bg-amber-950/90 text-amber-200'
                    : 'border-rose-500/75 bg-rose-950/90 text-rose-200'
            }`}
          >
            {callout.label}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Arena Layout: Large Core + Dual Meters */}
      <div className="flex flex-col items-center gap-5 md:flex-row md:items-center md:gap-6">
        {/* Large Animated NEXUS System Core */}
        <div className="flex shrink-0 flex-col items-center">
          <NexusCore mode={coreMode} size="lg" />
          <span
            className={`mt-1.5 rounded border px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-[0.2em] uppercase ${coreStatusColor}`}
          >
            NEXUS // {coreStatusLabel}
          </span>
        </div>

        {/* Center/Right: Dual Meters + 5-Stage Pipeline + Recovery Strip */}
        <div className="w-full flex-1 space-y-4">
          {/* Dual Battle Meters */}
          <div className="grid gap-3.5 sm:grid-cols-2">
            {/* NEXUS System Integrity */}
            <div className="rounded-md border border-slate-800/90 bg-slate-950/70 p-3">
              <div className="mb-1.5 flex items-center justify-between font-mono text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-cyan-300">
                  <Shield className="h-4 w-4" />
                  SYSTEM INTEGRITY
                </span>
                <span
                  className={`font-display text-sm font-black ${
                    integrityCritical
                      ? 'animate-pulse text-rose-400'
                      : integrityLow
                        ? 'text-amber-300'
                        : 'text-cyan-200'
                  }`}
                >
                  {integrity}%
                </span>
              </div>
              <div className="bar-shimmer h-3.5 overflow-hidden rounded-full border border-slate-800 bg-slate-900">
                <motion.div
                  animate={{ width: `${Math.max(0, Math.min(100, integrity))}%` }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className={`h-full ${
                    integrityCritical
                      ? 'bg-gradient-to-r from-rose-600 to-pink-500'
                      : integrityLow
                        ? 'bg-gradient-to-r from-amber-500 to-cyan-400'
                        : 'bg-gradient-to-r from-cyan-400 to-emerald-400'
                  }`}
                />
              </div>
            </div>

            {/* THE GHOST Threat Meter */}
            <div className="rounded-md border border-slate-800/90 bg-slate-950/70 p-3">
              <div className="mb-1.5 flex items-center justify-between font-mono text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-rose-400">
                  <Skull className="h-4 w-4" />
                  GHOST THREAT
                </span>
                <span className="font-display text-sm font-black text-rose-300">
                  {ghostProgress}%
                </span>
              </div>
              <div className="bar-shimmer h-3.5 overflow-hidden rounded-full border border-slate-800 bg-slate-900">
                <motion.div
                  animate={{ width: `${Math.max(0, Math.min(100, ghostProgress))}%` }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full bg-gradient-to-r from-purple-500 via-pink-500 to-rose-600"
                />
              </div>
            </div>
          </div>

          {/* 5 Attack-Stage Pipeline Indicators */}
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] tracking-widest uppercase">
              <span className="text-slate-400">Final Challenge Progress</span>
              <span className="text-rose-300">
                Round {activeStageIndex + 1} / {stages.length} •{' '}
                {activeStageMeta.timedSurge ? 'TIMED ROUND' : 'NO TIMER'}
              </span>
            </div>

            <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
              {stages.map((stage, idx) => {
                const status = stageStatuses[idx];
                const isActive = status === 'active';
                const isDone = status === 'neutralized';
                const isFailed = status === 'breached';
                return (
                  <div
                    key={stage.waveNumber}
                    className={`relative flex flex-col items-center justify-center rounded-md border px-1.5 py-2 text-center transition-all ${
                      isActive
                        ? 'border-rose-400 bg-rose-500/20 text-white shadow-[0_0_16px_rgba(255,51,85,0.3)]'
                        : isDone
                          ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200'
                          : isFailed
                            ? 'border-rose-600/70 bg-rose-950/60 text-rose-300'
                            : 'border-slate-800 bg-slate-950/65 text-slate-500'
                    }`}
                    title={`Stage 0${stage.waveNumber}: ${stage.fullTitle}`}
                  >
                    <div className="flex items-center gap-1">
                      {isDone ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                      ) : isFailed ? (
                        <XCircle className="h-3.5 w-3.5 text-rose-400" />
                      ) : (
                        renderStageIcon(
                          stage.waveNumber,
                          `h-3.5 w-3.5 ${isActive ? 'text-rose-300' : 'text-slate-500'}`,
                        )
                      )}
                      <span className="font-mono text-[10px] font-bold">0{stage.waveNumber}</span>
                    </div>
                    <span className="mt-0.5 hidden font-mono text-[9px] font-semibold tracking-wider sm:block">
                      {stage.shortTitle}
                    </span>
                    {stage.timedSurge && status !== 'neutralized' && status !== 'breached' && (
                      <Clock
                        className={`absolute top-1 right-1 h-2.5 w-2.5 ${
                          isActive ? 'animate-pulse text-amber-300' : 'text-slate-600'
                        }`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recovery Controls + Module Status */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rose-500/20 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!canRepair}
                onClick={onRepair}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded border px-2.5 py-1.5 font-mono text-[11px] font-bold tracking-wider uppercase transition ${
                  canRepair
                    ? 'border-emerald-400/70 bg-emerald-500/18 text-emerald-200 hover:bg-emerald-500/30'
                    : 'cursor-not-allowed border-slate-800 bg-slate-900/60 text-slate-600'
                }`}
                title="Restore +22% NEMO health and push THE GHOST back by 6%"
              >
                <Wrench className="h-3.5 w-3.5" />
                HEAL NEMO ({repairCharges}/{maxRepairCharges})
              </button>

              <button
                type="button"
                disabled={!canTimeLock}
                onClick={onTimeLock}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded border px-2.5 py-1.5 font-mono text-[11px] font-bold tracking-wider uppercase transition ${
                  timeFrozenSec > 0
                    ? 'border-cyan-300 bg-cyan-500/25 text-cyan-100'
                    : canTimeLock
                      ? 'border-cyan-400/70 bg-cyan-500/18 text-cyan-200 hover:bg-cyan-500/30'
                      : 'cursor-not-allowed border-slate-800 bg-slate-900/60 text-slate-600'
                }`}
                title="Pause the countdown timer for 12s during a timed round"
              >
                <Timer className="h-3.5 w-3.5" />
                {timeFrozenSec > 0 ? `PAUSED (${timeFrozenSec}s)` : `PAUSE TIMER (${timeLockCharges})`}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-mono text-[10px] font-bold uppercase ${
                  activeModuleMastered
                    ? 'border-amber-400/55 bg-amber-500/15 text-amber-200'
                    : 'border-slate-700/80 bg-slate-900/65 text-slate-300'
                }`}
              >
                {activeModuleMastered && <Sparkles className="h-3 w-3 text-amber-300" />}
                {activeStageMeta.moduleName}: {activeModuleMastered ? 'MASTERED' : 'ACTIVE'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Stage Taunt Ticker */}
      <div className="mt-3 flex flex-col gap-1 border-t border-slate-800/80 pt-2.5 sm:flex-row sm:items-center sm:justify-between">
        <span className="font-mono text-[11px] font-bold tracking-widest text-rose-300 uppercase">
          STAGE 0{activeStageMeta.waveNumber} // {activeStageMeta.fullTitle}
        </span>
        <p className="font-mono text-xs italic text-slate-300">{ghostTaunt}</p>
      </div>
    </GlassPanel>
  );
};
