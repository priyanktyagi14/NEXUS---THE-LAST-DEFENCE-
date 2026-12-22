import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import React, { Suspense, lazy } from 'react';
import { LandingScreen } from './components/screens/LandingScreen';
import { PauseMenuModal } from './components/screens/PauseMenuModal';
import { BadgeToast } from './components/ui/BadgeToast';
import { CyberBackground } from './components/ui/CyberBackground';
import { SettingsPanel } from './components/ui/SettingsPanel';
import { GameProvider, useGame } from './state/GameContext';

// Lazy-load secondary screens & heavy mission/boss gameplay bundles
const IntroScreen = lazy(() =>
  import('./components/screens/IntroScreen').then((m) => ({ default: m.IntroScreen })),
);
const CommandCenterScreen = lazy(() =>
  import('./components/screens/CommandCenterScreen').then((m) => ({
    default: m.CommandCenterScreen,
  })),
);
const MissionSelectScreen = lazy(() =>
  import('./components/screens/MissionSelectScreen').then((m) => ({
    default: m.MissionSelectScreen,
  })),
);
const MissionResultsScreen = lazy(() =>
  import('./components/screens/MissionResultsScreen').then((m) => ({
    default: m.MissionResultsScreen,
  })),
);
const AchievementsScreen = lazy(() =>
  import('./components/screens/AchievementsScreen').then((m) => ({
    default: m.AchievementsScreen,
  })),
);
const StatsScreen = lazy(() =>
  import('./components/screens/StatsScreen').then((m) => ({ default: m.StatsScreen })),
);
const CampaignCompleteScreen = lazy(() =>
  import('./components/screens/CampaignCompleteScreen').then((m) => ({
    default: m.CampaignCompleteScreen,
  })),
);
const MissionShell = lazy(() =>
  import('./gameplay/MissionShell').then((m) => ({ default: m.MissionShell })),
);
const DailyChallengeScreen = lazy(() =>
  import('./gameplay/DailyChallengeScreen').then((m) => ({
    default: m.DailyChallengeScreen,
  })),
);
const BossBattleScreen = lazy(() =>
  import('./gameplay/BossBattleScreen').then((m) => ({ default: m.BossBattleScreen })),
);

const ScreenFallback: React.FC = () => (
  <div
    className="relative z-10 flex min-h-[100dvh] items-center justify-center px-4"
    role="status"
    aria-live="polite"
  >
    <div className="glass-surface flex flex-col items-center gap-3 rounded-lg border border-cyan-500/35 px-7 py-6 text-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-cyan-400/25 border-t-cyan-300" />
      <span className="font-mono text-xs tracking-[0.22em] text-cyan-200 uppercase">
        Synchronizing sector...
      </span>
    </div>
  </div>
);

const AppRouter: React.FC = () => {
  const { screen, activeMissionId, missionRunKey, state } = useGame();
  const isBossDanger = screen === 'boss';

  const isMissionTransition =
    screen === 'mission-play' || screen === 'boss' || screen === 'daily';

  return (
    <MotionConfig reducedMotion={state.settings.reducedMotion ? 'always' : 'user'}>
      <div className="relative min-h-[100dvh] bg-[#03060e] text-slate-100">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        <CyberBackground danger={isBossDanger} />

        <div id="main-content" tabIndex={-1} className="outline-none">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${screen}-${isMissionTransition ? missionRunKey : 'static'}`}
              initial={
                isMissionTransition
                  ? { opacity: 0, y: 10 }
                  : { opacity: 0, y: 8 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: isMissionTransition ? 0.28 : 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              <Suspense fallback={<ScreenFallback />}>
                {screen === 'landing' && <LandingScreen />}
                {screen === 'intro' && <IntroScreen />}
                {screen === 'command-center' && <CommandCenterScreen />}
                {screen === 'mission-select' && <MissionSelectScreen />}
                {screen === 'mission-play' && activeMissionId && activeMissionId !== 'boss' && (
                  <MissionShell missionId={activeMissionId} />
                )}
                {screen === 'daily' && <DailyChallengeScreen />}
                {screen === 'boss' && <BossBattleScreen />}
                {screen === 'results' && <MissionResultsScreen />}
                {screen === 'achievements' && <AchievementsScreen />}
                {screen === 'stats' && <StatsScreen />}
                {screen === 'campaign-complete' && <CampaignCompleteScreen />}
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </div>

        <PauseMenuModal />
        <SettingsPanel />
        <BadgeToast />
      </div>
    </MotionConfig>
  );
};

export function App() {
  return (
    <GameProvider>
      <AppRouter />
    </GameProvider>
  );
}

export default App;
