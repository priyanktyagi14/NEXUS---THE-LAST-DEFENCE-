import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Code2,
  Database,
  Eye,
  Fingerprint,
  Lock,
  Play,
  ShieldAlert,
  Skull,
  Star,
} from 'lucide-react';
import React, { memo } from 'react';
import { MAIN_MISSION_IDS } from '../../data/missions';
import { useGame } from '../../state/GameContext';
import { getEffectiveScenarioCount } from '../../systems/difficulty';
import { formatDuration } from '../../systems/scoring';
import type { MissionMeta } from '../../types/game';
import { CyberButton } from './CyberButton';
import { GlitchText } from './GlitchText';

interface MissionCardProps {
  mission: MissionMeta;
  index?: number;
  variant?: 'standard' | 'boss';
  onDeploy: () => void;
}

const ACCENT_THEME: Record<
  MissionMeta['color'],
  {
    border: string;
    hoverBorder: string;
    bgGrad: string;
    scanGrad: string;
    badge: string;
    subtitle: string;
    iconBox: string;
    glow: string;
    motifColor: string;
    btnVariant: 'cyan' | 'purple' | 'magenta' | 'danger' | 'emerald' | 'amber';
  }
> = {
  cyan: {
    border: 'border-cyan-500/35',
    hoverBorder: 'hover:border-cyan-300/80',
    bgGrad: 'linear-gradient(145deg, rgba(0, 240, 255, 0.09) 0%, rgba(7, 14, 30, 0.92) 55%, rgba(4, 8, 20, 0.96) 100%)',
    scanGrad: 'linear-gradient(to bottom, transparent, rgba(0, 240, 255, 0.14), transparent)',
    badge: 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200',
    subtitle: 'text-cyan-300',
    iconBox: 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200 shadow-[0_0_20px_rgba(0,240,255,0.2)]',
    glow: 'hover:shadow-[0_0_28px_rgba(0,240,255,0.18)]',
    motifColor: 'rgba(0, 240, 255, 0.12)',
    btnVariant: 'cyan',
  },
  purple: {
    border: 'border-purple-500/40',
    hoverBorder: 'hover:border-purple-300/80',
    bgGrad: 'linear-gradient(145deg, rgba(168, 85, 247, 0.11) 0%, rgba(12, 9, 32, 0.92) 55%, rgba(6, 5, 18, 0.96) 100%)',
    scanGrad: 'linear-gradient(to bottom, transparent, rgba(168, 85, 247, 0.15), transparent)',
    badge: 'border-purple-400/50 bg-purple-500/18 text-purple-200',
    subtitle: 'text-purple-300',
    iconBox: 'border-purple-400/55 bg-purple-500/18 text-purple-200 shadow-[0_0_20px_rgba(168,85,247,0.22)]',
    glow: 'hover:shadow-[0_0_28px_rgba(168,85,247,0.2)]',
    motifColor: 'rgba(168, 85, 247, 0.14)',
    btnVariant: 'purple',
  },
  magenta: {
    border: 'border-pink-500/40',
    hoverBorder: 'hover:border-pink-300/80',
    bgGrad: 'linear-gradient(145deg, rgba(236, 72, 153, 0.11) 0%, rgba(20, 8, 28, 0.92) 55%, rgba(8, 5, 16, 0.96) 100%)',
    scanGrad: 'linear-gradient(to bottom, transparent, rgba(236, 72, 153, 0.14), transparent)',
    badge: 'border-pink-400/55 bg-pink-500/18 text-pink-200',
    subtitle: 'text-pink-300',
    iconBox: 'border-pink-400/55 bg-pink-500/18 text-pink-200 shadow-[0_0_20px_rgba(236,72,153,0.22)]',
    glow: 'hover:shadow-[0_0_28px_rgba(236,72,153,0.2)]',
    motifColor: 'rgba(236, 72, 153, 0.13)',
    btnVariant: 'magenta',
  },
  amber: {
    border: 'border-amber-500/40',
    hoverBorder: 'hover:border-amber-300/80',
    bgGrad: 'linear-gradient(145deg, rgba(245, 158, 11, 0.1) 0%, rgba(18, 13, 10, 0.92) 55%, rgba(7, 8, 16, 0.96) 100%)',
    scanGrad: 'linear-gradient(to bottom, transparent, rgba(245, 158, 11, 0.13), transparent)',
    badge: 'border-amber-400/50 bg-amber-500/15 text-amber-200',
    subtitle: 'text-amber-300',
    iconBox: 'border-amber-400/55 bg-amber-500/15 text-amber-200 shadow-[0_0_20px_rgba(245,158,11,0.18)]',
    glow: 'hover:shadow-[0_0_28px_rgba(245,158,11,0.16)]',
    motifColor: 'rgba(245, 158, 11, 0.13)',
    btnVariant: 'amber',
  },
  emerald: {
    border: 'border-emerald-500/40',
    hoverBorder: 'hover:border-emerald-300/80',
    bgGrad: 'linear-gradient(145deg, rgba(16, 185, 129, 0.1) 0%, rgba(6, 18, 22, 0.92) 55%, rgba(4, 10, 16, 0.96) 100%)',
    scanGrad: 'linear-gradient(to bottom, transparent, rgba(16, 185, 129, 0.14), transparent)',
    badge: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200',
    subtitle: 'text-emerald-300',
    iconBox: 'border-emerald-400/55 bg-emerald-500/15 text-emerald-200 shadow-[0_0_20px_rgba(16,185,129,0.2)]',
    glow: 'hover:shadow-[0_0_28px_rgba(16,185,129,0.18)]',
    motifColor: 'rgba(16, 185, 129, 0.13)',
    btnVariant: 'emerald',
  },
  red: {
    border: 'border-rose-500/50',
    hoverBorder: 'hover:border-rose-400',
    bgGrad: 'linear-gradient(135deg, rgba(255, 51, 85, 0.14) 0%, rgba(28, 7, 22, 0.93) 50%, rgba(12, 4, 16, 0.97) 100%)',
    scanGrad: 'linear-gradient(to bottom, transparent, rgba(255, 51, 85, 0.16), transparent)',
    badge: 'border-rose-500/60 bg-rose-500/20 text-rose-200',
    subtitle: 'text-rose-300',
    iconBox: 'border-rose-500/60 bg-rose-500/20 text-rose-200 shadow-[0_0_24px_rgba(255,51,85,0.28)]',
    glow: 'hover:shadow-[0_0_32px_rgba(255,51,85,0.25)]',
    motifColor: 'rgba(255, 51, 85, 0.14)',
    btnVariant: 'danger',
  },
};

function renderMissionIcon(threatType: MissionMeta['threatType']) {
  switch (threatType) {
    case 'prompt-injection':
      return <Eye className="h-6 w-6" />;
    case 'excessive-permissions':
      return <Lock className="h-6 w-6" />;
    case 'deepfake':
      return <Fingerprint className="h-6 w-6" />;
    case 'vulnerable-code':
      return <Code2 className="h-6 w-6" />;
    case 'poisoned-memory':
      return <Database className="h-6 w-6" />;
    case 'ghost-protocol':
      return <Skull className="h-7 w-7" />;
  }
}

/** Unique subtle geometric SVG motif per mission so each card feels distinct */
function renderCardMotif(threatType: MissionMeta['threatType'], color: string) {
  switch (threatType) {
    case 'prompt-injection':
      return (
        <svg viewBox="0 0 140 140" className="h-36 w-36" fill="none" aria-hidden="true">
          <circle cx="70" cy="70" r="56" stroke={color} strokeWidth="1" strokeDasharray="6 6" />
          <path d="M16 70 Q70 20 124 70 Q70 120 16 70 Z" stroke={color} strokeWidth="1.4" />
          <circle cx="70" cy="70" r="16" stroke={color} strokeWidth="1.6" />
          <line x1="70" y1="6" x2="70" y2="134" stroke={color} strokeWidth="0.7" />
        </svg>
      );
    case 'excessive-permissions':
      return (
        <svg viewBox="0 0 140 140" className="h-36 w-36" fill="none" aria-hidden="true">
          <polygon points="70,12 122,41 122,99 70,128 18,99 18,41" stroke={color} strokeWidth="1.4" />
          <polygon points="70,30 106,50 106,90 70,110 34,90 34,50" stroke={color} strokeWidth="1" strokeDasharray="8 4" />
          <rect x="54" y="64" width="32" height="24" rx="3" stroke={color} strokeWidth="1.4" />
          <path d="M60 64 V54 A10 10 0 0 1 80 54 V64" stroke={color} strokeWidth="1.4" />
        </svg>
      );
    case 'deepfake':
      return (
        <svg viewBox="0 0 140 140" className="h-36 w-36" fill="none" aria-hidden="true">
          <path d="M20 70 H38 L48 42 L60 98 L72 30 L84 106 L96 58 L104 70 H122" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="70" cy="70" r="46" stroke={color} strokeWidth="1" strokeDasharray="12 8" />
          <path d="M38 30 H24 V44 M102 30 H116 V44 M38 110 H24 V96 M102 110 H116 V96" stroke={color} strokeWidth="1.5" />
        </svg>
      );
    case 'vulnerable-code':
      return (
        <svg viewBox="0 0 140 140" className="h-36 w-36" fill="none" aria-hidden="true">
          <path d="M48 34 L22 70 L48 106" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M92 34 L118 70 L92 106" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="78" y1="28" x2="62" y2="112" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
          <rect x="12" y="16" width="116" height="108" stroke={color} strokeWidth="0.8" strokeDasharray="4 8" />
        </svg>
      );
    case 'poisoned-memory':
      return (
        <svg viewBox="0 0 140 140" className="h-36 w-36" fill="none" aria-hidden="true">
          <circle cx="42" cy="44" r="10" stroke={color} strokeWidth="1.5" />
          <circle cx="98" cy="40" r="8" stroke={color} strokeWidth="1.5" />
          <circle cx="72" cy="78" r="13" stroke={color} strokeWidth="1.8" />
          <circle cx="36" cy="102" r="7" stroke={color} strokeWidth="1.5" />
          <circle cx="106" cy="104" r="9" stroke={color} strokeWidth="1.5" />
          <line x1="50" y1="50" x2="63" y2="68" stroke={color} strokeWidth="1.1" />
          <line x1="92" y1="46" x2="79" y2="67" stroke={color} strokeWidth="1.1" />
          <line x1="62" y1="87" x2="42" y2="98" stroke={color} strokeWidth="1.1" />
          <line x1="83" y1="85" x2="99" y2="98" stroke={color} strokeWidth="1.1" />
          <line x1="52" y1="42" x2="90" y2="40" stroke={color} strokeWidth="0.8" strokeDasharray="4 4" />
        </svg>
      );
    case 'ghost-protocol':
      return (
        <svg viewBox="0 0 220 220" className="h-56 w-56" fill="none" aria-hidden="true">
          <circle cx="110" cy="110" r="94" stroke={color} strokeWidth="1.5" strokeDasharray="16 8" />
          <circle cx="110" cy="110" r="70" stroke={color} strokeWidth="1" />
          <polygon points="110,20 188,155 32,155" stroke={color} strokeWidth="1.3" />
          <polygon points="110,200 188,65 32,65" stroke={color} strokeWidth="1.3" strokeOpacity="0.65" />
          <circle cx="110" cy="110" r="22" stroke={color} strokeWidth="2" />
        </svg>
      );
  }
}

const MissionCardInner: React.FC<MissionCardProps> = ({
  mission,
  index = 0,
  variant = 'standard',
  onDeploy,
}) => {
  const { state, canPlayMission } = useGame();
  const unlocked = canPlayMission(mission.id);
  const prog = state.missions[mission.id];
  const isBoss = variant === 'boss' || mission.id === 'boss';
  const theme = ACCENT_THEME[mission.color];
  const activeScenarioCount = getEffectiveScenarioCount(mission.id, state.settings.difficulty);

  const mainCompletedCount = MAIN_MISSION_IDS.filter(
    (id) => state.missions[id].completed,
  ).length;

  if (isBoss) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.12 }}
        className={[
          'group relative overflow-hidden rounded-lg border transition-all duration-300',
          unlocked
            ? 'border-rose-500/75 shadow-[0_0_36px_rgba(255,51,85,0.22)]'
            : 'border-rose-500/35 opacity-95',
        ].join(' ')}
        style={{ background: theme.bgGrad }}
      >
        {/* Subtle scan sweep */}
        <div
          className="card-scan-line"
          style={{ background: theme.scanGrad }}
        />

        {/* Motif watermark */}
        <div className="pointer-events-none absolute -right-10 -bottom-12 opacity-60 transition-transform duration-500 group-hover:scale-105">
          {renderCardMotif('ghost-protocol', theme.motifColor)}
        </div>

        {/* Diagonal warning stripe header */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b border-rose-500/25 px-5 py-2 font-mono text-[10px] font-bold tracking-[0.24em] uppercase"
          style={{
            background:
              'repeating-linear-gradient(-45deg, rgba(255,51,85,0.08), rgba(255,51,85,0.08) 10px, transparent 10px, transparent 20px)',
          }}
        >
          <span className="flex items-center gap-2 text-rose-300">
            <ShieldAlert className="h-3.5 w-3.5" />
            OMEGA CLEARANCE // FINAL BOSS ENCOUNTER
          </span>
          <span className={unlocked ? 'text-emerald-300' : 'text-rose-400'}>
            {unlocked ? 'CONTAINMENT OPEN — ENGAGE AT WILL' : `LOCKED // ${mainCompletedCount}/5 SECTORS CLEARED`}
          </span>
        </div>

        <div className="relative z-10 flex flex-col gap-6 p-5 sm:p-7 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div
              className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border ${
                unlocked
                  ? theme.iconBox
                  : 'border-rose-500/35 bg-slate-950/80 text-rose-400/75'
              }`}
            >
              {unlocked ? <Skull className="h-8 w-8" /> : <Lock className="h-7 w-7" />}
            </div>

            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono rounded border border-rose-500/50 bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold tracking-widest text-rose-200 uppercase">
                  MISSION 06 • FINAL BOSS
                </span>
                <span className="font-mono text-[11px] text-pink-300">
                  {mission.scenarioCount} MULTI-VECTOR WAVES • {mission.baseXp} XP
                </span>
              </div>

              <h2 className="font-display mt-2.5 text-xl font-black tracking-wider text-white sm:text-2xl">
                <GlitchText text={mission.title} intense={unlocked} />
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
                {mission.description}
              </p>

              {/* 5-Sector Lock Seal Matrix */}
              <div className="mt-4">
                <div className="mb-1.5 font-mono text-[10px] tracking-widest text-slate-400 uppercase">
                  Containment Seals ({mainCompletedCount}/5)
                </div>
                <div className="grid grid-cols-5 gap-1.5 sm:inline-grid sm:gap-2">
                  {MAIN_MISSION_IDS.map((id, i) => {
                    const done = state.missions[id].completed;
                    return (
                      <div
                        key={id}
                        className={`font-mono flex items-center justify-center gap-1 rounded border px-1.5 py-1.5 text-[10px] font-bold transition-colors sm:px-2.5 sm:py-1 ${
                          done
                            ? 'border-emerald-400/60 bg-emerald-500/18 text-emerald-200'
                            : 'border-slate-700/80 bg-slate-950/75 text-slate-400'
                        }`}
                      >
                        {done ? (
                          <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-300" />
                        ) : (
                          <Lock className="h-2.5 w-2.5 shrink-0 text-rose-400/80" />
                        )}
                        <span>M{i + 1}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-col gap-2.5 lg:w-56">
            {prog.completed && (
              <div className="flex items-center justify-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/12 px-3 py-1.5 font-mono text-[11px] font-bold text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                DEFEATED • {prog.bestScore.toLocaleString()}
              </div>
            )}
            <CyberButton
              variant={unlocked ? 'danger' : 'ghost'}
              size="lg"
              fullWidth
              disabled={!unlocked}
              onClick={onDeploy}
              icon={
                unlocked ? (
                  <Skull className="h-4 w-4" />
                ) : (
                  <Lock className="h-4 w-4" />
                )
              }
            >
              {!unlocked
                ? `LOCKED (${mainCompletedCount}/5)`
                : prog.completed
                  ? 'REPLAY BOSS'
                  : 'ENGAGE BOSS'}
            </CyberButton>
            {!unlocked && (
              <p className="text-center font-mono text-[10px] text-rose-300/75">
                Complete all 5 missions to unlock
              </p>
            )}
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.055 }}
      className={[
        'group relative flex h-full flex-col justify-between overflow-hidden rounded-lg border p-5 transition-all duration-300',
        theme.border,
        theme.hoverBorder,
        theme.glow,
      ].join(' ')}
      style={{ background: theme.bgGrad }}
    >
      {/* Top glowing accent strip */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
        style={{ background: theme.motifColor.replace(/0\.\d+\)$/, '0.9)') }}
      />

      {/* Animated hover scan sweep */}
      <div
        className="card-scan-line"
        style={{ background: theme.scanGrad }}
      />

      {/* Unique geometric vector watermark */}
      <div className="pointer-events-none absolute -right-6 -bottom-6 opacity-80 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3">
        {renderCardMotif(mission.threatType, theme.motifColor)}
      </div>

      {/* Card Body */}
      <div className="relative z-10">
        <div className="flex items-start justify-between gap-3">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-md border transition-transform duration-300 group-hover:scale-105 ${theme.iconBox}`}
          >
            {renderMissionIcon(mission.threatType)}
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <span
              className={`font-mono rounded border px-2 py-0.5 text-[10px] font-bold tracking-widest uppercase ${theme.badge}`}
            >
              M-{mission.number} // {mission.threatLabel}
            </span>
            <div className="flex items-center gap-0.5" aria-label={`Stars earned: ${prog.bestStars} of 3`}>
              {[0, 1, 2].map((s) => (
                <Star
                  key={s}
                  className={`h-3.5 w-3.5 ${
                    s < prog.bestStars
                      ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_5px_rgba(245,158,11,0.6)]'
                      : 'text-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4">
          <h3 className="font-display text-base font-bold tracking-wide text-white">
            {mission.title}
          </h3>
          <div className={`font-mono mt-0.5 text-[11px] font-semibold ${theme.subtitle}`}>
            {mission.subtitle}
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-slate-300 sm:text-[13px]">
            {mission.description}
          </p>
        </div>
      </div>

      {/* Card Footer */}
      <div className="relative z-10 mt-5 border-t border-slate-700/50 pt-4">
        <div className="mb-2 flex items-center justify-between font-mono text-[10px] tracking-wider uppercase">
          <span className="text-slate-400">
            {activeScenarioCount} SCENARIOS • {mission.baseXp} XP
          </span>
          {prog.completed ? (
            <span className="inline-flex items-center gap-1 font-bold text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              BEST {prog.bestScore.toLocaleString()}
            </span>
          ) : (
            <span className={`font-bold ${theme.subtitle}`}>AVAILABLE</span>
          )}
        </div>

        {prog.completed && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded border border-slate-800/80 bg-slate-950/60 px-2.5 py-1.5 font-mono text-[10px] text-slate-300">
            <span>
              ACC: <strong className="text-emerald-300">{prog.bestAccuracy}%</strong>
            </span>
            <span>
              TIME: <strong className="text-sky-300">{prog.bestTimeSec ? formatDuration(prog.bestTimeSec) : '--'}</strong>
            </span>
            <span>
              COMBO: <strong className="text-purple-300">{prog.bestCombo > 0 ? `${prog.bestCombo}x` : '--'}</strong>
            </span>
          </div>
        )}

        <CyberButton
          variant={prog.completed ? 'emerald' : theme.btnVariant}
          size="md"
          fullWidth
          onClick={onDeploy}
          icon={<Play className="h-3.5 w-3.5 fill-current" />}
        >
          {prog.completed ? 'REPLAY SECTOR' : `DEPLOY M-${mission.number}`}
        </CyberButton>
      </div>
    </motion.article>
  );
};

export const MissionCard = memo(MissionCardInner);
