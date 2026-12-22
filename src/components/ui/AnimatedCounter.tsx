import React, { useEffect, useRef, useState } from 'react';
import { useGame } from '../../state/GameContext';

interface AnimatedCounterProps {
  value: number;
  durationMs?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
  format?: (val: number) => string;
}

/**
 * Smooth ease-out count-up animation for scores, XP, and telemetry counters.
 * Respects reduced-motion strictly by rendering the target value immediately.
 */
export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  durationMs = 680,
  prefix = '',
  suffix = '',
  className = '',
  format = (n) => Math.round(n).toLocaleString(),
}) => {
  const { state } = useGame();
  const instant = state.settings.reducedMotion || durationMs <= 0;
  const [display, setDisplay] = useState(0);
  const fromRef = useRef(0);

  useEffect(() => {
    if (instant) {
      fromRef.current = value;
      return;
    }

    const startValue = fromRef.current;
    const delta = value - startValue;
    if (Math.abs(delta) < 0.01) {
      fromRef.current = value;
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // Cubic ease-out for crisp, satisfying deceleration
      const eased = 1 - Math.pow(1 - t, 3);
      const next = startValue + delta * eased;
      setDisplay(next);

      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        fromRef.current = value;
        setDisplay(value);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [durationMs, instant, value]);

  const rendered = instant ? value : display;

  return (
    <span className={`tabular-nums ${className}`}>
      {prefix}
      {format(rendered)}
      {suffix}
    </span>
  );
};
