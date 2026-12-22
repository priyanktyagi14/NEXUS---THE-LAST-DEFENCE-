import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Lightbulb,
  ShieldCheck,
  Sparkles,
  Terminal,
  Wrench,
  Zap,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CyberButton } from '../components/ui/CyberButton';
import { GlassPanel } from '../components/ui/GlassPanel';
import type { GameplayProgress } from '../data/guidanceContent';
import { audio } from '../systems/audio';
import { MAX_TIME_BONUS } from '../systems/scoring';
import type { VulnerableCodeScenario } from '../types/game';

interface VulnerableCodeGameProps {
  scenario: VulnerableCodeScenario;
  disabled: boolean;
  timeRemaining?: number;
  timeLimit?: number;
  onResolve: (correct: boolean, detailNote: string, bonusPoints?: number) => void;
  onProgressChange?: (progress: GameplayProgress) => void;
}

const KEYWORD_SET = new Set([
  'export',
  'import',
  'from',
  'async',
  'function',
  'const',
  'let',
  'return',
  'await',
  'if',
  'throw',
  'new',
  'def',
  'true',
  'false',
]);

/** Safe pure-React lightweight syntax highlighter (no HTML injection). */
function renderHighlightedLine(line: string): React.ReactNode {
  const trimmed = line.trimStart();
  if (trimmed.startsWith('//') || trimmed.startsWith('#')) {
    return <span className="text-slate-500 italic">{line}</span>;
  }

  const parts = line.split(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`|\b[a-zA-Z_]\w*\b)/g);

  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('"') || part.startsWith("'") || part.startsWith('`')) {
      return (
        <span key={idx} className="text-emerald-300">
          {part}
        </span>
      );
    }
    if (KEYWORD_SET.has(part)) {
      return (
        <span key={idx} className="font-semibold text-purple-300">
          {part}
        </span>
      );
    }
    if (/^\d+$/.test(part)) {
      return (
        <span key={idx} className="text-amber-300">
          {part}
        </span>
      );
    }
    return (
      <span key={idx} className="text-slate-100">
        {part}
      </span>
    );
  });
}

export const VulnerableCodeGame: React.FC<VulnerableCodeGameProps> = ({
  scenario,
  disabled,
  timeRemaining,
  timeLimit,
  onResolve,
  onProgressChange,
}) => {
  const [selectedLine, setSelectedLine] = useState<number | null>(null);
  const [selectedPatchId, setSelectedPatchId] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    onProgressChange?.({
      selectedLine,
      selectedPatchId,
      codeHintOpened: showHint,
      submitted: disabled,
    });
  }, [disabled, onProgressChange, selectedLine, selectedPatchId, showHint]);

  const lineIsCorrect =
    selectedLine !== null && scenario.vulnerableLineNumbers.includes(selectedLine);

  const chosenPatch = useMemo(
    () => scenario.patches.find((p) => p.id === selectedPatchId) ?? null,
    [scenario.patches, selectedPatchId],
  );

  // Live countdown speed bonus synchronized with GameEngine's scoring formula
  const hasTimer =
    typeof timeRemaining === 'number' && typeof timeLimit === 'number' && timeLimit > 0;
  const timeRatio = hasTimer ? Math.max(0, Math.min(1, timeRemaining / timeLimit)) : 0.5;
  const liveSpeedBonus = Math.round(MAX_TIME_BONUS * timeRatio);
  const speedPct = Math.round(timeRatio * 100);

  const speedTone =
    speedPct > 55
      ? { text: 'text-emerald-300', bar: 'bg-emerald-400', label: 'FAST HOTFIX' }
      : speedPct > 25
        ? { text: 'text-amber-300', bar: 'bg-amber-400', label: 'STANDARD' }
        : { text: 'text-rose-400', bar: 'bg-rose-500', label: 'CRITICAL' };

  const handleLineClick = (lineNum: number) => {
    if (disabled) return;
    audio.playClick();
    setSelectedLine((prev) => (prev === lineNum ? null : lineNum));
  };

  const handlePatchSelect = (patchId: string) => {
    if (disabled) return;
    audio.playClick();
    setSelectedPatchId(patchId);
  };

  const handleDeployPatch = useCallback(() => {
    if (disabled || selectedLine === null || !chosenPatch) return;
    const patchIsCorrect = chosenPatch.isSecure;
    const bothRight = lineIsCorrect && patchIsCorrect;
    const precisionBonus = bothRight ? (showHint ? 35 : 55) : 0;

    let note = '';
    if (bothRight) {
      note = `Awesome fix! You spotted the risky line (${selectedLine}) and picked the safest replacement! Speed bonus: +${liveSpeedBonus} PTS${
        precisionBonus ? ` • Clean eye bonus: +${precisionBonus} PTS` : ''
      }.`;
    } else if (!lineIsCorrect && patchIsCorrect) {
      note = `You picked the safest fix — nice! The risky line itself was line ${scenario.vulnerableLineNumbers.join(', ')}.`;
    } else if (lineIsCorrect && !patchIsCorrect) {
      note = `Good eye spotting line ${selectedLine}! That replacement still leaves a gap though: ${chosenPatch.explanation}`;
    } else {
      note = `Not quite — the risky line was line ${scenario.vulnerableLineNumbers.join(', ')}. ${chosenPatch.explanation}`;
    }

    onResolve(bothRight, note, precisionBonus);
  }, [chosenPatch, disabled, lineIsCorrect, liveSpeedBonus, onResolve, scenario, selectedLine, showHint]);

  // Keyboard shortcut: Enter deploys once both line & patch are selected
  useEffect(() => {
    if (disabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && selectedLine !== null && selectedPatchId !== null) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON') return;
        handleDeployPatch();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [disabled, handleDeployPatch, selectedLine, selectedPatchId]);

  const stage1Done = selectedLine !== null;
  const stage2Done = selectedPatchId !== null;

  return (
    <div className="flex flex-col gap-4">
      {/* Arcade Header: Category, Stage Chips & Live Countdown Bonus */}
      <GlassPanel accent="amber" padding="sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono rounded border border-amber-400/45 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                {scenario.language}
              </span>
              <span className="font-mono rounded border border-rose-500/45 bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                {scenario.categoryLabel ?? scenario.cweTag}
              </span>
              <span className="font-mono text-[10px] text-slate-400">{scenario.componentName}</span>
            </div>
            <p className="mt-1.5 text-sm text-slate-100">{scenario.aiPromptContext}</p>
          </div>

          {/* Live Countdown Speed Bonus Meter */}
          <div className="flex shrink-0 flex-col gap-1.5 rounded-md border border-slate-700/80 bg-slate-950/85 px-3.5 py-2.5 lg:w-64">
            <div className="flex items-center justify-between font-mono text-[10px]">
              <span className="inline-flex items-center gap-1 font-bold text-slate-300">
                <Zap className="h-3 w-3 text-amber-300" />
                COUNTDOWN BONUS
              </span>
              <span className={`font-bold ${speedTone.text}`}>
                +{liveSpeedBonus} PTS
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full transition-all duration-300 ${speedTone.bar}`}
                style={{ width: `${speedPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between font-mono text-[9px] text-slate-500">
              <span>{speedTone.label}</span>
              <span className={stage1Done && stage2Done ? 'text-emerald-300' : 'text-slate-400'}>
                {disabled ? 'LOCKED' : stage1Done && stage2Done ? 'READY!' : 'ACT FAST'}
              </span>
            </div>
          </div>
        </div>

        {/* Two-Stage Arcade Progress Strip */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2.5 font-mono text-[10px]">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-bold uppercase ${
                stage1Done
                  ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                  : 'border-amber-400/50 bg-amber-500/15 text-amber-200'
              }`}
            >
              {stage1Done ? '✓' : '1'} Highlight Flaw
            </span>
            <span className="text-slate-600">→</span>
            <span
              className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-bold uppercase ${
                stage2Done
                  ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                  : stage1Done
                    ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                    : 'border-slate-700 bg-slate-900/60 text-slate-500'
              }`}
            >
              {stage2Done ? '✓' : '2'} Choose Safe Alternative
            </span>
          </div>

          {!disabled && (
            <button
              type="button"
              onClick={() => {
                audio.playClick();
                setShowHint((h) => !h);
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded border border-cyan-400/40 bg-cyan-500/10 px-2 py-0.5 font-bold text-cyan-200 transition hover:bg-cyan-500/20"
            >
              <Lightbulb className="h-3 w-3" />
              {showHint ? 'HIDE CODE CLUE' : 'CODE CLUE (+55 CLEAN)'}
            </button>
          )}
        </div>

        {(showHint || disabled) && (
          <div className="mt-2.5 flex items-start gap-2 rounded border border-amber-400/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
            <span>
              <strong className="font-mono uppercase text-amber-300">Code Clue: </strong>
              {scenario.vulnerabilityHint}
            </span>
          </div>
        )}
      </GlassPanel>

      {/* Step 1: Interactive Code Editor + Inline Diff Preview */}
      <GlassPanel accent="slate" padding="none" className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/90 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-amber-300" />
            <span className="font-mono text-xs font-bold text-slate-200 uppercase">
              Step 1: Click the Risky Line (No coding skills needed!)
            </span>
          </div>
          <div className="flex items-center gap-2 font-mono text-[10px]">
            {selectedLine !== null ? (
              <span className="rounded border border-amber-400/45 bg-amber-500/15 px-2 py-0.5 font-bold text-amber-200">
                LINE {selectedLine} HIGHLIGHTED
              </span>
            ) : (
              <span className="text-slate-400">Click any line below</span>
            )}
            {chosenPatch && !disabled && (
              <span className="rounded border border-cyan-400/45 bg-cyan-500/15 px-2 py-0.5 font-bold text-cyan-200">
                DIFF PREVIEW ACTIVE
              </span>
            )}
          </div>
        </div>

        <div data-tour="code-lines" className="overflow-x-auto bg-[#040812] p-3 sm:p-4">
          <div className="min-w-[460px] space-y-1">
            {scenario.lines.map((line, idx) => {
              const lineNum = idx + 1;
              const isChosen = selectedLine === lineNum;
              const isActualVuln = scenario.vulnerableLineNumbers.includes(lineNum);
              const showLiveDiff = Boolean(isChosen && chosenPatch && !disabled);

              let rowStyle = 'border-transparent hover:border-slate-700 hover:bg-slate-800/60';
              if (disabled) {
                if (isActualVuln) {
                  rowStyle = 'border-rose-500/80 bg-rose-500/18';
                } else if (isChosen && !isActualVuln) {
                  rowStyle = 'border-amber-400/70 bg-amber-500/15';
                }
              } else if (isChosen) {
                rowStyle = 'border-amber-400/85 bg-amber-500/15';
              }

              return (
                <div key={lineNum} className="space-y-1">
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => handleLineClick(lineNum)}
                    className={[
                      'font-mono flex w-full cursor-pointer items-start gap-3 rounded border px-3 py-2 text-left text-xs transition-all sm:text-sm disabled:cursor-default',
                      rowStyle,
                    ].join(' ')}
                  >
                    <span
                      className={`w-6 shrink-0 select-none text-right ${
                        isChosen ? 'font-bold text-amber-300' : 'text-slate-500'
                      }`}
                    >
                      {showLiveDiff ? '-' : lineNum}
                    </span>
                    <span className={`whitespace-pre ${showLiveDiff ? 'line-through opacity-65' : ''}`}>
                      {renderHighlightedLine(line)}
                    </span>
                    {!disabled && isChosen && (
                      <span className="ml-auto shrink-0 rounded bg-amber-500/25 px-1.5 py-0.5 text-[9px] font-bold text-amber-200 uppercase">
                        TARGET
                      </span>
                    )}
                    {disabled && isActualVuln && (
                      <span className="ml-auto shrink-0 rounded bg-rose-500/25 px-1.5 py-0.5 text-[9px] font-bold text-rose-200 uppercase">
                        FLAW
                      </span>
                    )}
                  </button>

                  {/* Live Inline Patch Diff Preview */}
                  {showLiveDiff && chosenPatch && (
                    <div className="ml-4 rounded border border-cyan-400/50 bg-cyan-500/8 px-3 py-2">
                      <div className="mb-1 font-mono text-[9px] font-bold tracking-wider text-cyan-300 uppercase">
                        + Previewing Alternative: {chosenPatch.label}
                      </div>
                      <pre className="font-mono overflow-x-auto text-[11px] leading-relaxed text-emerald-200 sm:text-xs">
                        {chosenPatch.code
                          .split('\n')
                          .map((pl) => `+ ${pl}`)
                          .join('\n')}
                      </pre>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </GlassPanel>

      {/* Step 2: Candidate Alternatives Lab */}
      <GlassPanel accent="slate" padding="md">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wrench className="h-4 w-4 text-cyan-300" />
            <span className="font-mono text-xs font-bold text-slate-200 uppercase">
              Step 2: Pick the Safest Fix
            </span>
          </div>
          {!disabled && (
            <span className="font-mono text-[10px] text-slate-400">
              Click any card to preview the diff above
            </span>
          )}
        </div>

        <div className="grid gap-3 lg:grid-cols-3">
          {scenario.patches.map((patch) => {
            const active = selectedPatchId === patch.id;
            let style =
              'border-slate-700/80 bg-slate-950/60 hover:border-cyan-400/50 hover:bg-slate-900/80';

            if (disabled) {
              if (patch.isSecure) {
                style = 'border-emerald-400/80 bg-emerald-500/12';
              } else if (active && !patch.isSecure) {
                style = 'border-rose-500/80 bg-rose-500/12';
              } else {
                style = 'border-slate-800 bg-slate-950/40 opacity-70';
              }
            } else if (active) {
              style = 'border-cyan-400/90 bg-cyan-500/12 shadow-[0_0_16px_rgba(0,240,255,0.16)]';
            }

            return (
              <button
                key={patch.id}
                type="button"
                disabled={disabled}
                onClick={() => handlePatchSelect(patch.id)}
                className={[
                  'flex cursor-pointer flex-col justify-between rounded-md border p-3 text-left transition-all disabled:cursor-default',
                  style,
                ].join(' ')}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">{patch.label}</span>
                    {disabled &&
                      (patch.isSecure ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-300 uppercase">
                          <CheckCircle2 className="h-3 w-3" />
                          {patch.summaryTag ?? 'SAFE'}
                        </span>
                      ) : (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded bg-rose-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-rose-300 uppercase">
                          <AlertTriangle className="h-3 w-3" />
                          {patch.summaryTag ?? 'UNSAFE'}
                        </span>
                      ))}
                  </div>
                  <pre className="font-mono mt-2.5 overflow-x-auto rounded border border-slate-800 bg-[#040812] p-2.5 text-[11px] leading-relaxed text-cyan-100">
                    {patch.code}
                  </pre>
                </div>

                {disabled && (
                  <p className="mt-2.5 border-t border-slate-800 pt-2 text-[11px] leading-relaxed text-slate-300">
                    <strong className={patch.isSecure ? 'text-emerald-300' : 'text-rose-300'}>
                      {patch.isSecure ? 'Why safer: ' : 'Why risky: '}
                    </strong>
                    {patch.explanation}
                  </p>
                )}
              </button>
            );
          })}
        </div>

        {/* Post-Deploy Simulated Security Check */}
        {disabled && scenario.securityCheck && (
          <div className="mt-4 rounded-md border border-cyan-500/35 bg-cyan-500/8 p-3 font-mono text-xs">
            <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-widest text-cyan-300 uppercase">
              <Terminal className="h-3.5 w-3.5" />
              Safety Verification Check • {scenario.securityCheck.name}
            </div>
            <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
              <div className="rounded border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 text-[11px]">
                <span className="text-slate-400">Test Input: </span>
                <code className="text-rose-300">{scenario.securityCheck.attackSample}</code>
              </div>
              <div className="rounded border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 text-[11px]">
                <span className="text-slate-400">Safe Result: </span>
                <span className="text-emerald-300">{scenario.securityCheck.secureOutcome}</span>
              </div>
            </div>
          </div>
        )}

        {!disabled && (
          <div className="mt-4 flex flex-col items-stretch justify-between gap-3 border-t border-slate-800 pt-4 sm:flex-row sm:items-center">
            <span className="font-mono text-[11px] text-slate-400">
              {selectedLine === null
                ? 'First click the line that looks risky in Step 1.'
                : selectedPatchId === null
                  ? 'Now click one of the 3 fix options in Step 2 to compare.'
                  : `All set! Press Apply Fix (+${liveSpeedBonus} speed bonus if right).`}
            </span>
            <CyberButton
              variant="amber"
              size="md"
              disabled={selectedLine === null || selectedPatchId === null}
              onClick={handleDeployPatch}
              icon={<ShieldCheck className="h-4 w-4" />}
            >
              APPLY SAFE FIX
            </CyberButton>
          </div>
        )}
      </GlassPanel>
    </div>
  );
};
