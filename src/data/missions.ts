import type { DifficultyConfig, DifficultyId, MissionId, MissionMeta } from '../types/game';

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  cadet: {
    id: 'cadet',
    label: 'EASY',
    codename: 'CADET',
    tagline: '45% more time, 4 shields, and fewer complex scenarios for smoother mastery.',
    lives: 4,
    timeMultiplier: 1.45,
    scoreMultiplier: 0.9,
    xpMultiplier: 0.9,
    passAccuracyThreshold: 0.5,
    scenarioLimit: 4,
    complexityOrder: 'ascending',
    complexityLabel: 'Standard (4 scenarios)',
    accent: 'emerald',
  },
  sentinel: {
    id: 'sentinel',
    label: 'NORMAL',
    codename: 'SENTINEL',
    tagline: 'Balanced arcade defense with standard timers, 3 shields, and full 5-scenario escalation.',
    lives: 3,
    timeMultiplier: 1.0,
    scoreMultiplier: 1.0,
    xpMultiplier: 1.0,
    passAccuracyThreshold: 0.6,
    complexityOrder: 'ascending',
    complexityLabel: 'Full (5 scenarios)',
    accent: 'cyan',
  },
  'zero-day': {
    id: 'zero-day',
    label: 'HARD',
    codename: 'ZERO-DAY',
    tagline: 'Less time, complex decisions front-loaded, only 2 shields, and 80% accuracy required.',
    lives: 2,
    timeMultiplier: 0.72,
    scoreMultiplier: 1.35,
    xpMultiplier: 1.4,
    passAccuracyThreshold: 0.8,
    complexityOrder: 'hardest-first',
    complexityLabel: 'High Complexity (5)',
    accent: 'red',
  },
};

export const DIFFICULTY_LIST: DifficultyConfig[] = [
  DIFFICULTIES.cadet,
  DIFFICULTIES.sentinel,
  DIFFICULTIES['zero-day'],
];

export const MISSIONS: MissionMeta[] = [
  {
    id: 'mission-1',
    number: '01',
    title: 'THE HIDDEN INSTRUCTION',
    subtitle: 'Secret orders hidden in messages (Prompt Injection)',
    threatType: 'prompt-injection',
    threatLabel: 'HIDDEN TRICKS',
    description:
      'THE GHOST is sneaking secret orders inside normal emails, resumes, web pages, and invites to trick NEMO.',
    objective: 'Read each message, use X-Ray Scan to spot hidden text, and set aside any sneaky messages.',
    color: 'cyan',
    scenarioCount: 5,
    baseXp: 260,
    timed: true,
    defaultTimePerScenario: 65,
  },
  {
    id: 'mission-2',
    number: '02',
    title: 'THE OVERPOWERED AGENT',
    subtitle: 'Giving an AI more access than it needs',
    threatType: 'excessive-permissions',
    threatLabel: 'EXTRA ACCESS',
    description:
      'Helpful AI assistants are asking for way more access than their job needs — like deleting files or peeking at money records.',
    objective: 'Keep only the powers each helper truly needs, and switch off everything extra.',
    color: 'purple',
    scenarioCount: 5,
    baseXp: 280,
    timed: true,
    defaultTimePerScenario: 70,
  },
  {
    id: 'mission-3',
    number: '03',
    title: 'THE FAKE IDENTITY',
    subtitle: 'Spotting fake voices & impersonators (Deepfakes)',
    threatType: 'deepfake',
    threatLabel: 'FAKE MESSAGES',
    description:
      'Urgent voice notes, video calls, and chats from fake bosses or coworkers are trying to rush people into mistakes.',
    objective: 'Check the clues before you decide: Approve safe requests, Double-Check unsure ones, or Block fakes.',
    color: 'magenta',
    scenarioCount: 5,
    baseXp: 300,
    timed: true,
    defaultTimePerScenario: 70,
  },
  {
    id: 'mission-4',
    number: '04',
    title: 'THE VULNERABLE CODE',
    subtitle: 'Spotting unsafe shortcuts in short code examples',
    threatType: 'vulnerable-code',
    threatLabel: 'UNSAFE CODE',
    description:
      'Short, beginner-friendly snippets contain common mistakes — like unsafe inputs, saved passwords, and risky add-ons.',
    objective: 'No coding background needed! Click the risky line, preview the safer fixes, and pick the best one.',
    color: 'amber',
    scenarioCount: 5,
    baseXp: 320,
    timed: true,
    defaultTimePerScenario: 60,
  },
  {
    id: 'mission-5',
    number: '05',
    title: 'THE POISONED MEMORY',
    subtitle: 'Keeping false or old info out (Data Poisoning)',
    threatType: 'poisoned-memory',
    threatLabel: 'FALSE INFO',
    description:
      'Outdated guides, unconfirmed drafts, conflicting notes, and secretly altered entries have mixed into NEMO’s memory.',
    objective: 'Check each note’s date, source, and digital seal — then Keep, Flag, Replace, or Set Aside each one.',
    color: 'emerald',
    scenarioCount: 5,
    baseXp: 340,
    timed: true,
    defaultTimePerScenario: 80,
  },
  {
    id: 'boss',
    number: '06',
    title: 'THE GHOST PROTOCOL',
    subtitle: 'Final 5-Round Combined Challenge',
    threatType: 'ghost-protocol',
    threatLabel: 'FINAL BOSS',
    description:
      'THE GHOST throws all five tricks at NEMO back to back in one exciting final showdown.',
    objective: 'Use every habit you learned across Missions 1–5 to push THE GHOST back and protect NEMO.',
    color: 'red',
    scenarioCount: 5,
    unlockRequirement: 'mission-5',
    baseXp: 600,
    timed: true,
    defaultTimePerScenario: 60,
  },
];

export const MAIN_MISSION_IDS: MissionId[] = [
  'mission-1',
  'mission-2',
  'mission-3',
  'mission-4',
  'mission-5',
];

export const ALL_MISSION_IDS: MissionId[] = [
  'mission-1',
  'mission-2',
  'mission-3',
  'mission-4',
  'mission-5',
  'boss',
];

export function getMissionMeta(id: MissionId): MissionMeta {
  const found = MISSIONS.find((m) => m.id === id);
  if (!found) {
    throw new Error(`Unknown mission id: ${id}`);
  }
  return found;
}
