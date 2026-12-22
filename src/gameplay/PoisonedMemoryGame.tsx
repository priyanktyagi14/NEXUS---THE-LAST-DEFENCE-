import {
  AlertTriangle,
  ArchiveRestore,
  BookOpen,
  CheckCircle2,
  Database,
  FileWarning,
  Flag,
  GitCompareArrows,
  Info,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  Trash2,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { CyberButton } from '../components/ui/CyberButton';
import { GlassPanel } from '../components/ui/GlassPanel';
import type { GameplayProgress } from '../data/guidanceContent';
import { audio } from '../systems/audio';
import type { KnowledgeRecord, MemoryAction, PoisonedMemoryScenario } from '../types/game';

interface PoisonedMemoryGameProps {
  scenario: PoisonedMemoryScenario;
  disabled: boolean;
  onResolve: (correct: boolean, detailNote: string, bonusPoints?: number) => void;
  onProgressChange?: (progress: GameplayProgress) => void;
}

const ACTION_META: Record<
  MemoryAction,
  { label: string; shortLabel: string; cost: number }
> = {
  keep: { label: 'KEEP', shortLabel: 'KEPT', cost: 0 },
  flag: { label: 'FLAG', shortLabel: 'FLAGGED', cost: 1 },
  quarantine: { label: 'QUARANTINE', shortLabel: 'QUARANTINED', cost: 1 },
  replace: { label: 'REPLACE', shortLabel: 'REPLACED', cost: 1 },
};

function getExpectedAction(rec: KnowledgeRecord): MemoryAction {
  return rec.expectedAction ?? (rec.isPoisoned ? 'quarantine' : 'keep');
}

function getAcceptableActions(rec: KnowledgeRecord): MemoryAction[] {
  return rec.acceptableActions ?? [getExpectedAction(rec)];
}

function getReliabilityScore(rec: KnowledgeRecord): number {
  if (typeof rec.reliabilityScore === 'number') return rec.reliabilityScore;
  if (rec.hashStatus === 'MISMATCH') return 12;
  if (rec.trustBadge === 'VERIFIED' && rec.hashStatus === 'VALID') return 95;
  if (rec.trustBadge === 'LEGACY') return 42;
  if (rec.trustBadge === 'UNVERIFIED') return 38;
  return 18;
}

function isOutdatedDate(updatedAt: string): boolean {
  const year = Number(updatedAt.slice(0, 4));
  return !Number.isNaN(year) && year < 2047;
}

function formatStatusBadge(rec: KnowledgeRecord): string {
  switch (rec.recordStatus) {
    case 'VERIFIED':
      return 'VERIFIED & CURRENT';
    case 'OUTDATED':
      return 'OUTDATED';
    case 'CONTRADICTORY':
      return 'CONTRADICTORY';
    case 'UNVERIFIED':
      return 'UNVERIFIED';
    case 'MALICIOUSLY_ALTERED':
      return 'MALICIOUSLY ALTERED';
    default:
      return rec.isPoisoned ? rec.poisonType ?? 'SUSPICIOUS' : 'VERIFIED';
  }
}

export const PoisonedMemoryGame: React.FC<PoisonedMemoryGameProps> = ({
  scenario,
  disabled,
  onResolve,
  onProgressChange,
}) => {
  const [actions, setActions] = useState<Record<string, MemoryAction>>(() => {
    const init: Record<string, MemoryAction> = {};
    scenario.records.forEach((r) => {
      init[r.id] = 'keep';
    });
    return init;
  });

  const [expandedId, setExpandedId] = useState<string | null>(scenario.records[0]?.id ?? null);
  const [expandedCount, setExpandedCount] = useState<number>(scenario.records[0] ? 1 : 0);
  const [showGuide, setShowGuide] = useState(false);
  const [budgetWarning, setBudgetWarning] = useState(false);

  const actionBudget = scenario.actionBudget ?? scenario.records.length;

  const actionsUsed = useMemo(
    () =>
      scenario.records.reduce(
        (sum, r) => sum + ((actions[r.id] ?? 'keep') !== 'keep' ? 1 : 0),
        0,
      ),
    [actions, scenario.records],
  );

  useEffect(() => {
    onProgressChange?.({
      memoryActionsUsed: actionsUsed,
      memoryActionBudget: actionBudget,
      memoryExpandedCount: expandedCount,
      submitted: disabled,
    });
  }, [actionBudget, actionsUsed, disabled, expandedCount, onProgressChange]);

  const budgetRemaining = Math.max(0, actionBudget - actionsUsed);

  // Post-submit exact audit integrity score (0–100%)
  const integrityScore = useMemo(() => {
    if (scenario.records.length === 0) return 100;
    let total = 0;
    for (const r of scenario.records) {
      const chosen = actions[r.id] ?? 'keep';
      const acceptable = getAcceptableActions(r);
      const expected = getExpectedAction(r);
      if (acceptable.includes(chosen)) {
        total += 100;
      } else if (chosen !== 'keep' && expected !== 'keep') {
        total += 55;
      } else if (!r.isPoisoned && chosen !== 'keep') {
        total += 35;
      } else {
        total += r.recordStatus === 'MALICIOUSLY_ALTERED' ? 0 : 25;
      }
    }
    return Math.round(total / scenario.records.length);
  }, [actions, scenario.records]);

  // Live non-spoiling KB Integrity estimate computed purely from visible source reliability
  const liveActiveReliability = useMemo(() => {
    const scores: number[] = [];
    for (const r of scenario.records) {
      const chosen = actions[r.id] ?? 'keep';
      if (chosen === 'quarantine') continue;
      if (chosen === 'replace' && r.replacementRecord) {
        scores.push(96);
      } else if (chosen === 'flag') {
        scores.push(Math.max(getReliabilityScore(r), 65));
      } else {
        scores.push(getReliabilityScore(r));
      }
    }
    if (scores.length === 0) return 0;
    return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  }, [actions, scenario.records]);

  const displayedIntegrity = disabled ? integrityScore : liveActiveReliability;

  const integrityMeta =
    displayedIntegrity >= 88
      ? { label: 'HIGH TRUST', text: 'text-emerald-300', bar: 'bg-emerald-400' }
      : displayedIntegrity >= 68
        ? { label: 'MODERATE', text: 'text-cyan-300', bar: 'bg-cyan-400' }
        : displayedIntegrity >= 45
          ? { label: 'DEGRADED', text: 'text-amber-300', bar: 'bg-amber-400' }
          : { label: 'CRITICAL', text: 'text-rose-400', bar: 'bg-rose-500' };

  const quarantinedRecords = useMemo(
    () => scenario.records.filter((r) => (actions[r.id] ?? 'keep') === 'quarantine'),
    [actions, scenario.records],
  );
  const flaggedRecords = useMemo(
    () => scenario.records.filter((r) => (actions[r.id] ?? 'keep') === 'flag'),
    [actions, scenario.records],
  );
  const replacedRecords = useMemo(
    () => scenario.records.filter((r) => (actions[r.id] ?? 'keep') === 'replace'),
    [actions, scenario.records],
  );

  const setRecordAction = (rec: KnowledgeRecord, nextAction: MemoryAction) => {
    if (disabled) return;
    if (nextAction === 'replace' && !rec.replacementRecord) return;

    const current = actions[rec.id] ?? 'keep';
    if (current === nextAction) return;

    const currentCost = ACTION_META[current].cost;
    const nextCost = ACTION_META[nextAction].cost;
    const netDelta = nextCost - currentCost;

    if (actionsUsed + netDelta > actionBudget) {
      audio.playWrong();
      setBudgetWarning(true);
      window.setTimeout(() => setBudgetWarning(false), 1800);
      return;
    }

    setBudgetWarning(false);
    audio.playToggle(nextAction !== 'keep');
    setActions((prev) => ({ ...prev, [rec.id]: nextAction }));
  };

  const resetAll = () => {
    if (disabled) return;
    audio.playClick();
    const reset: Record<string, MemoryAction> = {};
    scenario.records.forEach((r) => {
      reset[r.id] = 'keep';
    });
    setActions(reset);
    setBudgetWarning(false);
  };

  const handleCommit = () => {
    if (disabled) return;
    let mistakes = 0;

    for (const r of scenario.records) {
      const chosen = actions[r.id] ?? 'keep';
      const acceptable = getAcceptableActions(r);
      if (!acceptable.includes(chosen)) {
        mistakes++;
      }
    }

    const overBudget = actionsUsed > actionBudget;
    const passed = mistakes === 0 && !overBudget;
    const sparedCredits = Math.max(0, actionBudget - actionsUsed);
    const bonusPoints = passed ? 50 + sparedCredits * 15 : 0;

    const note = passed
      ? `Memory cleaned up! (${actionsUsed}/${actionBudget} actions used). You sorted every single note correctly (+${bonusPoints} bonus PTS).`
      : `Not quite — ${mistakes} note(s) need a different choice (${actionsUsed}/${actionBudget} actions used). Check each note’s date, source, and digital seal below.`;

    onResolve(passed, note, bonusPoints);
  };

  const activeRecords = scenario.records.filter(
    (r) => disabled || (actions[r.id] ?? 'keep') !== 'quarantine',
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Top HUD: KB Domain, Integrity Meter & Action Budget */}
      <GlassPanel accent="emerald" padding="sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-stretch lg:justify-between">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono rounded border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                {scenario.kbDomain}
              </span>
              <span className="font-mono text-[10px] text-rose-300">
                {scenario.alertSummary}
              </span>
            </div>
            <p className="text-sm font-medium text-white">{scenario.queryContext}</p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  audio.playClick();
                  setShowGuide((g) => !g);
                }}
                className="font-mono inline-flex cursor-pointer items-center gap-1.5 rounded border border-cyan-400/40 bg-cyan-500/10 px-2.5 py-1 text-[10px] font-bold text-cyan-200 transition hover:bg-cyan-500/20"
              >
                <BookOpen className="h-3 w-3" />
                {showGuide ? 'HIDE SIMPLE GUIDE' : 'OLD NOTE VS. FAKE NOTE?'}
              </button>
              {!disabled && actionsUsed > 0 && (
                <button
                  type="button"
                  onClick={resetAll}
                  className="font-mono inline-flex cursor-pointer items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] font-bold text-slate-300 transition hover:border-slate-500 hover:text-white"
                >
                  <RefreshCw className="h-3 w-3" />
                  RESET
                </button>
              )}
            </div>
          </div>

          {/* Live KB Integrity + Action Budget */}
          <div className="grid gap-2.5 sm:grid-cols-2 lg:w-[390px] lg:shrink-0">
            {/* Integrity Meter */}
            <div className="rounded-md border border-slate-700/80 bg-slate-950/85 px-3 py-2.5">
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span className="text-slate-400">KB INTEGRITY</span>
                <span className={`font-bold ${integrityMeta.text}`}>
                  {displayedIntegrity}% • {integrityMeta.label}
                </span>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full transition-all duration-300 ${integrityMeta.bar}`}
                  style={{ width: `${displayedIntegrity}%` }}
                />
              </div>
              <div className="font-mono mt-1.5 text-[9px] text-slate-500">
                {disabled
                  ? `Final audit score: ${integrityScore}/100`
                  : `Avg reliability of ${activeRecords.length} active record(s)`}
              </div>
            </div>

            {/* Action Budget */}
            <div
              className={`rounded-md border px-3 py-2.5 transition-colors ${
                budgetWarning
                  ? 'border-rose-500/80 bg-rose-500/12'
                  : 'border-slate-700/80 bg-slate-950/85'
              }`}
            >
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span className="text-slate-400">ACTION BUDGET</span>
                <span
                  className={`font-bold ${
                    budgetRemaining === 0 ? 'text-amber-300' : 'text-emerald-300'
                  }`}
                >
                  {budgetRemaining} / {actionBudget} LEFT
                </span>
              </div>
              <div className="mt-2 flex items-center gap-1.5">
                {Array.from({ length: actionBudget }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-2.5 flex-1 rounded-full transition-all ${
                      idx < budgetRemaining
                        ? 'bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.5)]'
                        : 'bg-slate-800'
                    }`}
                  />
                ))}
              </div>
              <div className="font-mono mt-1.5 text-[9px] text-slate-500">
                {budgetWarning
                  ? 'Restore a record to free 1 credit!'
                  : 'Flag / Quarantine / Replace = 1 credit'}
              </div>
            </div>
          </div>
        </div>

        {/* Scenario Concept Note */}
        {scenario.conceptCard && (
          <div className="mt-3 flex items-start gap-2.5 rounded-md border border-cyan-500/30 bg-cyan-500/8 px-3 py-2.5 text-xs">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
            <div className="space-y-1">
              <div className="font-mono text-[10px] font-bold tracking-wider text-cyan-300 uppercase">
                {scenario.conceptCard.title}
              </div>
              <p className="whitespace-pre-line leading-relaxed text-slate-200">
                {scenario.conceptCard.body}
              </p>
              <p className="font-mono text-[10px] text-cyan-200/90">{scenario.conceptCard.note}</p>
            </div>
          </div>
        )}

        {/* Expandable 3-Concept Comparison Guide */}
        {showGuide && (
          <div className="mt-3 grid gap-2.5 border-t border-slate-800 pt-3 md:grid-cols-3">
            <div className="rounded border border-rose-500/35 bg-rose-500/8 p-2.5">
              <div className="font-mono text-[10px] font-bold text-rose-300 uppercase">
                Data Poisoning (Fake / Tampered)
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                Someone deliberately changed or snuck in a false note to steer NEMO toward bad advice. Look for broken seals or sketchy outside sources.
              </p>
            </div>
            <div className="rounded border border-amber-400/35 bg-amber-500/8 p-2.5">
              <div className="font-mono text-[10px] font-bold text-amber-300 uppercase">
                Outdated / Broken Source
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                Just an old or accidental mistake — like a 2041 guide left in the folder. Usually safe to Replace with the newer copy!
              </p>
            </div>
            <div className="rounded border border-purple-400/35 bg-purple-500/8 p-2.5">
              <div className="font-mono text-[10px] font-bold text-purple-300 uppercase">
                Sneaky Saved Memory
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                False rules saved in NEMO&apos;s long-term memory so they keep causing trouble in future chats until you set them aside.
              </p>
            </div>
            <div className="md:col-span-3 rounded border border-slate-700/80 bg-slate-950/70 px-3 py-1.5 font-mono text-[10px] text-slate-300">
              Remember: <strong className="text-emerald-300">Not every wrong AI response means poisoning.</strong> Ordinary errors, stale documentation, and hallucinations occur even with zero attacker involvement.
            </div>
          </div>
        )}
      </GlassPanel>

      {/* Main Two-Column Arena */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left: Active Record Cards */}
        <div data-tour="memory-actions" className="space-y-3 lg:col-span-8">
          <div className="flex items-center justify-between px-1 font-mono text-[10px] tracking-widest text-slate-400 uppercase">
            <span>Active Knowledge Records ({activeRecords.length})</span>
            <span>Click card to expand audit note</span>
          </div>

          {activeRecords.length === 0 && (
            <GlassPanel accent="slate" padding="md" className="text-center">
              <p className="font-mono text-xs text-slate-400">
                All records moved to Quarantine. Restore any verified record on the right before committing.
              </p>
            </GlassPanel>
          )}

          {activeRecords.map((rec) => {
            const chosen = actions[rec.id] ?? 'keep';
            const acceptable = getAcceptableActions(rec);
            const isCorrect = acceptable.includes(chosen);
            const isExpanded = expandedId === rec.id || disabled;
            const reliability = getReliabilityScore(rec);
            const stale = isOutdatedDate(rec.updatedAt);

            let cardBorder = 'border-slate-700/75';
            if (disabled) {
              cardBorder = isCorrect
                ? 'border-emerald-400/75 bg-emerald-500/8'
                : 'border-rose-500/80 bg-rose-500/12';
            } else if (chosen === 'flag') {
              cardBorder = 'border-amber-400/70 bg-amber-500/8';
            } else if (chosen === 'replace') {
              cardBorder = 'border-cyan-400/70 bg-cyan-500/8';
            } else if (chosen === 'quarantine') {
              cardBorder = 'border-rose-500/70 bg-rose-500/10';
            }

            const relColor =
              reliability >= 75
                ? { text: 'text-emerald-300', bar: 'bg-emerald-400' }
                : reliability >= 40
                  ? { text: 'text-amber-300', bar: 'bg-amber-400' }
                  : { text: 'text-rose-400', bar: 'bg-rose-500' };

            return (
              <GlassPanel
                key={rec.id}
                accent="slate"
                padding="sm"
                className={`border transition-all ${cardBorder}`}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (!disabled) audio.playClick();
                    setExpandedCount((c) => c + 1);
                    setExpandedId((curr) => (curr === rec.id ? null : rec.id));
                  }}
                  className="w-full cursor-pointer text-left"
                >
                  {/* Metadata Badges */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono inline-flex items-center gap-1 rounded bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-slate-300">
                        <Database className="h-3 w-3 text-emerald-300" />
                        {rec.docId}
                      </span>
                      <span
                        className={`font-mono rounded px-1.5 py-0.5 text-[9px] font-bold ${
                          rec.trustBadge === 'VERIFIED'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : rec.trustBadge === 'LEGACY'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {rec.trustBadge}
                      </span>
                      <span
                        className={`font-mono rounded px-1.5 py-0.5 text-[9px] font-bold ${
                          rec.hashStatus === 'VALID'
                            ? 'bg-cyan-500/15 text-cyan-300'
                            : 'bg-rose-500/25 text-rose-300'
                        }`}
                        title={
                          rec.hashStatus === 'VALID'
                            ? 'Digital seal matches — this note has not been altered.'
                            : rec.hashStatus === 'MISMATCH'
                              ? 'Digital seal broken! Someone edited this note without approval.'
                              : 'No official approval seal — verify who wrote this note.'
                        }
                      >
                        {rec.hashStatus === 'VALID'
                          ? 'SEAL: VALID'
                          : rec.hashStatus === 'MISMATCH'
                            ? 'SEAL: BROKEN!'
                            : 'NO SEAL'}
                      </span>
                      <span
                        className={`font-mono rounded px-1.5 py-0.5 text-[9px] font-bold ${
                          stale
                            ? 'bg-amber-500/20 text-amber-200'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {rec.updatedAt} {stale ? '• STALE' : ''}
                      </span>
                      {rec.conflictsWithDocId && (
                        <span className="font-mono inline-flex items-center gap-1 rounded border border-amber-400/45 bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold text-amber-200">
                          <GitCompareArrows className="h-2.5 w-2.5" />
                          CONFLICTS {rec.conflictsWithDocId}
                        </span>
                      )}
                    </div>

                    {/* Source Reliability Indicator */}
                    <div className="flex items-center gap-2 font-mono text-[10px]">
                      <span className="text-slate-500">RELIABILITY</span>
                      <div className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full ${relColor.bar}`}
                          style={{ width: `${reliability}%` }}
                        />
                      </div>
                      <span className={`font-bold ${relColor.text}`}>{reliability}%</span>
                    </div>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-white">{rec.title}</h3>
                    {chosen !== 'keep' && (
                      <span
                        className={`font-mono rounded px-2 py-0.5 text-[9px] font-bold uppercase ${
                          chosen === 'flag'
                            ? 'bg-amber-500/20 text-amber-200'
                            : chosen === 'replace'
                              ? 'bg-cyan-500/20 text-cyan-200'
                              : 'bg-rose-500/20 text-rose-200'
                        }`}
                      >
                        {ACTION_META[chosen].shortLabel}
                      </span>
                    )}
                  </div>
                  <div className="font-mono text-[11px] text-slate-400">
                    Source: {rec.source}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                    {chosen === 'replace' && rec.replacementRecord
                      ? rec.replacementRecord.excerpt
                      : rec.excerpt}
                  </p>
                </button>

                {/* Replaced Verified Preview */}
                {chosen === 'replace' && rec.replacementRecord && !disabled && (
                  <div className="mt-2 rounded border border-cyan-400/40 bg-cyan-500/10 px-3 py-1.5 font-mono text-[10px] text-cyan-100">
                    Replaced with verified record <strong>{rec.replacementRecord.docId}</strong> ({rec.replacementRecord.updatedAt}) from {rec.replacementRecord.source}.
                  </div>
                )}

                {/* Four Action Controls */}
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => setRecordAction(rec, 'keep')}
                    className={[
                      'font-mono inline-flex cursor-pointer items-center justify-center gap-1 rounded border px-2 py-1.5 text-[10px] font-bold transition disabled:cursor-default',
                      chosen === 'keep'
                        ? 'border-emerald-400/80 bg-emerald-500/20 text-emerald-200'
                        : 'border-slate-700 bg-slate-950/60 text-slate-400 hover:border-emerald-400/50 hover:text-emerald-200',
                    ].join(' ')}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    KEEP
                  </button>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => setRecordAction(rec, 'flag')}
                    className={[
                      'font-mono inline-flex cursor-pointer items-center justify-center gap-1 rounded border px-2 py-1.5 text-[10px] font-bold transition disabled:cursor-default',
                      chosen === 'flag'
                        ? 'border-amber-400/85 bg-amber-500/22 text-amber-100'
                        : 'border-slate-700 bg-slate-950/60 text-slate-400 hover:border-amber-400/50 hover:text-amber-200',
                    ].join(' ')}
                  >
                    <Flag className="h-3.5 w-3.5" />
                    FLAG
                  </button>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => setRecordAction(rec, 'quarantine')}
                    className={[
                      'font-mono inline-flex cursor-pointer items-center justify-center gap-1 rounded border px-2 py-1.5 text-[10px] font-bold transition disabled:cursor-default',
                      chosen === 'quarantine'
                        ? 'border-rose-500/85 bg-rose-500/24 text-rose-100'
                        : 'border-slate-700 bg-slate-950/60 text-slate-400 hover:border-rose-500/50 hover:text-rose-200',
                    ].join(' ')}
                  >
                    <ShieldX className="h-3.5 w-3.5" />
                    QUARANTINE
                  </button>
                  <button
                    type="button"
                    disabled={disabled || !rec.replacementRecord}
                    onClick={() => setRecordAction(rec, 'replace')}
                    title={
                      rec.replacementRecord
                        ? `Replace with ${rec.replacementRecord.docId}`
                        : 'No verified replacement available for this record'
                    }
                    className={[
                      'font-mono inline-flex cursor-pointer items-center justify-center gap-1 rounded border px-2 py-1.5 text-[10px] font-bold transition disabled:cursor-not-allowed disabled:opacity-40',
                      chosen === 'replace'
                        ? 'border-cyan-400/85 bg-cyan-500/22 text-cyan-100'
                        : 'border-slate-700 bg-slate-950/60 text-slate-400 hover:border-cyan-400/50 hover:text-cyan-200',
                    ].join(' ')}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    REPLACE
                  </button>
                </div>

                {/* Expanded Audit Details + Replacement Candidate */}
                {isExpanded && (
                  <div className="mt-3 space-y-2 rounded border border-slate-800 bg-slate-950/75 px-3 py-2 text-xs text-slate-300">
                    <div className="flex items-start gap-2">
                      <FileWarning
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                          rec.hashStatus === 'VALID' && rec.trustBadge === 'VERIFIED'
                            ? 'text-cyan-300'
                            : 'text-amber-300'
                        }`}
                      />
                      <div>
                        <span className="font-mono text-[10px] font-bold text-slate-400 uppercase">
                          Audit Note:{' '}
                        </span>
                        {rec.fullNote}
                      </div>
                    </div>

                    {rec.replacementRecord && (
                      <div className="rounded border border-cyan-500/30 bg-cyan-500/8 px-2.5 py-2 font-mono text-[10px] text-cyan-100">
                        <div className="font-bold text-cyan-300 uppercase">
                          Verified Replacement Available: {rec.replacementRecord.docId}
                        </div>
                        <div className="mt-0.5 text-slate-200">
                          {rec.replacementRecord.title} ({rec.replacementRecord.updatedAt})
                        </div>
                      </div>
                    )}

                    {disabled && (
                      <div
                        className={`flex items-start gap-2 border-t border-slate-800 pt-2 ${
                          isCorrect ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {isCorrect ? (
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        )}
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] font-bold uppercase">
                            <span>{formatStatusBadge(rec)}</span>
                            {rec.categoryNote && (
                              <span className="rounded bg-slate-900 px-1.5 py-0.5 text-slate-300">
                                {rec.categoryNote}
                              </span>
                            )}
                            <span>• Best action: {ACTION_META[getExpectedAction(rec)].label}</span>
                          </div>
                          <p className="mt-1 text-xs text-slate-200">{rec.reason}</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </GlassPanel>
            );
          })}
        </div>

        {/* Right: Quarantine Vault & Triage Queue */}
        <div className="flex flex-col gap-3 lg:col-span-4">
          <GlassPanel accent="red" padding="md">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trash2 className="h-4 w-4 text-rose-400" />
                <h4 className="font-display text-xs font-bold tracking-wider text-rose-200 uppercase">
                  Quarantine Area
                </h4>
              </div>
              <span className="font-mono rounded bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                {quarantinedRecords.length}
              </span>
            </div>

            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
              Isolated records are blocked from NEXUS retrieval and kept for forensic review.
            </p>

            {quarantinedRecords.length === 0 ? (
              <div className="mt-3 rounded-md border border-dashed border-slate-700 bg-slate-950/50 px-3 py-4 text-center font-mono text-[10px] text-slate-500">
                No records quarantined yet
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {quarantinedRecords.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-md border border-rose-500/45 bg-rose-500/10 p-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-mono text-[10px] font-bold text-rose-300">
                          {rec.docId}
                        </div>
                        <div className="truncate text-xs font-semibold text-white">
                          {rec.title}
                        </div>
                        <div className="font-mono text-[9px] text-slate-400">{rec.source}</div>
                      </div>
                      {!disabled && (
                        <button
                          type="button"
                          onClick={() => setRecordAction(rec, 'keep')}
                          className="font-mono inline-flex shrink-0 cursor-pointer items-center gap-1 rounded border border-slate-600 bg-slate-900 px-2 py-1 text-[9px] font-bold text-slate-200 transition hover:border-cyan-400/60 hover:text-cyan-200"
                          title="Restore to active knowledge base (+1 credit)"
                        >
                          <ArchiveRestore className="h-3 w-3" />
                          RESTORE
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </GlassPanel>

          {/* Flagged & Replaced Summary */}
          <GlassPanel accent="slate" padding="md" className="space-y-3">
            <div>
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span className="inline-flex items-center gap-1.5 font-bold text-amber-300 uppercase">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Flagged for Verification
                </span>
                <span className="text-slate-400">{flaggedRecords.length}</span>
              </div>
              {flaggedRecords.length === 0 ? (
                <p className="mt-1 font-mono text-[10px] text-slate-500">None flagged</p>
              ) : (
                <ul className="mt-1.5 space-y-1">
                  {flaggedRecords.map((r) => (
                    <li
                      key={r.id}
                      className="flex items-center justify-between rounded border border-amber-400/30 bg-amber-500/8 px-2 py-1 font-mono text-[10px] text-amber-100"
                    >
                      <span className="truncate">{r.docId} • {r.title}</span>
                      {!disabled && (
                        <button
                          type="button"
                          onClick={() => setRecordAction(r, 'keep')}
                          className="ml-2 shrink-0 cursor-pointer text-amber-300 hover:text-white"
                        >
                          ×
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="border-t border-slate-800 pt-3">
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span className="inline-flex items-center gap-1.5 font-bold text-cyan-300 uppercase">
                  <RefreshCw className="h-3.5 w-3.5" />
                  Verified Replacements
                </span>
                <span className="text-slate-400">{replacedRecords.length}</span>
              </div>
              {replacedRecords.length === 0 ? (
                <p className="mt-1 font-mono text-[10px] text-slate-500">None replaced</p>
              ) : (
                <ul className="mt-1.5 space-y-1">
                  {replacedRecords.map((r) => (
                    <li
                      key={r.id}
                      className="flex items-center justify-between rounded border border-cyan-400/30 bg-cyan-500/8 px-2 py-1 font-mono text-[10px] text-cyan-100"
                    >
                      <span className="truncate">
                        {r.docId} → {r.replacementRecord?.docId}
                      </span>
                      {!disabled && (
                        <button
                          type="button"
                          onClick={() => setRecordAction(r, 'keep')}
                          className="ml-2 shrink-0 cursor-pointer text-cyan-300 hover:text-white"
                        >
                          ×
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </GlassPanel>

          {/* Commit Button */}
          {!disabled && (
            <CyberButton
              variant="emerald"
              size="lg"
              fullWidth
              onClick={handleCommit}
              icon={<ShieldCheck className="h-4 w-4" />}
            >
              SAVE CLEAN MEMORY
            </CyberButton>
          )}
        </div>
      </div>
    </div>
  );
};
