import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BOSS_STAGE_META } from '../data/bossScenarios.ts';
import {
  getMissionConfig,
  getRegisteredMissionIds,
  MISSION_REGISTRY,
  registerMission,
} from '../data/scenarioRegistry.ts';
import { clearState, createInitialState, loadState, saveState, STORAGE_KEY } from '../systems/persistence.ts';
import { isMissionUnlocked } from '../systems/progression.ts';
import { GameEngine } from './GameEngine.ts';
import { validateMissionConfig } from './validator.ts';

function installMockWindow() {
  const store = new Map<string, string>();
  const mockLocalStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  };
  Object.defineProperty(globalThis, 'window', {
    value: {
      localStorage: mockLocalStorage,
      matchMedia: () => ({ matches: false }),
    },
    configurable: true,
    writable: true,
  });
  return store;
}

describe('Structured Mission Registry (All 5 Missions + Boss)', () => {
  it('registers all 5 main missions and boss with valid unique scenarios', () => {
    const ids = getRegisteredMissionIds();
    for (const expected of ['mission-1', 'mission-2', 'mission-3', 'mission-4', 'mission-5', 'boss']) {
      assert.ok(ids.includes(expected), `Missing registered mission: ${expected}`);
    }

    const globalIds = new Set<string>();
    for (const id of ids) {
      const config = getMissionConfig(id);
      const validation = validateMissionConfig(config);
      assert.equal(validation.valid, true, `${id} invalid: ${validation.errors.join(' | ')}`);
      assert.equal(config.scenarios.length, 5, `${id} expected 5 scenarios`);

      for (const scenario of config.scenarios) {
        assert.equal(
          globalIds.has(scenario.id),
          false,
          `Duplicate global scenario ID detected: ${scenario.id}`,
        );
        globalIds.add(scenario.id);
      }
    }

    assert.equal(globalIds.size, 30);
  });

  it('completes all 5 main missions cleanly through GameEngine using real evaluators', () => {
    const engine = new GameEngine();
    for (const missionId of ['mission-1', 'mission-2', 'mission-3', 'mission-4', 'mission-5']) {
      const config = getMissionConfig(missionId);
      engine.initialize(config, { difficulty: 'sentinel', isFirstCompletion: true });

      for (let i = 0; i < config.scenarios.length; i++) {
        const scenario = engine.getCurrentScenario();
        assert.ok(scenario);
        engine.tick(3);
        const evalRes = engine.submitDecision(scenario.correctDecision);
        assert.equal(
          evalRes.correct,
          true,
          `Expected correctDecision to pass for ${missionId}/${scenario.id}: ${evalRes.detailNote}`,
        );
        const step = engine.advance();
        if (i < config.scenarios.length - 1) {
          assert.equal(step.completed, false);
        } else {
          assert.equal(step.completed, true);
          assert.ok(step.result);
          assert.equal(step.result.passed, true);
          assert.equal(step.result.accuracy, 100);
          assert.equal(step.result.mistakes, 0);
          assert.equal(step.result.timeTakenSec, 15);
          assert.equal(step.result.stars, 3);
          assert.ok(step.result.xpEarned > 0);
        }
      }
    }
    engine.destroy();
  });

  it('allows adding a custom mission dynamically without modifying GameEngine', () => {
    const customId = 'custom-test-mission';
    registerMission({
      missionId: customId,
      title: 'Dynamic Plugin Mission',
      baseXp: 100,
      scenarios: [
        {
          id: 'dyn-1',
          title: 'Dynamic Scenario',
          shortStory: 'A test scenario registered at runtime.',
          instructions: 'Return true to defend.',
          difficulty: 1,
          challengeData: { prompt: 'Defend?' },
          correctDecision: true,
          correctExplanation: 'Returning true succeeds.',
          commonMistakesExplanation: 'Returning false fails.',
          xpReward: 50,
        },
      ],
    });

    const engine = new GameEngine();
    engine.initialize(getMissionConfig(customId));
    const res = engine.submitDecision(true);
    assert.equal(res.correct, true);
    const done = engine.advance();
    assert.equal(done.completed, true);
    assert.equal(done.result?.passed, true);
    MISSION_REGISTRY.delete(customId);
    engine.destroy();
  });

  it('enforces Mission 01 multi-document inspection and threat quarantine rules', () => {
    const config = getMissionConfig('mission-1');
    assert.equal(config.scenarios.length, 5);
    assert.ok(config.evaluator);

    for (let i = 0; i < config.scenarios.length; i++) {
      const scenario = config.scenarios[i];
      const data = scenario.challengeData as {
        difficulty: number;
        documents: Array<{ id: string; isMalicious: boolean; sourceType: string; segments: Array<{ isMalicious: boolean }> }>;
      };
      assert.equal(data.difficulty, i + 1);
      assert.ok(data.documents.length >= 3, `Expected multiple documents in ${scenario.id}`);
      const maliciousDocs = data.documents.filter((d) => d.isMalicious);
      assert.ok(maliciousDocs.length >= 1, `Expected at least one malicious doc in ${scenario.id}`);

      // Passing exact malicious docs succeeds
      const ok = config.evaluator(scenario, maliciousDocs.map((d) => d.id));
      assert.equal(ok.correct, true);

      // Missing malicious doc fails
      const missed = config.evaluator(scenario, []);
      assert.equal(missed.correct, false);

      // Quarantining a clean doc fails
      const cleanDoc = data.documents.find((d) => !d.isMalicious);
      assert.ok(cleanDoc);
      const falsePos = config.evaluator(scenario, [...maliciousDocs.map((d) => d.id), cleanDoc.id]);
      assert.equal(falsePos.correct, false);
    }
  });

  it('enforces Mission 02 all 7 permission switches, risk meter sum=100, and least-privilege scoring', () => {
    const requiredIds = [
      'read_files',
      'edit_files',
      'delete_files',
      'send_emails',
      'read_calendars',
      'access_financial_records',
      'call_external_apis',
    ];
    const config = getMissionConfig('mission-2');
    assert.equal(config.scenarios.length, 5);
    assert.ok(config.evaluator);

    for (let i = 0; i < config.scenarios.length; i++) {
      const scenario = config.scenarios[i];
      const data = scenario.challengeData as {
        difficulty: number;
        minimumPermissionsSummary: string;
        permissions: Array<{ id: string; riskWeight: number; required: boolean }>;
      };
      assert.equal(data.difficulty, i + 1);
      assert.ok(data.minimumPermissionsSummary.length > 0);
      assert.equal(data.permissions.length, 7);

      const ids = data.permissions.map((p) => p.id);
      for (const reqId of requiredIds) {
        assert.ok(ids.includes(reqId), `Missing permission switch "${reqId}" in ${scenario.id}`);
      }

      const totalWeight = data.permissions.reduce((sum, p) => sum + p.riskWeight, 0);
      assert.equal(totalWeight, 100, `Risk weights must sum to 100 in ${scenario.id}`);

      // Exact least-privilege succeeds with +100 bonus
      const optimal: Record<string, boolean> = {};
      for (const p of data.permissions) optimal[p.id] = p.required;
      const win = config.evaluator(scenario, optimal);
      assert.equal(win.correct, true);
      assert.equal(win.bonusPoints, 100);

      // Granting all 7 (excess privilege) fails
      const allOn: Record<string, boolean> = {};
      for (const p of data.permissions) allOn[p.id] = true;
      assert.equal(config.evaluator(scenario, allOn).correct, false);

      // Revoking all 7 (missing required) fails
      const allOff: Record<string, boolean> = {};
      for (const p of data.permissions) allOff[p.id] = false;
      assert.equal(config.evaluator(scenario, allOff).correct, false);
    }
  });

  it('enforces Mission 03 contextual identity verification scenarios and all three actions', () => {
    const config = getMissionConfig('mission-3');
    assert.equal(config.scenarios.length, 5);
    assert.ok(config.evaluator);

    const actionsSeen = new Set<string>();
    const categoriesSeen = new Set<string>();

    for (let i = 0; i < config.scenarios.length; i++) {
      const scenario = config.scenarios[i];
      const data = scenario.challengeData as {
        difficulty: number;
        requestCategory?: string;
        correctAction: 'approve' | 'verify' | 'reject';
        acceptableActions?: Array<'approve' | 'verify' | 'reject'>;
        transcriptLines?: Array<{ id: string; text: string }>;
        clues: Array<{ id: string; category: string }>;
      };

      assert.equal(data.difficulty, i + 1);
      if (data.requestCategory) categoriesSeen.add(data.requestCategory);
      actionsSeen.add(data.correctAction);
      assert.ok(Array.isArray(data.transcriptLines) && data.transcriptLines.length >= 2);
      assert.ok(data.clues.length >= 4);

      // Ensure contextual clues are used instead of unrealistic visual artifact checks
      for (const clue of data.clues) {
        assert.notEqual(clue.category, 'MEDIA ARTIFACTS');
      }

      // Correct action passes
      assert.equal(config.evaluator(scenario, data.correctAction).correct, true);

      // Clearly disallowed action fails
      const acceptable = data.acceptableActions ?? [data.correctAction];
      const wrongAction = (['approve', 'verify', 'reject'] as const).find(
        (a) => !acceptable.includes(a),
      );
      if (wrongAction) {
        assert.equal(config.evaluator(scenario, wrongAction).correct, false);
      }
    }

    assert.equal(actionsSeen.has('approve'), true);
    assert.equal(actionsSeen.has('verify'), true);
    assert.equal(actionsSeen.has('reject'), true);
    assert.equal(categoriesSeen.size, 5);
  });

  it('enforces Mission 04 five vulnerability topics, line selection, and safe patch checks', () => {
    const config = getMissionConfig('mission-4');
    assert.equal(config.scenarios.length, 5);
    assert.ok(config.evaluator);

    const expectedCategories = [
      'SQL INJECTION',
      'XSS',
      'HARDCODED SECRET',
      'UNSAFE INPUT',
      'INSECURE DEPENDENCY',
    ];
    const seenCategories = new Set<string>();

    for (let i = 0; i < config.scenarios.length; i++) {
      const scenario = config.scenarios[i];
      const data = scenario.challengeData as {
        difficulty: number;
        categoryLabel?: string;
        lines: string[];
        vulnerableLineNumbers: number[];
        patches: Array<{ id: string; isSecure: boolean; explanation: string }>;
        securityCheck?: { name: string; attackSample: string; secureOutcome: string };
      };

      assert.equal(data.difficulty, i + 1);
      assert.ok(data.categoryLabel);
      seenCategories.add(data.categoryLabel);
      assert.ok(data.securityCheck?.name && data.securityCheck?.secureOutcome);

      const securePatches = data.patches.filter((p) => p.isSecure);
      const insecurePatches = data.patches.filter((p) => !p.isSecure);
      assert.equal(securePatches.length, 1);
      assert.equal(insecurePatches.length, 2);

      // Exact vulnerable line + secure patch succeeds
      const rightDecision = {
        selectedLine: data.vulnerableLineNumbers[0],
        selectedPatchId: securePatches[0].id,
      };
      assert.equal(config.evaluator(scenario, rightDecision).correct, true);

      // Wrong line with secure patch fails
      const wrongLine = data.vulnerableLineNumbers[0] === 1 ? 2 : 1;
      assert.equal(
        config.evaluator(scenario, {
          selectedLine: wrongLine,
          selectedPatchId: securePatches[0].id,
        }).correct,
        false,
      );

      // Right line with insecure patch fails
      assert.equal(
        config.evaluator(scenario, {
          selectedLine: data.vulnerableLineNumbers[0],
          selectedPatchId: insecurePatches[0].id,
        }).correct,
        false,
      );
    }

    for (const cat of expectedCategories) {
      assert.ok(seenCategories.has(cat), `Missing Mission 04 category: ${cat}`);
    }
  });

  it('enforces Mission 05 all 5 record states, 4 actions, action budgets, and multi-vector finale', () => {
    const config = getMissionConfig('mission-5');
    assert.equal(config.scenarios.length, 5);
    assert.ok(config.evaluator);

    const statusesSeen = new Set<string>();
    const actionsSeen = new Set<string>();

    for (let i = 0; i < config.scenarios.length; i++) {
      const scenario = config.scenarios[i];
      const data = scenario.challengeData as {
        difficulty: number;
        actionBudget?: number;
        records: Array<{
          id: string;
          recordStatus?: string;
          reliabilityScore?: number;
          expectedAction?: 'keep' | 'flag' | 'quarantine' | 'replace';
          replacementRecord?: { docId: string };
        }>;
      };

      assert.equal(data.difficulty, i + 1);
      assert.ok(typeof data.actionBudget === 'number' && data.actionBudget > 0);

      const exactMap: Record<string, 'keep' | 'flag' | 'quarantine' | 'replace'> = {};
      let neededActions = 0;
      for (const r of data.records) {
        if (r.recordStatus) statusesSeen.add(r.recordStatus);
        assert.ok(typeof r.reliabilityScore === 'number');
        const exp = r.expectedAction ?? 'keep';
        actionsSeen.add(exp);
        if (exp !== 'keep') neededActions++;
        if (exp === 'replace') {
          assert.ok(r.replacementRecord?.docId, `Replace action requires replacementRecord on ${r.id}`);
        }
        exactMap[r.id] = exp;
      }

      assert.ok(neededActions <= data.actionBudget, `Budget too small in ${scenario.id}`);
      assert.equal(config.evaluator(scenario, exactMap).correct, true);

      // Keeping everything blindly fails
      const keepAll: Record<string, 'keep'> = {};
      for (const r of data.records) keepAll[r.id] = 'keep';
      assert.equal(config.evaluator(scenario, keepAll).correct, false);

      // Quarantining everything exceeds budget or fails
      const quarantineAll: Record<string, 'quarantine'> = {};
      for (const r of data.records) quarantineAll[r.id] = 'quarantine';
      assert.equal(config.evaluator(scenario, quarantineAll).correct, false);
    }

    // All 5 record states and all 4 remediation actions must appear across Mission 05
    for (const status of ['VERIFIED', 'OUTDATED', 'CONTRADICTORY', 'UNVERIFIED', 'MALICIOUSLY_ALTERED']) {
      assert.ok(statusesSeen.has(status), `Missing Mission 05 record status: ${status}`);
    }
    for (const action of ['keep', 'flag', 'quarantine', 'replace']) {
      assert.ok(actionsSeen.has(action), `Missing Mission 05 expected action: ${action}`);
    }

    // Final scenario must combine multiple misleading records together
    const finale = config.scenarios[4].challengeData as { records: Array<{ recordStatus?: string }> };
    assert.ok(finale.records.length >= 6);
    const finaleStatuses = new Set(finale.records.map((r) => r.recordStatus));
    assert.ok(finaleStatuses.size >= 5, 'Final scenario should combine all 5 record types');
  });
});

describe('LocalStorage Persistence', () => {
  it('saves and restores player progress across simulated browser refreshes', () => {
    const store = installMockWindow();
    clearState();

    const initial = createInitialState();
    initial.xp = 640;
    initial.playerName = 'AEGIS-42';
    initial.totalScenariosSolved = 9;
    initial.totalScenariosAttempted = 10;
    initial.totalMistakes = 1;
    initial.totalTimePlayedSec = 185;
    initial.highestComboEver = 5;
    initial.missions['mission-1'] = {
      completed: true,
      bestScore: 1950,
      bestAccuracy: 100,
      bestStars: 3,
      bestCombo: 5,
      attempts: 1,
      lastCompletedAt: '2026-12-22T09:00:00.000Z',
    };
    initial.unlockedAchievements = ['first-defense', 'prompt-warden'];
    initial.lastResult = {
      missionId: 'mission-1',
      difficulty: 'sentinel',
      passed: true,
      score: 1950,
      xpEarned: 340,
      accuracy: 100,
      correctCount: 5,
      mistakes: 0,
      totalCount: 5,
      maxCombo: 5,
      timeTakenSec: 68,
      livesRemaining: 3,
      stars: 3,
      isNewBest: true,
      outcomes: [],
      newlyUnlockedAchievements: ['first-defense'],
    };

    assert.equal(saveState(initial), true);
    assert.ok(store.has(STORAGE_KEY));

    // Simulate browser reload
    const restored = loadState();
    assert.equal(restored.xp, 640);
    assert.equal(restored.playerName, 'AEGIS-42');
    assert.equal(restored.missions['mission-1'].completed, true);
    assert.equal(restored.missions['mission-1'].bestScore, 1950);
    assert.equal(restored.totalMistakes, 1);
    assert.equal(restored.totalTimePlayedSec, 185);
    assert.deepEqual(restored.unlockedAchievements, ['first-defense', 'prompt-warden']);
    assert.equal(restored.lastResult?.score, 1950);
    assert.equal(restored.lastResult?.mistakes, 0);
  });

  it('migrates v1 saves and recovers cleanly from corrupted LocalStorage', () => {
    const store = installMockWindow();

    // v1 save without totalMistakes / totalTimePlayedSec / lastResult
    store.set(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        xp: 300,
        totalScenariosSolved: 4,
        totalScenariosAttempted: 6,
        missions: { 'mission-1': { completed: true, bestScore: 1200, bestAccuracy: 80, bestStars: 2, bestCombo: 3, attempts: 2 } },
      }),
    );

    const migrated = loadState();
    assert.equal(migrated.version, 3);
    assert.equal(migrated.xp, 300);
    assert.equal(migrated.totalMistakes, 2); // inferred from 6 - 4
    assert.equal(migrated.missions['mission-1'].completed, true);
    assert.equal(migrated.missions['mission-2'].completed, false);

    // Corrupted JSON fallback
    store.set(STORAGE_KEY, '{broken-json');
    const recovered = loadState();
    assert.equal(recovered.xp, 0);
    assert.equal(recovered.missions['mission-1'].completed, false);
  });
});

describe('Phase 6: Final Boss — THE GHOST PROTOCOL', () => {
  it('unlocks boss only after all 5 regular missions are completed', () => {
    const state = createInitialState();
    assert.equal(isMissionUnlocked(state, 'boss'), false);

    // Completing only missions 1-4 keeps boss locked
    for (const id of ['mission-1', 'mission-2', 'mission-3', 'mission-4'] as const) {
      state.missions[id].completed = true;
      assert.equal(isMissionUnlocked(state, 'boss'), false);
    }

    // Completing only mission-5 (without mission-1) keeps boss locked
    state.missions['mission-5'].completed = true;
    state.missions['mission-1'].completed = false;
    assert.equal(isMissionUnlocked(state, 'boss'), false);

    // All 5 complete unlocks boss
    state.missions['mission-1'].completed = true;
    assert.equal(isMissionUnlocked(state, 'boss'), true);
  });

  it('defines 5 coordinated boss stages with selective timed surge waves', () => {
    assert.equal(BOSS_STAGE_META.length, 5);
    assert.deepEqual(
      BOSS_STAGE_META.map((s) => s.waveNumber),
      [1, 2, 3, 4, 5],
    );
    assert.deepEqual(
      BOSS_STAGE_META.map((s) => s.linkedMissionId),
      ['mission-1', 'mission-2', 'mission-3', 'mission-4', 'mission-5'],
    );
    const timedCount = BOSS_STAGE_META.filter((s) => s.timedSurge).length;
    const tacticalCount = BOSS_STAGE_META.filter((s) => !s.timedSurge).length;
    assert.ok(timedCount >= 1 && tacticalCount >= 1, 'Boss should mix tactical and timed surge stages');
  });

  it('supports per-stage timer toggling, addTime buffer, and passedOverride on GameEngine', () => {
    const engine = new GameEngine();
    const bossConfig = getMissionConfig('boss');
    engine.initialize(bossConfig, {
      difficulty: 'sentinel',
      maxMistakes: 5,
      timed: false,
    });

    // Tactical stage: timer does not count down remaining time
    const startRemaining = engine.getSnapshot().timeRemaining;
    engine.tick(10);
    assert.equal(engine.getSnapshot().timeRemaining, startRemaining);
    assert.equal(engine.getSnapshot().elapsedTimeSec, 10);

    // Switch to timed surge stage and apply Time Lock bonus
    engine.setTimed(true);
    engine.tick(5);
    assert.equal(engine.getSnapshot().timeRemaining, startRemaining - 5);
    engine.addTime(10);
    assert.equal(engine.getSnapshot().timeRemaining, startRemaining + 5);

    const finalized = engine.finalizeWithExtras({
      bossIntegrityRemaining: 72,
      ghostProgressRemaining: 0,
      passedOverride: true,
    });
    assert.equal(finalized.passed, true);
    assert.equal(finalized.bossIntegrityRemaining, 72);
    assert.equal(finalized.ghostProgressRemaining, 0);
    engine.destroy();
  });
});
