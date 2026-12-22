import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, FastForward, ShieldAlert, Skull, Terminal, Cpu } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { useGame } from '../../state/GameContext';
import { CyberButton } from '../ui/CyberButton';
import { GlassPanel } from '../ui/GlassPanel';
import { GlitchText } from '../ui/GlitchText';
import { NexusCore, type NexusCoreMode } from '../ui/NexusCore';

interface StoryBeat {
  code: string;
  title: string;
  accent: 'cyan' | 'purple' | 'red' | 'emerald';
  coreMode: NexusCoreMode;
  icon: React.ReactNode;
  body: string;
  telemetry: string[];
}

const BEATS: StoryBeat[] = [
  {
    code: 'STORY 01 // YEAR 2049',
    title: 'MEET NEXUS & NEMO',
    accent: 'cyan',
    coreMode: 'nominal',
    icon: <Cpu className="h-5 w-5 text-cyan-300" />,
    body: 'By 2049, a helpful AI called NEMO keeps power grids, hospitals, trains, and everyday apps running smoothly. For ten years, everything worked without a hitch.',
    telemetry: ['NEMO: ONLINE & HELPFUL', 'SYSTEM HEALTH: GREAT', 'NO TECH SKILLS NEEDED'],
  },
  {
    code: 'STORY 02 // TROUBLE DETECTED',
    title: 'ENTER: THE GHOST',
    accent: 'red',
    coreMode: 'critical',
    icon: <Skull className="h-5 w-5 text-rose-400" />,
    body: 'Instead of smashing through locked doors, a sneaky prankster called THE GHOST uses clever everyday tricks — hidden notes in emails, overly trusting AI helpers, fake voice calls, risky code shortcuts, and false saved facts.',
    telemetry: ['5 TRICKS TO LEARN', 'ALL IN PLAIN ENGLISH', 'ALERT: ACTIVE'],
  },
  {
    code: 'STORY 03 // YOUR ROLE',
    title: 'YOU ARE THE LAST DEFENSE',
    accent: 'purple',
    coreMode: 'alert',
    icon: <ShieldAlert className="h-5 w-5 text-purple-300" />,
    body: 'Automatic scanners miss clever human tricks. That’s where you come in! Read the clues, use optional hints anytime, and learn real online safety habits naturally just by playing.',
    telemetry: ['RANK: DEFENDER', 'HINTS: OPTIONAL & READY', 'FINAL BOSS: 0/5 UNLOCKED'],
  },
  {
    code: 'STORY 04 // READY TO PLAY',
    title: 'STOP THE GHOST',
    accent: 'emerald',
    coreMode: 'purified',
    icon: <Terminal className="h-5 w-5 text-emerald-300" />,
    body: 'Finish all five short missions to unlock the exciting Final Boss challenge. Earn points, build streaks, unlock badges, and save your progress automatically!',
    telemetry: ['BRIEFING: DONE', 'MISSION HUB: READY', 'LET’S PLAY!'],
  },
];

export const IntroScreen: React.FC = () => {
  const { state, markIntroSeen, navigate, startTutorial } = useGame();
  const [step, setStep] = useState(0);
  const beat = BEATS[step];
  const isLast = step === BEATS.length - 1;

  const finishIntro = useCallback(() => {
    markIntroSeen();
    navigate('command-center');
  }, [markIntroSeen, navigate]);

  const finishIntroWithTutorial = useCallback(() => {
    markIntroSeen();
    startTutorial();
  }, [markIntroSeen, startTutorial]);

  // Keyboard support for briefing carousel (ArrowLeft / ArrowRight / Enter)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'A') return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setStep((s) => Math.min(BEATS.length - 1, s + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setStep((s) => Math.max(0, s - 1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (step === BEATS.length - 1) {
          finishIntro();
        } else {
          setStep((s) => s + 1);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finishIntro, step]);

  return (
    <div className="relative z-10 flex min-h-[100dvh] flex-col items-center justify-center px-4 py-8 safe-top safe-bottom">
      <div className="w-full max-w-2xl">
        {/* Progress bar & skip */}
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {BEATS.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Go to briefing step ${idx + 1}`}
                onClick={() => setStep(idx)}
                className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${
                  idx === step
                    ? 'w-10 bg-cyan-400 shadow-[0_0_10px_rgba(0,240,255,0.6)]'
                    : idx < step
                      ? 'w-5 bg-purple-400/70'
                      : 'w-4 bg-slate-700 hover:bg-slate-600'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={finishIntro}
            className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-xs tracking-wider text-slate-400 uppercase transition hover:text-cyan-200"
          >
            <FastForward className="h-3.5 w-3.5" />
            Skip Briefing
          </button>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 22 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -22 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <GlassPanel accent={beat.accent} corners padding="lg" className="relative overflow-hidden">
              <div className="flex flex-col-reverse items-start justify-between gap-5 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.2em] text-slate-400 uppercase">
                    {beat.icon}
                    <span>{beat.code}</span>
                  </div>
                  <h1 className="font-display mt-3 text-xl font-bold tracking-wider text-white sm:text-2xl">
                    <GlitchText text={beat.title} intense={beat.coreMode === 'critical'} />
                  </h1>
                </div>

                {/* Live reactive AI core state */}
                <NexusCore mode={beat.coreMode} size="md" className="self-center sm:self-auto" />
              </div>

              <p className="mt-5 text-sm leading-relaxed text-slate-200 sm:text-base">
                {beat.body}
              </p>

              <div className="mt-6 grid gap-2 sm:grid-cols-3">
                {beat.telemetry.map((line) => (
                  <div
                    key={line}
                    className="font-mono rounded border border-slate-700/75 bg-slate-950/75 px-3 py-2 text-[11px] text-cyan-200/90"
                  >
                    {line}
                  </div>
                ))}
              </div>

              <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                <CyberButton
                  variant="ghost"
                  size="sm"
                  disabled={step === 0}
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                >
                  Previous
                </CyberButton>

                <CyberButton
                  variant={beat.accent === 'red' ? 'danger' : beat.accent}
                  size="md"
                  onClick={() => {
                    if (isLast) {
                      if (!state.hasCompletedTutorial) {
                        finishIntroWithTutorial();
                      } else {
                        finishIntro();
                      }
                    } else {
                      setStep((s) => s + 1);
                    }
                  }}
                  icon={<ArrowRight className="h-4 w-4" />}
                >
                  {isLast
                    ? !state.hasCompletedTutorial
                      ? 'START GUIDED TUTORIAL'
                      : 'ENTER COMMAND CENTER'
                    : 'CONTINUE'}
                </CyberButton>
              </div>
            </GlassPanel>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};
