import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getAchievementById } from '../data/achievements';
import { audio } from '../systems/audio';
import { applyDailyResultToState, type DailySubmissionInput } from '../systems/dailyChallenge';
import { clearState, createInitialState, loadState, saveState } from '../systems/persistence';
import { applyMissionResultToState, isMissionUnlocked } from '../systems/progression';
import { getPathForScreen, parseRoute } from '../systems/routes';
import type {
  DailyChallengeResult,
  DifficultyId,
  MissionId,
  MissionResult,
  PersistentState,
  PlayerSettings,
  ScreenId,
} from '../types/game';

export interface ToastNotification {
  id: string;
  achievementId: string;
  title: string;
  xpReward: number;
}

interface GameContextValue {
  screen: ScreenId;
  activeMissionId: MissionId | null;
  lastResult: MissionResult | null;
  lastDailyResult: DailyChallengeResult | null;
  paused: boolean;
  settingsOpen: boolean;
  tutorialActive: boolean;
  missionRunKey: number;
  state: PersistentState;
  toasts: ToastNotification[];
  navigate: (screen: ScreenId) => void;
  startMission: (missionId: MissionId) => void;
  startTutorial: () => void;
  completeTutorial: () => void;
  skipTutorial: () => void;
  markMechanicGuideSeen: (guideId: string) => void;
  resetTutorialAndGuides: () => void;
  startDailyChallenge: () => void;
  restartActiveMission: () => void;
  completeMission: (
    result: Omit<MissionResult, 'isNewBest' | 'newlyUnlockedAchievements'>,
    options?: { stayOnScreen?: boolean },
  ) => MissionResult;
  completeDailyChallenge: (input: DailySubmissionInput) => DailyChallengeResult;
  markIntroSeen: () => void;
  updateSettings: (patch: Partial<PlayerSettings>) => void;
  updatePlayerName: (name: string) => void;
  setDifficulty: (difficulty: DifficultyId) => void;
  setPaused: (paused: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  togglePause: () => void;
  dismissToast: (id: string) => void;
  resetAllProgress: () => void;
  canPlayMission: (missionId: MissionId) => boolean;
}

const GameContext = createContext<GameContextValue | null>(null);

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [boot] = useState<{ state: PersistentState; route: ReturnType<typeof parseRoute> }>(() => {
    const initialState = loadState();
    const route =
      typeof window === 'undefined'
        ? { screen: 'landing' as ScreenId, missionId: null as MissionId | null, canonicalPath: '/' }
        : parseRoute(window.location.pathname, initialState);
    return { state: initialState, route };
  });
  const [state, setState] = useState<PersistentState>(boot.state);
  const initialRoute = boot.route;
  const [screen, setScreen] = useState<ScreenId>(initialRoute.screen);
  const [activeMissionId, setActiveMissionId] = useState<MissionId | null>(initialRoute.missionId);
  const [lastResult, setLastResult] = useState<MissionResult | null>(() => state.lastResult ?? null);
  const [lastDailyResult, setLastDailyResult] = useState<DailyChallengeResult | null>(null);
  const [paused, setPaused] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tutorialActive, setTutorialActive] = useState(false);
  const [missionRunKey, setMissionRunKey] = useState(0);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const stateRef = useRef<PersistentState>(state);

  const syncUrl = useCallback(
    (nextScreen: ScreenId, nextMissionId: MissionId | null, mode: 'push' | 'replace' = 'push') => {
      if (typeof window === 'undefined' || typeof window.history === 'undefined') return;
      const targetPath = getPathForScreen(nextScreen, nextMissionId);
      const currentPath = window.location.pathname;
      if (currentPath === targetPath && !window.location.hash) return;
      if (mode === 'replace') {
        window.history.replaceState({ screen: nextScreen, missionId: nextMissionId }, '', targetPath);
      } else {
        window.history.pushState({ screen: nextScreen, missionId: nextMissionId }, '', targetPath);
      }
    },
    [],
  );

  // Normalize unknown/fallback paths on initial mount without adding a dead history entry
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.location.pathname !== initialRoute.canonicalPath) {
      window.history.replaceState(
        { screen: initialRoute.screen, missionId: initialRoute.missionId },
        '',
        initialRoute.canonicalPath,
      );
    }
  }, [initialRoute]);

  // Support browser Back / Forward navigation cleanly
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      const parsed = parseRoute(window.location.pathname, stateRef.current);
      setPaused(false);
      setSettingsOpen(false);
      setActiveMissionId(parsed.missionId);
      setScreen(parsed.screen);
      if (parsed.screen === 'mission-play' || parsed.screen === 'boss' || parsed.screen === 'daily') {
        setMissionRunKey((k) => k + 1);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Persist to LocalStorage whenever state changes
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Keep Web Audio engine synced with player preferences (independent SFX & ambience volumes)
  useEffect(() => {
    audio.configure({
      enabled: state.settings.soundEnabled,
      sfxVolume: state.settings.sfxVolume ?? state.settings.volume,
      ambientEnabled: state.settings.ambientEnabled ?? false,
      ambientVolume: state.settings.ambientVolume ?? 0.3,
    });
  }, [
    state.settings.soundEnabled,
    state.settings.sfxVolume,
    state.settings.volume,
    state.settings.ambientEnabled,
    state.settings.ambientVolume,
  ]);

  // Adapt ambient drone mood to active screen (never plays unless unlocked + enabled)
  useEffect(() => {
    if (screen === 'boss') {
      audio.setAmbientMood('danger');
    } else if (screen === 'campaign-complete') {
      audio.setAmbientMood('victory');
    } else {
      audio.setAmbientMood('nominal');
    }
  }, [screen]);

  // Apply reduced motion class on document root
  useEffect(() => {
    document.documentElement.classList.toggle('reduced-motion', state.settings.reducedMotion);
  }, [state.settings.reducedMotion]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushAchievementToasts = useCallback((ids: string[]) => {
    if (ids.length === 0) return;
    const newToasts: ToastNotification[] = ids
      .map((id) => {
        const def = getAchievementById(id);
        if (!def) return null;
        return {
          id: `${id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          achievementId: id,
          title: def.title,
          xpReward: def.xpReward,
        };
      })
      .filter((t): t is ToastNotification => t !== null);

    setToasts((prev) => [...prev, ...newToasts]);
    audio.playAchievement();

    // Auto-dismiss after 4.5s
    newToasts.forEach((toast) => {
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== toast.id));
      }, 4500);
    });
  }, []);

  const navigate = useCallback(
    (next: ScreenId) => {
      setPaused(false);
      setSettingsOpen(false);
      if (next !== 'mission-play') {
        setTutorialActive(false);
      }
      setScreen(next);
      syncUrl(next, next === 'mission-play' ? activeMissionId : next === 'boss' ? 'boss' : null, 'push');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [activeMissionId, syncUrl],
  );

  const canPlayMission = useCallback(
    (missionId: MissionId) => isMissionUnlocked(state, missionId),
    [state],
  );

  const startMission = useCallback(
    (missionId: MissionId) => {
      if (!isMissionUnlocked(stateRef.current, missionId)) {
        audio.playWrong();
        return;
      }
      audio.unlockFromGesture();
      audio.playStart();
      const targetScreen: ScreenId = missionId === 'boss' ? 'boss' : 'mission-play';
      setPaused(false);
      setTutorialActive(false);
      setActiveMissionId(missionId);
      setMissionRunKey((k) => k + 1);
      setScreen(targetScreen);
      syncUrl(targetScreen, missionId, 'push');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [syncUrl],
  );

  const startTutorial = useCallback(() => {
    audio.unlockFromGesture();
    audio.playStart();
    setPaused(false);
    setSettingsOpen(false);
    setState((prev) => ({
      ...prev,
      hasSeenIntro: true,
    }));
    setTutorialActive(true);
    setActiveMissionId('mission-1');
    setMissionRunKey((k) => k + 1);
    setScreen('mission-play');
    syncUrl('mission-play', 'mission-1', 'push');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [syncUrl]);

  const completeTutorial = useCallback(() => {
    setTutorialActive(false);
    setState((prev) => ({
      ...prev,
      hasSeenIntro: true,
      hasCompletedTutorial: true,
      tutorialSkipped: false,
      seenMechanicGuides: prev.seenMechanicGuides.includes('prompt-xray')
        ? prev.seenMechanicGuides
        : [...prev.seenMechanicGuides, 'prompt-xray'],
    }));
  }, []);

  const skipTutorial = useCallback(() => {
    setTutorialActive(false);
    setState((prev) => ({
      ...prev,
      hasSeenIntro: true,
      hasCompletedTutorial: true,
      tutorialSkipped: true,
    }));
  }, []);

  const markMechanicGuideSeen = useCallback((guideId: string) => {
    setState((prev) => {
      if (prev.seenMechanicGuides.includes(guideId)) return prev;
      return {
        ...prev,
        seenMechanicGuides: [...prev.seenMechanicGuides, guideId],
      };
    });
  }, []);

  const resetTutorialAndGuides = useCallback(() => {
    setState((prev) => ({
      ...prev,
      hasCompletedTutorial: false,
      tutorialSkipped: false,
      seenMechanicGuides: [],
    }));
  }, []);

  const startDailyChallenge = useCallback(() => {
    audio.unlockFromGesture();
    audio.playStart();
    setPaused(false);
    setActiveMissionId(null);
    setLastDailyResult(null);
    setMissionRunKey((k) => k + 1);
    setScreen('daily');
    syncUrl('daily', null, 'push');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [syncUrl]);

  const restartActiveMission = useCallback(() => {
    if (screen === 'daily') {
      audio.playStart();
      setPaused(false);
      setLastDailyResult(null);
      setMissionRunKey((k) => k + 1);
      setScreen('daily');
      return;
    }
    if (!activeMissionId) return;
    audio.playStart();
    setPaused(false);
    setMissionRunKey((k) => k + 1);
    setScreen(activeMissionId === 'boss' ? 'boss' : 'mission-play');
  }, [activeMissionId, screen]);

  const completeMission = useCallback(
    (
      partial: Omit<MissionResult, 'isNewBest' | 'newlyUnlockedAchievements'>,
      options?: { stayOnScreen?: boolean },
    ): MissionResult => {
      setPaused(false);
      const { nextState, finalResult } = applyMissionResultToState(stateRef.current, partial);

      stateRef.current = nextState;
      saveState(nextState);
      setState(nextState);
      setLastResult(finalResult);

      if (!options?.stayOnScreen) {
        if (partial.passed) {
          audio.playMissionComplete();
        } else {
          audio.playMissionFail();
        }
      }

      if (
        finalResult.newLevel !== undefined &&
        finalResult.previousLevel !== undefined &&
        finalResult.newLevel > finalResult.previousLevel
      ) {
        window.setTimeout(() => audio.playLevelUp(), 420);
      }

      if (finalResult.newlyUnlockedAchievements.length > 0) {
        pushAchievementToasts(finalResult.newlyUnlockedAchievements);
      }

      if (!options?.stayOnScreen) {
        setScreen('results');
        syncUrl('results', null, 'replace');
        window.scrollTo({ top: 0, behavior: 'auto' });
      }

      return finalResult;
    },
    [pushAchievementToasts, syncUrl],
  );

  const completeDailyChallenge = useCallback(
    (input: DailySubmissionInput): DailyChallengeResult => {
      setPaused(false);
      const { nextState, result } = applyDailyResultToState(stateRef.current, input);

      stateRef.current = nextState;
      saveState(nextState);
      setState(nextState);
      setLastDailyResult(result);

      if (result.passed) {
        audio.playMissionComplete();
      } else {
        audio.playMissionFail();
      }

      if (result.newLevel > result.previousLevel) {
        window.setTimeout(() => audio.playLevelUp(), 420);
      }

      if (result.newlyUnlockedAchievements.length > 0) {
        pushAchievementToasts(result.newlyUnlockedAchievements);
      }

      return result;
    },
    [pushAchievementToasts],
  );

  const markIntroSeen = useCallback(() => {
    setState((prev) => ({ ...prev, hasSeenIntro: true }));
  }, []);

  const updateSettings = useCallback((patch: Partial<PlayerSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
      },
    }));
  }, []);

  const updatePlayerName = useCallback((name: string) => {
    setState((prev) => ({
      ...prev,
      playerName: name,
    }));
  }, []);

  const setDifficulty = useCallback(
    (difficulty: DifficultyId) => {
      audio.playClick();
      updateSettings({ difficulty });
    },
    [updateSettings],
  );

  const togglePause = useCallback(() => {
    setPaused((p) => {
      audio.playToggle(!p);
      return !p;
    });
  }, []);

  const resetAllProgress = useCallback(() => {
    clearState();
    const fresh = createInitialState();
    stateRef.current = fresh;
    setState(fresh);
    setActiveMissionId(null);
    setTutorialActive(false);
    setLastResult(null);
    setLastDailyResult(null);
    setPaused(false);
    setScreen('landing');
    syncUrl('landing', null, 'replace');
    audio.playClick();
  }, [syncUrl]);

  // Global keyboard shortcut: Escape closes settings or pauses/resumes during gameplay
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (settingsOpen) {
        e.preventDefault();
        setSettingsOpen(false);
        return;
      }
      if (screen === 'mission-play' || screen === 'boss' || screen === 'daily') {
        e.preventDefault();
        togglePause();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, settingsOpen, togglePause]);

  const value = useMemo<GameContextValue>(
    () => ({
      screen,
      activeMissionId,
      lastResult,
      lastDailyResult,
      paused,
      settingsOpen,
      tutorialActive,
      missionRunKey,
      state,
      toasts,
      navigate,
      startMission,
      startTutorial,
      completeTutorial,
      skipTutorial,
      markMechanicGuideSeen,
      resetTutorialAndGuides,
      startDailyChallenge,
      restartActiveMission,
      completeMission,
      completeDailyChallenge,
      markIntroSeen,
      updateSettings,
      updatePlayerName,
      setDifficulty,
      setPaused,
      setSettingsOpen,
      togglePause,
      dismissToast,
      resetAllProgress,
      canPlayMission,
    }),
    [
      screen,
      activeMissionId,
      lastResult,
      lastDailyResult,
      paused,
      settingsOpen,
      tutorialActive,
      missionRunKey,
      state,
      toasts,
      navigate,
      startMission,
      startTutorial,
      completeTutorial,
      skipTutorial,
      markMechanicGuideSeen,
      resetTutorialAndGuides,
      startDailyChallenge,
      restartActiveMission,
      completeMission,
      completeDailyChallenge,
      markIntroSeen,
      updateSettings,
      updatePlayerName,
      setDifficulty,
      togglePause,
      dismissToast,
      resetAllProgress,
      canPlayMission,
    ],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
};

// oxlint-disable-next-line react/only-export-components
export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
