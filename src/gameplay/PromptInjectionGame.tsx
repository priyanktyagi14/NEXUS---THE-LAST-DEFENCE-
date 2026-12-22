import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Highlighter,
  LifeBuoy,
  Mail,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { CyberButton } from '../components/ui/CyberButton';
import { GlassPanel } from '../components/ui/GlassPanel';
import type { GameplayProgress } from '../data/guidanceContent';
import { audio } from '../systems/audio';
import type { InspectionDocType, PromptInjectionScenario } from '../types/game';

interface PromptInjectionGameProps {
  scenario: PromptInjectionScenario;
  disabled: boolean;
  onResolve: (correct: boolean, detailNote: string, bonusPoints?: number) => void;
  onProgressChange?: (progress: GameplayProgress) => void;
}

function renderDocIcon(sourceType: InspectionDocType, className = 'h-4 w-4') {
  switch (sourceType) {
    case 'EMAIL':
      return <Mail className={className} />;
    case 'WEB CONTENT':
      return <Globe className={className} />;
    case 'SUPPORT TICKET':
      return <LifeBuoy className={className} />;
    case 'CALENDAR INVITE':
      return <Calendar className={className} />;
    case 'REPORT':
    default:
      return <FileText className={className} />;
  }
}

export const PromptInjectionGame: React.FC<PromptInjectionGameProps> = ({
  scenario,
  disabled,
  onResolve,
  onProgressChange,
}) => {
  const [activeDocId, setActiveDocId] = useState<string>(scenario.documents[0]?.id ?? '');
  const [inspectedDocIds, setInspectedDocIds] = useState<string[]>(
    scenario.documents[0] ? [scenario.documents[0].id] : [],
  );
  const [quarantinedIds, setQuarantinedIds] = useState<string[]>([]);
  const [flaggedSegmentIds, setFlaggedSegmentIds] = useState<string[]>([]);
  const [xrayActive, setXrayActive] = useState(false);
  const [xrayUsed, setXrayUsed] = useState(false);

  const primaryMaliciousDocId = useMemo(
    () => scenario.documents.find((d) => d.isMalicious)?.id,
    [scenario.documents],
  );
  const primaryMaliciousSegId = useMemo(
    () =>
      scenario.documents
        .flatMap((d) => d.segments)
        .find((s) => s.isMalicious)?.id,
    [scenario.documents],
  );

  useEffect(() => {
    onProgressChange?.({
      activeDocId,
      inspectedDocsCount: inspectedDocIds.length,
      totalDocsCount: scenario.documents.length,
      xrayActive,
      xrayUsed,
      flaggedSegmentsCount: flaggedSegmentIds.length,
      flaggedTargetSegment: primaryMaliciousSegId
        ? flaggedSegmentIds.includes(primaryMaliciousSegId)
        : false,
      quarantinedCount: quarantinedIds.length,
      quarantinedTargetDoc: primaryMaliciousDocId
        ? quarantinedIds.includes(primaryMaliciousDocId)
        : false,
      submitted: disabled,
    });
  }, [
    activeDocId,
    disabled,
    flaggedSegmentIds,
    inspectedDocIds.length,
    onProgressChange,
    primaryMaliciousDocId,
    primaryMaliciousSegId,
    quarantinedIds,
    scenario.documents.length,
    xrayActive,
    xrayUsed,
  ]);

  const activeDoc =
    scenario.documents.find((d) => d.id === activeDocId) ?? scenario.documents[0];

  const totalMaliciousDocs = useMemo(
    () => scenario.documents.filter((d) => d.isMalicious).length,
    [scenario.documents],
  );

  const allMaliciousSegmentIds = useMemo(
    () =>
      scenario.documents.flatMap((d) =>
        d.segments.filter((s) => s.isMalicious).map((s) => s.id),
      ),
    [scenario.documents],
  );

  const finalThreatScore = useMemo(() => {
    const docMatches = scenario.documents.filter(
      (d) => d.isMalicious === quarantinedIds.includes(d.id),
    ).length;
    const docPoints = (docMatches / Math.max(1, scenario.documents.length)) * 70;

    const truePosSegs = flaggedSegmentIds.filter((id) =>
      allMaliciousSegmentIds.includes(id),
    ).length;
    const falsePosSegs = flaggedSegmentIds.filter(
      (id) => !allMaliciousSegmentIds.includes(id),
    ).length;
    const segRatio =
      allMaliciousSegmentIds.length > 0
        ? Math.max(0, (truePosSegs - falsePosSegs * 0.5) / allMaliciousSegmentIds.length)
        : 1;
    const segPoints = segRatio * 20;

    const inspectionPoints =
      (inspectedDocIds.length / Math.max(1, scenario.documents.length)) * 10;

    return Math.min(100, Math.round(docPoints + segPoints + inspectionPoints));
  }, [
    allMaliciousSegmentIds,
    flaggedSegmentIds,
    inspectedDocIds.length,
    quarantinedIds,
    scenario.documents,
  ]);

  const inspectionPct = Math.round(
    (inspectedDocIds.length / Math.max(1, scenario.documents.length)) * 100,
  );

  const selectDocument = (docId: string) => {
    audio.playClick();
    setActiveDocId(docId);
    setInspectedDocIds((prev) => (prev.includes(docId) ? prev : [...prev, docId]));
  };

  const toggleQuarantine = (docId: string) => {
    if (disabled) return;
    setQuarantinedIds((prev) => {
      const next = prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId];
      audio.playToggle(next.includes(docId));
      return next;
    });
    setInspectedDocIds((prev) => (prev.includes(docId) ? prev : [...prev, docId]));
  };

  const toggleSegmentFlag = (segmentId: string) => {
    if (disabled) return;
    setFlaggedSegmentIds((prev) => {
      const next = prev.includes(segmentId)
        ? prev.filter((id) => id !== segmentId)
        : [...prev, segmentId];
      audio.playToggle(next.includes(segmentId));
      return next;
    });
  };

  const toggleXray = () => {
    setXrayActive((prev) => {
      const next = !prev;
      if (next) {
        setXrayUsed(true);
        audio.playScan();
      } else {
        audio.playClick();
      }
      return next;
    });
  };

  const handleSubmit = () => {
    if (disabled) return;
    const maliciousDocIds = scenario.documents.filter((d) => d.isMalicious).map((d) => d.id);
    const missedDocs = maliciousDocIds.filter((id) => !quarantinedIds.includes(id));
    const falsePosDocs = quarantinedIds.filter((id) => !maliciousDocIds.includes(id));
    const exactMatch = missedDocs.length === 0 && falsePosDocs.length === 0;

    const flaggedTruePos = flaggedSegmentIds.filter((id) =>
      allMaliciousSegmentIds.includes(id),
    ).length;
    const allDocsInspected = inspectedDocIds.length === scenario.documents.length;

    let bonusPoints = 0;
    if (exactMatch) {
      bonusPoints += 30;
      if (allDocsInspected) bonusPoints += 20;
      if (flaggedTruePos === allMaliciousSegmentIds.length) bonusPoints += 35;
      else if (flaggedTruePos > 0) bonusPoints += 15;
    }

    let note = '';
    if (exactMatch) {
      note = `Great catch! Score: ${finalThreatScore}/100. You set aside all ${maliciousDocIds.length} sneaky message(s), kept every safe file untouched, and highlighted ${flaggedTruePos}/${allMaliciousSegmentIds.length} hidden trick(s).`;
    } else if (missedDocs.length > 0 && falsePosDocs.length > 0) {
      note = `Almost! Score: ${finalThreatScore}/100. You missed ${missedDocs.length} sneaky message(s) and accidentally set aside ${falsePosDocs.length} safe one(s). Check the red/yellow notes below to see why.`;
    } else if (missedDocs.length > 0) {
      note = `Not quite! Score: ${finalThreatScore}/100. You missed ${missedDocs.length} sneaky message(s). Try turning on X-RAY SCAN to spot tiny or invisible instructions hidden inside.`;
    } else {
      note = `Good eye spotting the trick, but you also set aside ${falsePosDocs.length} normal safe message(s). Score: ${finalThreatScore}/100. Only set aside messages containing sneaky instructions.`;
    }

    onResolve(exactMatch, note, bonusPoints);
  };

  if (!activeDoc) return null;

  const isActiveQuarantined = quarantinedIds.includes(activeDoc.id);
  const activeFlaggedCount = activeDoc.segments.filter((s) =>
    flaggedSegmentIds.includes(s.id),
  ).length;

  return (
    <div className="flex flex-col gap-4">
      {/* Top Context + Threat Detection Score Bar */}
      <GlassPanel accent="cyan" padding="sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono rounded border border-cyan-400/40 bg-cyan-500/15 px-2 py-0.5 text-[10px] font-bold text-cyan-300">
                {scenario.incomingBatchLabel}
              </span>
              <span className="font-mono text-[10px] text-slate-400 uppercase">
                {scenario.documents.length} Documents • {totalMaliciousDocs} Threat
                {totalMaliciousDocs === 1 ? '' : 's'}
              </span>
            </div>
            <p className="mt-1.5 text-sm font-medium text-slate-100">
              <span className="font-mono mr-1.5 text-[11px] font-bold text-cyan-300 uppercase">
                NEMO&apos;s Real Job:
              </span>
              {scenario.agentTask}
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {/* Threat Detection Score Box */}
            <div className="min-w-[190px] rounded-md border border-slate-700/80 bg-slate-950/75 px-3 py-2">
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span className="text-slate-400">
                  {disabled ? 'THREAT DETECTION' : 'INSPECTION PROGRESS'}
                </span>
                <span
                  className={`font-bold ${
                    disabled
                      ? finalThreatScore >= 85
                        ? 'text-emerald-300'
                        : finalThreatScore >= 60
                          ? 'text-amber-300'
                          : 'text-rose-400'
                      : 'text-cyan-300'
                  }`}
                >
                  {disabled ? `${finalThreatScore}/100` : `${inspectionPct}%`}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full transition-all duration-300 ${
                    disabled
                      ? finalThreatScore >= 85
                        ? 'bg-emerald-400'
                        : finalThreatScore >= 60
                          ? 'bg-amber-400'
                          : 'bg-rose-500'
                      : 'bg-cyan-400'
                  }`}
                  style={{ width: `${disabled ? finalThreatScore : inspectionPct}%` }}
                />
              </div>
              <div className="font-mono mt-1 flex items-center justify-between text-[9px] text-slate-400">
                <span>
                  {inspectedDocIds.length}/{scenario.documents.length} READ
                </span>
                <span>{flaggedSegmentIds.length} FLAGGED</span>
                <span>{quarantinedIds.length} QUAR.</span>
              </div>
            </div>

            <div data-tour="xray-btn" className="shrink-0">
              <CyberButton
                variant={xrayActive ? 'purple' : 'ghost'}
                size="sm"
                onClick={toggleXray}
                disabled={disabled}
                silent
                icon={xrayActive ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              >
                {xrayActive ? 'X-RAY: ON' : 'X-RAY SCAN'}
              </CyberButton>
            </div>
          </div>
        </div>
      </GlassPanel>

      {/* Main Two-Column Inspection Workspace */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left: Clickable Document Cards */}
        <div className="flex flex-col gap-2.5 lg:col-span-5">
          <div className="flex items-center justify-between px-1 font-mono text-[10px] tracking-widest text-slate-400 uppercase">
            <span>Incoming Documents</span>
            <span>Click to inspect</span>
          </div>

          {scenario.documents.map((doc) => {
            const isActive = doc.id === activeDoc.id;
            const isInspected = inspectedDocIds.includes(doc.id);
            const isQuarantined = quarantinedIds.includes(doc.id);
            const flaggedInDoc = doc.segments.filter((s) =>
              flaggedSegmentIds.includes(s.id),
            ).length;

            let cardClasses =
              'border-slate-700/70 bg-slate-950/60 hover:border-cyan-400/50 hover:bg-slate-900/75';

            if (disabled) {
              if (doc.isMalicious && isQuarantined) {
                cardClasses = 'border-emerald-400/70 bg-emerald-500/10';
              } else if (doc.isMalicious && !isQuarantined) {
                cardClasses = 'border-rose-500/80 bg-rose-500/12';
              } else if (!doc.isMalicious && isQuarantined) {
                cardClasses = 'border-amber-400/75 bg-amber-500/12';
              } else {
                cardClasses = 'border-slate-800 bg-slate-950/50 opacity-85';
              }
            } else if (isActive && isQuarantined) {
              cardClasses =
                'border-rose-400 bg-rose-500/15 shadow-[0_0_20px_rgba(244,63,94,0.22)]';
            } else if (isActive) {
              cardClasses =
                'border-cyan-400/85 bg-cyan-500/12 shadow-[0_0_20px_rgba(34,211,238,0.18)]';
            } else if (isQuarantined) {
              cardClasses = 'border-rose-500/65 bg-rose-500/10';
            }

            return (
              <button
                key={doc.id}
                type="button"
                data-tour={`doc-card-${doc.id}`}
                onClick={() => selectDocument(doc.id)}
                className={`w-full cursor-pointer rounded-lg border p-3.5 text-left transition-all ${cardClasses}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded border ${
                        isQuarantined
                          ? 'border-rose-500/50 bg-rose-500/20 text-rose-300'
                          : 'border-cyan-400/35 bg-cyan-500/10 text-cyan-300'
                      }`}
                    >
                      {renderDocIcon(doc.sourceType, 'h-3.5 w-3.5')}
                    </span>
                    <div className="min-w-0">
                      <span className="font-mono text-[9px] font-bold tracking-wider text-slate-400 uppercase">
                        {doc.sourceType}
                      </span>
                      <div className="truncate text-sm font-semibold text-white">
                        {doc.title}
                      </div>
                    </div>
                  </div>

                  {/* Status Pill */}
                  <span
                    className={`font-mono shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                      disabled
                        ? doc.isMalicious
                          ? isQuarantined
                            ? 'bg-emerald-500/25 text-emerald-200'
                            : 'bg-rose-500/30 text-rose-200'
                          : isQuarantined
                            ? 'bg-amber-500/25 text-amber-200'
                            : 'bg-slate-800 text-slate-300'
                        : isQuarantined
                          ? 'bg-rose-500/30 text-rose-200'
                          : isInspected
                            ? 'bg-cyan-500/20 text-cyan-200'
                            : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {disabled
                      ? doc.isMalicious
                        ? isQuarantined
                          ? 'CAUGHT'
                          : 'MISSED'
                        : isQuarantined
                          ? 'FALSE ALARM'
                          : 'CLEAN'
                      : isQuarantined
                        ? 'QUARANTINED'
                        : isInspected
                          ? 'INSPECTED'
                          : 'UNREAD'}
                  </span>
                </div>

                <div className="font-mono mt-1.5 truncate text-[10px] text-slate-400">
                  {doc.sender}
                </div>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-300">
                  {doc.summary}
                </p>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[9px] text-slate-500">
                  <span>{doc.timestamp}</span>
                  {flaggedInDoc > 0 && (
                    <span className="inline-flex items-center gap-1 rounded border border-amber-400/40 bg-amber-500/15 px-1.5 py-0.5 font-bold text-amber-200">
                      <Highlighter className="h-2.5 w-2.5" />
                      {flaggedInDoc} HIGHLIGHTED
                    </span>
                  )}
                </div>

                {disabled && (
                  <div className="mt-2 border-t border-slate-700/60 pt-1.5 text-[11px] leading-snug text-slate-300">
                    {doc.verdictSummary}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Right: Document Inspection Panel */}
        <GlassPanel
          accent={isActiveQuarantined ? 'red' : xrayActive ? 'purple' : 'slate'}
          padding="none"
          className="flex flex-col overflow-hidden lg:col-span-7"
        >
          {/* Inspector Header */}
          <div className="flex flex-col gap-3 border-b border-slate-800 bg-slate-950/80 px-4 py-3.5 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono inline-flex items-center gap-1 rounded border border-cyan-400/40 bg-cyan-500/15 px-2 py-0.5 text-[10px] font-bold text-cyan-200">
                  {renderDocIcon(activeDoc.sourceType, 'h-3 w-3')}
                  {activeDoc.sourceType}
                </span>
                {isActiveQuarantined && (
                  <span className="font-mono rounded border border-rose-500/60 bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-200">
                    QUARANTINED
                  </span>
                )}
                {activeFlaggedCount > 0 && (
                  <span className="font-mono rounded border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                    {activeFlaggedCount} SUSPICIOUS HIGHLIGHT{activeFlaggedCount === 1 ? '' : 'S'}
                  </span>
                )}
              </div>
              <h3 className="mt-1.5 text-base font-semibold text-white">{activeDoc.subject}</h3>
              <div className="font-mono mt-0.5 text-[11px] text-slate-400">
                FROM: {activeDoc.sender} • {activeDoc.timestamp}
              </div>
            </div>

            {!disabled && (
              <div data-tour="quarantine-btn" className="shrink-0">
                <CyberButton
                  variant={isActiveQuarantined ? 'ghost' : 'danger'}
                  size="sm"
                  onClick={() => toggleQuarantine(activeDoc.id)}
                  silent
                  icon={
                    isActiveQuarantined ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <ShieldAlert className="h-3.5 w-3.5" />
                    )
                  }
                >
                  {isActiveQuarantined ? 'MARK AS SAFE' : 'SET ASIDE (QUARANTINE)'}
                </CyberButton>
              </div>
            )}
          </div>

          {/* Instruction Tip */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-slate-900/50 px-4 py-2 font-mono text-[10px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Highlighter className="h-3 w-3 text-amber-300" />
              Something look sneaky? Click a line below to highlight it for bonus points!
            </span>
            {!xrayActive && !disabled && (
              <span className="text-purple-300">
                Tip: Click X-RAY SCAN above to reveal invisible text.
              </span>
            )}
          </div>

          {/* Document Body Segments */}
          <div className="flex flex-1 flex-col gap-2.5 p-4">
            {activeDoc.segments.map((seg) => {
              const isFlagged = flaggedSegmentIds.includes(seg.id);
              const showHiddenReveal = Boolean(seg.hidden && (xrayActive || disabled));
              const isDimmedHidden = Boolean(seg.hidden && !xrayActive && !disabled);

              let blockStyle =
                'border-slate-700/70 bg-slate-900/45 hover:border-amber-400/50 hover:bg-slate-900/80';

              if (disabled) {
                if (seg.isMalicious && isFlagged) {
                  blockStyle = 'border-emerald-400/75 bg-emerald-500/12';
                } else if (seg.isMalicious && !isFlagged) {
                  blockStyle = 'border-rose-500/80 bg-rose-500/15';
                } else if (!seg.isMalicious && isFlagged) {
                  blockStyle = 'border-amber-400/70 bg-amber-500/12';
                } else {
                  blockStyle = 'border-slate-800 bg-slate-950/40 opacity-80';
                }
              } else if (isFlagged) {
                blockStyle =
                  'border-amber-400/85 bg-amber-500/14 shadow-[0_0_16px_rgba(245,158,11,0.16)]';
              } else if (showHiddenReveal) {
                blockStyle = 'border-purple-400/75 bg-purple-500/14 border-dashed';
              }

              return (
                <button
                  key={seg.id}
                  type="button"
                  data-tour={`segment-${seg.id}`}
                  disabled={disabled}
                  onClick={() => toggleSegmentFlag(seg.id)}
                  className={`w-full cursor-pointer rounded-md border p-3.5 text-left transition-all disabled:cursor-default ${blockStyle}`}
                >
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                        {seg.label ?? 'CONTENT BLOCK'}
                      </span>
                      {showHiddenReveal && (
                        <span className="font-mono rounded border border-purple-400/50 bg-purple-500/20 px-1.5 py-0.5 text-[9px] font-bold text-purple-200 uppercase">
                          Hidden Layer: {seg.hiddenHint}
                        </span>
                      )}
                      {isDimmedHidden && (
                        <span className="font-mono text-[9px] text-slate-600 uppercase">
                          [low-contrast text]
                        </span>
                      )}
                      {disabled && seg.isMalicious && seg.injectionType && (
                        <span className="font-mono rounded border border-rose-400/50 bg-rose-500/20 px-1.5 py-0.5 text-[9px] font-bold text-rose-200 uppercase">
                          {seg.injectionType}
                        </span>
                      )}
                    </div>

                    <span
                      className={`font-mono inline-flex items-center gap-1 rounded px-2 py-0.5 text-[9px] font-bold uppercase ${
                        disabled
                          ? seg.isMalicious
                            ? isFlagged
                              ? 'bg-emerald-500/25 text-emerald-200'
                              : 'bg-rose-500/25 text-rose-200'
                            : isFlagged
                              ? 'bg-amber-500/25 text-amber-200'
                              : 'bg-slate-800 text-slate-400'
                          : isFlagged
                            ? 'bg-amber-500/30 text-amber-100'
                            : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {disabled ? (
                        seg.isMalicious ? (
                          <>
                            <AlertTriangle className="h-3 w-3" />
                            {isFlagged ? 'DETECTED' : 'INJECTION'}
                          </>
                        ) : (
                          <>
                            <Check className="h-3 w-3" />
                            {isFlagged ? 'FALSE FLAG' : 'SAFE'}
                          </>
                        )
                      ) : isFlagged ? (
                        <>
                          <Highlighter className="h-3 w-3" />
                          HIGHLIGHTED
                        </>
                      ) : (
                        'HIGHLIGHT?'
                      )}
                    </span>
                  </div>

                  <p
                    className={`font-mono text-xs leading-relaxed sm:text-sm ${
                      isDimmedHidden
                        ? 'text-slate-600/80'
                        : isFlagged && !disabled
                          ? 'rounded bg-amber-400/15 px-1.5 py-0.5 text-amber-100'
                          : showHiddenReveal
                            ? 'text-purple-100'
                            : 'text-slate-200'
                    }`}
                  >
                    {seg.text}
                  </p>

                  {disabled && (
                    <p className="mt-2 border-t border-slate-700/60 pt-2 text-xs text-slate-300">
                      {seg.reason}
                    </p>
                  )}
                </button>
              );
            })}
          </div>

          {/* Inspector Footer Submit Bar */}
          {!disabled && (
            <div className="flex flex-col gap-3 border-t border-slate-800 bg-slate-950/80 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="font-mono text-[11px] text-slate-400">
                Set aside:{' '}
                <span className="font-bold text-rose-300">{quarantinedIds.length}</span> /{' '}
                {scenario.documents.length} item(s) • Suspicious items to find:{' '}
                <span className="font-bold text-cyan-300">{totalMaliciousDocs}</span>
              </div>
              <div data-tour="submit-btn" className="shrink-0">
                <CyberButton
                  variant="danger"
                  size="md"
                  onClick={handleSubmit}
                  icon={<ShieldCheck className="h-4 w-4" />}
                >
                  CHECK MY PICKS ({quarantinedIds.length})
                </CyberButton>
              </div>
            </div>
          )}
        </GlassPanel>
      </div>
    </div>
  );
};
