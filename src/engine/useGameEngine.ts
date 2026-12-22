import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  DecisionEvaluation,
  EngineInitOptions,
  GameEngineSnapshot,
  MissionConfig,
} from '../types/engine';
import { GameEngine } from './GameEngine';

interface UseGameEngineOptions<TChallengeData, TDecision> {
  config: MissionConfig<TChallengeData, TDecision>;
  initOptions: EngineInitOptions;
  paused: boolean;
  onTimeout?: () => void;
}

export function useGameEngine<TChallengeData = unknown, TDecision = unknown>({
  config,
  initOptions,
  paused,
  onTimeout,
}: UseGameEngineOptions<TChallengeData, TDecision>) {
  const [engine] = useState<GameEngine<TChallengeData, TDecision>>(() => {
    const instance = new GameEngine<TChallengeData, TDecision>();
    instance.initialize(config, initOptions);
    return instance;
  });

  const [snapshot, setSnapshot] = useState<GameEngineSnapshot<TChallengeData, TDecision>>(() =>
    engine.getSnapshot(),
  );

  const onTimeoutRef = useRef(onTimeout);
  useEffect(() => {
    onTimeoutRef.current = onTimeout;
  }, [onTimeout]);

  // Subscribe to engine state transitions and start/stop timer
  useEffect(() => {
    const unsubscribe = engine.subscribe((next) => {
      setSnapshot(next);
    });
    const unsubscribeTimeout = engine.onTimeout(() => {
      onTimeoutRef.current?.();
    });
    engine.startTimer(1000);
    return () => {
      unsubscribe();
      unsubscribeTimeout();
      engine.stopTimer();
    };
  }, [engine]);

  // Re-initialize cleanly if missionId changes on a reused mount
  const prevMissionIdRef = useRef<string>(config.missionId);
  useEffect(() => {
    if (prevMissionIdRef.current !== config.missionId) {
      prevMissionIdRef.current = config.missionId;
      engine.initialize(config, initOptions);
    }
  }, [config, engine, initOptions]);

  // Keep engine pause state synchronized with UI pause menu
  useEffect(() => {
    if (paused) {
      engine.pause();
    } else {
      engine.resume();
    }
  }, [engine, paused]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      engine.destroy();
    };
  }, [engine]);

  const submitDecision = useCallback(
    (decision: TDecision) => engine.submitDecision(decision),
    [engine],
  );

  const resolveDecision = useCallback(
    (evaluation: DecisionEvaluation) => engine.resolveDecision(evaluation),
    [engine],
  );

  const advance = useCallback(() => engine.advance(), [engine]);

  const finalizeWithExtras = useCallback(
    (extra: {
      bossIntegrityRemaining?: number;
      ghostProgressRemaining?: number;
      passedOverride?: boolean;
    }) => engine.finalizeWithExtras(extra),
    [engine],
  );

  const setTimed = useCallback((timed: boolean) => engine.setTimed(timed), [engine]);

  const addTime = useCallback((seconds: number) => engine.addTime(seconds), [engine]);

  const replay = useCallback(() => {
    const snap = engine.replay();
    engine.startTimer(1000);
    return snap;
  }, [engine]);

  return {
    snapshot,
    submitDecision,
    resolveDecision,
    advance,
    finalizeWithExtras,
    setTimed,
    addTime,
    replay,
  };
}
