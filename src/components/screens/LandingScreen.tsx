import { motion } from 'framer-motion';
import { Award, Play, Settings, Shield, Terminal, Volume2, VolumeX } from 'lucide-react';
import React from 'react';
import { useGame } from '../../state/GameContext';
import { audio } from '../../systems/audio';
import { getCampaignStats } from '../../systems/progression';
import { CyberButton } from '../ui/CyberButton';
import { GlitchText } from '../ui/GlitchText';
import { NexusCore } from '../ui/NexusCore';

export const LandingScreen: React.FC = () => {
  const { state, navigate, startTutorial, skipTutorial, updateSettings, setSettingsOpen } = useGame();
  const stats = getCampaignStats(state);
  const hasProgress = stats.totalCompleted > 0 || state.xp > 0;
  const isNewPlayer = !hasProgress && !state.hasCompletedTutorial;

  const handlePrimaryAction = () => {
    if (isNewPlayer) {
      startTutorial();
    } else if (!state.hasSeenIntro) {
      navigate('intro');
    } else {
      navigate('command-center');
    }
  };

  return (
    <div className="relative z-10 flex min-h-[100dvh] flex-col items-center justify-between px-4 py-5 safe-top safe-bottom sm:px-8 sm:py-7">
      {/* Top minimal arcade utility bar */}
      <header className="flex w-full max-w-6xl items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded border border-cyan-400/50 bg-cyan-500/12 text-cyan-300 shadow-[0_0_16px_rgba(0,240,255,0.2)]">
            <Shield className="h-4 w-4" />
          </div>
          <div className="flex flex-col">
            <span className="font-mono text-[10px] font-bold tracking-[0.24em] text-cyan-300/95 uppercase">
              SECTOR 09 // 2049
            </span>
            <span className="font-mono hidden text-[9px] tracking-[0.18em] text-slate-400 uppercase sm:inline">
              AI DEFENSE PROTOCOL v1.0
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              audio.unlockFromGesture();
              const next = !state.settings.soundEnabled;
              updateSettings({ soundEnabled: next });
              if (next) audio.playClick();
            }}
            className="flex h-10 cursor-pointer items-center gap-1.5 rounded border border-slate-700/80 bg-slate-900/70 px-3 font-mono text-[11px] font-semibold text-slate-200 transition hover:border-cyan-400/60 hover:text-cyan-200"
            aria-label={state.settings.soundEnabled ? 'Mute all audio' : 'Unmute audio'}
            aria-pressed={!state.settings.soundEnabled}
          >
            {state.settings.soundEnabled ? (
              <>
                <Volume2 className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                <span className="hidden sm:inline">AUDIO ON</span>
              </>
            ) : (
              <>
                <VolumeX className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                <span className="hidden sm:inline">MUTED</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              audio.unlockFromGesture();
              audio.playClick();
              setSettingsOpen(true);
            }}
            className="flex h-10 cursor-pointer items-center gap-1.5 rounded border border-slate-700/80 bg-slate-900/70 px-3 font-mono text-[11px] font-semibold text-slate-200 transition hover:border-purple-400/60 hover:text-purple-200"
            aria-label="Open settings"
          >
            <Settings className="h-3.5 w-3.5 text-purple-300" aria-hidden="true" />
            <span className="hidden sm:inline">SETTINGS</span>
          </button>
        </div>
      </header>

      {/* Center Hero Showcase */}
      <main className="my-auto flex w-full max-w-4xl flex-col items-center py-6 text-center sm:py-8">
        {/* Animated AI Core */}
        <motion.div
          initial={{ opacity: 0, scale: 0.86 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="relative mb-5 sm:mb-6"
        >
          <NexusCore mode={stats.campaignCleared ? 'purified' : 'nominal'} size="xl" />
          {/* Telemetry coordinate brackets */}
          <span className="pointer-events-none absolute top-2 -left-10 hidden font-mono text-[9px] tracking-widest text-cyan-400/60 md:inline">
            SYS.CORE // 01
          </span>
          <span className="pointer-events-none absolute -right-12 bottom-2 hidden font-mono text-[9px] tracking-widest text-purple-400/65 md:inline">
            NODE.SYNC // OK
          </span>
        </motion.div>

        {/* Intrusion alert pill */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="mb-3 inline-flex items-center gap-2 rounded-full border border-pink-500/45 bg-pink-500/12 px-4 py-1 font-mono text-[10px] font-bold tracking-[0.22em] text-pink-200 uppercase shadow-[0_0_20px_rgba(236,72,153,0.18)] sm:text-[11px]"
        >
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-pink-400" />
          <GlitchText text="INTRUSION DETECTED // THE GHOST" intense />
        </motion.div>

        {/* Main Brand Logo */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.18 }}
        >
          <GlitchText
            as="h1"
            text="NEXUS"
            className="font-display text-5xl font-black tracking-[0.16em] text-white sm:text-7xl md:text-8xl"
            style={{
              textShadow:
                '0 0 32px rgba(0, 240, 255, 0.38), 0 0 70px rgba(168, 85, 247, 0.22)',
            }}
          />
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.26 }}
          className="font-display mt-1.5 bg-gradient-to-r from-cyan-300 via-purple-300 to-pink-300 bg-clip-text text-sm font-bold tracking-[0.38em] text-transparent uppercase sm:text-lg"
        >
          THE LAST DEFENSE
        </motion.p>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.34 }}
          className="mt-4 max-w-xl px-2 text-sm leading-relaxed text-slate-300 sm:mt-5 sm:text-base"
        >
          A sneaky troublemaker called THE GHOST is trying to trick NEMO, our helpful AI. No tech
          experience needed — outsmart five everyday tricks and unlock the final showdown!
        </motion.p>

        {/* Primary & Secondary CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.42 }}
          className="mt-7 flex w-full max-w-md flex-col gap-3 sm:mt-8 sm:max-w-none sm:flex-row sm:justify-center"
        >
          <CyberButton
            size="lg"
            variant="cyan"
            onClick={handlePrimaryAction}
            icon={<Play className="h-4 w-4 fill-current" />}
          >
            {isNewPlayer
              ? 'START WITH NEMO'
              : hasProgress
                ? 'ENTER COMMAND CENTER'
                : 'INITIALIZE DEFENSE'}
          </CyberButton>

          {hasProgress ? (
            <CyberButton
              size="lg"
              variant="purple"
              onClick={() => navigate('mission-select')}
              icon={<Terminal className="h-4 w-4" />}
            >
              MISSIONS ({stats.mainCompleted}/{stats.mainTotal})
            </CyberButton>
          ) : isNewPlayer ? (
            <CyberButton
              size="lg"
              variant="ghost"
              onClick={() => {
                skipTutorial();
                navigate('command-center');
              }}
              icon={<Terminal className="h-4 w-4" />}
            >
              SKIP TUTORIAL
            </CyberButton>
          ) : (
            <CyberButton
              size="lg"
              variant="ghost"
              onClick={() => navigate('command-center')}
              icon={<Terminal className="h-4 w-4" />}
            >
              COMMAND CENTER
            </CyberButton>
          )}
        </motion.div>

        {/* Prominent Briefing Button + secondary links */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-6 flex flex-col items-center gap-3.5"
        >
          <button
            type="button"
            onClick={() => {
              audio.playClick();
              navigate('intro');
            }}
            className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-cyan-400/55 bg-cyan-500/14 px-5 py-2.5 font-mono text-xs font-bold tracking-wider text-cyan-100 uppercase shadow-[0_0_18px_rgba(0,240,255,0.16)] transition hover:border-cyan-300 hover:bg-cyan-500/24 hover:text-white sm:px-6 sm:py-3 sm:text-sm"
          >
            <Play className="h-3.5 w-3.5 fill-current text-cyan-300 sm:h-4 sm:w-4" aria-hidden="true" />
            Attack Briefing — Learn What To Do
          </button>

          <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-slate-400">
            <button
              type="button"
              onClick={() => {
                audio.playClick();
                navigate('achievements');
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 font-mono tracking-wider uppercase transition hover:text-amber-300"
            >
              <Award className="h-3.5 w-3.5" />
              Badges ({state.unlockedAchievements.length})
            </button>
            <span className="text-slate-700">|</span>
            <button
              type="button"
              onClick={() => {
                audio.playClick();
                setSettingsOpen(true);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 font-mono tracking-wider uppercase transition hover:text-purple-300"
            >
              <Settings className="h-3.5 w-3.5" />
              Controls
            </button>
          </div>
        </motion.div>
      </main>

      {/* Bottom cyberpunk telemetry strip */}
      <footer className="grid w-full max-w-4xl grid-cols-2 gap-3 border-t border-cyan-500/20 pt-4 text-center sm:grid-cols-4 sm:pt-5">
        {[
          { label: 'FUN MISSIONS', value: '5 + FINAL BOSS', color: 'text-cyan-300' },
          { label: 'SKILL LEVEL', value: 'BEGINNER READY', color: 'text-pink-300' },
          { label: 'REWARDS', value: 'XP & BADGES', color: 'text-purple-300' },
          { label: 'SAVES ON', value: 'THIS DEVICE', color: 'text-emerald-300' },
        ].map((item) => (
          <div key={item.label} className="px-2">
            <div className={`font-display text-xs font-bold tracking-wider sm:text-sm ${item.color}`}>
              {item.value}
            </div>
            <div className="font-mono mt-0.5 text-[10px] tracking-[0.2em] text-slate-400">
              {item.label}
            </div>
          </div>
        ))}
      </footer>
    </div>
  );
};
