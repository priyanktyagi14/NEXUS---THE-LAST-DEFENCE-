import { AnimatePresence, motion } from 'framer-motion';
import React, { useEffect, useState } from 'react';

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface TutorialSpotlightProps {
  selector?: string;
  label?: string;
  accent?: 'cyan' | 'purple' | 'amber' | 'emerald' | 'rose';
  /** Auto-scroll target into view when selector changes */
  autoScroll?: boolean;
}

const ACCENT_CLASSES: Record<
  NonNullable<TutorialSpotlightProps['accent']>,
  { ring: string; badge: string; arrow: string }
> = {
  cyan: {
    ring: 'border-cyan-400 shadow-[0_0_0_2px_rgba(0,240,255,0.28),0_0_24px_rgba(0,240,255,0.45)]',
    badge: 'border-cyan-300 bg-[#051124] text-cyan-100 shadow-[0_8px_24px_rgba(0,240,255,0.28)]',
    arrow: 'border-cyan-300 bg-[#051124]',
  },
  purple: {
    ring: 'border-purple-400 shadow-[0_0_0_2px_rgba(179,102,255,0.28),0_0_24px_rgba(179,102,255,0.45)]',
    badge: 'border-purple-300 bg-[#120824] text-purple-100 shadow-[0_8px_24px_rgba(179,102,255,0.28)]',
    arrow: 'border-purple-300 bg-[#120824]',
  },
  amber: {
    ring: 'border-amber-400 shadow-[0_0_0_2px_rgba(251,191,36,0.28),0_0_24px_rgba(251,191,36,0.42)]',
    badge: 'border-amber-300 bg-[#1c1304] text-amber-100 shadow-[0_8px_24px_rgba(251,191,36,0.25)]',
    arrow: 'border-amber-300 bg-[#1c1304]',
  },
  emerald: {
    ring: 'border-emerald-400 shadow-[0_0_0_2px_rgba(16,217,144,0.28),0_0_24px_rgba(16,217,144,0.42)]',
    badge: 'border-emerald-300 bg-[#041a13] text-emerald-100 shadow-[0_8px_24px_rgba(16,217,144,0.25)]',
    arrow: 'border-emerald-300 bg-[#041a13]',
  },
  rose: {
    ring: 'border-rose-400 shadow-[0_0_0_2px_rgba(255,59,92,0.28),0_0_24px_rgba(255,59,92,0.42)]',
    badge: 'border-rose-300 bg-[#20060e] text-rose-100 shadow-[0_8px_24px_rgba(255,59,92,0.25)]',
    arrow: 'border-rose-300 bg-[#20060e]',
  },
};

/**
 * Non-blocking spotlight highlight ring that follows any real DOM element
 * matching `selector` (e.g. `[data-tour="xray-btn"]`).
 * Always uses `pointer-events: none` so the underlying element stays genuinely interactive.
 * If the selector isn't mounted, renders nothing rather than blocking or trapping the player.
 */
export const TutorialSpotlight: React.FC<TutorialSpotlightProps> = ({
  selector,
  label,
  accent = 'cyan',
  autoScroll = true,
}) => {
  const [rect, setRect] = useState<Rect | null>(null);

  useEffect(() => {
    if (!selector || typeof document === 'undefined') {
      return;
    }

    let rafId = 0;
    let scrolledForSelector = false;

    const measure = () => {
      const el = document.querySelector(selector) as HTMLElement | null;
      if (!el) {
        setRect(null);
        return;
      }
      const bounds = el.getBoundingClientRect();
      if (bounds.width === 0 || bounds.height === 0) {
        setRect(null);
        return;
      }

      if (autoScroll && !scrolledForSelector) {
        scrolledForSelector = true;
        const marginTop = 100;
        const marginBottom = 180;
        if (bounds.top < marginTop || bounds.bottom > window.innerHeight - marginBottom) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }

      const pad = 6;
      setRect({
        top: bounds.top - pad,
        left: bounds.left - pad,
        width: bounds.width + pad * 2,
        height: bounds.height + pad * 2,
      });
    };

    const scheduleMeasure = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(measure);
    };

    // Defer initial measurement to rAF so effect never calls setState synchronously
    scheduleMeasure();
    const t1 = window.setTimeout(measure, 120);
    const t2 = window.setTimeout(measure, 380);
    const interval = window.setInterval(measure, 450);

    window.addEventListener('scroll', scheduleMeasure, { passive: true, capture: true });
    window.addEventListener('resize', scheduleMeasure, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearInterval(interval);
      window.removeEventListener('scroll', scheduleMeasure, true);
      window.removeEventListener('resize', scheduleMeasure);
    };
  }, [selector, autoScroll]);

  const styles = ACCENT_CLASSES[accent];
  const placeBelow = rect ? rect.top < 76 : false;
  const clampedLeft =
    rect && typeof window !== 'undefined'
      ? Math.max(12, Math.min(rect.left + rect.width / 2 - 110, window.innerWidth - 236))
      : 12;

  return (
    <AnimatePresence>
      {selector && rect && (
        <motion.div
          key={selector}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="pointer-events-none fixed inset-0 z-40"
          aria-hidden="true"
        >
          {/* Pulsing highlight ring */}
          <motion.div
            animate={{ scale: [1, 1.02, 1] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
            className={`fixed rounded-lg border-2 ${styles.ring}`}
            style={{
              top: rect.top,
              left: rect.left,
              width: rect.width,
              height: rect.height,
            }}
          />

          {/* Compact floating callout label */}
          {label && (
            <div
              className={`fixed max-w-[228px] rounded-md border px-2.5 py-1.5 font-mono text-[10px] font-bold tracking-wide uppercase ${styles.badge}`}
              style={{
                top: placeBelow ? rect.top + rect.height + 10 : Math.max(10, rect.top - 40),
                left: clampedLeft,
              }}
            >
              <span>{placeBelow ? '↑ ' : '↓ '}</span>
              {label}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
