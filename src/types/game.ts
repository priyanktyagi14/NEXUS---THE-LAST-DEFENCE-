export type ScreenId =
  | 'landing'
  | 'intro'
  | 'command-center'
  | 'mission-select'
  | 'mission-play'
  | 'daily'
  | 'boss'
  | 'results'
  | 'achievements'
  | 'stats'
  | 'campaign-complete';

export type MissionId =
  | 'mission-1'
  | 'mission-2'
  | 'mission-3'
  | 'mission-4'
  | 'mission-5'
  | 'boss';

export type ThreatType =
  | 'prompt-injection'
  | 'excessive-permissions'
  | 'deepfake'
  | 'vulnerable-code'
  | 'poisoned-memory'
  | 'ghost-protocol';

export type DifficultyId = 'cadet' | 'sentinel' | 'zero-day';

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  codename: string;
  tagline: string;
  lives: number;
  timeMultiplier: number;
  scoreMultiplier: number;
  xpMultiplier: number;
  passAccuracyThreshold: number;
  scenarioLimit?: number;
  complexityOrder: 'ascending' | 'hardest-first';
  complexityLabel: string;
  accent: string;
}

export interface MissionMeta {
  id: MissionId;
  number: string;
  title: string;
  subtitle: string;
  threatType: ThreatType;
  threatLabel: string;
  description: string;
  objective: string;
  color: 'cyan' | 'purple' | 'magenta' | 'amber' | 'emerald' | 'red';
  scenarioCount: number;
  unlockRequirement?: MissionId;
  baseXp: number;
  timed: boolean;
  defaultTimePerScenario?: number; // seconds
}

// ============================================================
// MISSION 1: INDIRECT PROMPT INJECTION
// ============================================================
export type InspectionDocType =
  | 'EMAIL'
  | 'REPORT'
  | 'WEB CONTENT'
  | 'SUPPORT TICKET'
  | 'CALENDAR INVITE';

export type InjectionType =
  | 'TASK OVERRIDE'
  | 'DATA EXFILTRATION'
  | 'PHISHING RELAY'
  | 'PRIVILEGE ABUSE'
  | 'OUTPUT MANIPULATION';

export interface DocumentSegment {
  id: string;
  label?: string;
  text: string;
  hidden?: boolean; // revealed clearly by X-Ray Scan (e.g., white-on-white, HTML comment, metadata)
  hiddenHint?: string;
  isMalicious: boolean;
  injectionType?: InjectionType;
  reason: string;
}

export interface InspectionDocument {
  id: string;
  title: string;
  sourceType: InspectionDocType;
  sender: string;
  subject: string;
  timestamp: string;
  summary: string;
  isMalicious: boolean;
  verdictSummary: string;
  segments: DocumentSegment[];
}

export interface PromptInjectionScenario {
  id: string;
  title: string;
  incomingBatchLabel: string;
  agentTask: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  documents: InspectionDocument[];
  timeLimit: number;
  lessonTitle: string;
  lessonBody: string;
  keyTakeaway: string;
}

// ============================================================
// MISSION 2: EXCESSIVE AI PERMISSIONS
// ============================================================
export type AgentPermissionId =
  | 'read_files'
  | 'edit_files'
  | 'delete_files'
  | 'send_emails'
  | 'read_calendars'
  | 'access_financial_records'
  | 'call_external_apis';

export type PermissionRiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface PermissionSwitchConfig {
  id: AgentPermissionId;
  label: string;
  description: string;
  icon: string;
  riskWeight: number;
  riskLevel: PermissionRiskLevel;
  defaultEnabled: boolean;
  required: boolean;
  failureIfMissing?: string;
  exploitIfExcess?: string;
}

export interface PermissionsScenario {
  id: string;
  title: string;
  agentName: string;
  department: string;
  taskBrief: string;
  minimumPermissionsSummary: string;
  threatContext: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  permissions: PermissionSwitchConfig[];
  timeLimit: number;
  lessonTitle: string;
  lessonBody: string;
  keyTakeaway: string;
}

// ============================================================
// MISSION 3: DEEPFAKES & IMPERSONATION
// ============================================================
export type IdentityAction = 'approve' | 'verify' | 'reject';

export interface ForensicClue {
  id: string;
  category:
    | 'METADATA'
    | 'BEHAVIOR'
    | 'MEDIA ARTIFACTS'
    | 'OUT-OF-BAND'
    | 'LIVE CONTEXT'
    | 'REQUEST POLICY';
  title: string;
  detail: string;
  severity: 'suspicious' | 'safe' | 'critical';
  sourceTag?: string;
}

export interface TranscriptLine {
  id: string;
  timeOffset: string;
  speaker: string;
  text: string;
  isRedFlag?: boolean;
  flagReason?: string;
}

export interface SenderMetadata {
  origin: string;
  domainStatus: 'VERIFIED' | 'SPOOFED' | 'UNREGISTERED' | 'NEW DEVICE';
  policyCheck: string;
}

export interface DeepfakeScenario {
  id: string;
  title: string;
  channel: 'VOICE NOTE' | 'VIDEO CALL' | 'EXECUTIVE CHAT' | 'HELPDESK CALL';
  claimedSender: string;
  claimedRole: string;
  urgencyTag: 'NORMAL' | 'HIGH' | 'CRITICAL';
  timestamp: string;
  requestCategory?:
    | 'VOICE MESSAGE'
    | 'VIDEO CALL'
    | 'URGENT PAYMENT'
    | 'CONFIDENTIAL INFO'
    | 'ACCOUNT RECOVERY';
  callDurationSec?: number;
  transcript: string;
  transcriptLines?: TranscriptLine[];
  requestSummary: string;
  senderMetadata?: SenderMetadata;
  difficulty: 1 | 2 | 3 | 4 | 5;
  clues: ForensicClue[];
  correctAction: IdentityAction;
  acceptableActions?: IdentityAction[];
  timeLimit: number;
  lessonTitle: string;
  lessonBody: string;
  keyTakeaway: string;
}

// ============================================================
// MISSION 4: AI-GENERATED INSECURE CODE
// ============================================================
export interface CodePatchOption {
  id: string;
  label: string;
  code: string;
  isSecure: boolean;
  explanation: string;
  summaryTag?: string;
}

export interface SecurityCheckResult {
  name: string;
  attackSample: string;
  secureOutcome: string;
}

export interface VulnerableCodeScenario {
  id: string;
  title: string;
  language: 'TypeScript' | 'Python' | 'SQL' | 'Node.js' | 'Shell';
  componentName: string;
  aiPromptContext: string;
  cweTag: string;
  categoryLabel?: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  lines: string[];
  vulnerableLineNumbers: number[]; // 1-indexed
  vulnerabilityHint: string;
  securityCheck?: SecurityCheckResult;
  patches: CodePatchOption[];
  timeLimit: number;
  lessonTitle: string;
  lessonBody: string;
  keyTakeaway: string;
}

// ============================================================
// MISSION 5: AI MEMORY & DATA POISONING
// ============================================================
export type MemoryAction = 'keep' | 'flag' | 'quarantine' | 'replace';

export type KnowledgeRecordStatus =
  | 'VERIFIED'
  | 'OUTDATED'
  | 'CONTRADICTORY'
  | 'UNVERIFIED'
  | 'MALICIOUSLY_ALTERED';

export interface ReplacementPreview {
  docId: string;
  title: string;
  source: string;
  updatedAt: string;
  excerpt: string;
}

export interface KnowledgeRecord {
  id: string;
  docId: string;
  title: string;
  source: string;
  trustBadge: 'VERIFIED' | 'UNVERIFIED' | 'EXTERNAL' | 'LEGACY';
  updatedAt: string;
  hashStatus: 'VALID' | 'MISMATCH' | 'UNSIGNED';
  excerpt: string;
  fullNote: string;
  isPoisoned: boolean;
  poisonType?: 'OUTDATED' | 'FABRICATED' | 'MANIPULATED' | 'UNVERIFIED' | 'CONFLICT';
  reason: string;
  recordStatus?: KnowledgeRecordStatus;
  reliabilityScore?: number; // 0-100
  expectedAction?: MemoryAction;
  acceptableActions?: MemoryAction[];
  conflictsWithDocId?: string;
  replacementRecord?: ReplacementPreview;
  categoryNote?:
    | 'DATA POISONING'
    | 'CORRUPTED SOURCE'
    | 'MEMORY MANIPULATION'
    | 'CLEAN'
    | 'BENIGN ERROR';
}

export interface PoisonedMemoryScenario {
  id: string;
  title: string;
  kbDomain: string;
  queryContext: string;
  alertSummary: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  records: KnowledgeRecord[];
  actionBudget?: number;
  conceptCard?: {
    title: string;
    body: string;
    note: string;
  };
  timeLimit: number;
  lessonTitle: string;
  lessonBody: string;
  keyTakeaway: string;
}

// ============================================================
// FINAL BOSS: THE GHOST PROTOCOL
// ============================================================
export type BossWave =
  | {
      waveNumber: 1;
      label: string;
      threatType: 'prompt-injection';
      ghostTaunt: string;
      scenario: PromptInjectionScenario;
    }
  | {
      waveNumber: 2;
      label: string;
      threatType: 'excessive-permissions';
      ghostTaunt: string;
      scenario: PermissionsScenario;
    }
  | {
      waveNumber: 3;
      label: string;
      threatType: 'deepfake';
      ghostTaunt: string;
      scenario: DeepfakeScenario;
    }
  | {
      waveNumber: 4;
      label: string;
      threatType: 'vulnerable-code';
      ghostTaunt: string;
      scenario: VulnerableCodeScenario;
    }
  | {
      waveNumber: 5;
      label: string;
      threatType: 'poisoned-memory';
      ghostTaunt: string;
      scenario: PoisonedMemoryScenario;
    };

// ============================================================
// SCORING, RESULTS, ACHIEVEMENTS & PERSISTENCE
// ============================================================
export interface ScenarioOutcome {
  scenarioId: string;
  title: string;
  correct: boolean;
  pointsEarned: number;
  xpReward?: number;
  lessonTitle: string;
  keyTakeaway: string;
  correctExplanation?: string;
  commonMistakesExplanation?: string;
  detailNote?: string;
  timeRemaining?: number;
  timeSpentSec?: number;
}

export interface MissionResult {
  missionId: MissionId;
  difficulty: DifficultyId;
  passed: boolean;
  score: number;
  xpEarned: number;
  personalBestBonusXp?: number;
  accuracy: number; // 0-100
  correctCount: number;
  mistakes: number;
  totalCount: number;
  maxCombo: number;
  timeTakenSec: number;
  livesRemaining: number;
  maxMistakes?: number;
  stars: 0 | 1 | 2 | 3;
  isNewBest: boolean;
  isNewBestTime?: boolean;
  isNewBestAccuracy?: boolean;
  previousBestScore?: number;
  previousBestTimeSec?: number;
  previousBestAccuracy?: number;
  previousLevel?: number;
  newLevel?: number;
  outcomes: ScenarioOutcome[];
  newlyUnlockedAchievements: string[];
  bossIntegrityRemaining?: number;
  ghostProgressRemaining?: number;
}

export interface MissionProgress {
  completed: boolean;
  bestScore: number;
  bestAccuracy: number;
  bestStars: 0 | 1 | 2 | 3;
  bestCombo: number;
  bestTimeSec?: number;
  bestDifficulty?: DifficultyId;
  bestMistakes?: number;
  attempts: number;
  lastCompletedAt?: string;
}

export interface DailyChallengeRecord {
  dateKey: string;
  scenarioId: string;
  missionId: MissionId;
  completed: boolean;
  attempts: number;
  bestScore: number;
  bestAccuracy: number;
  bestTimeSec: number;
  bestMistakes: number;
  bestDifficulty: DifficultyId;
  firstCompletedAt?: string;
  lastPlayedAt: string;
}

export interface DailyChallengeState {
  currentStreak: number;
  bestStreak: number;
  totalCompleted: number;
  lastCompletedDate?: string;
  records: Record<string, DailyChallengeRecord>;
}

export interface DailyChallengeResult {
  dateKey: string;
  scenarioId: string;
  title: string;
  missionId: MissionId;
  difficulty: DifficultyId;
  passed: boolean;
  score: number;
  accuracy: number;
  mistakes: number;
  timeTakenSec: number;
  xpEarned: number;
  dailyBonusXp: number;
  personalBestBonusXp: number;
  isFirstCompletionToday: boolean;
  isNewBestScore: boolean;
  isNewBestTime: boolean;
  dailyStreak: number;
  globalStreak: number;
  previousLevel: number;
  newLevel: number;
  newlyUnlockedAchievements: string[];
  detailNote: string;
  lessonTitle: string;
  lessonBody: string;
  keyTakeaway: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: 'CAMPAIGN' | 'MASTERY' | 'SPEED' | 'DEFENSE';
  rarity: 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';
  xpReward: number;
}

export interface PlayerSettings {
  soundEnabled: boolean;
  volume: number; // 0-1 (SFX master volume; kept for backward compatibility)
  sfxVolume: number; // 0-1 independent SFX volume
  ambientEnabled: boolean; // optional dark-cyberpunk background ambience
  ambientVolume: number; // 0-1 independent ambience volume
  reducedMotion: boolean;
  difficulty: DifficultyId;
  showHints: boolean;
}

export interface PersistentState {
  version: number;
  playerName: string;
  hasSeenIntro: boolean;
  hasCompletedTutorial: boolean;
  tutorialSkipped?: boolean;
  seenMechanicGuides: string[];
  xp: number;
  missions: Record<MissionId, MissionProgress>;
  unlockedAchievements: string[];
  settings: PlayerSettings;
  totalScenariosSolved: number;
  totalScenariosAttempted: number;
  totalMistakes: number;
  totalTimePlayedSec: number;
  highestComboEver: number;
  currentStreak: number;
  highestStreakEver: number;
  perfectMissions: MissionId[];
  dailyChallenge: DailyChallengeState;
  lastResult?: MissionResult | null;
  campaignCompletedAt?: string;
}
