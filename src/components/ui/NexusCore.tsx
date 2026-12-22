import { motion } from 'framer-motion';
import React, { memo } from 'react';
import { useGame } from '../../state/GameContext';

export type NexusCoreMode = 'nominal' | 'alert' | 'critical' | 'purified';
export type NexusCoreSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface NexusCoreProps {
  mode?: NexusCoreMode;
  size?: NexusCoreSize;
  className?: string;
}

const SIZE_CLASSES: Record<NexusCoreSize, string> = {
  xs: 'h-9 w-9',
  sm: 'h-16 w-16',
  md: 'h-24 w-24 sm:h-28 sm:w-28',
  lg: 'h-32 w-32 sm:h-40 sm:w-40',
  xl: 'h-44 w-44 sm:h-56 sm:w-56 md:h-64 md:w-64',
};

const PALETTES: Record<
  NexusCoreMode,
  {
    primary: string;
    secondary: string;
    accent: string;
    glow: string;
    coreBg: string;
    dot: string;
  }
> = {
  nominal: {
    primary: 'rgba(0, 240, 255, 0.88)',
    secondary: 'rgba(179, 102, 255, 0.76)',
    accent: 'rgba(244, 86, 165, 0.45)',
    glow: '0 0 42px rgba(0, 240, 255, 0.36), inset 0 0 24px rgba(179, 102, 255, 0.25)',
    coreBg:
      'radial-gradient(circle, rgba(0, 240, 255, 0.94) 0%, rgba(179, 102, 255, 0.44) 46%, rgba(4, 10, 24, 0.2) 78%)',
    dot: '#00f0ff',
  },
  alert: {
    primary: 'rgba(179, 102, 255, 0.9)',
    secondary: 'rgba(244, 86, 165, 0.8)',
    accent: 'rgba(0, 240, 255, 0.45)',
    glow: '0 0 42px rgba(179, 102, 255, 0.42), inset 0 0 24px rgba(244, 86, 165, 0.28)',
    coreBg:
      'radial-gradient(circle, rgba(244, 86, 165, 0.9) 0%, rgba(179, 102, 255, 0.48) 46%, rgba(12, 5, 24, 0.2) 78%)',
    dot: '#f456a5',
  },
  critical: {
    primary: 'rgba(255, 59, 92, 0.94)',
    secondary: 'rgba(244, 86, 165, 0.84)',
    accent: 'rgba(251, 191, 36, 0.5)',
    glow: '0 0 48px rgba(255, 59, 92, 0.46), inset 0 0 26px rgba(244, 86, 165, 0.36)',
    coreBg:
      'radial-gradient(circle, rgba(255, 59, 92, 0.95) 0%, rgba(244, 86, 165, 0.46) 46%, rgba(18, 4, 12, 0.25) 78%)',
    dot: '#ff3b5c',
  },
  purified: {
    primary: 'rgba(16, 217, 144, 0.92)',
    secondary: 'rgba(0, 240, 255, 0.74)',
    accent: 'rgba(179, 102, 255, 0.4)',
    glow: '0 0 42px rgba(16, 217, 144, 0.38), inset 0 0 22px rgba(0, 240, 255, 0.25)',
    coreBg:
      'radial-gradient(circle, rgba(16, 217, 144, 0.92) 0%, rgba(0, 240, 255, 0.42) 46%, rgba(4, 18, 16, 0.2) 78%)',
    dot: '#10d990',
  },
};

const NexusCoreInner: React.FC<NexusCoreProps> = ({
  mode = 'nominal',
  size = 'lg',
  className = '',
}) => {
  const { state } = useGame();
  const reduced = state.settings.reducedMotion;
  const p = PALETTES[mode];
  const isMini = size === 'xs' || size === 'sm';
  const isLarge = size === 'lg' || size === 'xl';

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center select-none ${SIZE_CLASSES[size]} ${className}`}
      aria-hidden="true"
    >
      {/* Ambient radial halo (breathing softly) */}
      <motion.div
        className="pointer-events-none absolute inset-[-18%] rounded-full blur-2xl transition-colors duration-700"
        style={{ background: p.coreBg, willChange: 'transform, opacity' }}
        animate={reduced ? { opacity: 0.52 } : { opacity: [0.42, 0.68, 0.42], scale: [0.96, 1.04, 0.96] }}
        transition={{
          duration: mode === 'critical' ? 1.8 : 4.2,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      {/* Outer segmented telemetry ring (clockwise) */}
      <motion.svg
        viewBox="0 0 220 220"
        className="absolute inset-0 h-full w-full"
        style={{ willChange: 'transform' }}
        animate={reduced ? undefined : { rotate: 360 }}
        transition={{ duration: mode === 'critical' ? 15 : 32, repeat: Infinity, ease: 'linear' }}
      >
        <circle
          cx="110"
          cy="110"
          r="100"
          fill="none"
          stroke={p.primary}
          strokeOpacity="0.26"
          strokeWidth={isMini ? 3 : 1.5}
          strokeDasharray="18 10 4 10"
        />
        <circle
          cx="110"
          cy="110"
          r="91"
          fill="none"
          stroke={p.accent}
          strokeOpacity="0.48"
          strokeWidth={isMini ? 2.5 : 1.1}
          strokeDasharray="48 110"
          strokeLinecap="round"
        />
        {!isMini && (
          <>
            <line x1="110" y1="2" x2="110" y2="16" stroke={p.primary} strokeWidth="2" strokeOpacity="0.85" />
            <line x1="110" y1="204" x2="110" y2="218" stroke={p.primary} strokeWidth="2" strokeOpacity="0.85" />
            <line x1="2" y1="110" x2="16" y2="110" stroke={p.secondary} strokeWidth="2" strokeOpacity="0.85" />
            <line x1="204" y1="110" x2="218" y2="110" stroke={p.secondary} strokeWidth="2" strokeOpacity="0.85" />
          </>
        )}
      </motion.svg>

      {/* Mid hexagonal containment lattice (counter-clockwise) */}
      <motion.svg
        viewBox="0 0 220 220"
        className="absolute inset-[10%] h-[80%] w-[80%]"
        style={{ willChange: 'transform' }}
        animate={reduced ? undefined : { rotate: -360 }}
        transition={{ duration: mode === 'critical' ? 11 : 24, repeat: Infinity, ease: 'linear' }}
      >
        <polygon
          points="110,16 191,63 191,157 110,204 29,157 29,63"
          fill="rgba(4, 9, 22, 0.48)"
          stroke={p.primary}
          strokeOpacity="0.72"
          strokeWidth={isMini ? 3.5 : 1.75}
        />
        {!isMini && (
          <polygon
            points="110,36 174,73 174,147 110,184 46,147 46,73"
            fill="none"
            stroke={p.secondary}
            strokeOpacity="0.58"
            strokeWidth="1.2"
            strokeDasharray="10 6"
          />
        )}
        {/* Orbital node markers on vertices */}
        <circle cx="110" cy="16" r={isMini ? 5.5 : 3.5} fill={p.dot} />
        <circle cx="191" cy="157" r={isMini ? 4.5 : 3} fill={p.secondary} />
        <circle cx="29" cy="157" r={isMini ? 4.5 : 3} fill={p.accent} />
      </motion.svg>

      {/* Inner neural scan arc */}
      {!isMini && (
        <motion.svg
          viewBox="0 0 220 220"
          className="absolute inset-[24%] h-[52%] w-[52%]"
          style={{ willChange: 'transform' }}
          animate={reduced ? undefined : { rotate: 360 }}
          transition={{ duration: mode === 'critical' ? 4.5 : 9, repeat: Infinity, ease: 'linear' }}
        >
          <path
            d="M 110 24 A 86 86 0 0 1 196 110"
            fill="none"
            stroke={p.primary}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M 110 196 A 86 86 0 0 1 24 110"
            fill="none"
            stroke={p.secondary}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeOpacity="0.85"
          />
        </motion.svg>
      )}

      {/* Subtle counter-rotating energy diamond for large hero cores */}
      {isLarge && (
        <motion.svg
          viewBox="0 0 120 120"
          className="absolute inset-[31%] h-[38%] w-[38%] opacity-75"
          style={{ willChange: 'transform' }}
          animate={reduced ? undefined : { rotate: -360 }}
          transition={{ duration: mode === 'critical' ? 6.5 : 16, repeat: Infinity, ease: 'linear' }}
        >
          <rect
            x="24"
            y="24"
            width="72"
            height="72"
            rx="6"
            fill="none"
            stroke={p.dot}
            strokeOpacity="0.45"
            strokeWidth="1.2"
            transform="rotate(45 60 60)"
          />
        </motion.svg>
      )}

      {/* Pulsing radar shockwave */}
      {!reduced && !isMini && (
        <motion.div
          className="pointer-events-none absolute inset-[28%] rounded-full border"
          style={{ borderColor: p.primary, willChange: 'transform, opacity' }}
          animate={{ scale: [0.85, 1.58], opacity: [0.52, 0] }}
          transition={{
            duration: mode === 'critical' ? 1.8 : 3.0,
            repeat: Infinity,
            ease: 'easeOut',
          }}
        />
      )}

      {/* Central AI Nucleus */}
      <motion.div
        className="relative flex h-[34%] w-[34%] items-center justify-center rounded-full border border-white/45"
        style={{
          boxShadow: p.glow,
          background: 'rgba(4, 10, 24, 0.88)',
          willChange: 'transform',
        }}
        animate={reduced ? undefined : { scale: [1, 1.07, 1] }}
        transition={{
          duration: mode === 'critical' ? 1.2 : 2.8,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      >
        <div
          className="h-[68%] w-[68%] rounded-full"
          style={{ background: p.coreBg }}
        />
        <div className="absolute h-[24%] w-[24%] rounded-full bg-white shadow-[0_0_12px_rgba(255,255,255,0.95)]" />
      </motion.div>
    </div>
  );
};

export const NexusCore = memo(NexusCoreInner);
