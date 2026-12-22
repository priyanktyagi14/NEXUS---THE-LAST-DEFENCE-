import React from 'react';
import { audio } from '../../systems/audio';

type ButtonVariant = 'cyan' | 'purple' | 'magenta' | 'danger' | 'emerald' | 'amber' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

interface CyberButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  silent?: boolean;
  icon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  cyan: 'border-cyan-400/75 bg-cyan-500/15 text-cyan-100 hover:bg-cyan-400/25 hover:border-cyan-300 hover:shadow-[0_0_24px_rgba(0,240,255,0.28)] shadow-[0_0_16px_rgba(0,240,255,0.12)]',
  purple:
    'border-purple-400/75 bg-purple-500/15 text-purple-100 hover:bg-purple-400/25 hover:border-purple-300 hover:shadow-[0_0_24px_rgba(179,102,255,0.28)] shadow-[0_0_16px_rgba(179,102,255,0.14)]',
  magenta:
    'border-pink-400/75 bg-pink-500/16 text-pink-100 hover:bg-pink-400/26 hover:border-pink-300 hover:shadow-[0_0_24px_rgba(244,86,165,0.28)] shadow-[0_0_16px_rgba(244,86,165,0.16)]',
  danger:
    'border-rose-500/80 bg-rose-500/18 text-rose-100 hover:bg-rose-500/30 hover:border-rose-400 hover:shadow-[0_0_24px_rgba(255,59,92,0.3)] shadow-[0_0_16px_rgba(255,59,92,0.16)]',
  emerald:
    'border-emerald-400/75 bg-emerald-500/15 text-emerald-100 hover:bg-emerald-400/25 hover:border-emerald-300 hover:shadow-[0_0_24px_rgba(16,217,144,0.26)] shadow-[0_0_16px_rgba(16,217,144,0.12)]',
  amber:
    'border-amber-400/75 bg-amber-500/15 text-amber-100 hover:bg-amber-400/25 hover:border-amber-300 hover:shadow-[0_0_24px_rgba(251,191,36,0.26)] shadow-[0_0_16px_rgba(251,191,36,0.12)]',
  ghost:
    'border-slate-600/70 bg-slate-900/60 text-slate-200 hover:bg-slate-800/80 hover:text-white hover:border-slate-400/70',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3.5 py-2 text-xs gap-1.5 min-h-[38px]',
  md: 'px-5 py-2.5 text-sm gap-2 min-h-[44px]',
  lg: 'px-7 py-3.5 text-sm sm:text-base gap-2.5 min-h-[50px]',
};

export const CyberButton = React.forwardRef<HTMLButtonElement, CyberButtonProps>(
  (
    {
      variant = 'cyan',
      size = 'md',
      fullWidth = false,
      silent = false,
      icon,
      children,
      className = '',
      onClick,
      onMouseEnter,
      disabled,
      ...props
    },
    ref,
  ) => {
    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (!disabled && !silent) {
        audio.unlockFromGesture();
        audio.playClick();
      }
      onClick?.(e);
    };

    const handleMouseEnter = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (!disabled && !silent) {
        audio.playHover();
      }
      onMouseEnter?.(e);
    };

    return (
      <button
        ref={ref}
        type="button"
        disabled={disabled}
        onClick={handleClick}
        onMouseEnter={handleMouseEnter}
        className={[
          'cyber-btn font-display inline-flex items-center justify-center rounded-md border font-semibold tracking-wider uppercase transition-[transform,background-color,border-color,box-shadow,color] duration-150 select-none cursor-pointer',
          'hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.97]',
          'disabled:opacity-45 disabled:cursor-not-allowed disabled:pointer-events-none',
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          fullWidth ? 'w-full' : '',
          className,
        ].join(' ')}
        {...props}
      >
        {icon && <span className="relative z-10 shrink-0">{icon}</span>}
        <span className="relative z-10">{children}</span>
      </button>
    );
  },
);

CyberButton.displayName = 'CyberButton';
