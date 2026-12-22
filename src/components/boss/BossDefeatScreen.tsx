import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Home,
  RotateCcw,
  ShieldAlert,
  Skull,
  Target,
  XCircle,
} from 'lucide-react';
import React from 'react';
import type { BossStageMeta } from '../../data/bossScenarios';
import { audio } from '../../systems/audio';
import type { MissionId, MissionResult } from '../../types/game';
import { CyberButton } from '../ui/CyberButton';
import { GlassPanel } from '../ui/GlassPanel';
import { GlitchText } from '../ui/GlitchText';
import { NexusCore } from '../ui/NexusCore';

interface BossDefeatScreenProps {
  result: MissionResult;
  stages: BossStageMeta[];
  onRetry: () => void;
  onPracticeMission: (missionId: MissionId) => void;
  onMissionMap: () => void;
  onCommandCenter: () => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${String(s).padStart(2, '0')}s` : `${s}s`;
}

export const BossDefeatScreen: React.FC<BossDefeatScreenProps> = ({
  result,
  stages,
  onRetry,
  onPracticeMission,
  onMissionMap,
  onCommandCenter,
}) => {
  const failedOutcomes = result.outcomes.filter((o) => !o.correct);
  const integrityLeft = result.bossIntegrityRemaining ?? 0;
  const ghostProgress = result.ghostProgressRemaining ?? 100;

  return (
    <div className="relative z-10 mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <GlassPanel
          accent="red"
          corners
          padding="lg"
          className="shadow-[0_0_52px_rgba(255,51,85,0.28)]"
        >
          {/* Core Critical Failure Header */}
          <div className="flex flex-col items-center text-center">
            <motion.div
              initial={{ scale: 1.08 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.4 }}
              className="relative"
            >
              <NexusCore mode="critical" size="md" />
            </motion.div>

            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-rose-500/65 bg-rose-500/20 px-3.5 py-1 font-mono text-[11px] font-bold tracking-[0.22em] text-rose-200 uppercase">
              <Skull className="h-4 w-4 animate-pulse" />
              CORE FAILURE // RECOVERY BRIEFING
            </div>

            <h1 className="font-display mt-3 text-3xl font-black tracking-wider text-rose-300 sm:text-4xl">
              <GlitchText text="NEXUS BREACHED" intense />
            </h1>

            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              {integrityLeft <= 0
                ? 'System integrity collapsed to 0% before THE GHOST could be contained.'
                : ghostProgress >= 100
                  ? 'THE GHOST reached 100% breach saturation and seized temporary core control.'
                  : 'Too many attack sequences were breached to stabilize NEXUS on reboot.'}{' '}
              Review the exact mistakes below, reinforce any weak sectors, and re-engage immediately.
            </p>

            {/* Telemetry Row */}
            <div className="mt-6 grid w-full grid-cols-2 gap-3 sm:grid-cols-5">
              {[
                { label: 'INTEGRITY LEFT', value: `${integrityLeft}%`, color: 'text-rose-400' },
                { label: 'GHOST THREAT', value: `${ghostProgress}%`, color: 'text-pink-300' },
                { label: 'STAGES HELD', value: `${result.correctCount} / ${result.totalCount}`, color: 'text-cyan-300' },
                { label: 'TIME SURVIVED', value: formatTime(result.timeTakenSec), color: 'text-slate-200' },
                { label: 'LEARNING XP', value: `+${result.xpEarned}`, color: 'text-amber-300' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-md border border-slate-800 bg-slate-950/75 p-3"
                >
                  <div className="font-mono text-[9px] tracking-widest text-slate-400">
                    {stat.label}
                  </div>
                  <div className={`font-display mt-1 text-lg font-black ${stat.color}`}>
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>

            {/* Primary Recovery Actions */}
            <div className="mt-6 flex w-full flex-col gap-2.5 sm:flex-row sm:justify-center">
              <CyberButton
                variant="danger"
                size="lg"
                onClick={onRetry}
                icon={<RotateCcw className="h-4 w-4" />}
              >
                RETRY BOSS BATTLE
              </CyberButton>
              <CyberButton
                variant="purple"
                size="lg"
                onClick={onMissionMap}
                icon={<Target className="h-4 w-4" />}
              >
                MISSION MAP
              </CyberButton>
              <CyberButton
                variant="ghost"
                size="lg"
                onClick={onCommandCenter}
                icon={<Home className="h-4 w-4" />}
              >
                COMMAND CENTER
              </CyberButton>
            </div>
          </div>
        </GlassPanel>

        {/* Detailed Mistake Recovery Analysis */}
        <GlassPanel accent="slate" padding="md" className="mt-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-xs font-bold tracking-widest text-white uppercase">
              <ShieldAlert className="h-4 w-4 text-rose-400" />
              Post-Breach Mistake Recovery ({failedOutcomes.length} Failed)
            </h2>
            <span className="font-mono text-[10px] text-slate-400">
              Practice weak sectors to sharpen reflexes
            </span>
          </div>

          <div className="space-y-3">
            {stages.map((stage, idx) => {
              const out = result.outcomes[idx];
              if (!out) {
                return (
                  <div
                    key={stage.waveNumber}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-800 bg-slate-950/50 px-3.5 py-2.5 opacity-70"
                  >
                    <div className="font-mono text-xs text-slate-400">
                      STAGE 0{stage.waveNumber} // {stage.fullTitle}
                    </div>
                    <span className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-500">
                      NOT REACHED
                    </span>
                  </div>
                );
              }

              return (
                <div
                  key={stage.waveNumber}
                  className={`rounded-md border p-3.5 ${
                    out.correct
                      ? 'border-emerald-500/35 bg-emerald-500/8'
                      : 'border-rose-500/50 bg-rose-500/10'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-start gap-2">
                      {out.correct ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                      ) : (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                      )}
                      <div>
                        <div className="font-mono text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                          STAGE 0{stage.waveNumber} // {stage.fullTitle}
                        </div>
                        <div className="text-sm font-semibold text-white">{out.title}</div>
                      </div>
                    </div>

                    {!out.correct && (
                      <button
                        type="button"
                        onClick={() => {
                          audio.playClick();
                          onPracticeMission(stage.linkedMissionId);
                        }}
                        className="shrink-0 cursor-pointer rounded border border-cyan-400/55 bg-cyan-500/15 px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider text-cyan-200 uppercase transition hover:bg-cyan-500/28"
                      >
                        Practice M-0{stage.waveNumber}
                      </button>
                    )}
                  </div>

                  {out.detailNote && (
                    <p
                      className={`mt-2 rounded border px-3 py-1.5 font-mono text-xs ${
                        out.correct
                          ? 'border-emerald-500/25 bg-slate-950/55 text-emerald-200'
                          : 'border-rose-500/30 bg-slate-950/65 text-rose-200'
                      }`}
                    >
                      {out.detailNote}
                    </p>
                  )}

                  {!out.correct && (
                    <div className="mt-2 space-y-1.5 text-xs leading-relaxed">
                      {out.commonMistakesExplanation && (
                        <p className="flex items-start gap-1.5 text-rose-200/90">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                          <span>
                            <strong className="font-mono text-rose-300 uppercase">
                              Why it failed:{' '}
                            </strong>
                            {out.commonMistakesExplanation}
                          </span>
                        </p>
                      )}
                      <p className="text-emerald-200/90">
                        <strong className="font-mono text-emerald-300 uppercase">
                          How to counter:{' '}
                        </strong>
                        {out.keyTakeaway}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </GlassPanel>
      </motion.div>
    </div>
  );
};
