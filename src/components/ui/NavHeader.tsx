import { Award, BarChart3, Cpu, Home, Settings, Target } from 'lucide-react';
import React, { memo } from 'react';
import { useGame } from '../../state/GameContext';
import { audio } from '../../systems/audio';
import { getCampaignStats } from '../../systems/progression';
import type { ScreenId } from '../../types/game';
import { NexusCore } from './NexusCore';

interface NavHeaderProps {
  active: Extract<ScreenId, 'command-center' | 'mission-select' | 'achievements' | 'stats'>;
  subtitle?: string;
}

const NAV_ITEMS: Array<{
  id: Extract<ScreenId, 'command-center' | 'mission-select' | 'achievements' | 'stats'>;
  label: string;
  shortLabel: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'command-center',
    label: 'Command Center',
    shortLabel: 'Hub',
    icon: <Cpu className="h-3.5 w-3.5" />,
  },
  {
    id: 'mission-select',
    label: 'Missions',
    shortLabel: 'Missions',
    icon: <Target className="h-3.5 w-3.5" />,
  },
  {
    id: 'stats',
    label: 'Stats',
    shortLabel: 'Stats',
    icon: <BarChart3 className="h-3.5 w-3.5" />,
  },
  {
    id: 'achievements',
    label: 'Badges',
    shortLabel: 'Badges',
    icon: <Award className="h-3.5 w-3.5" />,
  },
];

const NavHeaderInner: React.FC<NavHeaderProps> = ({ active, subtitle }) => {
  const { state, navigate, setSettingsOpen } = useGame();
  const stats = getCampaignStats(state);

  const coreMode =
    stats.campaignCleared
      ? 'purified'
      : stats.threatNeutralizedPct >= 50
        ? 'nominal'
        : 'alert';

  return (
    <header className="sticky top-0 z-30 mb-6 border-b border-cyan-500/20 bg-[#040814]/90 backdrop-blur-md safe-top">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 pb-2.5 sm:px-6">
        {/* Left: Brand */}
        <button
          type="button"
          onClick={() => {
            audio.playClick();
            navigate('landing');
          }}
          className="flex cursor-pointer items-center gap-2.5 text-left transition hover:opacity-90"
          aria-label="Return to title screen"
        >
          <NexusCore mode={coreMode} size="xs" />
          <div className="hidden sm:block">
            <div className="font-display text-sm font-black tracking-[0.14em] text-white">
              NEXUS
            </div>
            <div className="font-mono text-[9px] tracking-[0.2em] text-cyan-400/90 uppercase">
              {subtitle ?? 'THE LAST DEFENSE'}
            </div>
          </div>
        </button>

        {/* Center: Primary Navigation */}
        <nav aria-label="Main navigation" className="flex items-center gap-1 sm:gap-1.5">
          {NAV_ITEMS.map((item) => {
            const isActive = active === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  audio.playClick();
                  navigate(item.id);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={[
                  'inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1.5 font-mono text-[10px] font-bold tracking-wider uppercase transition sm:px-3.5 sm:text-[11px]',
                  isActive
                    ? 'border-cyan-400/75 bg-cyan-500/20 text-cyan-100 shadow-[0_0_16px_rgba(0,240,255,0.16)]'
                    : 'border-transparent bg-transparent text-slate-300 hover:border-slate-700/80 hover:bg-slate-900/65 hover:text-white',
                ].join(' ')}
              >
                {item.icon}
                <span className="hidden md:inline">{item.label}</span>
                <span className="md:hidden">{item.shortLabel}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: Quick actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="hidden items-center gap-1.5 rounded border border-slate-800 bg-slate-950/70 px-2.5 py-1 font-mono text-[10px] text-slate-300 lg:flex">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                stats.campaignCleared ? 'bg-emerald-400' : 'animate-pulse bg-cyan-400'
              }`}
            />
            <span>HEALTH {stats.threatNeutralizedPct}%</span>
          </div>

          <button
            type="button"
            onClick={() => {
              audio.playClick();
              setSettingsOpen(true);
            }}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-slate-700/80 bg-slate-900/70 px-2.5 font-mono text-[10px] font-semibold tracking-wider text-slate-200 uppercase transition hover:border-cyan-400/60 hover:text-cyan-200 sm:px-3"
            aria-label="Open settings"
          >
            <Settings className="h-3.5 w-3.5 text-cyan-300" />
            <span className="hidden sm:inline">Settings</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audio.playClick();
              navigate('landing');
            }}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-slate-700/80 bg-slate-900/70 text-slate-300 transition hover:border-purple-400/60 hover:text-white"
            aria-label="Title screen"
          >
            <Home className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
};

export const NavHeader = memo(NavHeaderInner);
