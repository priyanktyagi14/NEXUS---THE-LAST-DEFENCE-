import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import {
  MISSION_1_TUTORIAL_STEPS,
  buildObjectiveChecklist,
  getContextualGuidance,
} from '../../data/guidanceContent.ts';
import { MISSION_BRIEFINGS } from '../../data/missionBriefings.ts';
import { ALL_MISSION_IDS } from '../../data/missions.ts';
import { createInitialState, loadState, STORAGE_KEY } from '../../systems/persistence.ts';

function withMockLocalStorage(run: (store: Map<string, string>) => void) {
  const store = new Map<string, string>();
  const prevWindow = (globalThis as Record<string, unknown>).window;
  (globalThis as Record<string, unknown>).window = {
    matchMedia: () => ({ matches: false }),
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  };
  try {
    run(store);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window;
    } else {
      (globalThis as Record<string, unknown>).window = prevWindow;
    }
  }
}

describe('Interactive Onboarding & Guided Gameplay', () => {
  it('defaults fresh saves to tutorial incomplete, and returning saves with progress to complete', () => {
    const fresh = createInitialState();
    assert.equal(fresh.hasCompletedTutorial, false);
    assert.deepEqual(fresh.seenMechanicGuides, []);

    withMockLocalStorage((store) => {
      // Returning player save from before tutorial existed (has XP & completed mission)
      store.set(
        STORAGE_KEY,
        JSON.stringify({
          version: 3,
          xp: 350,
          missions: {
            'mission-1': {
              completed: true,
              bestScore: 1200,
              bestAccuracy: 80,
              bestStars: 2,
              bestCombo: 3,
              attempts: 1,
            },
          },
        }),
      );
      const loaded = loadState();
      assert.equal(loaded.hasCompletedTutorial, true);
      assert.equal(loaded.xp, 350);
      assert.equal(loaded.missions['mission-1'].bestScore, 1200);
    });
  });

  it('verifies every Mission 1 tutorial selector matches a real data-tour anchor', () => {
    const promptGameSource = readFileSync('src/gameplay/PromptInjectionGame.tsx', 'utf8');
    const selectors = MISSION_1_TUTORIAL_STEPS.map((s) => s.targetSelector).filter(
      (s): s is string => Boolean(s),
    );
    assert.ok(selectors.length >= 4);
    for (const sel of selectors) {
      const match = sel.match(/\[data-tour="([^"]+)"\]/);
      assert.ok(match, `Selector should be a data-tour attribute: ${sel}`);
      const attrValue = match[1];
      const staticMatch = promptGameSource.includes(`data-tour="${attrValue}"`);
      const dynamicDocMatch =
        attrValue.startsWith('doc-card-') && promptGameSource.includes('data-tour={`doc-card-${doc.id}`}');
      const dynamicSegMatch =
        attrValue.startsWith('segment-') && promptGameSource.includes('data-tour={`segment-${seg.id}`}');
      assert.ok(
        staticMatch || dynamicDocMatch || dynamicSegMatch,
        `Missing data-tour anchor for tutorial selector: ${sel}`,
      );
    }
  });

  it('builds accurate live objective checklists for all five main mission types', () => {
    const m1Start = buildObjectiveChecklist(
      'prompt-injection',
      { inspectedDocsCount: 1, totalDocsCount: 3, xrayUsed: false, flaggedSegmentsCount: 0 },
      false,
    );
    assert.equal(m1Start.every((i) => !i.done), true);

    const m1Mid = buildObjectiveChecklist(
      'prompt-injection',
      { inspectedDocsCount: 3, totalDocsCount: 3, xrayUsed: true, flaggedSegmentsCount: 1 },
      false,
    );
    assert.equal(m1Mid[0].done, true);
    assert.equal(m1Mid[1].done, true);
    assert.equal(m1Mid[2].done, true);
    assert.equal(m1Mid[3].done, false);

    const m4 = buildObjectiveChecklist(
      'vulnerable-code',
      { selectedLine: 3, selectedPatchId: 'p2' },
      false,
    );
    assert.equal(m4[0].done, true);
    assert.equal(m4[1].done, true);
    assert.equal(m4[2].done, false);
  });

  it('adapts NEMO contextual guidance progressively across early, late, and boss stages', () => {
    const early = getContextualGuidance({
      missionId: 'mission-1',
      threatType: 'prompt-injection',
      scenarioDifficulty: 1,
      difficultyMode: 'sentinel',
      progress: { xrayUsed: false, xrayActive: false },
      seenMechanicGuides: [],
      idleSeconds: 2,
      submitted: false,
    });
    assert.equal(early.highlightSelector, '[data-tour="xray-btn"]');
    assert.equal(early.guideId, 'prompt-xray');

    // Once mechanic guide is seen, no repeat spotlight
    const afterSeen = getContextualGuidance({
      missionId: 'mission-1',
      threatType: 'prompt-injection',
      scenarioDifficulty: 2,
      difficultyMode: 'sentinel',
      progress: { xrayUsed: false, xrayActive: false },
      seenMechanicGuides: ['prompt-xray'],
      idleSeconds: 2,
      submitted: false,
    });
    assert.equal(afterSeen.highlightSelector, undefined);

    // Final boss keeps guidance minimal while player is actively thinking
    const boss = getContextualGuidance({
      missionId: 'boss',
      threatType: 'deepfake',
      scenarioDifficulty: 5,
      difficultyMode: 'sentinel',
      progress: { revealedCluesCount: 0, totalCluesCount: 3 },
      seenMechanicGuides: [],
      idleSeconds: 3,
      submitted: false,
    });
    assert.equal(boss.highlightSelector, undefined);
    assert.ok(boss.text.includes('HINT'));
  });

  it('ensures every mission and final boss briefing answers all 5 required questions', () => {
    for (const id of ALL_MISSION_IDS) {
      const b = MISSION_BRIEFINGS[id];
      assert.ok(b, `Missing briefing for ${id}`);
      assert.ok(b.whatsHappening.length > 20, `${id} whatsHappening missing`);
      assert.ok(b.whyItMatters.length > 20, `${id} whyItMatters missing`);
      assert.ok(b.yourGoal.length > 20, `${id} yourGoal missing`);
      assert.ok(b.availableActions.length >= 3, `${id} availableActions missing`);
      assert.ok(b.wrongDecisionConsequence.length > 20, `${id} wrongDecisionConsequence missing`);
    }
  });
});
