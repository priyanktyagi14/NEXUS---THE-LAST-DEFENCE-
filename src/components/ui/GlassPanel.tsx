import React, { memo } from 'react';

type AccentColor = 'cyan' | 'purple' | 'magenta' | 'red' | 'emerald' | 'amber' | 'slate';

interface GlassPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  accent?: AccentColor;
  corners?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const ACCENT_BORDER: Record<AccentColor, string> = {
  cyan: 'border-cyan-500/32',
  purple: 'border-purple-500/34',
  magenta: 'border-pink-500/34',
  red: 'border-rose-500/40',
  emerald: 'border-emerald-500/34',
  amber: 'border-amber-500/34',
  slate: 'border-slate-700/70',
};

const PAD_CLASSES = {
  none: '',
  sm: 'p-3 sm:p-4',
  md: 'p-4 sm:p-6',
  lg: 'p-5 sm:p-8',
};

const GlassPanelInner: React.FC<GlassPanelProps> = ({
  accent = 'cyan',
  corners = false,
  padding = 'md',
  className = '',
  children,
  ...props
}) => {
  return (
    <div
      className={[
        'glass-surface rounded-lg border shadow-[0_8px_32px_rgba(0,0,0,0.45)]',
        ACCENT_BORDER[accent],
        corners ? 'hud-corners' : '',
        PAD_CLASSES[padding],
        className,
      ].join(' ')}
      {...props}
    >
      {children}
    </div>
  );
};

export const GlassPanel = memo(GlassPanelInner);
