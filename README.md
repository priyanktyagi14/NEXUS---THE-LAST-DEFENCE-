# NEXUS: THE LAST DEFENSE

A cyberpunk, browser-based cybersecurity arcade game set in **2049**. Defend the AI infrastructure system **NEXUS** from **THE GHOST** across five interactive threat arenas, a deterministic Daily Challenge, and a final multi-vector boss battle—all running 100% locally in the browser with **no backend or external APIs required**.

## Missions & Threat Vectors

1. **Mission 01 — The Hidden Instruction** (*Indirect Prompt Injection*)  
   Inspect emails, PDFs, web content, support tickets, and calendar invites. Toggle **X-Ray Scan** to expose hidden layers, highlight suspicious instructions, and quarantine covert AI commands.
2. **Mission 02 — The Overpowered Agent** (*Excessive AI Permissions*)  
   Toggle 7 permission switches to match each task's least-privilege configuration while keeping the Permission Risk Meter low.
3. **Mission 03 — The Fake Identity** (*Identity Verification & Impersonation*)  
   Audit incoming voice notes, video calls, executive chats, and helpdesk requests using contextual clues and transcripts, then choose **Approve**, **Verify**, or **Reject**.
4. **Mission 04 — The Vulnerable Code** (*Beginner-Friendly Secure Coding*)  
   Highlight the vulnerable line in short code snippets, preview refactored patches inline, and deploy the secure fix before the countdown bonus drains.
5. **Mission 05 — The Poisoned Memory** (*AI Knowledge-Base Integrity*)  
   Evaluate RAG knowledge-base records for source reliability, freshness, hash integrity, and conflicts. Within your action budget, choose **Keep**, **Flag**, **Quarantine**, or **Replace**.
6. **Final Boss — The Ghost Protocol**  
   A five-wave confrontation combining all five mechanics with live **NEXUS System Integrity**, **THE GHOST Breach Progress**, Core Repair, and Time Lock defenses. Unlocks strictly after completing Missions 01–05.

## Features

- **11 Complete Screens & Shareable URL Routes:**
  `/` (Landing), `/intro` (Briefing), `/command-center` (Hub), `/missions` (Mission Map), `/mission/mission-1`..`/mission/mission-5` (Gameplay), `/daily` (Daily Challenge), `/boss` (Final Boss), `/results` (Debrief), `/stats` (Personal Records & Rank Ladder), `/achievements` (Badge Vault), and `/campaign-complete` (Victory Report).
- **Progression & Replayability:** XP & 10 Operator Ranks, 3 difficulty tiers (`EASY / CADET`, `NORMAL / SENTINEL`, `HARD / ZERO-DAY`), combo multipliers (up to 2.5x), accuracy tracking, 1–3 star mastery, personal bests, deterministic Daily Challenge streaks, and **16 achievement badges**.
- **Procedural Audio & Accessibility:** Built-in Web Audio API synthesizer with independent SFX and optional background ambience volume controls, master mute, keyboard pause (`Esc`), `Enter` debrief advance, `1/2/3` shortcuts in Mission 03, focus rings, responsive layouts, and reduced-motion support.
- **Local Persistence:** Progress, scores, unlocked missions, daily records, badges, last mission debrief, and preferences are automatically saved to `localStorage` (`nexus_last_defense_save_v1`) with schema migration and corruption recovery.

## Tech Stack

- React 19 + TypeScript + Vite 8
- Tailwind CSS v4
- Framer Motion
- Lucide Icons
- Pure Web Audio API SFX & ambience synthesizer

## Local Development & QA

```bash
npm install
npm run dev       # Start dev server
npm run lint      # Run oxlint
npm test          # Run unit, integration, progression & Phase 9 QA tests
npm run build     # Typecheck + production bundle into dist/
npm run preview   # Serve production build locally
```

## Deploying to Vercel

This project includes a preconfigured [`vercel.json`](./vercel.json) with SPA route rewrites, Vite build settings, immutable caching for `/assets/*`, and security headers.

1. Push the repository to GitHub, GitLab, or Bitbucket.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Keep the auto-detected settings:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. No environment variables or API keys are required.
5. Click **Deploy**.

Alternatively, deploy from the CLI:

```bash
npx vercel --prod
```

All scenarios use fictional organizations and harmless educational simulations.
