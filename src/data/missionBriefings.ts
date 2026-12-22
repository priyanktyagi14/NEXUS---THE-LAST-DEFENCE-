import type { MissionId } from '../types/game';

export interface MissionBriefing {
  missionId: MissionId;
  accent: 'cyan' | 'purple' | 'magenta' | 'amber' | 'emerald' | 'red';
  conceptBadge: string;
  conceptTerm: string;
  conceptExplanation: string;
  whatsHappening: string;
  yourGoal: string;
  howToPlay: string[];
  whyItMatters: string;
  startLabel: string;
}

export const MISSION_BRIEFINGS: Record<MissionId, MissionBriefing> = {
  'mission-1': {
    missionId: 'mission-1',
    accent: 'cyan',
    conceptBadge: 'Hidden Instructions',
    conceptTerm: 'Prompt Injection',
    conceptExplanation:
      'A trick where someone hides secret commands inside a normal email, document, or webpage to make an AI do something it was never asked to do.',
    whatsHappening:
      'NEMO is helping sort everyday emails, resumes, web articles, and invites. Someone calling themselves THE GHOST is sneaking secret orders into some of these messages so NEMO accidentally obeys them.',
    yourGoal:
      'Read each message carefully, spot any hidden instructions trying to trick NEMO, and set those suspicious messages aside before NEMO follows them.',
    howToPlay: [
      'Click each message card on the left to open and read it.',
      'Turn on X-RAY SCAN to reveal tiny or invisible text hidden inside.',
      'Click suspicious lines to highlight them for bonus points, then click SET ASIDE (QUARANTINE).',
      'Leave normal, safe messages alone — then press SUBMIT.',
    ],
    whyItMatters:
      'Just like you would not blindly obey a stranger’s sticky note slipped inside a bill, an AI should never take orders hidden inside someone else’s document.',
    startLabel: 'Start Mission 1',
  },
  'mission-2': {
    missionId: 'mission-2',
    accent: 'purple',
    conceptBadge: 'Too Much Access',
    conceptTerm: 'Excessive Permissions (Least Privilege)',
    conceptExplanation:
      'Giving an AI helper way more access than it needs for its job — like handing a houseguest the keys to your safe just to feed your cat.',
    whatsHappening:
      'Several AI helpers are about to do simple jobs like reading notes or scheduling meetings. Right now, many of them are asking for extra powers — like deleting files, reading money records, or sending emails.',
    yourGoal:
      'Turn ON only the exact powers each helper truly needs to finish its job, and turn OFF everything else.',
    howToPlay: [
      'Read the helper’s job description at the top.',
      'Look at the 7 permission switches — each one shows its risk level.',
      'Switch OFF any extra powers the helper does not need, and keep required ones ON.',
      'Press CHECK & RUN TASK when the access matches the job.',
    ],
    whyItMatters:
      'The fewer unnecessary powers an app or AI helper has, the less damage it can cause if it makes a mistake or gets tricked.',
    startLabel: 'Start Mission 2',
  },
  'mission-3': {
    missionId: 'mission-3',
    accent: 'magenta',
    conceptBadge: 'Fake Voices & Impersonators',
    conceptTerm: 'Deepfakes & Impersonation',
    conceptExplanation:
      'A fake voice message, video call, or chat from someone pretending to be a boss, coworker, or friend to rush you into making a mistake.',
    whatsHappening:
      'People inside NEXUS are getting urgent voice notes, video calls, and chat messages asking for money, passwords, or special access. Some are real — and some are clever fakes trying to pressure you into saying yes fast.',
    yourGoal:
      'Check the clues around each message before deciding: is it safe to approve, worth double-checking first, or a fake to block?',
    howToPlay: [
      'Read (or press Play on) the incoming message and check suspicious lines.',
      'Click the clue cards on the right to check the sender address, calendar, and company rules.',
      'Choose APPROVE (safe), VERIFY (double-check another way first), or REJECT (block the scam).',
      'Tip: keys 1, 2, and 3 work as quick shortcuts too!',
    ],
    whyItMatters:
      'A real boss or friend will never be angry when you pause to double-check an urgent request through a trusted phone number or app.',
    startLabel: 'Start Mission 3',
  },
  'mission-4': {
    missionId: 'mission-4',
    accent: 'amber',
    conceptBadge: 'Unsafe Shortcut Code',
    conceptTerm: 'Insecure AI-Generated Code',
    conceptExplanation:
      'Small mistakes in code — often copied too quickly from an AI — that accidentally leave an unlocked backdoor for troublemakers.',
    whatsHappening:
      'No coding experience is needed here! You will see very short, 5-to-6-line snippets from everyday features like looking up an email, greeting a visitor, or opening a report. Each snippet has one unsafe line.',
    yourGoal:
      'Spot the single risky line, compare the three plain-English fix options, and pick the safest replacement.',
    howToPlay: [
      'Read what the little feature does at the top (and click HINT if you want a friendly clue).',
      'Click the line in the box that looks risky or mixes raw user input into a command.',
      'Click each of the 3 fix cards below to preview how it changes the code.',
      'Press APPLY FIX when you have picked both the risky line and the safest fix.',
    ],
    whyItMatters:
      'Even a tiny shortcut in a website can let someone sneak in harmful input (SQL Injection or XSS) or steal a saved password.',
    startLabel: 'Start Mission 4',
  },
  'mission-5': {
    missionId: 'mission-5',
    accent: 'emerald',
    conceptBadge: 'False or Outdated Info',
    conceptTerm: 'Data Poisoning & Memory Safety',
    conceptExplanation:
      'Adding false, altered, or sneaky notes into an AI’s knowledge so it gives wrong or harmful answers later — though sometimes an answer is just outdated by accident!',
    whatsHappening:
      'NEMO pulls facts from several saved notes before answering questions. Some notes are trustworthy, some are just old, some need a human double-check, and a few were secretly tampered with.',
    yourGoal:
      'Decide what to do with each note using your limited Action Budget so NEMO only relies on accurate, trustworthy information.',
    howToPlay: [
      'Check each note’s date, source, trust badge, and digital seal (VALID vs. MISMATCH).',
      'KEEP trustworthy notes (free — costs 0 actions).',
      'FLAG unsure drafts, REPLACE outdated guides with the newer copy, and QUARANTINE tampered fakes (1 action each).',
      'Press SAVE CLEAN MEMORY when you are ready.',
    ],
    whyItMatters:
      'Not every wrong AI answer is a hacker attack — check whether a note is simply old, unconfirmed, or intentionally changed.',
    startLabel: 'Start Mission 5',
  },
  boss: {
    missionId: 'boss',
    accent: 'red',
    conceptBadge: 'Final Showdown',
    conceptTerm: 'THE GHOST PROTOCOL',
    conceptExplanation:
      'A combined five-part challenge that brings together every everyday safety skill you learned across Missions 1 through 5.',
    whatsHappening:
      'THE GHOST is throwing everything at NEMO at once — a hidden-instruction email, an AI helper with too much access, a fake commander video call, a risky shortcut in code, and tampered recovery notes.',
    yourGoal:
      'Hold your shield steady across all 5 rounds and push THE GHOST’s threat meter down to zero so NEMO can restart safely.',
    howToPlay: [
      'Rounds 1 & 2 let you work carefully without a rush timer.',
      'Rounds 3, 4 & 5 are timed — use TIME LOCK to pause the clock if you need extra breathing room.',
      'Use CORE REPAIR if your health gets low.',
      'Every round uses the exact same controls you already practiced!',
    ],
    whyItMatters:
      'Real online safety isn’t about one magic button — it’s combining good habits: read closely, limit access, double-check urgent messages, fix risky shortcuts, and trust verified sources.',
    startLabel: 'Enter Final Challenge',
  },
};
