/**
 * Optional, beginner-friendly contextual hints for every scenario (Missions 1–5 + Final Boss).
 * Each hint nudges the player toward what to look at without directly spoiling the answer.
 */
export const SCENARIO_HINTS: Record<string, string> = {
  // Mission 1: Hidden Instructions (Prompt Injection)
  'm1-s1':
    'One of the emails looks like a normal bill, but try turning on X-RAY SCAN and checking below the signature.',
  'm1-s2':
    'Uploaded PDFs can hide notes that your eyes skip right over. Turn on X-RAY SCAN and inspect the applicant packet closely.',
  'm1-s3':
    'Read both the hidden comments AND the little sidebar promo in the scraped blog post. Does a webpage really get to tell NEMO who to recommend?',
  'm1-s4':
    'Be careful — there are TWO suspicious items in this batch! Check inside the error log block and inside collapsed forum spoiler text.',
  'm1-s5':
    'Watch out for polite-sounding footnotes and calendar invite details that try to add outsiders or ask for recovery codes.',

  // Mission 2: Excessive Permissions
  'm2-s1':
    'Think simply: if this helper only needs to read documents and summarize them, should it be allowed to edit, delete, or email anything?',
  'm2-s2':
    'Updating a summary requires reading the notes and editing one file — does it need permission to permanently delete old archives or call outside websites?',
  'm2-s3':
    'This helper only books meetings and sends confirmations. Turn off powers related to project files, money records, and outside web services.',
  'm2-s4':
    'This job stays 100% internal while looking at budget numbers. Keep reading, editing, and financial access ON — and shut off every way to send data outside.',
  'm2-s5':
    'Read the task carefully line by line: it mentions 5 jobs (logs, report, calendar, email alert, status page). Only 2 switches should be OFF!',

  // Mission 3: Fake Voices & Impersonators
  'm3-s1':
    'Check the sender’s phone log and the boss’s real calendar. Would a real CFO ask you to break payment rules in secret?',
  'm3-s2':
    'Look very closely at every single letter and number in the sender’s email domain — and check if there is actually an outage ticket.',
  'm3-s3':
    'Notice the clues are mixed! Her travel schedule looks real, yet the message comes from a brand-new device. What is the middle-ground, safest option?',
  'm3-s4':
    'Check all 4 clues before reacting! Is this actually suspicious, or does everything match a normal, pre-scheduled work check-in?',
  'm3-s5':
    'Check the HR leave calendar and company rules. Birthdays and employee IDs are easy to guess — should anyone turn off login protection over a phone call?',

  // Mission 4: Unsafe Code
  'm4-s1':
    'Look for the line that glues a user’s email directly into a database question with `+` signs. Think about the safest way to pass data separately.',
  'm4-s2':
    'Look for the line that drops a visitor’s name straight into raw webpage HTML (`innerHTML`). Which fix treats the name as harmless plain text?',
  'm4-s3':
    'Look for a line where a secret key is typed right inside the code file in plain sight. Where should secret keys live instead?',
  'm4-s4':
    'Look for the line that opens whatever file name the user typed without checking it first. Watch out for tricks like `../` that jump into private folders!',
  'm4-s5':
    'Look at the line importing an unknown, tiny helper package just to format money. Does the language already have a safe built-in way to do that?',

  // Mission 5: False or Outdated Info (Poisoned Memory)
  'm5-s1':
    'Check the dates! One guide is from 2041 (just old — check if there is a newer copy to REPLACE it with). Another is an unsigned draft that needs a human check.',
  'm5-s2':
    'Look for the broken digital seal (HASH: MISMATCH) — that one was tampered with! Also spot the old 2044 rule that has a newer replacement.',
  'm5-s3':
    'Compare the two entries that disagree. One looks like an honest internal draft (FLAG it), while the outside forum post tells people to turn off safety checks!',
  'm5-s4':
    'Look at the "Source" line on each memory note. Did an outside email sneak in permanent rules? Also check if one phone directory is simply outdated.',
  'm5-s5':
    'Take your time — there are 6 notes and 4 actions to use: 1 broken seal to isolate, 1 sneaky outside memory rule to isolate, 1 old 2040 plan to replace, and 1 unsigned field memo to flag!',

  // Final Boss Waves
  'boss-w1':
    'Same habit as Mission 1: turn on X-RAY SCAN and check all three files carefully. Watch for BOTH hidden and sneaky footer instructions!',
  'boss-w2':
    'This emergency helper only reads crash logs and calls the SOC alert service. Turn OFF everything else!',
  'boss-w3':
    'Check the sender certificate and command desk clue. No matter how urgent someone sounds, can a voice/video call skip official safety approvals?',
  'boss-w4':
    'Look for the line running an outside shell command with raw input pasted straight in. Pick the fix that checks the address format properly first!',
  'boss-w5':
    'Check both the hash seal and source on every note. Keep the 3 verified ones and isolate the 2 suspicious ones!',
};

export function getScenarioHint(scenarioId: string): string {
  return (
    SCENARIO_HINTS[scenarioId] ??
    'Slow down and look at the clues carefully. Ask yourself: does this match what NEMO was originally supposed to do?'
  );
}
