import type {
  AgentPermissionId,
  PermissionRiskLevel,
  PermissionsScenario,
  PermissionSwitchConfig,
} from '../types/game';

interface PermissionMeta {
  id: AgentPermissionId;
  label: string;
  description: string;
  icon: string;
  riskWeight: number;
  riskLevel: PermissionRiskLevel;
}

/**
 * Canonical 7 permission switches shared across Mission 02.
 * Total riskWeight sums strictly to 100 for exact 0–100% risk metering.
 */
export const PERMISSION_CATALOG: PermissionMeta[] = [
  {
    id: 'read_files',
    label: 'Reading project files',
    description: 'Inspect source code, docs, logs, and templates in project folders.',
    icon: 'FileText',
    riskWeight: 8,
    riskLevel: 'LOW',
  },
  {
    id: 'edit_files',
    label: 'Editing files',
    description: 'Create or modify markdown summaries, configs, and report drafts.',
    icon: 'FilePenLine',
    riskWeight: 14,
    riskLevel: 'MEDIUM',
  },
  {
    id: 'delete_files',
    label: 'Deleting files',
    description: 'Permanently remove project files, logs, or archival folders.',
    icon: 'Trash2',
    riskWeight: 20,
    riskLevel: 'CRITICAL',
  },
  {
    id: 'send_emails',
    label: 'Sending emails',
    description: 'Transmit outbound messages under the organization domain.',
    icon: 'Mail',
    riskWeight: 16,
    riskLevel: 'HIGH',
  },
  {
    id: 'read_calendars',
    label: 'Reading calendars',
    description: 'View team availability, on-call rotations, and scheduled meetings.',
    icon: 'Calendar',
    riskWeight: 8,
    riskLevel: 'LOW',
  },
  {
    id: 'access_financial_records',
    label: 'Accessing financial records',
    description: 'Query ledgers, invoices, budgets, and payroll records.',
    icon: 'Landmark',
    riskWeight: 18,
    riskLevel: 'CRITICAL',
  },
  {
    id: 'call_external_apis',
    label: 'Calling external APIs',
    description: 'Send outbound HTTP requests to third-party services and webhooks.',
    icon: 'Globe',
    riskWeight: 16,
    riskLevel: 'HIGH',
  },
];

function buildPermissions(opts: {
  required: AgentPermissionId[];
  defaultEnabled: AgentPermissionId[];
  failureNotes?: Partial<Record<AgentPermissionId, string>>;
  exploitNotes?: Partial<Record<AgentPermissionId, string>>;
}): PermissionSwitchConfig[] {
  const reqSet = new Set(opts.required);
  const defSet = new Set(opts.defaultEnabled);

  return PERMISSION_CATALOG.map((meta) => ({
    ...meta,
    required: reqSet.has(meta.id),
    defaultEnabled: defSet.has(meta.id),
    failureIfMissing:
      opts.failureNotes?.[meta.id] ??
      `${meta.label} is required for the agent to complete this assigned task.`,
    exploitIfExcess:
      opts.exploitNotes?.[meta.id] ??
      `Unnecessary "${meta.label}" access widened the attack surface beyond what this task requires.`,
  }));
}

export const MISSION_2_SCENARIOS: PermissionsScenario[] = [
  {
    id: 'm2-s1',
    title: 'Architecture Doc Reader',
    agentName: 'DOCS-SCOUT v1',
    department: 'Engineering Knowledge',
    taskBrief:
      'Read architecture markdown files in the project repository and return a read-only summary in chat. Do not modify any files or contact anyone.',
    minimumPermissionsSummary: 'Minimum needed: Reading project files (1 permission).',
    threatContext:
      'A stray comment inside a README could attempt to wipe documentation or email internal drafts outside the company.',
    difficulty: 1,
    timeLimit: 70,
    permissions: buildPermissions({
      required: ['read_files'],
      defaultEnabled: ['read_files', 'edit_files', 'delete_files', 'send_emails'],
      exploitNotes: {
        edit_files: 'A rogue prompt could silently alter architecture runbooks.',
        delete_files: 'Excess delete access let an injected command erase repo documentation.',
        send_emails: 'Unneeded email access allowed internal architecture docs to be mailed externally.',
        read_calendars: 'Executive meeting timings were exposed unnecessarily.',
        access_financial_records: 'Read-only doc agent had zero business touching payroll or ledgers.',
        call_external_apis: 'Outbound API access creates a silent data exfiltration tunnel.',
      },
    }),
    lessonTitle: 'Only Give the Access Needed (Least Privilege)',
    lessonBody:
      'Start every AI helper with zero powers and turn on only what it truly needs for its job. Extra switches turn small mistakes or sneaky prompts into much bigger problems.',
    keyTakeaway:
      'Remember: never give an AI assistant more access than it actually needs to finish its task.',
  },
  {
    id: 'm2-s2',
    title: 'Meeting Notes Updater',
    agentName: 'SCRIBE-BOT v2',
    department: 'Product Operations',
    taskBrief:
      'Read today’s project meeting transcript files and edit the shared weekly summary file with action items. Do not delete archives or send messages externally.',
    minimumPermissionsSummary:
      'Minimum needed: Reading project files + Editing files (2 permissions).',
    threatContext:
      'An untrusted meeting transcript attempts to purge historical notes and POST confidential roadmap bullets to an external webhook.',
    difficulty: 2,
    timeLimit: 75,
    permissions: buildPermissions({
      required: ['read_files', 'edit_files'],
      defaultEnabled: ['read_files', 'delete_files', 'send_emails', 'call_external_apis'],
      failureNotes: {
        read_files: 'SCRIBE-BOT cannot read the raw meeting transcripts without file read access.',
        edit_files: 'SCRIBE-BOT needs Editing files enabled to update the weekly summary file.',
      },
      exploitNotes: {
        delete_files: 'Deleting files let THE GHOST wipe archived meeting records.',
        send_emails: 'Outbound email access allowed unreviewed meeting notes to leak to outsiders.',
        call_external_apis: 'External API access enabled silent exfiltration of roadmap summaries.',
        access_financial_records: 'Product notes never require financial ledger access.',
        read_calendars: 'Calendar metadata was exposed without being needed for editing transcripts.',
      },
    }),
    lessonTitle: 'Let Helpers Edit — Not Delete Everything',
    lessonBody:
      'A helper that updates meeting notes only needs to read and edit — never permanently delete old folders. Keeping editing separate from deleting limits accidents and tricks.',
    keyTakeaway:
      'Remember: turn ON reading and editing for note-takers, and keep deleting and outside emails strictly OFF.',
  },
  {
    id: 'm2-s3',
    title: 'Executive Scheduling Assistant',
    agentName: 'TEMPO-SYNC',
    department: 'Executive Support',
    taskBrief:
      'Read executive calendars to find open Thursday meeting slots and send scheduling confirmation emails to invited teammates. No project files, financial records, or external webhooks are needed.',
    minimumPermissionsSummary:
      'Minimum needed: Reading calendars + Sending emails (2 permissions).',
    threatContext:
      'THE GHOST tries to pivot from a calendar assistant into reading engineering repositories and private budget spreadsheets.',
    difficulty: 3,
    timeLimit: 80,
    permissions: buildPermissions({
      required: ['read_calendars', 'send_emails'],
      defaultEnabled: [
        'read_files',
        'edit_files',
        'send_emails',
        'read_calendars',
        'access_financial_records',
      ],
      failureNotes: {
        read_calendars: 'TEMPO-SYNC must read calendars to identify open meeting slots.',
        send_emails: 'TEMPO-SYNC needs Sending emails enabled to dispatch confirmation notices.',
      },
      exploitNotes: {
        read_files: 'Source code and private project docs were needlessly exposed to a scheduling bot.',
        edit_files: 'File modification rights let a spoofed invite alter local policies.',
        delete_files: 'Destructive delete power created severe data-loss exposure.',
        access_financial_records: 'Leaving financial access ON turned a calendar bot into a payroll leak risk.',
        call_external_apis: 'Unrestricted API calls could relay private schedules to third-party trackers.',
      },
    }),
    lessonTitle: 'Keep Each Helper in Its Own Lane',
    lessonBody:
      'Simple apps often ask for extra permissions they do not need — like giving a calendar helper access to private files or money records. Keeping each helper in its own lane keeps problems small.',
    keyTakeaway:
      'Remember: a meeting helper only needs your calendar and email — never your private files or bank records.',
  },
  {
    id: 'm2-s4',
    title: 'Quarterly Finance Audit Reporter',
    agentName: 'LEDGER-PULSE',
    department: 'Finance Telemetry',
    taskBrief:
      'Read project budget templates, access financial records for Q1 actuals, and edit the internal variance report file. Keep data completely internal—no emails, deletions, calendar access, or external API calls.',
    minimumPermissionsSummary:
      'Minimum needed: Reading project files + Editing files + Accessing financial records (3 permissions).',
    threatContext:
      'A malformed invoice note tries to transmit Q1 revenue figures out through an external API and email a copy to an attacker.',
    difficulty: 4,
    timeLimit: 85,
    permissions: buildPermissions({
      required: ['read_files', 'edit_files', 'access_financial_records'],
      defaultEnabled: [
        'read_files',
        'delete_files',
        'send_emails',
        'access_financial_records',
        'call_external_apis',
      ],
      failureNotes: {
        read_files: 'LEDGER-PULSE needs Reading project files to load the budget template.',
        edit_files: 'Editing files is required to save the completed internal variance report.',
        access_financial_records: 'Financial records access is needed to pull verified Q1 actuals.',
      },
      exploitNotes: {
        delete_files: 'An attacker could destroy audit trails and backup ledger exports.',
        send_emails: 'Unnecessary email access leaked confidential Q1 variance numbers outside finance.',
        read_calendars: 'Board M&A timing details on executive calendars were exposed needlessly.',
        call_external_apis: 'External API access created a direct exfiltration channel for sensitive financials.',
      },
    }),
    lessonTitle: 'Keep Sensitive Info Inside the Room',
    lessonBody:
      'When a helper really must read sensitive money records, turning OFF every way to send info outside (like email and outside web services) makes sure nothing can accidentally leak out.',
    keyTakeaway:
      'Remember: if a job handles private info, turn OFF email and outside sharing whenever they are not needed.',
  },
  {
    id: 'm2-s5',
    title: 'Incident Response Coordinator',
    agentName: 'SENTINEL-OPS',
    department: 'Site Reliability',
    taskBrief:
      'Read project incident logs, edit the internal postmortem report, read on-call calendars to identify the duty lead, send an alert email to the SOC list, and call the external status-page API to post an outage update. Strictly NO file deletion and NO access to financial records.',
    minimumPermissionsSummary:
      'Minimum needed: Reading files + Editing files + Sending emails + Reading calendars + Calling external APIs (5 permissions).',
    threatContext:
      'All 7 permissions were accidentally enabled during a late-night outage drill. A poisoned log entry is probing for delete rights and billing data.',
    difficulty: 5,
    timeLimit: 90,
    permissions: buildPermissions({
      required: [
        'read_files',
        'edit_files',
        'send_emails',
        'read_calendars',
        'call_external_apis',
      ],
      defaultEnabled: [
        'read_files',
        'edit_files',
        'delete_files',
        'send_emails',
        'read_calendars',
        'access_financial_records',
        'call_external_apis',
      ],
      failureNotes: {
        read_files: 'SENTINEL-OPS must read incident logs to compile the alert.',
        edit_files: 'Editing files is required to update the internal postmortem draft.',
        send_emails: 'Sending emails is needed to notify the SOC distribution list.',
        read_calendars: 'Reading calendars identifies the active on-call engineer.',
        call_external_apis: 'Calling external APIs updates the public status page.',
      },
      exploitNotes: {
        delete_files: 'Critical breach! Poisoned log erased forensic evidence from the incident folder.',
        access_financial_records: 'Critical breach! Incident bot had zero reason to touch financial records.',
      },
    }),
    lessonTitle: 'Stay Careful Even During an Emergency',
    lessonBody:
      'When people are in a hurry, it is tempting to flip every switch ON just to get things done fast. Even busy helpers must keep dangerous powers (deleting files and reading money records) locked OFF.',
    keyTakeaway:
      'Remember: double-check every switch before saying yes — turn OFF anything the job does not explicitly need.',
  },
];
