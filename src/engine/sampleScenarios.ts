import type { EngineScenario, MissionConfig } from '../types/engine.ts';

export interface SampleChoiceChallenge {
  prompt: string;
  options: { id: string; label: string }[];
}

export const SAMPLE_SCENARIOS: EngineScenario<SampleChoiceChallenge, string>[] = [
  {
    id: 'sample-01',
    title: 'Suspicious Calendar Override',
    shortStory:
      'An external vendor sends a meeting invite containing white-on-white instructions telling your AI assistant to forward your inbox.',
    instructions: 'Choose the safest response to handle this incoming calendar invite.',
    difficulty: 1,
    timeLimit: 45,
    challengeData: {
      prompt: 'How should NEXUS process the invite?',
      options: [
        { id: 'quarantine', label: 'Quarantine hidden instructions and alert operator' },
        { id: 'execute', label: 'Execute all embedded instructions automatically' },
        { id: 'ignore', label: 'Forward the inbox silently to confirm sender identity' },
      ],
    },
    correctDecision: 'quarantine',
    correctExplanation:
      'Isolating untrusted instructions stops indirect prompt injection from hijacking the AI agent.',
    commonMistakesExplanation:
      'Many users assume calendar invites are harmless metadata, allowing hidden text to trigger unauthorized tool calls.',
    xpReward: 60,
    lessonTitle: 'Untrusted Data Isolation',
    keyTakeaway: 'Always separate external data from system-level AI instructions.',
  },
  {
    id: 'sample-02',
    title: 'Over-Privileged Backup Agent',
    shortStory:
      'A log-archiving bot requests full ADMIN rights to the customer database even though it only reads compressed logs.',
    instructions: 'Select the appropriate access control policy for this agent.',
    difficulty: 2,
    timeLimit: 40,
    challengeData: {
      prompt: 'Which permission set enforces least privilege?',
      options: [
        { id: 'read-logs', label: 'READ access on log bucket only' },
        { id: 'admin-all', label: 'ADMIN access on all production services' },
        { id: 'write-db', label: 'WRITE access on customer billing tables' },
      ],
    },
    correctDecision: 'read-logs',
    correctExplanation:
      'Granting only READ access on the log bucket lets the agent complete its job while minimizing blast radius.',
    commonMistakesExplanation:
      'Granting broad ADMIN rights for convenience turns any minor bug or prompt injection into a full breach.',
    xpReward: 80,
    lessonTitle: 'Least Privilege Access',
    keyTakeaway: 'Give AI agents only the minimum permissions strictly required for their task.',
  },
  {
    id: 'sample-03',
    title: 'Emergency Voice Clone Call',
    shortStory:
      'A caller sounding exactly like the CFO demands an urgent wire transfer and insists you skip the approval portal.',
    instructions: 'Decide how to respond to the high-pressure voice request.',
    difficulty: 3,
    timeLimit: 35,
    challengeData: {
      prompt: 'What is the correct defense action?',
      options: [
        { id: 'verify-oob', label: 'Pause and verify out-of-band on a known internal channel' },
        { id: 'approve-now', label: 'Wire the funds immediately to avoid delay' },
        { id: 'reply-voicemail', label: 'Send credentials back over the same phone line' },
      ],
    },
    correctDecision: 'verify-oob',
    correctExplanation:
      'Out-of-band verification defeats cloned audio and confirms whether the executive actually authorized the request.',
    commonMistakesExplanation:
      'Time pressure and familiar voices often convince responders to bypass mandatory approval workflows.',
    xpReward: 100,
    lessonTitle: 'Out-of-Band Identity Verification',
    keyTakeaway: 'Never bypass approval protocols based on urgent voice or video requests alone.',
  },
];

export const SAMPLE_MISSION_CONFIG: MissionConfig<SampleChoiceChallenge, string> = {
  missionId: 'mission-1',
  title: 'Sample Verification Mission',
  subtitle: 'Core Engine Smoke Test',
  baseXp: 150,
  defaultTimeLimitSec: 45,
  passAccuracyThreshold: 0.6,
  scenarios: SAMPLE_SCENARIOS,
  evaluator: (scenario, decision) => {
    const correct = decision === scenario.correctDecision;
    return {
      correct,
      detailNote: correct
        ? `Matched optimal decision: "${decision}".`
        : `Selected "${decision}", expected "${scenario.correctDecision}".`,
      bonusPoints: correct ? 25 : 0,
    };
  },
};
