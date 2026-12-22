import { motion } from 'framer-motion';
import {
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  Lock,
  Play,
  RotateCcw,
  ShieldCheck,
  Skull,
  Star,
  Target,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';
import React from 'react';
import { DIFFICULTIES, MISSIONS } from '../../data/missions';
import { useGame } from '../../state/GameContext';
import { getDailyChallengeStatus } from '../../systems/dailyChallenge';
import { getCampaignStats } from '../../systems/progression';
import { formatDuration, getRankInfo, getRankLadder } from '../../systems/scoring';
import { CyberButton } from '../ui/CyberButton';
import { GlassPanel } from '../ui/GlassPanel';
import { NavHeader } from '../ui/NavHeader';

export const StatsScreen: React.FC = () => {
  const { state, startMission, startDailyChallenge, navigate, canPlayMission } = useGame();
  const stats = getCampaignStats(state);
  const rank = getRankInfo(state.xp);
  const ladder = getRankLadder();
  const dailyStatus = getDailyChallengeStatus(state);

  const recentDailyRecords = Object.values(state.dailyChallenge?.records ?? {})
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
    .slice(0, 7);

  return (
    <div className="relative z-10 min-h-[100dvh] pb-14 safe-bottom">
      <NavHeader active="stats" subtitle="Campaign Statistics & Records" />

      <main className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-cyan-500/20 pb-5">
          <div>
            <div className="font-mono text-[10px] tracking-[0.22em] text-cyan-400 uppercase">
              Operator: {state.playerName} // Local Service Record
            </div>
            <h1 className="font-display mt-1 text-2xl font-black tracking-wider text-white sm:text-3xl">
              CAMPAIGN STATS &amp; RECORDS
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            <CyberButton
              variant="amber"
              size="sm"
              onClick={startDailyChallenge}
              icon={<Calendar className="h-3.5 w-3.5" />}
            >
              {dailyStatus.completedToday ? 'DAILY REPLAY' : 'PLAY DAILY'}
            </CyberButton>
            <CyberButton
              variant="cyan"
              size="sm"
              onClick={() => navigate('achievements')}
              icon={<Award className="h-3.5 w-3.5" />}
            >
              BADGE VAULT
            </CyberButton>
          </div>
        </div>

        {/* Core Required Campaign Statistics KPIs */}
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <GlassPanel accent="emerald" padding="md" className="h-full">
              <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                <Target className="h-3.5 w-3.5 text-emerald-300" />
                Overall Accuracy
              </div>
              <div className="font-display mt-2 text-2xl font-black text-emerald-300">
                {state.totalScenariosAttempted > 0 ? `${stats.avgAccuracy}%` : '--'}
              </div>
              <div className="mt-1 font-mono text-[10px] text-slate-400">
                {state.totalScenariosSolved}/{state.totalScenariosAttempted} solved •{' '}
                {state.totalMistakes} mistake{state.totalMistakes === 1 ? '' : 's'}
              </div>
            </GlassPanel>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 }}>
            <GlassPanel accent="cyan" padding="md" className="h-full">
              <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                <CheckCircle2 className="h-3.5 w-3.5 text-cyan-300" />
                Completed Missions
              </div>
              <div className="font-display mt-2 text-2xl font-black text-cyan-300">
                {stats.totalCompleted}/{stats.totalMissions}
              </div>
              <div className="mt-1 font-mono text-[10px] text-slate-400">
                {stats.mainCompleted}/5 sectors • Boss {stats.bossCompleted ? 'CLEARED' : stats.bossUnlocked ? 'OPEN' : 'LOCKED'}
              </div>
            </GlassPanel>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}>
            <GlassPanel accent="purple" padding="md" className="h-full">
              <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                <Zap className="h-3.5 w-3.5 text-purple-300" />
                Total XP
              </div>
              <div className="font-display mt-2 text-2xl font-black text-purple-200">
                {state.xp.toLocaleString()}
              </div>
              <div className="mt-1 font-mono text-[10px] text-cyan-300">
                LVL {rank.level} • {rank.title}
              </div>
            </GlassPanel>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}>
            <GlassPanel accent="amber" padding="md" className="h-full">
              <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                <Trophy className="h-3.5 w-3.5 text-amber-300" />
                Achievements
              </div>
              <div className="font-display mt-2 text-2xl font-black text-amber-300">
                {stats.achievementsUnlocked}/{stats.achievementsTotal}
              </div>
              <div className="mt-1 font-mono text-[10px] text-slate-400">
                {Math.round((stats.achievementsUnlocked / Math.max(1, stats.achievementsTotal)) * 100)}% collected
              </div>
            </GlassPanel>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }}>
            <GlassPanel accent="red" padding="md" className="h-full">
              <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                <Skull className="h-3.5 w-3.5 text-rose-300" />
                Best Boss Score
              </div>
              <div className="font-display mt-2 text-2xl font-black text-rose-200">
                {stats.bestBossScore > 0 ? stats.bestBossScore.toLocaleString() : '--'}
              </div>
              <div className="mt-1 font-mono text-[10px] text-slate-400">
                {stats.bossCompleted
                  ? `${stats.bestBossAccuracy}% acc${stats.bestBossTimeSec ? ` • ${formatDuration(stats.bestBossTimeSec)}` : ''}`
                  : stats.bossUnlocked
                    ? 'Ready to engage'
                    : 'Clear M1–M5 to unlock'}
              </div>
            </GlassPanel>
          </motion.div>
        </section>

        {/* Secondary Arcade Telemetry Strip */}
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-slate-800 bg-slate-950/65 p-4">
            <div className="flex items-center gap-1.5 font-mono text-[10px] text-slate-400 uppercase">
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              Daily Challenges
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-display text-xl font-bold text-white">{stats.dailyCompleted}</span>
              <span className="font-mono text-[11px] text-amber-300">
                {stats.dailyStreak}d streak (best {stats.dailyBestStreak}d)
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/65 p-4">
            <div className="flex items-center gap-1.5 font-mono text-[10px] text-slate-400 uppercase">
              <Zap className="h-3.5 w-3.5 text-purple-300" />
              Combo &amp; Streak
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-display text-xl font-bold text-purple-200">
                {state.highestStreakEver || state.highestComboEver}
              </span>
              <span className="font-mono text-[11px] text-slate-400">
                best streak • {state.currentStreak ?? 0} active
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/65 p-4">
            <div className="flex items-center gap-1.5 font-mono text-[10px] text-slate-400 uppercase">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
              Perfect Missions
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-display text-xl font-bold text-emerald-300">
                {stats.perfectCount}/{stats.totalMissions}
              </span>
              <span className="font-mono text-[11px] text-amber-300">
                {stats.totalStars}/{stats.maxStars} ★
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/65 p-4">
            <div className="flex items-center gap-1.5 font-mono text-[10px] text-slate-400 uppercase">
              <Clock className="h-3.5 w-3.5 text-sky-300" />
              Active Defense Time
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-display text-xl font-bold text-sky-200">
                {formatDuration(state.totalTimePlayedSec)}
              </span>
              <span className="font-mono text-[11px] text-slate-400">
                {stats.totalAttempts} runs
              </span>
            </div>
          </div>
        </section>

        {/* Personal Records Per Mission */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <div>
              <div className="font-mono text-[10px] tracking-[0.2em] text-cyan-400 uppercase">
                Local Personal Bests
              </div>
              <h2 className="font-display text-lg font-bold tracking-wider text-white">
                MISSION PERSONAL RECORDS
              </h2>
            </div>
            <span className="font-mono text-[10px] text-slate-400 uppercase">
              Total Best Score: <strong className="text-cyan-300">{stats.totalBestScore.toLocaleString()}</strong>
            </span>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-800/90 bg-slate-950/70">
            <table className="w-full min-w-[700px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/70 font-mono text-[10px] tracking-widest text-slate-400 uppercase">
                  <th className="px-4 py-3">Mission</th>
                  <th className="px-3 py-3">Best Score</th>
                  <th className="px-3 py-3">Fastest Time</th>
                  <th className="px-3 py-3">Best Accuracy</th>
                  <th className="px-3 py-3">Best Combo</th>
                  <th className="px-3 py-3">Stars</th>
                  <th className="px-3 py-3">Runs</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-xs">
                {MISSIONS.map((m) => {
                  const prog = state.missions[m.id];
                  const unlocked = canPlayMission(m.id);
                  return (
                    <tr key={m.id} className="transition hover:bg-slate-900/45">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-cyan-300">
                            {m.id === 'boss' ? 'BOSS' : `M-${m.number}`}
                          </span>
                          <div>
                            <div className="font-display text-xs font-bold text-white">{m.title}</div>
                            <div className="font-mono text-[10px] text-slate-400">
                              {prog.bestDifficulty
                                ? `PB on ${DIFFICULTIES[prog.bestDifficulty].label}`
                                : m.subtitle}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 font-mono font-bold text-cyan-200">
                        {prog.bestScore > 0 ? prog.bestScore.toLocaleString() : '--'}
                      </td>
                      <td className="px-3 py-3 font-mono text-sky-200">
                        {prog.bestTimeSec ? (
                          <span className="inline-flex items-center gap-1">
                            <Timer className="h-3 w-3 text-sky-400" />
                            {formatDuration(prog.bestTimeSec)}
                          </span>
                        ) : (
                          '--'
                        )}
                      </td>
                      <td className="px-3 py-3 font-mono text-emerald-300">
                        {prog.bestAccuracy > 0 ? `${prog.bestAccuracy}%` : '--'}
                      </td>
                      <td className="px-3 py-3 font-mono text-purple-300">
                        {prog.bestCombo > 0 ? `${prog.bestCombo}x` : '--'}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex gap-0.5">
                          {[0, 1, 2].map((i) => (
                            <Star
                              key={i}
                              className={`h-3.5 w-3.5 ${
                                i < prog.bestStars
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-slate-700'
                              }`}
                            />
                          ))}
                        </div>
                      </td>
                      <td className="px-3 py-3 font-mono text-slate-400">{prog.attempts}</td>
                      <td className="px-4 py-3 text-right">
                        {unlocked ? (
                          <button
                            type="button"
                            onClick={() => startMission(m.id)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded border border-cyan-400/50 bg-cyan-500/15 px-2.5 py-1 font-mono text-[10px] font-bold text-cyan-200 uppercase transition hover:bg-cyan-500/25"
                          >
                            {prog.completed ? (
                              <>
                                <RotateCcw className="h-3 w-3" /> Replay
                              </>
                            ) : (
                              <>
                                <Play className="h-3 w-3 fill-current" /> Play
                              </>
                            )}
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400 uppercase">
                            <Lock className="h-3 w-3" /> Locked
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Bottom 2 Columns: Player Rank Ladder & Recent Daily Challenge History */}
        <section className="grid gap-5 lg:grid-cols-2">
          {/* Rank Ladder */}
          <GlassPanel accent="purple" padding="md">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Crown className="h-4 w-4 text-purple-300" />
                <h2 className="font-display text-sm font-bold tracking-wider text-white uppercase">
                  Player Rank Progression
                </h2>
              </div>
              <span className="font-mono text-[11px] text-purple-200">
                LVL {rank.level}
              </span>
            </div>

            <div className="mb-4 rounded-md border border-slate-800 bg-slate-950/70 p-3">
              <div className="mb-1 flex items-center justify-between font-mono text-[10px]">
                <span className="font-bold text-cyan-300">{rank.title}</span>
                <span className="text-slate-400">
                  {rank.currentXp} / {rank.nextLevelXp} XP to LVL {rank.level + 1}
                </span>
              </div>
              <div className="bar-shimmer h-2 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500"
                  style={{ width: `${Math.max(4, rank.progressPct)}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {ladder.map((tier) => {
                const reached = state.xp >= tier.minXp;
                const isCurrent = rank.level === tier.level;
                return (
                  <div
                    key={tier.level}
                    className={[
                      'flex items-center justify-between rounded border px-2.5 py-1.5 font-mono text-[10px]',
                      isCurrent
                        ? 'border-cyan-400/75 bg-cyan-500/18 text-cyan-100'
                        : reached
                          ? 'border-purple-500/35 bg-purple-500/10 text-purple-200'
                          : 'border-slate-800/80 bg-slate-950/50 text-slate-400',
                    ].join(' ')}
                  >
                    <span className="truncate font-semibold">
                      L{tier.level} {tier.title}
                    </span>
                    <span className="ml-2 shrink-0 text-[9px] opacity-80">
                      {tier.minXp.toLocaleString()} XP
                    </span>
                  </div>
                );
              })}
            </div>
          </GlassPanel>

          {/* Daily Challenge History */}
          <GlassPanel accent="amber" padding="md">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-amber-300" />
                <h2 className="font-display text-sm font-bold tracking-wider text-white uppercase">
                  Recent Daily Challenges
                </h2>
              </div>
              <span className="font-mono text-[11px] text-amber-300">
                {stats.dailyCompleted} cleared
              </span>
            </div>

            {recentDailyRecords.length > 0 ? (
              <div className="space-y-2">
                {recentDailyRecords.map((rec) => (
                  <div
                    key={rec.dateKey}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-800 bg-slate-950/70 px-3 py-2 font-mono text-[11px]"
                  >
                    <div className="flex items-center gap-2">
                      {rec.completed ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                      ) : (
                        <Clock className="h-3.5 w-3.5 text-slate-500" />
                      )}
                      <span className="font-bold text-white">{rec.dateKey}</span>
                      <span className="text-[10px] text-slate-400">
                        ({rec.attempts} try)
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-[10px]">
                      <span className="font-bold text-amber-300">
                        {rec.bestScore.toLocaleString()} PTS
                      </span>
                      <span className="text-sky-300">
                        {rec.bestTimeSec > 0 ? formatDuration(rec.bestTimeSec) : '--'}
                      </span>
                      <span className="text-emerald-300">{rec.bestAccuracy}%</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-md border border-slate-800/80 bg-slate-950/50 p-6 text-center">
                <p className="font-mono text-xs text-slate-400">
                  No daily challenges recorded yet. Complete today&apos;s deterministic scenario to start your streak!
                </p>
                <CyberButton
                  variant="amber"
                  size="sm"
                  className="mt-4"
                  onClick={startDailyChallenge}
                  icon={<Play className="h-3.5 w-3.5 fill-current" />}
                >
                  PLAY TODAY&apos;S DAILY
                </CyberButton>
              </div>
            )}
          </GlassPanel>
        </section>
      </main>
    </div>
  );
};
