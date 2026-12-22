import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Clock, ShieldAlert, Skull } from 'lucide-react';
import React from 'react';

export type ThreatAlertSeverity = 'warning' | 'critical' | 'surge';

interface ThreatAlertBannerProps {
  visible: boolean;
  severity: ThreatAlertSeverity;
  label: string;
  message: string;
  detail?: string;
}

const ALERT_STYLES: Record<
  ThreatAlertSeverity,
  {
    wrapper: string;
    badge: string;
    badgeText: string;
    icon: React.ReactNode;
  }
> = {
  warning: {
    wrapper: 'border-amber-400/65 bg-amber-950/55 text-amber-100',
    badge: 'border-amber-400/70 bg-amber-500/25 text-amber-200',
    badgeText: 'WARNING',
    icon: <Clock className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />,
  },
  surge: {
    wrapper: 'border-pink-400/70 bg-pink-950/55 text-pink-100 hazard-stripes',
    badge: 'border-pink-400/75 bg-pink-500/25 text-pink-200',
    badgeText: 'SURGE',
    icon: <AlertTriangle className="h-4 w-4 shrink-0 text-pink-300" aria-hidden="true" />,
  },
  critical: {
    wrapper: 'border-rose-500/75 bg-rose-950/65 text-rose-100 hazard-stripes',
    badge: 'border-rose-400/80 bg-rose-500/30 text-rose-100',
    badgeText: 'CRITICAL',
    icon: <Skull className="h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />,
  },
};

/**
 * Accessible threat alert strip that pairs iconography, bold severity text,
 * and border/stripe patterns so alerts never rely on color alone.
 */
export const ThreatAlertBanner: React.FC<ThreatAlertBannerProps> = ({
  visible,
  severity,
  label,
  message,
  detail,
}) => {
  const s = ALERT_STYLES[severity];

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
          role="alert"
          aria-live="assertive"
          className={`mb-4 flex flex-wrap items-center justify-between gap-2 rounded-md border px-3.5 py-2.5 shadow-[0_0_24px_rgba(255,59,92,0.18)] ${s.wrapper}`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            {s.icon}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`font-mono inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[9px] font-bold tracking-widest uppercase ${s.badge}`}
                >
                  <ShieldAlert className="h-2.5 w-2.5" aria-hidden="true" />
                  {s.badgeText}
                </span>
                <span className="font-display text-xs font-bold tracking-wider uppercase text-white">
                  {label}
                </span>
              </div>
              <p className="mt-0.5 text-xs leading-snug text-slate-100">{message}</p>
            </div>
          </div>

          {detail && (
            <span className="font-mono shrink-0 rounded border border-white/20 bg-black/35 px-2.5 py-1 text-[11px] font-bold tabular-nums text-white">
              {detail}
            </span>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
