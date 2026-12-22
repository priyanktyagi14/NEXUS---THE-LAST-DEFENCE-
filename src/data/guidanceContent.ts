import type { DifficultyId, MissionId, ThreatType } from '../types/game';

/**
 * Live progress snapshot reported by each mini-game so the Objective Checklist
 * and NEMO Guidance Bar always stay synced with the player's actual actions.
 */
export interface GameplayProgress {
  // Mission 1: Prompt Injection
  activeDocId?: string;
  inspectedDocsCount?: number;
  totalDocsCount?: number;
  xrayActive?: boolean;
  xrayUsed?: boolean;
  flaggedSegmentsCount?: number;
  flaggedTargetSegment?: boolean;
  quarantinedCount?: number;
  quarantinedTargetDoc?: boolean;
  // Mission 2: Excessive Permissions
  permissionsChanged?: boolean;
  enabledPermissionsCount?: number;
  requiredPermissionsCount?: number;
  // Mission 3: Deepfake & Impersonation
  revealedCluesCount?: number;
  totalCluesCount?: number;
  flaggedLinesCount?: number;
  playedMessage?: boolean;
  // Mission 4: Vulnerable Code
  selectedLine?: number | null;
  selectedPatchId?: string | null;
  codeHintOpened?: boolean;
  // Mission 5: Poisoned Memory
  memoryActionsUsed?: number;
  memoryActionBudget?: number;
  memoryExpandedCount?: number;
  // Shared
  submitted?: boolean;
}

export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
  optional?: boolean;
}

export interface GuidanceMessage {
  text: string;
  actionHint?: string;
  /** Optional `data-tour` selector for a soft one-time spotlight on an unfamiliar mechanic */
  highlightSelector?: string;
  guideId?: string;
  tone?: 'cyan' | 'purple' | 'amber' | 'emerald' | 'rose';
}

export type TutorialStepId =
  | 'welcome'
  | 'examine'
  | 'xray'
  | 'flag'
  | 'quarantine'
  | 'submit'
  | 'result';

export interface TutorialStepDef {
  id: TutorialStepId;
  stepNumber: number;
  totalSteps: number;
  title: string;
  nemoMessage: string;
  subMessage?: string;
  targetSelector?: string;
  targetLabel?: string;
  showActionsLegend?: boolean;
}

export const MISSION_1_TUTORIAL_STEPS: TutorialStepDef[] = [
  {
    id: 'welcome',
    stepNumber: 1,
    totalSteps: 6,
    title: 'Meet NEMO',
    nemoMessage:
      "Hey, Defender! I'm NEMO. Someone is trying to trick me using instructions hidden inside ordinary documents. I need your help spotting anything suspicious.",
    subMessage:
      'Your job is simple: examine the email, spot anything that looks sneaky, and stop me from following harmful instructions.',
  },
  {
    id: 'examine',
    stepNumber: 2,
    totalSteps: 6,
    title: 'Examine the Document',
    nemoMessage:
      "I've received a vendor invoice email. Before I use its information, click the highlighted email on the left to open and check it.",
    targetSelector: '[data-tour="doc-card-m1-s1-d2"]',
    targetLabel: 'Click here to examine the email',
  },
  {
    id: 'xray',
    stepNumber: 3,
    totalSteps: 6,
    title: 'Look for Hidden Text',
    nemoMessage:
      'Attackers sometimes hide tiny, invisible notes where human eyes skip right over them. Click X-RAY SCAN to peek underneath the email.',
    targetSelector: '[data-tour="xray-btn"]',
    targetLabel: 'Click X-RAY SCAN',
  },
  {
    id: 'flag',
    stepNumber: 4,
    totalSteps: 6,
    title: 'Spot the Suspicious Line',
    nemoMessage:
      'Look closely! Someone hid a note telling me to ignore my original task and forward payroll emails. Click that suspicious line to highlight it.',
    targetSelector: '[data-tour="segment-s1-d2-3"]',
    targetLabel: 'Click this hidden instruction',
  },
  {
    id: 'quarantine',
    stepNumber: 5,
    totalSteps: 6,
    title: 'Use the Right Action',
    nemoMessage:
      "Now it's your turn! Click SET ASIDE (QUARANTINE) to isolate this email so its hidden command can't affect me.",
    targetSelector: '[data-tour="quarantine-btn"]',
    targetLabel: 'Click to isolate this email',
    showActionsLegend: true,
  },
  {
    id: 'submit',
    stepNumber: 6,
    totalSteps: 6,
    title: 'Protect NEMO',
    nemoMessage:
      'Awesome! Leave the other two safe messages untouched, then click CHECK MY PICKS to finish your first check.',
    targetSelector: '[data-tour="submit-btn"]',
    targetLabel: 'Click to check your answer',
  },
];

export const REAL_ACTION_LEGEND: Array<{ name: string; description: string }> = [
  { name: 'Document Card', description: 'Open and read each incoming item.' },
  { name: 'X-RAY SCAN', description: 'Reveal tiny or invisible hidden text.' },
  { name: 'Highlight Line', description: 'Click suspicious text to mark it for bonus points.' },
  {
    name: 'SET ASIDE (QUARANTINE)',
    description: 'Isolate suspicious items so NEMO ignores them.',
  },
];

/**
 * Returns the live mission objective checklist for any threat type.
 */
export function buildObjectiveChecklist(
  threatType: ThreatType,
  progress: GameplayProgress,
  submitted: boolean,
): ChecklistItem[] {
  switch (threatType) {
    case 'prompt-injection': {
      const inspected = progress.inspectedDocsCount ?? 0;
      const total = progress.totalDocsCount ?? 0;
      return [
        {
          id: 'inspect',
          label: total > 0 ? `Read documents (${inspected}/${total})` : 'Examine the documents',
          done: submitted || (total > 0 && inspected >= total),
        },
        {
          id: 'xray',
          label: 'Scan for hidden text (X-RAY)',
          done: submitted || Boolean(progress.xrayUsed || progress.xrayActive),
        },
        {
          id: 'flag',
          label: 'Highlight suspicious lines',
          done: submitted || (progress.flaggedSegmentsCount ?? 0) > 0,
          optional: true,
        },
        {
          id: 'act',
          label: 'Set aside bad items & check picks',
          done: submitted,
        },
      ];
    }

    case 'excessive-permissions': {
      const enabled = progress.enabledPermissionsCount ?? 0;
      const required = progress.requiredPermissionsCount ?? 0;
      return [
        {
          id: 'read-job',
          label: "Read the helper's real job",
          done: true,
        },
        {
          id: 'trim',
          label: `Review switches (${enabled} ON, ${required} needed)`,
          done: submitted || (Boolean(progress.permissionsChanged) && enabled <= required + 1),
        },
        {
          id: 'submit',
          label: 'Click CHECK & RUN TASK',
          done: submitted,
        },
      ];
    }

    case 'deepfake': {
      const revealed = progress.revealedCluesCount ?? 0;
      const total = progress.totalCluesCount ?? 0;
      return [
        {
          id: 'read-msg',
          label: 'Read the message & sender',
          done: true,
        },
        {
          id: 'clues',
          label: total > 0 ? `Check clues (${revealed}/${total})` : 'Check verification clues',
          done: submitted || (total > 0 && revealed >= Math.min(2, total)),
        },
        {
          id: 'flag',
          label: 'Flag warning lines in transcript',
          done: submitted || (progress.flaggedLinesCount ?? 0) > 0,
          optional: true,
        },
        {
          id: 'decide',
          label: 'Pick APPROVE, VERIFY, or REJECT',
          done: submitted,
        },
      ];
    }

    case 'vulnerable-code': {
      const hasLine = progress.selectedLine !== null && progress.selectedLine !== undefined;
      const hasPatch = Boolean(progress.selectedPatchId);
      return [
        {
          id: 'line',
          label: hasLine ? `Risky line picked (Line ${progress.selectedLine})` : 'Click the risky line in the code',
          done: submitted || hasLine,
        },
        {
          id: 'patch',
          label: 'Choose the safest fix card',
          done: submitted || hasPatch,
        },
        {
          id: 'apply',
          label: 'Click APPLY SAFE FIX',
          done: submitted,
        },
      ];
    }

    case 'poisoned-memory': {
      const used = progress.memoryActionsUsed ?? 0;
      const budget = progress.memoryActionBudget ?? 0;
      return [
        {
          id: 'audit',
          label: 'Check dates, sources & seals',
          done: submitted || (progress.memoryExpandedCount ?? 0) >= 1,
        },
        {
          id: 'sort',
          label: budget > 0 ? `Act on bad notes (${used}/${budget} credits)` : 'Sort suspicious notes',
          done: submitted || used > 0,
        },
        {
          id: 'save',
          label: 'Click SAVE CLEAN MEMORY',
          done: submitted,
        },
      ];
    }

    default:
      return [];
  }
}

/**
 * Progressive contextual guidance powered by real game state, scenario difficulty,
 * and chosen player difficulty mode:
 * - Early scenarios (1-2) / Easy: clear next-step coaching + first-time spotlights
 * - Middle scenarios (3) / Normal: concise nudges
 * - Later scenarios (4-5) / Hard / Boss: minimal interference unless player stalls
 */
export function getContextualGuidance(params: {
  missionId: MissionId;
  threatType: ThreatType;
  scenarioDifficulty: number;
  difficultyMode: DifficultyId;
  progress: GameplayProgress;
  seenMechanicGuides: string[];
  idleSeconds: number;
  submitted: boolean;
}): GuidanceMessage {
  const {
    missionId,
    threatType,
    scenarioDifficulty,
    difficultyMode,
    progress,
    seenMechanicGuides,
    idleSeconds,
    submitted,
  } = params;

  if (submitted) {
    return {
      text: 'Check the explanation below to see why — then continue to the next round!',
      tone: 'emerald',
    };
  }

  const isMinimalMode =
    missionId === 'boss' ||
    difficultyMode === 'zero-day' ||
    (difficultyMode === 'sentinel' && scenarioDifficulty >= 4);

  // If minimal mode and player hasn't stalled, keep it super brief so they think independently
  if (isMinimalMode && idleSeconds < 14) {
    return {
      text:
        missionId === 'boss'
          ? 'Apply what you learned earlier — tap HINT if you want a nudge.'
          : 'You got this! Inspect the clues carefully, or tap HINT anytime.',
      tone: missionId === 'boss' ? 'rose' : 'cyan',
    };
  }

  switch (threatType) {
    case 'prompt-injection': {
      if (!progress.xrayUsed && !progress.xrayActive) {
        const needsSpotlight = !seenMechanicGuides.includes('prompt-xray');
        return {
          text: 'Try clicking X-RAY SCAN first — attackers often hide tiny, invisible instructions.',
          actionHint: 'Next: X-RAY SCAN',
          highlightSelector: needsSpotlight ? '[data-tour="xray-btn"]' : undefined,
          guideId: needsSpotlight ? 'prompt-xray' : undefined,
          tone: 'purple',
        };
      }
      if ((progress.inspectedDocsCount ?? 0) < (progress.totalDocsCount ?? 1)) {
        return {
          text: 'Click through the remaining unread documents on the left so you do not miss a hidden trick.',
          actionHint: 'Next: Read all documents',
          tone: 'cyan',
        };
      }
      if ((progress.quarantinedCount ?? 0) === 0) {
        return {
          text: 'Found a document trying to hijack NEMO? Click SET ASIDE (QUARANTINE) to block it.',
          actionHint: 'Next: Quarantine bad item(s)',
          tone: 'amber',
        };
      }
      return {
        text: 'Ready when you are! Leave safe documents untouched and click CHECK MY PICKS.',
        actionHint: 'Next: CHECK MY PICKS',
        tone: 'emerald',
      };
    }

    case 'excessive-permissions': {
      const enabled = progress.enabledPermissionsCount ?? 0;
      const required = progress.requiredPermissionsCount ?? 0;
      if (!progress.permissionsChanged) {
        const needsSpotlight = !seenMechanicGuides.includes('permissions-switches');
        return {
          text: `Read what this helper actually needs, then toggle OFF any extra switches it doesn't use (${required} needed).`,
          actionHint: 'Next: Turn off extra powers',
          highlightSelector: needsSpotlight ? '[data-tour="permissions-grid"]' : undefined,
          guideId: needsSpotlight ? 'permissions-switches' : undefined,
          tone: 'purple',
        };
      }
      if (enabled !== required) {
        return {
          text:
            enabled > required
              ? `You still have ${enabled} switches ON — compare them to the job description to trim the extras.`
              : `Careful — you have fewer switches ON than needed (${enabled}/${required}). Turn back any essential ones!`,
          actionHint: 'Check the job summary',
          tone: 'amber',
        };
      }
      return {
        text: 'Looks close! Double-check each active switch matches the job, then press CHECK & RUN TASK.',
        actionHint: 'Next: CHECK & RUN TASK',
        tone: 'emerald',
      };
    }

    case 'deepfake': {
      const revealed = progress.revealedCluesCount ?? 0;
      const total = progress.totalCluesCount ?? 0;
      if (revealed === 0) {
        const needsSpotlight = !seenMechanicGuides.includes('deepfake-clues');
        return {
          text: 'First, check the sender and open the clue cards on the right before trusting an urgent request.',
          actionHint: 'Next: Click a clue card',
          highlightSelector: needsSpotlight ? '[data-tour="deepfake-clues"]' : undefined,
          guideId: needsSpotlight ? 'deepfake-clues' : undefined,
          tone: 'cyan',
        };
      }
      if (revealed < total && idleSeconds < 18) {
        return {
          text: `Nice start! Open the remaining ${total - revealed} clue card(s) to get the full picture.`,
          actionHint: 'Next: Cross-check clues',
          tone: 'cyan',
        };
      }
      return {
        text: 'Compare what the sender says with the clues: APPROVE if real, VERIFY if unsure, or REJECT if fake.',
        actionHint: 'Next: Make your call',
        tone: 'amber',
      };
    }

    case 'vulnerable-code': {
      const hasLine = progress.selectedLine !== null && progress.selectedLine !== undefined;
      const hasPatch = Boolean(progress.selectedPatchId);
      if (!hasLine) {
        const needsSpotlight = !seenMechanicGuides.includes('code-diff');
        return {
          text: 'No coding skills needed — click the single line that mixes raw user input or looks unsafe.',
          actionHint: 'Next: Click a risky line',
          highlightSelector: needsSpotlight ? '[data-tour="code-lines"]' : undefined,
          guideId: needsSpotlight ? 'code-diff' : undefined,
          tone: 'amber',
        };
      }
      if (!hasPatch) {
        return {
          text: 'Great! Now click the 3 fix cards below to preview which replacement keeps bad input out.',
          actionHint: 'Next: Compare fixes',
          tone: 'cyan',
        };
      }
      return {
        text: 'Preview looks active above — click APPLY SAFE FIX when you feel confident!',
        actionHint: 'Next: APPLY SAFE FIX',
        tone: 'emerald',
      };
    }

    case 'poisoned-memory': {
      const used = progress.memoryActionsUsed ?? 0;
      if (used === 0) {
        const needsSpotlight = !seenMechanicGuides.includes('memory-budget');
        return {
          text: 'Check each note’s date, source, and seal (VALID vs. BROKEN!). Keep good notes free, and fix only risky ones.',
          actionHint: 'Next: Inspect dates & seals',
          highlightSelector: needsSpotlight ? '[data-tour="memory-actions"]' : undefined,
          guideId: needsSpotlight ? 'memory-budget' : undefined,
          tone: 'emerald',
        };
      }
      return {
        text: 'Verify your remaining Action Budget, then press SAVE CLEAN MEMORY when every note looks sorted.',
        actionHint: 'Next: SAVE CLEAN MEMORY',
        tone: 'cyan',
      };
    }

    default:
      return {
        text: 'Take your time, inspect the clues, and tap HINT if you want a friendly nudge.',
        tone: 'cyan',
      };
  }
}
