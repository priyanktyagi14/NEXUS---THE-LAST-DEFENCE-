import { ALL_MISSION_IDS } from '../data/missions.ts';
import type { MissionId, PersistentState, ScreenId } from '../types/game.ts';

export interface ParsedRoute {
  screen: ScreenId;
  missionId: MissionId | null;
  canonicalPath: string;
}

const STATIC_SCREEN_TO_PATH: Record<Exclude<ScreenId, 'mission-play'>, string> = {
  landing: '/',
  intro: '/intro',
  'command-center': '/command-center',
  'mission-select': '/missions',
  daily: '/daily',
  boss: '/boss',
  results: '/results',
  achievements: '/achievements',
  stats: '/stats',
  'campaign-complete': '/campaign-complete',
};

const PATH_TO_STATIC_SCREEN = new Map<string, Exclude<ScreenId, 'mission-play'>>(
  Object.entries(STATIC_SCREEN_TO_PATH).map(([screen, path]) => [
    path,
    screen as Exclude<ScreenId, 'mission-play'>,
  ]),
);

export function getPathForScreen(screen: ScreenId, missionId: MissionId | null): string {
  if (screen === 'mission-play') {
    if (missionId && missionId !== 'boss') {
      return `/mission/${missionId}`;
    }
    return '/missions';
  }
  return STATIC_SCREEN_TO_PATH[screen] ?? '/';
}

function normalizePathname(rawPathname: string): string {
  const pathOnly = rawPathname.split('?')[0]?.split('#')[0] ?? '/';
  if (pathOnly.length > 1 && pathOnly.endsWith('/')) {
    return pathOnly.slice(0, -1);
  }
  return pathOnly || '/';
}

/**
 * Resolves a browser URL pathname into a safe application screen and missionId.
 * Falls back gracefully when a route is unknown or requires state (e.g. /results without a saved result).
 */
export function parseRoute(rawPathname: string, state: PersistentState): ParsedRoute {
  const pathname = normalizePathname(rawPathname);

  if (pathname.startsWith('/mission/')) {
    const id = pathname.slice('/mission/'.length) as MissionId;
    if (id === 'boss') {
      return { screen: 'boss', missionId: 'boss', canonicalPath: '/boss' };
    }
    if (ALL_MISSION_IDS.includes(id)) {
      return { screen: 'mission-play', missionId: id, canonicalPath: `/mission/${id}` };
    }
    return { screen: 'mission-select', missionId: null, canonicalPath: '/missions' };
  }

  const matched = PATH_TO_STATIC_SCREEN.get(pathname);
  if (!matched) {
    return { screen: 'landing', missionId: null, canonicalPath: '/' };
  }

  if (matched === 'boss') {
    return { screen: 'boss', missionId: 'boss', canonicalPath: '/boss' };
  }

  if (matched === 'results' && !state.lastResult) {
    return { screen: 'command-center', missionId: null, canonicalPath: '/command-center' };
  }

  if (matched === 'campaign-complete') {
    const allCleared = ALL_MISSION_IDS.every((id) => state.missions[id]?.completed ?? false);
    if (!allCleared) {
      return { screen: 'command-center', missionId: null, canonicalPath: '/command-center' };
    }
  }

  return { screen: matched, missionId: null, canonicalPath: STATIC_SCREEN_TO_PATH[matched] };
}
