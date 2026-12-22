import React, { useState } from 'react';
import { getMissionMeta, MAIN_MISSION_IDS, MISSIONS } from '../../data/missions';
import { useGame } from '../../state/GameContext';
import { audio } from '../../systems/audio';
import { DailyChallengeCard } from '../ui/DailyChallengeCard';
import { DifficultyPicker } from '../ui/DifficultyPicker';
import { MissionCard } from '../ui/MissionCard';
import { NavHeader } from '../ui/NavHeader';

export const MissionSelectScreen: React.FC = () => {
  const { state, startMission } = useGame();
  const [filter, setFilter] = useState<'ALL' | 'AVAILABLE' | 'COMPLETED'>('ALL');

  const mainMissions = MISSIONS.filter((m) => MAIN_MISSION_IDS.includes(m.id));
  const bossMission = getMissionMeta('boss');

  const visibleMain = mainMissions.filter((m) => {
    const done = state.missions[m.id].completed;
    if (filter === 'COMPLETED') return done;
    if (filter === 'AVAILABLE') return !done;
    return true;
  });

  return (
    <div className="relative z-10 min-h-[100dvh] pb-14 safe-bottom">
      <NavHeader active="mission-select" subtitle="Campaign Sector Map" />

      <main className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6">
        {/* Title + Filter + Difficulty */}
        <div className="flex flex-col gap-4 border-b border-cyan-500/20 pb-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="font-mono text-[10px] tracking-[0.22em] text-cyan-400 uppercase">
              Deployment Grid // 5 Threat Vectors + Final Boss
            </div>
            <h1 className="font-display mt-1 text-2xl font-black tracking-wider text-white sm:text-3xl">
              SELECT MISSION
            </h1>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {(['ALL', 'AVAILABLE', 'COMPLETED'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    audio.playClick();
                    setFilter(tab);
                  }}
                  className={`font-mono cursor-pointer rounded border px-3 py-1.5 text-[11px] font-bold tracking-wider uppercase transition ${
                    filter === tab
                      ? 'border-cyan-400/75 bg-cyan-500/18 text-cyan-200'
                      : 'border-slate-700/80 bg-slate-900/60 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="w-full lg:w-80">
            <DifficultyPicker compact />
          </div>
        </div>

        {/* Daily Challenge Strip */}
        <DailyChallengeCard compact />

        {/* 5 Visually Distinct Missions */}
        {visibleMain.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {visibleMain.map((mission, idx) => (
              <MissionCard
                key={mission.id}
                mission={mission}
                index={idx}
                onDeploy={() => startMission(mission.id)}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-8 text-center">
            <p className="font-mono text-xs text-slate-400 uppercase">
              No missions match the selected filter ({filter}).
            </p>
          </div>
        )}

        {/* Final Boss Encounter */}
        <MissionCard
          mission={bossMission}
          variant="boss"
          onDeploy={() => startMission('boss')}
        />
      </main>
    </div>
  );
};
