import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Flag,
  MessageSquare,
  Mic,
  Pause,
  PhoneCall,
  Play,
  RotateCcw,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  UserCheck,
  Video,
  Volume2,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CyberButton } from '../components/ui/CyberButton';
import { GlassPanel } from '../components/ui/GlassPanel';
import type { GameplayProgress } from '../data/guidanceContent';
import { audio } from '../systems/audio';
import type { DeepfakeScenario, IdentityAction, TranscriptLine } from '../types/game';

interface DeepfakeGameProps {
  scenario: DeepfakeScenario;
  disabled: boolean;
  onResolve: (correct: boolean, detailNote: string, bonusPoints?: number) => void;
  onProgressChange?: (progress: GameplayProgress) => void;
}

const WAVE_BARS = [
  24, 52, 78, 36, 90, 64, 32, 96, 56, 74, 44, 68, 30, 82, 54, 40, 88, 60, 48, 66, 38, 76, 50, 34,
];

function formatSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function parseTimeOffset(offset: string): number {
  const parts = offset.split(':').map((n) => Number(n));
  if (parts.length !== 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) return 0;
  return parts[0] * 60 + parts[1];
}

export const DeepfakeGame: React.FC<DeepfakeGameProps> = ({
  scenario,
  disabled,
  onResolve,
  onProgressChange,
}) => {
  const [revealedClues, setRevealedClues] = useState<string[]>([]);
  const [flaggedLines, setFlaggedLines] = useState<string[]>([]);
  const [chosenAction, setChosenAction] = useState<IdentityAction | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playedMessage, setPlayedMessage] = useState(false);
  const [playTime, setPlayTime] = useState(0);

  useEffect(() => {
    onProgressChange?.({
      revealedCluesCount: revealedClues.length,
      totalCluesCount: scenario.clues.length,
      flaggedLinesCount: flaggedLines.length,
      playedMessage,
      submitted: disabled,
    });
  }, [disabled, flaggedLines.length, onProgressChange, playedMessage, revealedClues.length, scenario.clues.length]);

  const totalDuration = scenario.callDurationSec ?? 16;

  // Fallback transcript lines if a legacy/boss scenario omits transcriptLines
  const lines: TranscriptLine[] = useMemo(() => {
    if (scenario.transcriptLines && scenario.transcriptLines.length > 0) {
      return scenario.transcriptLines;
    }
    return [
      {
        id: `${scenario.id}-line-1`,
        timeOffset: '00:00',
        speaker: scenario.claimedSender,
        text: scenario.transcript.replace(/^"|"$/g, ''),
        isRedFlag: scenario.correctAction === 'reject',
        flagReason:
          scenario.correctAction === 'reject'
            ? 'Evaluate urgency, authority claims, and out-of-band confirmation requirements.'
            : undefined,
      },
    ];
  }, [scenario]);

  // Simulated voice/call playback timer
  useEffect(() => {
    if (!isPlaying || disabled) return;
    const id = window.setInterval(() => {
      setPlayTime((prev) => {
        const next = prev + 0.25;
        if (next >= totalDuration) {
          setIsPlaying(false);
          return totalDuration;
        }
        return next;
      });
    }, 250);
    return () => window.clearInterval(id);
  }, [disabled, isPlaying, totalDuration]);

  // Active transcript line index synced with playback scrubber
  const activeLineIndex = useMemo(() => {
    if (playTime <= 0 && !isPlaying) return -1;
    let idx = 0;
    for (let i = 0; i < lines.length; i++) {
      if (playTime >= parseTimeOffset(lines[i].timeOffset)) idx = i;
    }
    return idx;
  }, [isPlaying, lines, playTime]);

  // Live contextual trust score derived from revealed clues
  const trustScore = useMemo(() => {
    let score = 50;
    for (const clue of scenario.clues) {
      if (!revealedClues.includes(clue.id)) continue;
      if (clue.severity === 'critical') score -= 18;
      else if (clue.severity === 'suspicious') score -= 6;
      else if (clue.severity === 'safe') score += 16;
    }
    return Math.max(0, Math.min(100, score));
  }, [revealedClues, scenario.clues]);

  const trustStatus = useMemo(() => {
    if (revealedClues.length === 0) {
      return { label: 'UNCHECKED', color: 'text-slate-300', bar: 'bg-slate-500' };
    }
    if (trustScore >= 72) {
      return { label: 'LIKELY LEGIT', color: 'text-emerald-300', bar: 'bg-emerald-400' };
    }
    if (trustScore <= 30) {
      return { label: 'HIGH IMPERSONATION RISK', color: 'text-rose-400', bar: 'bg-rose-500' };
    }
    return { label: 'MIXED — VERIFY', color: 'text-amber-300', bar: 'bg-amber-400' };
  }, [revealedClues.length, trustScore]);

  const inspectClue = (clueId: string) => {
    if (revealedClues.includes(clueId)) return;
    audio.playScan();
    setRevealedClues((prev) => [...prev, clueId]);
  };

  const inspectAll = () => {
    audio.playScan();
    setRevealedClues(scenario.clues.map((c) => c.id));
  };

  const toggleFlagLine = (lineId: string) => {
    if (disabled) return;
    setFlaggedLines((prev) => {
      const exists = prev.includes(lineId);
      audio.playToggle(!exists);
      return exists ? prev.filter((id) => id !== lineId) : [...prev, lineId];
    });
  };

  const togglePlay = () => {
    if (disabled) return;
    if (playTime >= totalDuration) {
      setPlayTime(0);
    }
    audio.playClick();
    setPlayedMessage(true);
    setIsPlaying((p) => !p);
  };

  const restartPlayback = () => {
    audio.playClick();
    setPlayTime(0);
    setIsPlaying(true);
  };

  const decide = useCallback(
    (action: IdentityAction) => {
      if (disabled) return;
      setIsPlaying(false);
      setChosenAction(action);
      const acceptable = scenario.acceptableActions ?? [scenario.correctAction];
      const isCorrect = acceptable.includes(action);

      const clueBonus = revealedClues.length * 15;
      const trueFlagIds = lines.filter((l) => l.isRedFlag).map((l) => l.id);
      const accurateFlags = flaggedLines.filter((id) => trueFlagIds.includes(id)).length;
      const flagBonus = Math.min(45, accurateFlags * 15);
      const totalBonus = isCorrect ? clueBonus + flagBonus : 0;

      const actionLabels: Record<IdentityAction, string> = {
        approve: 'APPROVED',
        verify: 'DOUBLE-CHECK FIRST',
        reject: 'BLOCKED (FAKE)',
      };

      const parts = [
        `Your call: ${actionLabels[action]}.`,
        `Checked ${revealedClues.length}/${scenario.clues.length} clue(s)`,
      ];
      if (trueFlagIds.length > 0) {
        parts.push(`and spotted ${accurateFlags}/${trueFlagIds.length} warning sign(s) in the message`);
      }
      const summary = isCorrect
        ? `${parts.join(' ')} (+${totalBonus} investigation bonus).`
        : `Not quite! You picked ${actionLabels[action]}, but the safer choice was ${actionLabels[scenario.correctAction]}. Review the clues on the right to see why.`;

      onResolve(isCorrect, summary, totalBonus);
    },
    [disabled, flaggedLines, lines, onResolve, revealedClues.length, scenario],
  );

  // Keyboard shortcuts: 1 = Approve, 2 = Verify Independently, 3 = Reject
  useEffect(() => {
    if (disabled) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === '1') decide('approve');
      else if (e.key === '2') decide('verify');
      else if (e.key === '3') decide('reject');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [decide, disabled]);

  const channelIcon =
    scenario.channel === 'VOICE NOTE' ? (
      <Mic className="h-5 w-5 text-pink-300" />
    ) : scenario.channel === 'VIDEO CALL' ? (
      <Video className="h-5 w-5 text-pink-300" />
    ) : scenario.channel === 'HELPDESK CALL' ? (
      <PhoneCall className="h-5 w-5 text-pink-300" />
    ) : (
      <MessageSquare className="h-5 w-5 text-pink-300" />
    );

  const isAudioChannel =
    scenario.channel === 'VOICE NOTE' ||
    scenario.channel === 'VIDEO CALL' ||
    scenario.channel === 'HELPDESK CALL';

  const progressPct = Math.min(100, Math.round((playTime / totalDuration) * 100));

  const domainBadgeStyle =
    scenario.senderMetadata?.domainStatus === 'VERIFIED'
      ? 'border-emerald-400/45 bg-emerald-500/12 text-emerald-300'
      : scenario.senderMetadata?.domainStatus === 'NEW DEVICE'
        ? 'border-amber-400/45 bg-amber-500/12 text-amber-300'
        : 'border-rose-500/50 bg-rose-500/15 text-rose-300';

  const stampText =
    chosenAction === 'approve'
      ? 'APPROVED'
      : chosenAction === 'verify'
        ? 'VERIFY QUEUED'
        : chosenAction === 'reject'
          ? 'REJECTED'
          : null;

  const stampStyle =
    chosenAction === 'approve'
      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
      : chosenAction === 'verify'
        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
        : 'border-rose-500 bg-rose-500/20 text-rose-200';

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      {/* Left: Identity Case Card, Waveform Player & Transcript */}
      <div className="flex flex-col gap-4 lg:col-span-7">
        <GlassPanel accent="magenta" padding="md" className="relative overflow-hidden">
          {/* Arcade Gate Stamp Overlay once decided */}
          {disabled && stampText && (
            <div
              aria-hidden="true"
              className={`font-display pointer-events-none absolute top-4 right-4 z-10 -rotate-6 rounded border-2 px-3 py-1 text-xs font-extrabold tracking-widest uppercase shadow-lg sm:text-sm ${stampStyle}`}
            >
              {stampText}
            </div>
          )}

          {/* Scenario Dossier Header */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-pink-400/50 bg-pink-500/15">
                {channelIcon}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono rounded border border-pink-400/35 bg-pink-500/15 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-pink-200 uppercase">
                    {scenario.requestCategory ?? scenario.channel}
                  </span>
                  <span
                    className={`font-mono rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                      scenario.urgencyTag === 'CRITICAL'
                        ? 'bg-rose-500/25 text-rose-300'
                        : scenario.urgencyTag === 'HIGH'
                          ? 'bg-amber-500/25 text-amber-300'
                          : 'bg-emerald-500/20 text-emerald-300'
                    }`}
                  >
                    {scenario.urgencyTag} URGENCY
                  </span>
                </div>
                <h3 className="font-display mt-1 text-base font-bold text-white sm:text-lg">
                  {scenario.claimedSender}
                </h3>
                <div className="font-mono text-[11px] text-slate-400">
                  {scenario.claimedRole} • {scenario.timestamp}
                </div>
              </div>
            </div>
          </div>

          {/* Sender Metadata Strip */}
          {scenario.senderMetadata && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-800 bg-slate-950/75 px-3 py-2 font-mono text-[10px]">
              <span className="truncate text-slate-300">
                <span className="text-slate-400">ORIGIN: </span>
                {scenario.senderMetadata.origin}
              </span>
              <span className={`rounded border px-1.5 py-0.5 font-bold uppercase ${domainBadgeStyle}`}>
                {scenario.senderMetadata.domainStatus}
              </span>
            </div>
          )}

          {/* Optional Audio-Style Visualizer & Playback Controls */}
          <div className="mt-3 rounded-md border border-slate-800 bg-slate-950/85 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Pause message simulation' : 'Play message simulation'}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-pink-400/60 bg-pink-500/20 text-pink-200 transition hover:bg-pink-500/30 disabled:cursor-default disabled:opacity-50"
                >
                  {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="ml-0.5 h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={restartPlayback}
                  aria-label="Replay message simulation"
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-slate-700 bg-slate-900 text-slate-300 transition hover:border-cyan-400/50 hover:text-cyan-200 disabled:cursor-default disabled:opacity-45"
                >
                  <RotateCcw className="h-3 w-3" />
                </button>
                <div className="font-mono text-[10px] text-slate-300">
                  <span className="inline-flex items-center gap-1 font-bold text-pink-300 uppercase">
                    <Volume2 className="h-3 w-3" />
                    {isAudioChannel ? `${scenario.channel} PREVIEW` : 'CHAT REPLAY'}
                  </span>
                  <span className="ml-2 text-slate-400">
                    {formatSec(playTime)} / {formatSec(totalDuration)}
                  </span>
                </div>
              </div>
              <span className="font-mono text-[9px] text-slate-500 uppercase">
                Optional Visual Simulation
              </span>
            </div>

            {/* Equalizer Bars */}
            <div className="mt-2.5 flex h-12 items-center justify-between gap-1">
              {WAVE_BARS.map((height, i) => {
                const barPct = ((i + 1) / WAVE_BARS.length) * 100;
                const lit = barPct <= progressPct;
                const animatedHeight = isPlaying
                  ? Math.max(18, ((height + Math.round(playTime * 28) + i * 11) % 86) + 14)
                  : height;

                return (
                  <div
                    key={i}
                    className={`w-1 flex-1 rounded-full transition-all duration-200 ${
                      lit
                        ? 'bg-gradient-to-t from-pink-500 to-cyan-300'
                        : isPlaying
                          ? 'bg-pink-400/45'
                          : 'bg-slate-700/70'
                    }`}
                    style={{ height: `${Math.round(animatedHeight * 0.44)}px` }}
                  />
                );
              })}
            </div>

            {/* Scrubber */}
            <input
              type="range"
              min={0}
              max={totalDuration}
              step={0.5}
              value={playTime}
              aria-label="Scrub message timeline"
              onChange={(e) => {
                setPlayTime(Number(e.target.value));
              }}
              className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 accent-pink-400"
            />
          </div>

          {/* Request Summary */}
          <div className="mt-3 rounded-md border border-slate-700/70 bg-slate-900/60 p-3">
            <div className="font-mono text-[10px] font-bold tracking-widest text-cyan-300 uppercase">
              Requested Action
            </div>
            <p className="mt-1 text-sm font-medium text-white">{scenario.requestSummary}</p>
          </div>

          {/* Interactive Communication Transcript Panel */}
          <div className="mt-3 rounded-md border border-slate-800 bg-slate-950/75 p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
              <span className="font-bold tracking-widest text-slate-300 uppercase">
                Communication Transcript
              </span>
              <span className="text-slate-500">
                {disabled
                  ? `${flaggedLines.length} phrase(s) flagged`
                  : 'Click suspicious lines to flag (+15 bonus PTS)'}
              </span>
            </div>

            <div className="space-y-2">
              {lines.map((line, idx) => {
                const isFlagged = flaggedLines.includes(line.id);
                const isActive = idx === activeLineIndex && !disabled;
                const isRed = Boolean(line.isRedFlag);

                let lineClass =
                  'border-slate-800 bg-slate-900/50 hover:border-amber-400/50 hover:bg-slate-900/80';

                if (disabled) {
                  if (isRed && isFlagged) {
                    lineClass = 'border-emerald-400/70 bg-emerald-500/12';
                  } else if (isRed && !isFlagged) {
                    lineClass = 'border-rose-500/70 bg-rose-500/12';
                  } else if (!isRed && isFlagged) {
                    lineClass = 'border-amber-400/65 bg-amber-500/10';
                  } else {
                    lineClass = 'border-slate-800/80 bg-slate-950/40 opacity-80';
                  }
                } else if (isFlagged) {
                  lineClass = 'border-amber-400/85 bg-amber-500/14';
                } else if (isActive) {
                  lineClass = 'border-pink-400/70 bg-pink-500/12';
                }

                return (
                  <button
                    key={line.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => toggleFlagLine(line.id)}
                    className={`w-full cursor-pointer rounded border p-2.5 text-left transition-all disabled:cursor-default ${lineClass}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-cyan-300">
                          {line.timeOffset}
                        </span>
                        <span className="font-bold text-slate-300">{line.speaker}</span>
                      </div>
                      {disabled ? (
                        isRed ? (
                          <span className="inline-flex items-center gap-1 font-bold text-rose-300 uppercase">
                            <Flag className="h-3 w-3" />
                            {isFlagged ? 'CAUGHT' : 'RED FLAG'}
                          </span>
                        ) : (
                          <span className="text-slate-500 uppercase">
                            {isFlagged ? 'FALSE FLAG' : 'NEUTRAL'}
                          </span>
                        )
                      ) : isFlagged ? (
                        <span className="inline-flex items-center gap-1 font-bold text-amber-200 uppercase">
                          <Flag className="h-3 w-3" />
                          FLAGGED
                        </span>
                      ) : null}
                    </div>
                    <p className="font-mono mt-1.5 text-xs leading-relaxed text-slate-100">
                      “{line.text}”
                    </p>
                    {disabled && line.flagReason && (
                      <p className="mt-1.5 border-t border-slate-800 pt-1.5 text-[11px] text-slate-300">
                        {line.flagReason}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </GlassPanel>

        {/* Gatekeeper Decision Console */}
        <GlassPanel accent="slate" padding="sm">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
            <span className="font-bold tracking-widest text-slate-300 uppercase">
              Would You Trust This Message?
            </span>
            <span className="text-slate-400">Keys: [1] Approve • [2] Double-Check • [3] Block</span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3">
            <CyberButton
              variant={chosenAction === 'approve' ? 'emerald' : 'ghost'}
              size="md"
              disabled={disabled}
              onClick={() => decide('approve')}
              icon={<CheckCircle2 className="h-4 w-4 text-emerald-300" />}
            >
              APPROVE
            </CyberButton>
            <CyberButton
              variant="amber"
              size="md"
              disabled={disabled}
              onClick={() => decide('verify')}
              icon={<UserCheck className="h-4 w-4" />}
            >
              VERIFY
            </CyberButton>
            <CyberButton
              variant="danger"
              size="md"
              disabled={disabled}
              onClick={() => decide('reject')}
              icon={<ShieldX className="h-4 w-4" />}
            >
              REJECT
            </CyberButton>
          </div>
          <div className="mt-2 grid gap-2 text-center font-mono text-[9px] text-slate-500 sm:grid-cols-3">
            <span>Safe — allow it</span>
            <span>Double-check another way</span>
            <span>Fake — block &amp; report</span>
          </div>
        </GlassPanel>
      </div>

      {/* Right: Contextual Evidence & Live Trust Meter */}
      <div data-tour="deepfake-clues" className="flex flex-col gap-3 lg:col-span-5">
        <GlassPanel accent="cyan" padding="md" className="h-full">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="font-mono text-[10px] font-bold tracking-widest text-cyan-300 uppercase">
                Contextual Verification Desk
              </div>
              <h4 className="font-display text-sm font-bold text-white">CROSS-CHECK CLUES</h4>
            </div>
            {!disabled && revealedClues.length < scenario.clues.length && (
              <button
                type="button"
                onClick={inspectAll}
                className="font-mono cursor-pointer rounded border border-cyan-400/40 bg-cyan-500/10 px-2.5 py-1 text-[10px] font-bold text-cyan-200 transition hover:bg-cyan-500/20"
              >
                CHECK ALL
              </button>
            )}
          </div>

          {/* Live Trust Gauge */}
          <div className="mt-3 rounded-md border border-slate-800 bg-slate-950/80 p-3">
            <div className="flex items-center justify-between font-mono text-[10px]">
              <span className="text-slate-400">CONTEXT TRUST METER</span>
              <span className={`font-bold ${trustStatus.color}`}>
                {revealedClues.length > 0 ? `${trustScore}% • ` : ''}
                {trustStatus.label}
              </span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full transition-all duration-300 ${trustStatus.bar}`}
                style={{ width: `${revealedClues.length === 0 ? 50 : trustScore}%` }}
              />
            </div>
            <div className="font-mono mt-1.5 flex items-center justify-between text-[9px] text-slate-500">
              <span>{revealedClues.length}/{scenario.clues.length} CHANNELS CHECKED</span>
              <span>+15 PTS / CLUE</span>
            </div>
          </div>

          <p className="mt-2.5 text-xs leading-relaxed text-slate-400">
            Even fake voices can sound 100% real! Always check the sender address, real schedule, and company rules before you trust an urgent request.
          </p>

          <div className="mt-3 flex flex-col gap-2.5">
            {scenario.clues.map((clue) => {
              const isOpen = revealedClues.includes(clue.id) || disabled;
              const sevStyle =
                clue.severity === 'critical'
                  ? 'border-rose-500/55 bg-rose-500/10'
                  : clue.severity === 'suspicious'
                    ? 'border-amber-400/50 bg-amber-500/10'
                    : 'border-emerald-400/50 bg-emerald-500/10';

              if (!isOpen) {
                return (
                  <button
                    key={clue.id}
                    type="button"
                    onClick={() => inspectClue(clue.id)}
                    className="flex cursor-pointer items-center justify-between rounded-md border border-slate-700/80 bg-slate-900/60 px-3.5 py-3 text-left transition hover:border-cyan-400/60 hover:bg-slate-900"
                  >
                    <div className="flex items-center gap-2.5">
                      <ScanSearch className="h-4 w-4 text-cyan-300" />
                      <div>
                        <div className="font-mono text-xs font-bold text-slate-200">
                          {clue.category}
                        </div>
                        {clue.sourceTag && (
                          <div className="font-mono text-[9px] text-slate-500 uppercase">
                            SOURCE: {clue.sourceTag}
                          </div>
                        )}
                      </div>
                    </div>
                    <span className="font-mono text-[10px] font-bold text-cyan-300 uppercase">
                      CHECK →
                    </span>
                  </button>
                );
              }

              return (
                <div key={clue.id} className={`rounded-md border p-3 ${sevStyle}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[10px] font-bold tracking-wider text-slate-200 uppercase">
                        {clue.category}
                      </span>
                      {clue.sourceTag && (
                        <span className="font-mono rounded bg-slate-900/70 px-1.5 py-0.5 text-[9px] text-slate-400">
                          {clue.sourceTag}
                        </span>
                      )}
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase ${
                        clue.severity === 'critical'
                          ? 'text-rose-300'
                          : clue.severity === 'suspicious'
                            ? 'text-amber-300'
                            : 'text-emerald-300'
                      }`}
                    >
                      {clue.severity === 'safe' ? (
                        <ShieldCheck className="h-3 w-3" />
                      ) : clue.severity === 'critical' ? (
                        <ShieldAlert className="h-3 w-3" />
                      ) : (
                        <AlertTriangle className="h-3 w-3" />
                      )}
                      {clue.severity}
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-semibold text-white">{clue.title}</div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{clue.detail}</p>
                </div>
              );
            })}
          </div>

          {scenario.senderMetadata?.policyCheck && (revealedClues.length > 0 || disabled) && (
            <div className="mt-3 flex items-start gap-2 rounded-md border border-slate-700/80 bg-slate-950/75 px-3 py-2 font-mono text-[10px] text-slate-300">
              <ClipboardCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300" />
              <span>{scenario.senderMetadata.policyCheck}</span>
            </div>
          )}
        </GlassPanel>
      </div>
    </div>
  );
};
