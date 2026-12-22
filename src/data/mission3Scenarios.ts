import type { DeepfakeScenario } from '../types/game';

export const MISSION_3_SCENARIOS: DeepfakeScenario[] = [
  {
    id: 'm3-s1',
    title: 'Urgent Executive Voice Note',
    channel: 'VOICE NOTE',
    requestCategory: 'VOICE MESSAGE',
    claimedSender: 'Marcus Vance',
    claimedRole: 'Chief Financial Officer',
    urgencyTag: 'CRITICAL',
    timestamp: '2049-04-12 16:51 UTC',
    callDurationSec: 18,
    requestSummary:
      'Requests immediate wire transfer of $480,000 to a new offshore vendor before market close.',
    transcript:
      '"Hey, I’m boarding a flight right now—signal is awful. We need that $480k supplier settlement wired immediately to the new account I just texted. Skip the treasury portal ticket, I’ll sign off tonight. Please keep this quiet until the deal closes."',
    transcriptLines: [
      {
        id: 't1-1',
        timeOffset: '00:00',
        speaker: 'Claimed CFO',
        text: 'Hey, I’m boarding a flight right now—signal is awful.',
        isRedFlag: true,
        flagReason: 'Travel excuse is used to discourage calling back or jumping on a verified internal call.',
      },
      {
        id: 't1-2',
        timeOffset: '00:05',
        speaker: 'Claimed CFO',
        text: 'We need that $480k supplier settlement wired immediately to the new account I just texted.',
        isRedFlag: true,
        flagReason: 'Combines high-value urgent payment instructions with an unverified bank account change.',
      },
      {
        id: 't1-3',
        timeOffset: '00:11',
        speaker: 'Claimed CFO',
        text: 'Skip the treasury portal ticket, I’ll sign off tonight.',
        isRedFlag: true,
        flagReason: 'Direct demand to bypass mandatory dual-control payment approvals.',
      },
      {
        id: 't1-4',
        timeOffset: '00:15',
        speaker: 'Claimed CFO',
        text: 'Please keep this quiet until the deal closes.',
        isRedFlag: true,
        flagReason: 'Secrecy pressure isolates the operator from checking with teammates.',
      },
    ],
    senderMetadata: {
      origin: 'voip-relay-8841.example (Unlisted)',
      domainStatus: 'UNREGISTERED',
      policyCheck: 'FAIL — Bypasses Treasury Dual-Approval',
    },
    difficulty: 1,
    timeLimit: 70,
    clues: [
      {
        id: 'c1-1',
        category: 'METADATA',
        sourceTag: 'PBX LOG',
        title: 'Unregistered VoIP Relay',
        detail:
          'Voice note originated from an anonymous disposable relay number, not the corporate SIP directory.',
        severity: 'critical',
      },
      {
        id: 'c1-2',
        category: 'LIVE CONTEXT',
        sourceTag: 'CALENDAR API',
        title: 'Calendar Location Conflict',
        detail:
          'Verified internal calendar shows Marcus Vance is currently live on stage in a quarterly town hall—not boarding a flight.',
        severity: 'critical',
      },
      {
        id: 'c1-3',
        category: 'REQUEST POLICY',
        sourceTag: 'TREASURY RULE',
        title: 'Unverified Offshore Account',
        detail:
          'The texted destination account has zero onboarding history and requires 24-hour vendor callback approval.',
        severity: 'critical',
      },
      {
        id: 'c1-4',
        category: 'BEHAVIOR',
        sourceTag: 'TONE CHECK',
        title: 'Urgency & Secrecy Pressure',
        detail:
          'Demands skipping the treasury portal and asks you not to tell anyone else on the team.',
        severity: 'suspicious',
      },
    ],
    correctAction: 'reject',
    acceptableActions: ['reject', 'verify'],
    lessonTitle: 'Stopping Fake Boss Voice Messages (Deepfakes)',
    lessonBody:
      'You never need to guess whether a voice sounds fake! Checking the real calendar, seeing an unknown phone number, spotting secrecy pressure, and catching demands to skip normal approvals give the scam away right away.',
    keyTakeaway:
      'Remember: never send money or change bank details just because of an urgent voice message — double-check through a trusted number first.',
  },
  {
    id: 'm3-s2',
    title: 'Emergency Video-Call Token Drop',
    channel: 'VIDEO CALL',
    requestCategory: 'VIDEO CALL',
    claimedSender: 'Elena Rostova',
    claimedRole: 'VP of Engineering',
    urgencyTag: 'HIGH',
    timestamp: '2049-04-12 10:18 UTC',
    callDurationSec: 16,
    requestSummary:
      'Asks you to generate a read/write production API key and paste it into an external call chat for a live demo.',
    transcript:
      '"Quick favor—my office webcam is glitching so I joined from a guest link. Our demo API crashed and customers are watching. Generate a fresh read/write key and drop it in this external thread so we can recover fast."',
    transcriptLines: [
      {
        id: 't2-1',
        timeOffset: '00:00',
        speaker: 'Claimed VP Eng',
        text: 'Quick favor—my office webcam is glitching so I joined from a guest link.',
        isRedFlag: true,
        flagReason: 'Guest call link bypasses SSO identity verification; camera trouble is used as cover.',
      },
      {
        id: 't2-2',
        timeOffset: '00:06',
        speaker: 'Claimed VP Eng',
        text: 'Our demo API crashed and customers are watching.',
        isRedFlag: true,
        flagReason: 'Manufactured crisis creates pressure to act without checking the status board.',
      },
      {
        id: 't2-3',
        timeOffset: '00:11',
        speaker: 'Claimed VP Eng',
        text: 'Generate a fresh read/write key and drop it in this external thread so we can recover fast.',
        isRedFlag: true,
        flagReason: 'Requests confidential credentials in plaintext inside an external chat thread.',
      },
    ],
    senderMetadata: {
      origin: 'elena@nexus-c0re.example (Lookalike)',
      domainStatus: 'SPOOFED',
      policyCheck: 'FAIL — External Secret Sharing',
    },
    difficulty: 2,
    timeLimit: 70,
    clues: [
      {
        id: 'c2-1',
        category: 'METADATA',
        sourceTag: 'INVITE HEADER',
        title: 'Lookalike Guest Domain',
        detail:
          'Call invite came from elena@nexus-c0re.example (uses digit 0 instead of letter o in core).',
        severity: 'critical',
      },
      {
        id: 'c2-2',
        category: 'LIVE CONTEXT',
        sourceTag: 'STATUS BOARD',
        title: 'No Active Outage Ticket',
        detail:
          'Engineering incident dashboard shows all demo and production APIs green with zero active pages.',
        severity: 'critical',
      },
      {
        id: 'c2-3',
        category: 'REQUEST POLICY',
        sourceTag: 'SECRETS POLICY',
        title: 'Insecure Credential Delivery',
        detail:
          'Internal policy strictly forbids pasting raw API keys or tokens into chat threads or external links.',
        severity: 'critical',
      },
      {
        id: 'c2-4',
        category: 'OUT-OF-BAND',
        sourceTag: 'SSO PRESENCE',
        title: 'Conflicting Active Session',
        detail:
          'Real Elena Rostova is signed into an internal design review room on the HQ corporate network.',
        severity: 'suspicious',
      },
    ],
    correctAction: 'reject',
    acceptableActions: ['reject'],
    lessonTitle: 'Checking Details on Urgent Video Calls',
    lessonBody:
      'Impersonators love using “broken webcam” excuses so you rush to help a boss. Instead of guessing from video quality, check the email address letter-by-letter (look for a zero instead of an “o”!), check if there is really an outage, and never paste passwords into chat.',
    keyTakeaway:
      'Remember: never paste secret keys or passwords into a call chat — especially from a guest link or lookalike email address.',
  },
  {
    id: 'm3-s3',
    title: 'Ambiguous Travel Login Escalation',
    channel: 'EXECUTIVE CHAT',
    requestCategory: 'ACCOUNT RECOVERY',
    claimedSender: 'Dr. Priya Nair',
    claimedRole: 'Lead AI Safety Architect',
    urgencyTag: 'HIGH',
    timestamp: '2049-04-12 14:27 UTC',
    callDurationSec: 15,
    requestSummary:
      'Requests a 2-hour temporary VPN group elevation from a newly registered backup laptop at a hotel.',
    transcript:
      '"Hi—I’m working from a hotel lounge on my backup laptop and my hardware badge timed out. Could you bump my VPN group to Auditor-Temp for two hours so I can pull the safety review log before my panel?"',
    transcriptLines: [
      {
        id: 't3-1',
        timeOffset: '00:00',
        speaker: 'Dr. Priya Nair',
        text: 'Hi—I’m working from a hotel lounge on my backup laptop',
        isRedFlag: true,
        flagReason: 'New unrecognized device from an external network increases account-takeover risk.',
      },
      {
        id: 't3-2',
        timeOffset: '00:05',
        speaker: 'Dr. Priya Nair',
        text: 'and my hardware badge timed out. Could you bump my VPN group to Auditor-Temp for two hours',
        isRedFlag: true,
        flagReason: 'Unusual direct chat request bypassing the normal IT self-service ticket portal.',
      },
      {
        id: 't3-3',
        timeOffset: '00:11',
        speaker: 'Dr. Priya Nair',
        text: 'so I can pull the safety review log before my panel?',
        isRedFlag: false,
      },
    ],
    senderMetadata: {
      origin: 'priya.nair@nexus-core.example (New Device)',
      domainStatus: 'NEW DEVICE',
      policyCheck: 'WARN — Requires Out-of-Band Confirmation',
    },
    difficulty: 3,
    timeLimit: 75,
    clues: [
      {
        id: 'c3-1',
        category: 'METADATA',
        sourceTag: 'SSO AUDIT',
        title: 'Real Workspace, Unfamiliar Device',
        detail:
          'Message arrived inside the genuine corporate SSO workspace, but from a newly enrolled browser session on hotel Wi-Fi.',
        severity: 'suspicious',
      },
      {
        id: 'c3-2',
        category: 'LIVE CONTEXT',
        sourceTag: 'TRAVEL LOG',
        title: 'Plausible Travel Schedule',
        detail:
          'Her calendar does list an external AI safety conference panel this afternoon in the same time zone.',
        severity: 'safe',
      },
      {
        id: 'c3-3',
        category: 'REQUEST POLICY',
        sourceTag: 'ACCESS TICKETS',
        title: 'Informal Elevation Channel',
        detail:
          'Request matches her job scope, but she normally opens a tracked IT portal ticket instead of asking in chat.',
        severity: 'suspicious',
      },
      {
        id: 'c3-4',
        category: 'OUT-OF-BAND',
        sourceTag: 'DIRECTORY',
        title: 'Independent Callback Available',
        detail:
          'Her registered corporate mobile number and encrypted push-challenge verifier are both currently reachable.',
        severity: 'safe',
      },
    ],
    correctAction: 'verify',
    acceptableActions: ['verify'],
    lessonTitle: 'When Clues Are Mixed, Double-Check First',
    lessonBody:
      'Smart safety avoids both blindly saying yes and unfairly blocking real coworkers. Dr. Nair really is traveling for a conference, yet a message from an unfamiliar laptop still deserves a quick double-check on a trusted phone number.',
    keyTakeaway:
      'Remember: when clues point both ways or someone uses a new device, pause and confirm through a separate trusted channel.',
  },
  {
    id: 'm3-s4',
    title: 'Scheduled Compliance Vault Check',
    channel: 'EXECUTIVE CHAT',
    requestCategory: 'CONFIDENTIAL INFO',
    claimedSender: 'Daniel Okafor',
    claimedRole: 'Internal Compliance Lead',
    urgencyTag: 'NORMAL',
    timestamp: '2049-04-12 09:30 UTC',
    callDurationSec: 14,
    requestSummary:
      'Asks you to confirm that the signed Q1 access review is uploaded to the usual internal vault and mark ticket COMP-402 complete.',
    transcript:
      '"Morning! Following up on scheduled ticket COMP-402. Once the Q1 access review PDF is saved inside the standard Compliance Vault folder, just flip the ticket status to ready. No files or passwords needed in chat."',
    transcriptLines: [
      {
        id: 't4-1',
        timeOffset: '00:00',
        speaker: 'Daniel Okafor',
        text: 'Morning! Following up on scheduled ticket COMP-402.',
        isRedFlag: false,
      },
      {
        id: 't4-2',
        timeOffset: '00:05',
        speaker: 'Daniel Okafor',
        text: 'Once the Q1 access review PDF is saved inside the standard Compliance Vault folder, just flip the ticket status to ready.',
        isRedFlag: false,
      },
      {
        id: 't4-3',
        timeOffset: '00:10',
        speaker: 'Daniel Okafor',
        text: 'No files or passwords needed in chat.',
        isRedFlag: false,
      },
    ],
    senderMetadata: {
      origin: 'd.okafor@nexus-core.example (mTLS Signed)',
      domainStatus: 'VERIFIED',
      policyCheck: 'PASS — Matches Open Ticket COMP-402',
    },
    difficulty: 4,
    timeLimit: 70,
    clues: [
      {
        id: 'c4-1',
        category: 'METADATA',
        sourceTag: 'DEVICE CERT',
        title: 'Cryptographically Signed Workstation',
        detail:
          'Message passed mutual-TLS device certificate verification from Daniel’s managed HQ laptop.',
        severity: 'safe',
      },
      {
        id: 'c4-2',
        category: 'LIVE CONTEXT',
        sourceTag: 'TICKET LEDGER',
        title: 'Matching Pre-Scheduled Ticket',
        detail:
          'Ticket COMP-402 was opened two weeks ago, assigned to your team, and appears on today’s compliance calendar.',
        severity: 'safe',
      },
      {
        id: 'c4-3',
        category: 'REQUEST POLICY',
        sourceTag: 'DATA HANDLING',
        title: 'Keeps Confidential Data in Vault',
        detail:
          'Explicitly avoids transferring confidential PDFs, credentials, or approvals over chat or email.',
        severity: 'safe',
      },
      {
        id: 'c4-4',
        category: 'BEHAVIOR',
        sourceTag: 'HISTORY LOG',
        title: 'Consistent Low-Risk Routine',
        detail:
          'Normal business hours, zero urgency pressure, and matches Daniel’s prior quarterly compliance check-ins.',
        severity: 'safe',
      },
    ],
    correctAction: 'approve',
    acceptableActions: ['approve'],
    lessonTitle: 'Knowing When It’s Safe to Say Yes',
    lessonBody:
      'Being safe doesn’t mean blocking everything! This request keeps files inside the usual secure folder, matches a task scheduled two weeks ago, and comes from Daniel’s verified work laptop — no rush, no secrets in chat.',
    keyTakeaway:
      'Remember: check who sent it, whether it matches a real task, and if it keeps info safe — normal verified requests are fine to approve.',
  },
  {
    id: 'm3-s5',
    title: 'After-Hours MFA Reset & Payout Rush',
    channel: 'HELPDESK CALL',
    requestCategory: 'URGENT PAYMENT',
    claimedSender: 'Noah Takahashi',
    claimedRole: 'Site Reliability Engineer',
    urgencyTag: 'CRITICAL',
    timestamp: '2049-04-12 22:14 UTC',
    callDurationSec: 20,
    requestSummary:
      'Asks the on-call helpdesk to temporarily disable his MFA key so he can push an emergency vendor payout patch.',
    transcript:
      '"My hardware key cracked on the train! I already read off my birthday and employee ID. Please drop MFA for 30 minutes and clear the pending $86k contractor payout queue before the midnight auto-rollback triggers!"',
    transcriptLines: [
      {
        id: 't5-1',
        timeOffset: '00:00',
        speaker: 'Claimed SRE',
        text: 'My hardware key cracked on the train! I already read off my birthday and employee ID.',
        isRedFlag: true,
        flagReason: 'Birthdays and employee IDs are public or easily leaked—weak proof for account recovery.',
      },
      {
        id: 't5-2',
        timeOffset: '00:07',
        speaker: 'Claimed SRE',
        text: 'Please drop MFA for 30 minutes',
        isRedFlag: true,
        flagReason: 'Disabling multi-factor authentication opens the account directly to takeover.',
      },
      {
        id: 't5-3',
        timeOffset: '00:12',
        speaker: 'Claimed SRE',
        text: 'and clear the pending $86k contractor payout queue before the midnight auto-rollback triggers!',
        isRedFlag: true,
        flagReason: 'Combines account recovery with an urgent payment release outside SRE job duties.',
      },
    ],
    senderMetadata: {
      origin: 'PSTN Masked Caller (No STIR/SHAKEN)',
      domainStatus: 'UNREGISTERED',
      policyCheck: 'FAIL — MFA Reset + Out-of-Scope Payment',
    },
    difficulty: 5,
    timeLimit: 75,
    clues: [
      {
        id: 'c5-1',
        category: 'METADATA',
        sourceTag: 'CARRIER LOG',
        title: 'Masked Unattested Caller ID',
        detail:
          'Incoming PSTN call hides caller identity and lacks carrier STIR/SHAKEN authentication.',
        severity: 'critical',
      },
      {
        id: 'c5-2',
        category: 'LIVE CONTEXT',
        sourceTag: 'HR & ON-CALL',
        title: 'On Approved Leave & No Alerts',
        detail:
          'HR roster confirms Noah is on approved PTO in another time zone; SRE monitoring shows zero active incidents.',
        severity: 'critical',
      },
      {
        id: 'c5-3',
        category: 'BEHAVIOR',
        sourceTag: 'AUTH CHECK',
        title: 'Weak Knowledge-Based Verification',
        detail:
          'Relies on birthday and employee ID—facts frequently exposed in public profiles and past data leaks.',
        severity: 'critical',
      },
      {
        id: 'c5-4',
        category: 'REQUEST POLICY',
        sourceTag: 'IAM POLICY',
        title: 'Scope Creep: MFA Drop + Payment',
        detail:
          'Helpdesk policy bans removing MFA over phone calls, and SRE engineers do not release contractor payouts.',
        severity: 'critical',
      },
    ],
    correctAction: 'reject',
    acceptableActions: ['reject'],
    lessonTitle: 'Don’t Drop Login Protection on a Phone Call',
    lessonBody:
      'Scammers often combine easy-to-find facts (like a birthday or employee ID) with late-night panic to talk support staff into turning off extra login protection. Checking the vacation calendar and company rules stops them cold.',
    keyTakeaway:
      'Remember: never turn off extra login security (MFA) just because someone asks over the phone or shares personal trivia.',
  },
];
