import { motion } from 'framer-motion';
import {
  Bot,
  CheckCircle2,
  ChevronRight,
  Lock,
  Play,
  Radio,
  Settings,
  Shield,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import React from 'react';
import { getMissionMeta, MAIN_MISSION_IDS, MISSIONS } from '../../data/missions';
import { useGame } from '../../state/GameContext';
import { audio } from '../../systems/audio';
import { getCampaignStats, getNextMissionId } from '../../systems/progression';
import { getRankInfo } from '../../systems/scoring';
import { AchievementPreview } from '../ui/AchievementPreview';
import { CyberButton } from '../ui/CyberButton';
import { DailyChallengeCard } from '../ui/DailyChallengeCard';
import { DifficultyPicker } from '../ui/DifficultyPicker';
import { GlassPanel } from '../ui/GlassPanel';
import { GlitchText } from '../ui/GlitchText';
import { MissionCard } from '../ui/MissionCard';
import { NavHeader } from '../ui/NavHeader';
import { NexusCore } from '../ui/NexusCore';
import { SystemHealthBar } from '../ui/SystemHealthBar';

export const CommandCenterScreen: React.FC = () => {
  const { state, navigate, startMission, startTutorial, skipTutorial, setSettingsOpen } = useGame();

  const stats = getCampaignStats(state);
  const rank = getRankInfo(state.xp);
  const nextId = getNextMissionId(state);
  const nextMission = getMissionMeta(nextId);

  const mainMissions = MISSIONS.filter((m) => MAIN_MISSION_IDS.includes(m.id));
  const bossMission = getMissionMeta('boss');

  const coreMode = stats.campaignCleared
    ? 'purified'
    : stats.bossUnlocked
      ? 'critical'
      : stats.mainCompleted >= 3
        ? 'nominal'
        : 'alert';

  return (
    <div className="relative z-10 min-h-[100dvh] pb-14 safe-bottom">
      <NavHeader active="command-center" subtitle="Tactical Command Hub" />

      <main className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
        {/* Friendly First-Time Tutorial Prompt (only shown until completed or skipped) */}
        {!state.hasCompletedTutorial && (
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col gap-3 rounded-lg border-2 border-cyan-400/65 bg-gradient-to-r from-[#071a33]/95 via-[#061229]/95 to-[#120b2c]/95 p-4 shadow-[0_0_24px_rgba(0,240,255,0.18)] sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-cyan-300/70 bg-cyan-500/20 text-cyan-200">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <div className="font-mono text-[10px] font-bold tracking-[0.2em] text-cyan-300 uppercase">
                  New Here? Start With NEMO
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-100 sm:text-sm">
                  Take a quick, hands-on 1-minute walkthrough where NEMO shows you exactly where to
                  click and how to spot your first hidden trick.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2 pl-13 sm:pl-0">
              <CyberButton
                variant="cyan"
                size="sm"
                onClick={startTutorial}
                icon={<Play className="h-3.5 w-3.5 fill-current" />}
              >
                Start Tutorial
              </CyberButton>
              <button
                type="button"
                onClick={() => {
                  audio.playClick();
                  skipTutorial();
                }}
                className="cursor-pointer rounded border border-slate-700 bg-slate-900/70 px-3 py-1.5 font-mono text-[10px] font-semibold text-slate-300 uppercase transition hover:border-slate-500 hover:text-white"
              >
                Skip
              </button>
            </div>
          </motion.section>
        )}

        {/* Top Asymmetric Command Deck */}
        <section className="grid gap-5 lg:grid-cols-3">
          {/* Left 2 Columns: System Health & Priority Deployment */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="flex flex-col gap-5 lg:col-span-2"
          >
            <GlassPanel
              accent={stats.campaignCleared ? 'emerald' : stats.bossUnlocked ? 'red' : 'cyan'}
              corners
              padding="lg"
              className="relative overflow-hidden"
            >
              {/* Subtle top glow line */}
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
                style={{
                  background: stats.campaignCleared
                    ? 'linear-gradient(90deg, transparent, #10b981, transparent)'
                    : stats.bossUnlocked
                      ? 'linear-gradient(90deg, transparent, #ff3355, #ec4899, transparent)'
                      : 'linear-gradient(90deg, transparent, #00f0ff, #a855f7, transparent)',
                }}
              />

              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="inline-flex items-center gap-2 rounded border border-cyan-500/35 bg-cyan-500/12 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-[0.2em] text-cyan-200 uppercase">
                    <Radio className="h-3 w-3 animate-pulse text-cyan-300" />
                    {stats.campaignCleared
                      ? 'ALL SECTORS FORTIFIED'
                      : stats.bossUnlocked
                        ? 'OMEGA BREACH UNLOCKED'
                        : `PRIORITY // MISSION ${nextMission.number}`}
                  </div>

                  <h1 className="font-display mt-3 text-2xl font-black tracking-wider text-white sm:text-3xl">
                    <GlitchText
                      text={stats.campaignCleared ? 'NEXUS SECURED' : 'COMMAND CENTER'}
                    />
                  </h1>
                  <p className="mt-2 max-w-xl text-xs leading-relaxed text-slate-300 sm:text-sm">
                    {stats.campaignCleared
                      ? 'You stopped every trick and defeated THE GHOST! Replay any mission anytime to beat your high score and earn all 3 stars.'
                      : stats.bossUnlocked
                        ? 'Awesome job — all five missions are complete! The final boss challenge against THE GHOST is unlocked below.'
                        : `Up next: ${nextMission.title} — ${nextMission.subtitle}. Finish all five short missions to unlock the Final Boss! No tech experience needed.`}
                  </p>
                </div>

                <NexusCore mode={coreMode} size="md" className="self-center sm:self-auto" />
              </div>

              {/* System Health Monitor */}
              <div className="mt-6 rounded-md border border-slate-800/80 bg-slate-950/65 p-4">
                <SystemHealthBar value={stats.threatNeutralizedPct} />
              </div>

              {/* Difficulty Mode Quick Switch */}
              <div className="mt-4 rounded-md border border-slate-800/80 bg-slate-950/55 p-3.5">
                <DifficultyPicker compact />
              </div>

              {/* 4 Key Status Readouts */}
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-md border border-cyan-500/25 bg-slate-950/70 p-3">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-slate-400">
                    <Shield className="h-3.5 w-3.5 text-cyan-300" />
                    HEALTH
                  </div>
                  <div className="font-display mt-1.5 text-lg font-black text-cyan-200 sm:text-xl">
                    {stats.threatNeutralizedPct}%
                  </div>
                </div>

                <div className="rounded-md border border-purple-500/25 bg-slate-950/70 p-3">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-slate-400">
                    <Zap className="h-3.5 w-3.5 text-purple-300" />
                    PLAYER XP
                  </div>
                  <div className="font-display mt-1.5 text-lg font-black text-purple-200 sm:text-xl">
                    {state.xp.toLocaleString()}
                  </div>
                  <div className="font-mono text-[9px] text-slate-400">LVL {rank.level}</div>
                </div>

                <div className="rounded-md border border-emerald-500/25 bg-slate-950/70 p-3">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-slate-400">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                    COMPLETED
                  </div>
                  <div className="font-display mt-1.5 text-lg font-black text-emerald-200 sm:text-xl">
                    {stats.mainCompleted}/{stats.mainTotal}
                  </div>
                  <div className="font-mono text-[9px] text-slate-400">
                    {stats.bossUnlocked ? 'BOSS OPEN' : 'BOSS LOCKED'}
                  </div>
                </div>

                <div className="rounded-md border border-pink-500/25 bg-slate-950/70 p-3">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-slate-400">
                    <Target className="h-3.5 w-3.5 text-pink-300" />
                    AVAILABLE
                  </div>
                  <div className="font-display mt-1.5 text-lg font-black text-pink-200 sm:text-xl">
                    {stats.availableMissions}
                  </div>
                  <div className="font-mono text-[9px] text-slate-400">READY TO DEPLOY</div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:gap-3">
                <CyberButton
                  variant={nextMission.id === 'boss' ? 'danger' : 'cyan'}
                  size="md"
                  className="w-full sm:w-auto"
                  onClick={() => startMission(nextMission.id)}
                  icon={<Play className="h-4 w-4 fill-current" />}
                >
                  {nextMission.id === 'boss'
                    ? 'ENGAGE THE GHOST'
                    : `LAUNCH M-${nextMission.number}`}
                </CyberButton>

                <CyberButton
                  variant="purple"
                  size="md"
                  className="w-full sm:w-auto"
                  onClick={() => navigate('mission-select')}
                  icon={<Target className="h-4 w-4" />}
                >
                  MISSION MAP
                </CyberButton>

                {stats.campaignCleared && (
                  <CyberButton
                    variant="emerald"
                    size="md"
                    className="w-full sm:w-auto"
                    onClick={() => navigate('campaign-complete')}
                    icon={<Sparkles className="h-4 w-4" />}
                  >
                    VICTORY REPORT
                  </CyberButton>
                )}
              </div>
            </GlassPanel>
          </motion.div>

          {/* Right Column: Player Profile & Achievement Preview */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.08 }}
          >
            <AchievementPreview />
          </motion.div>
        </section>

        {/* Daily Challenge Highlight Banner */}
        <section>
          <DailyChallengeCard />
        </section>

        {/* Five Visually Distinct Missions Grid */}
        <section>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2 border-b border-slate-800/80 pb-3">
            <div>
              <div className="font-mono text-[10px] tracking-[0.22em] text-cyan-400 uppercase">
                Primary Defense Grid // 5 Threat Vectors
              </div>
              <h2 className="font-display mt-0.5 text-lg font-bold tracking-wider text-white sm:text-xl">
                ACTIVE MISSIONS
              </h2>
            </div>

            <button
              type="button"
              onClick={() => {
                audio.playClick();
                navigate('mission-select');
              }}
              className="inline-flex cursor-pointer items-center gap-1 font-mono text-[11px] font-semibold tracking-wider text-cyan-300 uppercase transition hover:text-cyan-200"
            >
              Full Map View <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {mainMissions.map((mission, idx) => (
              <MissionCard
                key={mission.id}
                mission={mission}
                index={idx}
                onDeploy={() => startMission(mission.id)}
              />
            ))}

            {/* Quick Boss Lock Preview Card (keeps 3-col grid perfectly balanced on desktop!) */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.28 }}
              className="flex h-full flex-col justify-between rounded-lg border border-rose-500/35 bg-gradient-to-br from-rose-950/35 via-[#0a0616]/90 to-[#04060f] p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-md border border-rose-500/45 bg-rose-500/15 text-rose-300">
                    <Lock className="h-5 w-5" />
                  </div>
                  <span className="font-mono rounded border border-rose-500/45 bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold tracking-widest text-rose-200 uppercase">
                    OMEGA SEAL
                  </span>
                </div>

                <h3 className="font-display mt-4 text-base font-bold tracking-wide text-white">
                  FINAL BOSS GATE
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  {stats.bossUnlocked
                    ? 'All five security sectors are verified. Containment lock released—scroll down or jump straight in.'
                    : `THE GHOST PROTOCOL remains sealed until all five primary missions are cleared. Progress: ${stats.mainCompleted} of 5 complete.`}
                </p>

                <div className="mt-4 flex gap-1.5">
                  {MAIN_MISSION_IDS.map((id) => (
                    <div
                      key={id}
                      className={`h-2 flex-1 rounded-full transition-colors ${
                        state.missions[id].completed
                          ? 'bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.65)]'
                          : 'bg-slate-800'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="mt-5 border-t border-rose-500/20 pt-4">
                <a
                  href="#final-boss-section"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-rose-500/45 bg-rose-500/15 px-4 py-2.5 font-display text-xs font-bold tracking-wider text-rose-200 uppercase transition hover:border-rose-400 hover:bg-rose-500/25"
                >
                  {stats.bossUnlocked ? 'PROCEED TO BOSS' : 'VIEW LOCK STATUS'}
                  <ChevronRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Dedicated Final Boss Containment Section */}
        <section id="final-boss-section">
          <MissionCard
            mission={bossMission}
            variant="boss"
            onDeploy={() => startMission('boss')}
          />
        </section>

        {/* Compact System Footer Strip */}
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800/80 bg-slate-950/55 px-4 py-3 sm:px-5">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-[11px] text-slate-400">
            <span>
              AVG ACCURACY:{' '}
              <strong className="text-emerald-300">
                {stats.avgAccuracy > 0 ? `${stats.avgAccuracy}%` : '--'}
              </strong>
            </span>
            <span>
              BEST COMBO:{' '}
              <strong className="text-purple-300">
                {state.highestComboEver > 0 ? `${state.highestComboEver}x` : '--'}
              </strong>
            </span>
            <span>
              STARS:{' '}
              <strong className="text-amber-300">
                {stats.totalStars}/{stats.maxStars}
              </strong>
            </span>
            <span>
              BEST BOSS:{' '}
              <strong className="text-rose-300">
                {stats.bestBossScore > 0 ? stats.bestBossScore.toLocaleString() : '--'}
              </strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                audio.playClick();
                navigate('stats');
              }}
              className="cursor-pointer rounded border border-cyan-500/40 bg-cyan-500/12 px-3 py-1.5 font-mono text-[10px] font-semibold tracking-wider text-cyan-200 uppercase transition hover:border-cyan-400/70 hover:bg-cyan-500/20"
            >
              Stats &amp; Records
            </button>
            <button
              type="button"
              onClick={() => {
                audio.playClick();
                navigate('intro');
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-cyan-400/55 bg-cyan-500/14 px-4 py-2 font-mono text-xs font-bold tracking-wider text-cyan-100 uppercase shadow-[0_0_14px_rgba(0,240,255,0.14)] transition hover:border-cyan-300 hover:bg-cyan-500/24 hover:text-white"
            >
              <Play className="h-3.5 w-3.5 fill-current text-cyan-300" aria-hidden="true" />
              Replay Briefing
            </button>
            <button
              type="button"
              onClick={() => {
                audio.playClick();
                setSettingsOpen(true);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-slate-700/75 bg-slate-900/70 px-3 py-1.5 font-mono text-[10px] font-semibold tracking-wider text-slate-300 uppercase transition hover:border-purple-400/60 hover:text-purple-200"
            >
              <Settings className="h-3 w-3 text-purple-300" />
              Settings
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};
