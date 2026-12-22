import type { MissionId } from '../types/game';

export interface BriefingActionItem {
  label: string;
  description: string;
}

export interface MissionBriefing {
  missionId: MissionId;
  accent: 'cyan' | 'purple' | 'magenta' | 'amber' | 'emerald' | 'red';
  conceptBadge: string;
  conceptTerm: string;
  conceptExplanation: string;
  /** 1. What is happening? */
  whatsHappening: string;
  /** 2. Why is it dangerous? */
  whyItMatters: string;
  /** 3. What exactly should the player do? */
  yourGoal: string;
  /** 4. What actions are available? (matches real button labels) */
  availableActions: BriefingActionItem[];
  /** 5. What happens if the player makes the wrong decision? */
  wrongDecisionConsequence: string;
  howToPlay: string[];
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
    whyItMatters:
      'If NEMO obeys a secret command hidden in a stranger’s message, it could leak private payroll emails, ignore hiring rules, or trick you with fake alerts.',
    yourGoal:
      'Read every message, spot any hidden instructions trying to hijack NEMO, and isolate only the suspicious items before NEMO follows them.',
    availableActions: [
      { label: 'Document Card', description: 'Open and read each incoming message.' },
      { label: 'X-RAY SCAN', description: 'Reveal tiny, low-contrast, or hidden text.' },
      { label: 'Highlight Line', description: 'Click suspicious sentences for bonus points.' },
      {
        label: 'SET ASIDE (QUARANTINE)',
        description: 'Isolate a sneaky message so NEMO ignores it.',
      },
      { label: 'CHECK MY PICKS', description: 'Submit your choices when you are ready.' },
    ],
    wrongDecisionConsequence:
      'Missing a sneaky message lets NEMO follow the hidden trick and costs 1 shield (and resets your combo). Setting aside a safe message causes a false alarm and also costs 1 shield.',
    howToPlay: [
      'Click each message card on the left to open and read it.',
      'Turn on X-RAY SCAN to reveal tiny or invisible text hidden inside.',
      'Click suspicious lines to highlight them, then click SET ASIDE (QUARANTINE).',
      'Leave normal, safe messages alone — then press CHECK MY PICKS.',
    ],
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
      'Several AI helpers are about to do simple jobs like reading notes or scheduling meetings. Right now, many of them have extra powers switched ON — like deleting files, reading money records, or emailing outsiders.',
    whyItMatters:
      'If an overpowered helper makes a mistake or gets tricked by a hidden instruction, it can cause far more damage using those extra powers.',
    yourGoal:
      'Turn ON only the exact switches each helper truly needs to finish its job, and turn OFF everything else.',
    availableActions: [
      { label: 'Permission Switch', description: 'Toggle each power ON or OFF (shows risk %).' },
      { label: 'ZERO', description: 'Quickly turn every switch OFF so you can start fresh.' },
      { label: 'RESET', description: 'Restore the starting switches.' },
      { label: 'CHECK & RUN TASK', description: 'Test whether your access list matches the job.' },
    ],
    wrongDecisionConsequence:
      'Leaving an extra power ON exposes NEMO to unnecessary risk. Turning a required power OFF breaks the helper’s real job. Either mistake costs 1 shield and shows you which switches were off.',
    howToPlay: [
      'Read the helper’s job description and "All It Actually Needs" note at the top.',
      'Look at the 7 permission switches and watch the Risk Meter drop.',
      'Keep needed switches ON and switch OFF every extra power.',
      'Press CHECK & RUN TASK when the access matches the job.',
    ],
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
      'People inside NEXUS are getting urgent voice notes, video calls, and chat messages asking for money, passwords, or special access. Some are real — and some are clever fakes trying to pressure you.',
    whyItMatters:
      'AI-cloned voices can sound 100% real. Approving a fake urgent request can transfer money, leak private data, or disable account protection.',
    yourGoal:
      'Open the clue cards to verify the sender, real schedule, and company policy — then choose whether to Approve, Verify another way, or Reject.',
    availableActions: [
      { label: 'Play / Replay', description: 'Preview the message simulation (optional).' },
      { label: 'Transcript Line', description: 'Flag red-flag phrases for bonus points.' },
      { label: 'Clue Cards (CHECK →)', description: 'Inspect metadata, calendar, and policy.' },
      { label: 'APPROVE / VERIFY / REJECT', description: 'Allow, double-check first, or block.' },
    ],
    wrongDecisionConsequence:
      'Approving a fake lets the scammer succeed and costs 1 shield. Rejecting a legitimate teammate disrupts real work. When clues are mixed, VERIFY is often the safest choice!',
    howToPlay: [
      'Read (or press Play on) the incoming message and check suspicious lines.',
      'Click the clue cards on the right to check the sender address, calendar, and rules.',
      'Choose APPROVE (safe), VERIFY (double-check another way), or REJECT (block the scam).',
      'Tip: keyboard keys 1, 2, and 3 work as quick shortcuts too!',
    ],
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
      'No coding experience is needed! You will see very short snippets from everyday features like looking up an email, greeting a visitor, or opening a report. Each snippet has one risky line.',
    whyItMatters:
      'A single unsafe shortcut can let attackers sneak commands into a database, steal passwords left in plain sight, or open private files.',
    yourGoal:
      'Spot the one risky line, compare the three plain-English fix options, and apply the safest replacement.',
    availableActions: [
      { label: 'Code Line', description: 'Click the line that looks unsafe or mixes raw input.' },
      { label: 'CODE CLUE', description: 'Reveal a gentle tip if you want extra help.' },
      { label: 'Fix Cards (Step 2)', description: 'Click any fix to preview the change inline.' },
      { label: 'APPLY SAFE FIX', description: 'Submit both your selected line and safe fix.' },
    ],
    wrongDecisionConsequence:
      'Picking the wrong line leaves the real flaw open, and picking a weak fix leaves a backdoor behind. Either mistake costs 1 shield — and we show you exactly why the right fix is safer.',
    howToPlay: [
      'Read what the little feature does at the top.',
      'Click the line in the box that looks risky or mixes raw user input directly in.',
      'Click each of the 3 fix cards below to preview how it changes that line.',
      'Press APPLY SAFE FIX when you have picked both the risky line and the safest fix.',
    ],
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
      'NEMO pulls facts from several saved notes before answering questions. Some notes are trustworthy, some are simply old, some need a human double-check, and a few were secretly tampered with.',
    whyItMatters:
      'If NEMO remembers altered or false rules, it will keep giving bad or dangerous advice over and over until someone cleans up its memory.',
    yourGoal:
      'Check each note’s date, source, and digital seal — then choose the right action for each note without running out of your Action Budget.',
    availableActions: [
      { label: 'KEEP (0 credits)', description: 'Leave trustworthy, up-to-date notes as-is.' },
      { label: 'FLAG (1 credit)', description: 'Mark an unconfirmed or conflicting draft.' },
      { label: 'QUARANTINE (1 credit)', description: 'Isolate tampered or malicious fake notes.' },
      { label: 'REPLACE (1 credit)', description: 'Swap an old note with its newer verified copy.' },
      { label: 'SAVE CLEAN MEMORY', description: 'Submit your cleaned-up knowledge base.' },
    ],
    wrongDecisionConsequence:
      'Keeping a tampered note lets bad data poison NEMO’s answers, and quarantining a good note removes real facts. Mistakes cost 1 shield and break down each note’s status afterward.',
    howToPlay: [
      'Check each note’s date, source, trust badge, and seal (SEAL: VALID vs. SEAL: BROKEN!).',
      'Click a note card to expand its full audit note and see if a newer copy exists.',
      'Use KEEP (free), FLAG, REPLACE, or QUARANTINE while watching your Action Budget.',
      'Press SAVE CLEAN MEMORY when every note looks sorted.',
    ],
    startLabel: 'Start Mission 5',
  },
  boss: {
    missionId: 'boss',
    accent: 'red',
    conceptBadge: 'Final Showdown',
    conceptTerm: 'THE GHOST PROTOCOL',
    conceptExplanation:
      'A combined five-part challenge that brings together every everyday safety habit you learned across Missions 1 through 5.',
    whatsHappening:
      'THE GHOST is throwing everything at NEMO at once — a hidden-instruction email, an AI helper with too much access, a fake commander video call, a risky shortcut in code, and tampered recovery notes.',
    whyItMatters:
      'Real online safety isn’t one magic button — it’s combining good habits: read closely, limit access, double-check urgent messages, fix risky shortcuts, and trust verified sources.',
    yourGoal:
      'Stop all 5 attack rounds, keep NEMO’s System Integrity above 0%, and push THE GHOST’s threat meter down.',
    availableActions: [
      { label: 'Mission Controls', description: 'Same exact tools you practiced in Missions 1–5.' },
      { label: 'HEAL NEMO', description: 'Restore +22% health and reduce threat by 6%.' },
      { label: 'PAUSE TIMER', description: 'Freeze the countdown for 12s during timed rounds.' },
      { label: 'Hint', description: 'Get a friendly reminder anytime you need one.' },
    ],
    wrongDecisionConsequence:
      'Each mistake lets THE GHOST damage NEMO’s core integrity and push the threat meter closer to 100%. If integrity hits 0% or threat reaches 100%, NEMO falls — but you can retry immediately!',
    howToPlay: [
      'Rounds 1 & 2 let you work carefully without a rush timer.',
      'Rounds 3, 4 & 5 are timed — use PAUSE TIMER if you need breathing room.',
      'Use HEAL NEMO if your health gets low.',
      'Every round uses the exact same controls you already practiced!',
    ],
    startLabel: 'Enter Final Challenge',
  },
};
