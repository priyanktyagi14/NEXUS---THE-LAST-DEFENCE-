import { AnimatePresence, motion } from 'framer-motion';
import {
  HelpCircle,
  Music2,
  Radio,
  RotateCcw,
  Settings,
  Skull,
  Sparkles,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { useGame } from '../../state/GameContext';
import { audio } from '../../systems/audio';
import { CyberButton } from './CyberButton';
import { DifficultyPicker } from './DifficultyPicker';
import { GlassPanel } from './GlassPanel';

export const SettingsPanel: React.FC = () => {
  const {
    settingsOpen,
    setSettingsOpen,
    state,
    updateSettings,
    updatePlayerName,
    startTutorial,
    resetAllProgress,
  } = useGame();
  const [confirmReset, setConfirmReset] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (settingsOpen) {
      window.setTimeout(() => closeBtnRef.current?.focus(), 60);
    }
  }, [settingsOpen]);

  const close = () => {
    setConfirmReset(false);
    setSettingsOpen(false);
    audio.playClick();
  };

  return (
    <AnimatePresence>
      {settingsOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto overscroll-contain bg-black/75 p-4 backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="System Settings"
          onClick={close}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 14 }}
            transition={{ duration: 0.22 }}
            className="w-full max-w-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <GlassPanel
              accent="cyan"
              corners
              padding="none"
              className="my-auto flex max-h-[calc(100dvh-2rem)] flex-col"
            >
              {/* Header */}
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-800/80 px-5 py-4 sm:px-6">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-cyan-400/50 bg-cyan-500/15 text-cyan-300">
                    <Settings className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] tracking-[0.22em] text-cyan-400 uppercase">
                      NEXUS // Preferences
                    </div>
                    <h2 className="font-display whitespace-nowrap text-base font-bold tracking-wider text-white sm:text-lg">
                      SYSTEM SETTINGS
                    </h2>
                  </div>
                </div>
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={close}
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded border border-slate-700/80 bg-slate-900/70 text-slate-200 transition hover:border-cyan-400/60 hover:text-white"
                  aria-label="Close settings"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">
                {/* Operator Callsign */}
                <div>
                  <label
                    htmlFor="operator-callsign"
                    className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] tracking-widest text-slate-400 uppercase"
                  >
                    <User className="h-3.5 w-3.5 text-purple-300" />
                    Operator Callsign
                  </label>
                  <input
                    id="operator-callsign"
                    type="text"
                    maxLength={20}
                    value={state.playerName}
                    onChange={(e) => updatePlayerName(e.target.value.toUpperCase())}
                    onBlur={() => {
                      if (!state.playerName.trim()) {
                        updatePlayerName('DEFENDER-01');
                      }
                    }}
                    placeholder="DEFENDER-01"
                    className="font-display w-full rounded-md border border-slate-700/80 bg-slate-950/80 px-3.5 py-2.5 text-sm font-bold tracking-wider text-cyan-200 placeholder-slate-600 focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                {/* Audio Controls: Independent Master Mute, SFX Volume & Ambience Volume */}
                <div className="space-y-4 rounded-md border border-slate-800/80 bg-slate-950/60 p-3.5">
                  {/* Master Audio / Mute Toggle */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      {state.settings.soundEnabled ? (
                        <Volume2 className="h-4 w-4 text-cyan-300" />
                      ) : (
                        <VolumeX className="h-4 w-4 text-slate-400" />
                      )}
                      <div>
                        <div className="font-display text-xs font-bold tracking-wider text-white">
                          MASTER AUDIO
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {state.settings.soundEnabled
                            ? 'Active — tap Mute to silence all audio'
                            : 'Muted — all SFX and ambience silenced'}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={state.settings.soundEnabled}
                      aria-label="Master audio mute toggle"
                      onClick={() => {
                        const next = !state.settings.soundEnabled;
                        audio.unlockFromGesture();
                        updateSettings({ soundEnabled: next });
                        if (next) {
                          audio.configure({
                            enabled: true,
                            sfxVolume: state.settings.sfxVolume ?? state.settings.volume,
                            ambientEnabled: state.settings.ambientEnabled ?? false,
                            ambientVolume: state.settings.ambientVolume ?? 0.3,
                          });
                          audio.playToggle(true);
                        }
                      }}
                      className={`relative inline-flex h-8 w-16 shrink-0 cursor-pointer items-center rounded-full border px-1 font-mono text-[9px] font-bold uppercase transition-colors ${
                        state.settings.soundEnabled
                          ? 'justify-end border-cyan-400/70 bg-cyan-500/25 text-cyan-200'
                          : 'justify-start border-slate-700 bg-slate-900 text-slate-400'
                      }`}
                    >
                      <span
                        className={`h-5 w-5 rounded-full transition-colors ${
                          state.settings.soundEnabled
                            ? 'bg-cyan-300 shadow-[0_0_8px_rgba(0,240,255,0.8)]'
                            : 'bg-slate-500'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Independent Interface & SFX Volume */}
                  <div className="border-t border-slate-800/75 pt-3">
                    <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-slate-300">
                      <span>INTERFACE &amp; SFX VOLUME</span>
                      <span className="tabular-nums font-bold text-cyan-300">
                        {Math.round((state.settings.sfxVolume ?? state.settings.volume) * 100)}%
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        disabled={!state.settings.soundEnabled}
                        value={state.settings.sfxVolume ?? state.settings.volume}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          audio.unlockFromGesture();
                          updateSettings({ volume: v, sfxVolume: v });
                          audio.configure({
                            enabled: state.settings.soundEnabled,
                            sfxVolume: v,
                            ambientEnabled: state.settings.ambientEnabled ?? false,
                            ambientVolume: state.settings.ambientVolume ?? 0.3,
                          });
                        }}
                        aria-label="Interface and SFX volume"
                        className="h-2 flex-1 cursor-pointer appearance-none rounded-full bg-slate-800 accent-cyan-400 disabled:opacity-40"
                      />
                      <button
                        type="button"
                        disabled={!state.settings.soundEnabled}
                        onClick={() => {
                          audio.unlockFromGesture();
                          audio.playScan();
                        }}
                        className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-[10px] font-semibold text-cyan-200 transition hover:border-cyan-400/60 disabled:opacity-40"
                      >
                        <Radio className="h-3 w-3" />
                        TEST
                      </button>
                    </div>
                  </div>

                  {/* Optional Background Ambience Toggle + Independent Volume */}
                  <div className="border-t border-slate-800/75 pt-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <Music2
                          className={`h-4 w-4 ${
                            state.settings.ambientEnabled && state.settings.soundEnabled
                              ? 'text-purple-300'
                              : 'text-slate-400'
                          }`}
                        />
                        <div>
                          <div className="font-display text-xs font-bold tracking-wider text-white">
                            BACKGROUND AMBIENCE
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Optional subtle synth drone (starts only after interaction)
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        disabled={!state.settings.soundEnabled}
                        aria-checked={Boolean(state.settings.ambientEnabled)}
                        aria-label="Background ambience toggle"
                        onClick={() => {
                          const next = !state.settings.ambientEnabled;
                          audio.unlockFromGesture();
                          updateSettings({ ambientEnabled: next });
                          audio.configure({
                            enabled: state.settings.soundEnabled,
                            sfxVolume: state.settings.sfxVolume ?? state.settings.volume,
                            ambientEnabled: next,
                            ambientVolume: state.settings.ambientVolume ?? 0.3,
                          });
                          audio.playToggle(next);
                        }}
                        className={`relative h-7 w-13 shrink-0 cursor-pointer rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                          state.settings.ambientEnabled && state.settings.soundEnabled
                            ? 'border-purple-400/75 bg-purple-500/25'
                            : 'border-slate-700 bg-slate-900'
                        }`}
                      >
                        <span
                          className={`block h-5 w-5 rounded-full transition-transform ${
                            state.settings.ambientEnabled && state.settings.soundEnabled
                              ? 'translate-x-6.5 bg-purple-300 shadow-[0_0_8px_rgba(168,85,247,0.8)]'
                              : 'translate-x-1 bg-slate-500'
                          }`}
                        />
                      </button>
                    </div>

                    <div className="mt-3">
                      <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-slate-300">
                        <span>AMBIENCE VOLUME</span>
                        <span className="tabular-nums font-bold text-purple-300">
                          {Math.round((state.settings.ambientVolume ?? 0.3) * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        disabled={!state.settings.soundEnabled || !state.settings.ambientEnabled}
                        value={state.settings.ambientVolume ?? 0.3}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          audio.unlockFromGesture();
                          updateSettings({ ambientVolume: v });
                          audio.configure({
                            enabled: state.settings.soundEnabled,
                            sfxVolume: state.settings.sfxVolume ?? state.settings.volume,
                            ambientEnabled: state.settings.ambientEnabled ?? false,
                            ambientVolume: v,
                          });
                        }}
                        aria-label="Background ambience volume"
                        className="h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-800 accent-purple-400 disabled:opacity-40"
                      />
                    </div>
                  </div>
                </div>

                {/* Reduced Motion Toggle */}
                <div className="flex items-center justify-between gap-3 rounded-md border border-slate-800/80 bg-slate-950/60 p-3.5">
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="h-4 w-4 text-purple-300" />
                    <div>
                      <div className="font-display text-xs font-bold tracking-wider text-white">
                        REDUCED MOTION
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Disables glitch splits, scan sweeps & orbital spins
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={state.settings.reducedMotion}
                    onClick={() => {
                      const next = !state.settings.reducedMotion;
                      updateSettings({ reducedMotion: next });
                      audio.playToggle(!next);
                    }}
                    className={`relative h-7 w-13 shrink-0 cursor-pointer rounded-full border transition-colors ${
                      state.settings.reducedMotion
                        ? 'border-purple-400/75 bg-purple-500/25'
                        : 'border-slate-700 bg-slate-900'
                    }`}
                  >
                    <span
                      className={`block h-5 w-5 rounded-full transition-transform ${
                        state.settings.reducedMotion
                          ? 'translate-x-6.5 bg-purple-300 shadow-[0_0_8px_rgba(168,85,247,0.8)]'
                          : 'translate-x-1 bg-slate-500'
                      }`}
                    />
                  </button>
                </div>

                {/* Tactical Hints Toggle */}
                <div className="flex items-center justify-between gap-3 rounded-md border border-slate-800/80 bg-slate-950/60 p-3.5">
                  <div className="flex items-center gap-2.5">
                    <HelpCircle className="h-4 w-4 text-emerald-300" />
                    <div>
                      <div className="font-display text-xs font-bold tracking-wider text-white">
                        TACTICAL HINTS
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Show contextual guidance banners in missions
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={state.settings.showHints}
                    onClick={() => {
                      const next = !state.settings.showHints;
                      updateSettings({ showHints: next });
                      audio.playToggle(next);
                    }}
                    className={`relative h-7 w-13 shrink-0 cursor-pointer rounded-full border transition-colors ${
                      state.settings.showHints
                        ? 'border-emerald-400/70 bg-emerald-500/25'
                        : 'border-slate-700 bg-slate-900'
                    }`}
                  >
                    <span
                      className={`block h-5 w-5 rounded-full transition-transform ${
                        state.settings.showHints
                          ? 'translate-x-6.5 bg-emerald-300'
                          : 'translate-x-1 bg-slate-500'
                      }`}
                    />
                  </button>
                </div>

                {/* Difficulty Selector */}
                <div className="rounded-md border border-slate-800/80 bg-slate-950/60 p-3.5">
                  <DifficultyPicker />
                </div>

                {/* Replay Interactive Tutorial */}
                <button
                  type="button"
                  onClick={() => {
                    audio.playClick();
                    setSettingsOpen(false);
                    startTutorial();
                  }}
                  className="flex w-full cursor-pointer items-center justify-between rounded-md border border-cyan-500/40 bg-cyan-500/10 px-3.5 py-2.5 font-mono text-xs text-cyan-100 transition hover:border-cyan-300 hover:bg-cyan-500/18"
                >
                  <span className="inline-flex items-center gap-2 font-bold">
                    <HelpCircle className="h-3.5 w-3.5 text-cyan-300" />
                    REPLAY NEMO TUTORIAL
                  </span>
                  <span className="text-[10px] text-cyan-300/85 uppercase">Keeps Progress</span>
                </button>

                {/* Danger Zone */}
                <div className="border-t border-slate-800/80 pt-3">
                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="flex w-full cursor-pointer items-center justify-between rounded-md border border-slate-800 bg-slate-950/50 px-3.5 py-2.5 font-mono text-xs text-slate-400 transition hover:border-rose-500/55 hover:text-rose-300"
                    >
                      <span className="inline-flex items-center gap-2">
                        <RotateCcw className="h-3.5 w-3.5" />
                        RESET CAMPAIGN DATA
                      </span>
                      <span className="text-[10px] uppercase opacity-75">Local Storage</span>
                    </button>
                  ) : (
                    <div className="rounded-md border border-rose-500/60 bg-rose-500/12 p-3.5">
                      <div className="flex items-center gap-2 font-mono text-xs font-bold text-rose-300">
                        <Skull className="h-4 w-4" />
                        Erase all XP, scores & unlocked badges?
                      </div>
                      <div className="mt-3 flex gap-2">
                        <CyberButton
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            setConfirmReset(false);
                            setSettingsOpen(false);
                            resetAllProgress();
                          }}
                        >
                          Confirm Erase
                        </CyberButton>
                        <CyberButton
                          variant="ghost"
                          size="sm"
                          onClick={() => setConfirmReset(false)}
                        >
                          Cancel
                        </CyberButton>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 justify-end border-t border-slate-800/80 px-5 py-3 sm:px-6">
                <CyberButton variant="cyan" size="md" onClick={close}>
                  DONE
                </CyberButton>
              </div>
            </GlassPanel>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
