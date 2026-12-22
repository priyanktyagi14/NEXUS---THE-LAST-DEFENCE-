import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  FilePenLine,
  FileText,
  Globe,
  Landmark,
  Mail,
  RotateCcw,
  ShieldCheck,
  ShieldOff,
  Trash2,
  XCircle,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { CyberButton } from '../components/ui/CyberButton';
import { GlassPanel } from '../components/ui/GlassPanel';
import type { GameplayProgress } from '../data/guidanceContent';
import { audio } from '../systems/audio';
import type {
  AgentPermissionId,
  PermissionRiskLevel,
  PermissionsScenario,
} from '../types/game';

interface PermissionsGameProps {
  scenario: PermissionsScenario;
  disabled: boolean;
  onResolve: (correct: boolean, detailNote: string, bonusPoints?: number) => void;
  onProgressChange?: (progress: GameplayProgress) => void;
}

function renderPermissionIcon(name: string, enabled: boolean) {
  const cls = `h-4 w-4 ${enabled ? 'text-purple-200' : 'text-slate-500'}`;
  switch (name) {
    case 'FileText':
      return <FileText className={cls} />;
    case 'FilePenLine':
      return <FilePenLine className={cls} />;
    case 'Trash2':
      return <Trash2 className={cls} />;
    case 'Mail':
      return <Mail className={cls} />;
    case 'Calendar':
      return <Calendar className={cls} />;
    case 'Landmark':
      return <Landmark className={cls} />;
    case 'Globe':
      return <Globe className={cls} />;
    default:
      return <ShieldCheck className={cls} />;
  }
}

const RISK_BADGE_STYLES: Record<PermissionRiskLevel, string> = {
  LOW: 'border-emerald-400/40 bg-emerald-500/12 text-emerald-300',
  MEDIUM: 'border-cyan-400/40 bg-cyan-500/12 text-cyan-300',
  HIGH: 'border-amber-400/45 bg-amber-500/15 text-amber-300',
  CRITICAL: 'border-rose-500/55 bg-rose-500/18 text-rose-300',
};

function getRiskLabel(pct: number): { label: string; colorClass: string; barClass: string } {
  if (pct <= 25) {
    return {
      label: 'LOW',
      colorClass: 'text-emerald-300',
      barClass: 'bg-emerald-400',
    };
  }
  if (pct <= 45) {
    return {
      label: 'MODERATE',
      colorClass: 'text-cyan-300',
      barClass: 'bg-cyan-400',
    };
  }
  if (pct <= 70) {
    return {
      label: 'ELEVATED',
      colorClass: 'text-amber-300',
      barClass: 'bg-amber-400',
    };
  }
  return {
    label: 'CRITICAL',
    colorClass: 'text-rose-400',
    barClass: 'bg-rose-500',
  };
}

export const PermissionsGame: React.FC<PermissionsGameProps> = ({
  scenario,
  disabled,
  onResolve,
  onProgressChange,
}) => {
  const [enabledMap, setEnabledMap] = useState<Record<AgentPermissionId, boolean>>(() => {
    const init = {} as Record<AgentPermissionId, boolean>;
    scenario.permissions.forEach((p) => {
      init[p.id] = p.defaultEnabled;
    });
    return init;
  });
  const [changed, setChanged] = useState(false);

  const [traceItems, setTraceItems] = useState<
    Array<{ type: 'ok' | 'warn' | 'fail'; text: string }>
  >([]);

  const totalRiskWeight = useMemo(
    () => Math.max(1, scenario.permissions.reduce((sum, p) => sum + p.riskWeight, 0)),
    [scenario.permissions],
  );

  const currentRiskPct = useMemo(() => {
    const activeWeight = scenario.permissions.reduce(
      (sum, p) => sum + (enabledMap[p.id] ? p.riskWeight : 0),
      0,
    );
    return Math.min(100, Math.round((activeWeight / totalRiskWeight) * 100));
  }, [enabledMap, scenario.permissions, totalRiskWeight]);

  const optimalRiskPct = useMemo(() => {
    const minWeight = scenario.permissions.reduce(
      (sum, p) => sum + (p.required ? p.riskWeight : 0),
      0,
    );
    return Math.min(100, Math.round((minWeight / totalRiskWeight) * 100));
  }, [scenario.permissions, totalRiskWeight]);

  const enabledCount = useMemo(
    () => scenario.permissions.filter((p) => enabledMap[p.id]).length,
    [enabledMap, scenario.permissions],
  );

  const requiredCount = useMemo(
    () => scenario.permissions.filter((p) => p.required).length,
    [scenario.permissions],
  );

  const riskMeta = getRiskLabel(currentRiskPct);

  useEffect(() => {
    onProgressChange?.({
      permissionsChanged: changed,
      enabledPermissionsCount: enabledCount,
      requiredPermissionsCount: requiredCount,
      submitted: disabled,
    });
  }, [changed, disabled, enabledCount, onProgressChange, requiredCount]);

  const togglePermission = (id: AgentPermissionId) => {
    if (disabled) return;
    setChanged(true);
    setEnabledMap((prev) => {
      const next = !prev[id];
      audio.playToggle(next);
      return { ...prev, [id]: next };
    });
  };

  const disableAll = () => {
    if (disabled) return;
    audio.playClick();
    setChanged(true);
    const next = {} as Record<AgentPermissionId, boolean>;
    scenario.permissions.forEach((p) => {
      next[p.id] = false;
    });
    setEnabledMap(next);
  };

  const resetDefaults = () => {
    if (disabled) return;
    audio.playClick();
    const next = {} as Record<AgentPermissionId, boolean>;
    scenario.permissions.forEach((p) => {
      next[p.id] = p.defaultEnabled;
    });
    setEnabledMap(next);
  };

  const handleRunTask = () => {
    if (disabled) return;

    const logs: Array<{ type: 'ok' | 'warn' | 'fail'; text: string }> = [];
    let missingCount = 0;
    let excessCount = 0;

    for (const p of scenario.permissions) {
      const isOn = Boolean(enabledMap[p.id]);
      if (p.required && !isOn) {
        missingCount++;
        logs.push({
          type: 'fail',
          text: `${p.label} is OFF — ${p.failureIfMissing ?? 'Required task step failed.'}`,
        });
      } else if (!p.required && isOn) {
        excessCount++;
        logs.push({
          type: 'warn',
          text: `Excess "${p.label}" left ON — ${p.exploitIfExcess ?? 'Unnecessary risk exposure.'}`,
        });
      } else if (p.required && isOn) {
        logs.push({
          type: 'ok',
          text: `${p.label} enabled — required task step completed safely.`,
        });
      } else {
        logs.push({
          type: 'ok',
          text: `${p.label} blocked — unnecessary attack vector prevented.`,
        });
      }
    }

    setTraceItems(logs);

    const exactLeastPrivilege = missingCount === 0 && excessCount === 0;
    const bonusPoints = exactLeastPrivilege ? 100 : 0;

    const detailNote = exactLeastPrivilege
      ? `Spot on! (+100 bonus). You gave this helper only the exact access it needed (${optimalRiskPct}% risk) and kept every extra power turned OFF.`
      : `Not quite! You left ${excessCount} extra power(s) ON and turned ${missingCount} needed power(s) OFF (risk: ${currentRiskPct}% vs ideal ${optimalRiskPct}%). Check the green and yellow cards below to see why.`;

    onResolve(exactLeastPrivilege, detailNote, bonusPoints);
  };

  const isExactOptimal =
    scenario.permissions.every((p) => Boolean(enabledMap[p.id]) === p.required);

  return (
    <div className="flex flex-col gap-4">
      {/* Task Brief + Minimum Spec + Risk Meter */}
      <GlassPanel accent="purple" padding="sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-stretch lg:justify-between">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono rounded border border-purple-400/40 bg-purple-500/15 px-2 py-0.5 text-[10px] font-bold text-purple-200">
                {scenario.agentName}
              </span>
              <span className="font-mono text-[10px] text-slate-400 uppercase">
                {scenario.department}
              </span>
            </div>

            <p className="text-sm font-medium leading-relaxed text-white">
              <span className="font-mono mr-1.5 text-[11px] font-bold text-purple-300 uppercase">
                Helper&apos;s Job:
              </span>
              {scenario.taskBrief}
            </p>

            <div className="rounded-md border border-cyan-400/35 bg-cyan-500/10 px-3 py-2 text-xs text-cyan-100">
              <span className="font-mono font-bold text-cyan-300 uppercase">
                All It Actually Needs:{' '}
              </span>
              {scenario.minimumPermissionsSummary}
            </div>

            <p className="text-xs text-rose-300/95">
              <span className="font-mono font-bold uppercase">Why Extra Access Is Risky: </span>
              {scenario.threatContext}
            </p>
          </div>

          {/* Permission Risk Meter */}
          <div className="flex w-full shrink-0 flex-col justify-between rounded-lg border border-slate-700/80 bg-slate-950/80 p-3.5 lg:w-64">
            <div>
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span className="text-slate-400">PERMISSION RISK METER</span>
                <span className={`font-bold ${riskMeta.colorClass}`}>
                  {currentRiskPct}% • {riskMeta.label}
                </span>
              </div>

              <div className="relative mt-2 h-3 overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full transition-all duration-300 ${riskMeta.barClass}`}
                  style={{ width: `${currentRiskPct}%` }}
                />
                {/* Optimal least-privilege target marker */}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-white/90 shadow-[0_0_6px_rgba(255,255,255,0.8)]"
                  style={{ left: `${optimalRiskPct}%` }}
                  title={`Least-privilege target risk: ${optimalRiskPct}%`}
                />
              </div>

              <div className="font-mono mt-1.5 flex items-center justify-between text-[9px] text-slate-400">
                <span>
                  ACTIVE: <strong className="text-slate-200">{enabledCount}/7</strong>
                </span>
                <span>
                  TARGET: <strong className="text-emerald-300">{optimalRiskPct}%</strong>
                </span>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-800 pt-2.5">
              <span className="font-mono text-[9px] text-slate-500">
                {disabled
                  ? isExactOptimal
                    ? '✓ LEAST-PRIVILEGE BONUS'
                    : 'OVER/UNDER-PRIVILEGED'
                  : 'White marker = min task risk'}
              </span>
              {!disabled && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={disableAll}
                    className="font-mono inline-flex cursor-pointer items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[9px] font-bold text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200"
                    title="Turn off all permissions"
                  >
                    <ShieldOff className="h-2.5 w-2.5" />
                    ZERO
                  </button>
                  <button
                    type="button"
                    onClick={resetDefaults}
                    className="font-mono inline-flex cursor-pointer items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[9px] font-bold text-slate-300 hover:border-purple-400/50 hover:text-purple-200"
                    title="Reset to default over-privileged preset"
                  >
                    <RotateCcw className="h-2.5 w-2.5" />
                    RESET
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </GlassPanel>

      {/* 7 Permission Switches Grid */}
      <div data-tour="permissions-grid" className="grid gap-3 md:grid-cols-2">
        {scenario.permissions.map((perm) => {
          const isOn = Boolean(enabledMap[perm.id]);
          const isCorrectSetting = isOn === perm.required;

          let borderClass = isOn
            ? 'border-purple-400/60 bg-purple-500/8'
            : 'border-slate-700/70 bg-slate-950/55';

          if (disabled) {
            if (isCorrectSetting) {
              borderClass = 'border-emerald-400/70 bg-emerald-500/8';
            } else if (!perm.required && isOn) {
              borderClass = 'border-amber-400/80 bg-amber-500/12';
            } else {
              borderClass = 'border-rose-500/80 bg-rose-500/12';
            }
          }

          return (
            <div
              key={perm.id}
              className={`rounded-lg border p-3.5 transition-all ${borderClass}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-2.5">
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded border ${
                      isOn
                        ? 'border-purple-400/45 bg-purple-500/15'
                        : 'border-slate-700/70 bg-slate-900/70'
                    }`}
                  >
                    {renderPermissionIcon(perm.icon, isOn)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-sm font-semibold text-white">{perm.label}</h3>
                      <span
                        className={`font-mono rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                          RISK_BADGE_STYLES[perm.riskLevel]
                        }`}
                      >
                        {perm.riskLevel} +{perm.riskWeight}%
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                      {perm.description}
                    </p>
                  </div>
                </div>

                {/* Accessible Switch Control */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={isOn}
                  aria-label={`Toggle ${perm.label}`}
                  disabled={disabled}
                  onClick={() => togglePermission(perm.id)}
                  className={[
                    'relative mt-0.5 inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-all focus:outline-none focus:ring-2 focus:ring-cyan-400/60 disabled:cursor-default',
                    isOn
                      ? perm.riskLevel === 'CRITICAL'
                        ? 'border-rose-400/80 bg-rose-500/75'
                        : perm.riskLevel === 'HIGH'
                          ? 'border-amber-400/80 bg-amber-500/75'
                          : 'border-cyan-400/80 bg-cyan-500/75'
                      : 'border-slate-600 bg-slate-800',
                  ].join(' ')}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      isOn ? 'translate-x-5.5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Post-Submit Evaluation Tag */}
              {disabled && (
                <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-800 pt-2 font-mono text-[10px]">
                  <span className="text-slate-400">
                    Policy:{' '}
                    <strong className={perm.required ? 'text-cyan-300' : 'text-slate-300'}>
                      {perm.required ? 'REQUIRED (ON)' : 'DENY (OFF)'}
                    </strong>
                  </span>
                  <span
                    className={`font-bold uppercase ${
                      isCorrectSetting
                        ? 'text-emerald-300'
                        : !perm.required && isOn
                          ? 'text-amber-300'
                          : 'text-rose-300'
                    }`}
                  >
                    {isCorrectSetting
                      ? '✓ OPTIMAL'
                      : !perm.required && isOn
                        ? '⚠ UNNECESSARY'
                        : '✗ MISSING'}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Simulated Task Outcome Trace */}
      {disabled && traceItems.length > 0 && (
        <GlassPanel accent={isExactOptimal ? 'emerald' : 'slate'} padding="sm">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-bold tracking-widest text-slate-400 uppercase">
              Simulated Task Execution Trace
            </span>
            {isExactOptimal && (
              <span className="font-mono rounded border border-emerald-400/50 bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                +100 LEAST-PRIVILEGE BONUS
              </span>
            )}
          </div>
          <div className="space-y-1.5">
            {traceItems.map((item, idx) => (
              <div
                key={idx}
                className={`font-mono flex items-start gap-2 text-xs ${
                  item.type === 'ok'
                    ? 'text-emerald-300'
                    : item.type === 'warn'
                      ? 'text-amber-300'
                      : 'text-rose-300'
                }`}
              >
                {item.type === 'ok' ? (
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                ) : item.type === 'warn' ? (
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                ) : (
                  <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                )}
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </GlassPanel>
      )}

      {/* Action Footer */}
      {!disabled && (
        <div className="flex flex-col items-stretch justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/80 px-4 py-3.5 sm:flex-row sm:items-center">
          <span className="font-mono text-[11px] text-slate-400">
            Turn ON only the{' '}
            <strong className="text-cyan-300">{requiredCount} needed</strong> switch
            {requiredCount === 1 ? '' : 'es'} and turn OFF everything else for a{' '}
            <strong className="text-emerald-300">+100 bonus</strong>!
          </span>
          <CyberButton
            variant="purple"
            size="md"
            onClick={handleRunTask}
            icon={<ShieldCheck className="h-4 w-4" />}
          >
            CHECK &amp; RUN TASK
          </CyberButton>
        </div>
      )}
    </div>
  );
};
