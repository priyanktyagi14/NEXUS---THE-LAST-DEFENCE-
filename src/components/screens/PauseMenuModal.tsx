import { AnimatePresence, motion } from 'framer-motion';
import { Home, Play, RotateCcw, Settings, Sparkles, Volume2, VolumeX } from 'lucide-react';
import React, { useEffect, useRef } from 'react';
import { useGame } from '../../state/GameContext';
import { audio } from '../../systems/audio';
import { CyberButton } from '../ui/CyberButton';
import { GlassPanel } from '../ui/GlassPanel';

export const PauseMenuModal: React.FC = () => {
  const {
    paused,
    setPaused,
    setSettingsOpen,
    restartActiveMission,
    startTutorial,
    navigate,
    state,
    updateSettings,
  } = useGame();

  const resumeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (paused) {
      window.setTimeout(() => resumeBtnRef.current?.focus(), 60);
    }
  }, [paused]);

  return (
    <AnimatePresence>
      {paused && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-black/75 px-4 py-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Mission Paused"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            className="w-full max-w-md"
          >
            <GlassPanel accent="cyan" corners padding="lg">
              <div className="text-center">
                <div className="font-mono text-[10px] tracking-[0.28em] text-cyan-400 uppercase">
                  Simulation Suspended
                </div>
                <h2 className="font-display mt-1 text-2xl font-bold tracking-widest text-white">
                  PAUSED
                </h2>
                <p className="mt-1 font-mono text-xs text-slate-400">
                  Press ESC or Resume to re-enter active defense.
                </p>
              </div>

              <div className="mt-6 flex flex-col gap-2.5">
                <CyberButton
                  ref={resumeBtnRef}
                  variant="cyan"
                  size="lg"
                  fullWidth
                  onClick={() => setPaused(false)}
                  icon={<Play className="h-4 w-4 fill-current" />}
                >
                  RESUME
                </CyberButton>
                <CyberButton
                  variant="purple"
                  size="md"
                  fullWidth
                  onClick={restartActiveMission}
                  icon={<RotateCcw className="h-4 w-4" />}
                >
                  RESTART MISSION
                </CyberButton>
                <CyberButton
                  variant="ghost"
                  size="md"
                  fullWidth
                  onClick={() => navigate('command-center')}
                  icon={<Home className="h-4 w-4" />}
                >
                  QUIT TO COMMAND CENTER
                </CyberButton>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2 border-t border-slate-800 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    audio.unlockFromGesture();
                    const next = !state.settings.soundEnabled;
                    updateSettings({ soundEnabled: next });
                    if (next) audio.playClick();
                  }}
                  aria-pressed={!state.settings.soundEnabled}
                  aria-label={state.settings.soundEnabled ? 'Mute all audio' : 'Unmute audio'}
                  className="flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded border border-slate-700/80 bg-slate-900/70 px-3 py-2 font-mono text-xs font-semibold text-slate-100 transition hover:border-cyan-400/60"
                >
                  {state.settings.soundEnabled ? (
                    <Volume2 className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  )}
                  <span>{state.settings.soundEnabled ? 'AUDIO ON' : 'MUTED'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !state.settings.reducedMotion;
                    updateSettings({ reducedMotion: next });
                    audio.playToggle(!next);
                  }}
                  aria-pressed={state.settings.reducedMotion}
                  className="flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded border border-slate-700/80 bg-slate-900/70 px-3 py-2 font-mono text-xs font-semibold text-slate-100 transition hover:border-cyan-400/60"
                >
                  <Sparkles className="h-3.5 w-3.5 text-purple-300" aria-hidden="true" />
                  <span>{state.settings.reducedMotion ? 'LOW MOTION' : 'FULL FX'}</span>
                </button>
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    audio.playClick();
                    setPaused(false);
                    startTutorial();
                  }}
                  className="flex cursor-pointer items-center justify-center gap-1.5 rounded border border-cyan-500/35 bg-cyan-500/10 px-3 py-2 font-mono text-[10px] font-bold text-cyan-200 uppercase transition hover:border-cyan-300 hover:bg-cyan-500/18"
                >
                  <span>REPLAY TUTORIAL</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audio.playClick();
                    setSettingsOpen(true);
                  }}
                  className="flex cursor-pointer items-center justify-center gap-1.5 rounded border border-slate-700/60 bg-slate-900/40 px-3 py-2 font-mono text-[10px] text-slate-300 transition hover:border-cyan-400/50 hover:text-cyan-200"
                >
                  <Settings className="h-3.5 w-3.5 text-cyan-300" />
                  <span>ALL SETTINGS</span>
                </button>
              </div>
            </GlassPanel>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
