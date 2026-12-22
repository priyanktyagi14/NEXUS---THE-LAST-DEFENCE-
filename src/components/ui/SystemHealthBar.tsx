import { Activity, ShieldAlert, ShieldCheck } from 'lucide-react';
import React, { memo } from 'react';

interface SystemHealthBarProps {
  /** 0 to 100 percentage of NEXUS integrity / secured sectors */
  value: number;
  segments?: number;
  compact?: boolean;
  label?: string;
}

const SystemHealthBarInner: React.FC<SystemHealthBarProps> = ({
  value,
  segments = 20,
  compact = false,
  label = 'NEXUS SYSTEM HEALTH',
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const filledCount = Math.round((clamped / 100) * segments);

  const status =
    clamped >= 100
      ? {
          text: 'FORTIFIED',
          tone: 'text-emerald-300',
          badge: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200',
          fill: 'bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.65)]',
          icon: <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />,
        }
      : clamped >= 55
        ? {
            text: 'STABILIZING',
            tone: 'text-cyan-300',
            badge: 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200',
            fill: 'bg-cyan-400 shadow-[0_0_8px_rgba(0,240,255,0.65)]',
            icon: <Activity className="h-3.5 w-3.5 text-cyan-300" />,
          }
        : clamped >= 25
          ? {
              text: 'ELEVATED RISK',
              tone: 'text-purple-300',
              badge: 'border-purple-400/50 bg-purple-500/15 text-purple-200',
              fill: 'bg-purple-400 shadow-[0_0_8px_rgba(168,85,247,0.65)]',
              icon: <ShieldAlert className="h-3.5 w-3.5 text-purple-300" />,
            }
          : {
              text: 'UNDER SIEGE',
              tone: 'text-rose-300',
              badge: 'border-rose-500/60 bg-rose-500/18 text-rose-200',
              fill: 'bg-gradient-to-t from-rose-500 to-pink-400 shadow-[0_0_8px_rgba(255,51,85,0.7)]',
              icon: <ShieldAlert className="h-3.5 w-3.5 text-rose-400" />,
            };

  return (
    <div className="w-full">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.2em] text-slate-300 uppercase">
          {status.icon}
          <span>{label}</span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`font-mono rounded border px-1.5 py-0.5 text-[9px] font-bold tracking-widest uppercase ${status.badge}`}
          >
            {status.text}
          </span>
          <span className={`font-display text-sm font-black ${status.tone}`}>{clamped}%</span>
        </div>
      </div>

      <div
        className={`flex w-full gap-1 ${compact ? 'h-2.5' : 'h-3.5'}`}
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
      >
        {Array.from({ length: segments }, (_, i) => {
          const filled = i < filledCount;
          return (
            <div
              key={i}
              className={`h-full flex-1 rounded-[2px] transition-all duration-300 ${
                filled ? status.fill : 'bg-slate-800/80'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
};

export const SystemHealthBar = memo(SystemHealthBarInner);
