import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Bot, CheckCircle2, FastForward, ShieldCheck, Sparkles } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import {
  MISSION_1_TUTORIAL_STEPS,
  REAL_ACTION_LEGEND,
  type GameplayProgress,
  type TutorialStepId,
} from '../../data/guidanceContent';
import { audio } from '../../systems/audio';
import { CyberButton } from '../ui/CyberButton';
import { TutorialSpotlight } from './TutorialSpotlight';

interface InteractiveTutorialOverlayProps {
  progress: GameplayProgress;
  submitted: boolean;
  lastCorrect?: boolean;
  onComplete: () => void;
  onSkip: () => void;
}

/**
 * Interactive step-by-step NEMO walkthrough for Mission 1 Scenario 1.
 * - Derives the active step directly from real player actions (never out of sync or stuck).
 * - Never auto-completes actions for the player.
 * - Never traps clicks behind a blocking overlay.
 * - Introduces the term "Prompt Injection" only AFTER the player sees the result.
 */
export const InteractiveTutorialOverlay: React.FC<InteractiveTutorialOverlayProps> = ({
  progress,
  submitted,
  lastCorrect,
  onComplete,
  onSkip,
}) => {
  const [hasAcknowledgedWelcome, setHasAcknowledgedWelcome] = useState(false);
  const [skippedFlagStep, setSkippedFlagStep] = useState(false);

  const stepId = useMemo<TutorialStepId>(() => {
    if (submitted) return 'result';

    const playerActedDirectly =
      progress.activeDocId === 'm1-s1-d2' ||
      Boolean(progress.xrayActive) ||
      Boolean(progress.xrayUsed) ||
      Boolean(progress.flaggedTargetSegment) ||
      Boolean(progress.quarantinedTargetDoc);

    if (!hasAcknowledgedWelcome && !playerActedDirectly) return 'welcome';
    if (progress.quarantinedTargetDoc) return 'submit';
    if (progress.activeDocId !== 'm1-s1-d2') return 'examine';
    if (!progress.xrayActive && !progress.xrayUsed) return 'xray';
    if (!progress.flaggedTargetSegment && !skippedFlagStep) return 'flag';
    return 'quarantine';
  }, [hasAcknowledgedWelcome, progress, skippedFlagStep, submitted]);

  const currentStep =
    MISSION_1_TUTORIAL_STEPS.find((s) => s.id === stepId) ?? MISSION_1_TUTORIAL_STEPS[0];

  const isResult = stepId === 'result';
  const showSpotlight = !isResult && Boolean(currentStep.targetSelector);

  return (
    <>
      {showSpotlight && (
        <TutorialSpotlight
          selector={currentStep.targetSelector}
          label={currentStep.targetLabel}
          accent={
            stepId === 'xray'
              ? 'purple'
              : stepId === 'flag'
                ? 'amber'
                : stepId === 'quarantine'
                  ? 'rose'
                  : 'cyan'
          }
        />
      )}

      {/* Docked NEMO Guide Card — responsive on mobile & desktop, leaves game elements clickable */}
      <AnimatePresence mode="wait">
        <motion.aside
          key={stepId}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ duration: 0.22 }}
          aria-live="polite"
          className="mb-4 overflow-hidden rounded-lg border-2 border-cyan-400/70 bg-gradient-to-br from-[#07162d]/95 via-[#050d1f]/95 to-[#0d0a24]/95 p-3.5 shadow-[0_0_28px_rgba(0,240,255,0.22)] sm:p-4"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-cyan-300/70 bg-cyan-500/20 text-cyan-200 shadow-[0_0_16px_rgba(0,240,255,0.28)]">
                {isResult ? (
                  <Sparkles className="h-5 w-5 text-emerald-300" />
                ) : (
                  <Bot className="h-5 w-5" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono rounded border border-cyan-400/50 bg-cyan-500/18 px-2 py-0.5 text-[10px] font-bold tracking-[0.18em] text-cyan-200 uppercase">
                    {isResult
                      ? 'Tutorial Complete!'
                      : `NEMO Guide • Step ${currentStep.stepNumber}/${currentStep.totalSteps}`}
                  </span>
                  <span className="font-display text-xs font-bold tracking-wide text-white sm:text-sm">
                    {isResult
                      ? lastCorrect
                        ? 'You Protected NEMO!'
                        : 'Now You Know the Trick!'
                      : currentStep.title}
                  </span>
                </div>

                <p className="mt-1.5 text-xs leading-relaxed text-slate-100 sm:text-sm">
                  {isResult ? (
                    lastCorrect ? (
                      <>
                        Excellent! You stopped a hidden instruction from manipulating NEMO. This
                        type of attack is called{' '}
                        <strong className="text-cyan-300">Prompt Injection</strong> — sneaking
                        secret commands inside ordinary documents.
                      </>
                    ) : (
                      <>
                        Good try! In this check, hidden white-on-white text tried to override
                        NEMO&apos;s real task and steal emails. This trick is called{' '}
                        <strong className="text-cyan-300">Prompt Injection</strong>. Look at the
                        highlighted breakdown below to see what to catch next round!
                      </>
                    )
                  ) : (
                    currentStep.nemoMessage
                  )}
                </p>

                {!isResult && currentStep.subMessage && (
                  <p className="mt-1.5 text-xs leading-relaxed text-cyan-100/90">
                    {currentStep.subMessage}
                  </p>
                )}

                {/* Compact real-action legend on Step 5 */}
                {!isResult && currentStep.showActionsLegend && (
                  <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
                    {REAL_ACTION_LEGEND.map((item) => (
                      <div
                        key={item.name}
                        className="rounded border border-slate-700/80 bg-slate-950/75 px-2.5 py-1.5 text-[11px]"
                      >
                        <strong className="font-mono text-[10px] text-cyan-300 uppercase">
                          {item.name}:{' '}
                        </strong>
                        <span className="text-slate-300">{item.description}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Progress dots */}
                {!isResult && (
                  <div className="mt-3 flex items-center gap-1.5" aria-hidden="true">
                    {MISSION_1_TUTORIAL_STEPS.map((s) => (
                      <span
                        key={s.id}
                        className={`h-1.5 rounded-full transition-all ${
                          s.id === stepId
                            ? 'w-7 bg-cyan-300'
                            : s.stepNumber < currentStep.stepNumber
                              ? 'w-3 bg-emerald-400'
                              : 'w-2.5 bg-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex shrink-0 flex-wrap items-center gap-2 pl-13 sm:flex-col sm:items-end sm:pl-0">
              {stepId === 'welcome' && (
                <CyberButton
                  variant="cyan"
                  size="sm"
                  onClick={() => {
                    audio.playClick();
                    setHasAcknowledgedWelcome(true);
                  }}
                  icon={<ArrowRight className="h-3.5 w-3.5" />}
                >
                  Let&apos;s Check It
                </CyberButton>
              )}

              {stepId === 'flag' && !progress.flaggedTargetSegment && (
                <button
                  type="button"
                  onClick={() => {
                    audio.playClick();
                    setSkippedFlagStep(true);
                  }}
                  className="cursor-pointer rounded border border-cyan-400/50 bg-cyan-500/12 px-2.5 py-1.5 font-mono text-[10px] font-bold text-cyan-200 uppercase transition hover:bg-cyan-500/20"
                >
                  Next Step →
                </button>
              )}

              {isResult && (
                <CyberButton
                  variant="emerald"
                  size="sm"
                  onClick={() => {
                    audio.playClick();
                    onComplete();
                  }}
                  icon={<ShieldCheck className="h-3.5 w-3.5" />}
                >
                  Got It, Continue!
                </CyberButton>
              )}

              {!isResult && (
                <button
                  type="button"
                  onClick={() => {
                    audio.playClick();
                    onSkip();
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-700/80 bg-slate-900/70 px-2.5 py-1 font-mono text-[10px] font-semibold text-slate-400 uppercase transition hover:border-slate-500 hover:text-slate-200"
                >
                  <FastForward className="h-3 w-3" />
                  Skip Tutorial
                </button>
              )}

              {!isResult && stepId !== 'welcome' && stepId !== 'flag' && (
                <span className="inline-flex items-center gap-1 font-mono text-[9px] text-emerald-300/90 uppercase">
                  <CheckCircle2 className="h-3 w-3" />
                  Waiting for your click
                </span>
              )}
            </div>
          </div>
        </motion.aside>
      </AnimatePresence>
    </>
  );
};
