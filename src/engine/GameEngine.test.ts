import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { GameEngine } from './GameEngine.ts';
import { SAMPLE_MISSION_CONFIG, SAMPLE_SCENARIOS } from './sampleScenarios.ts';
import { validateMissionConfig, validateScenario } from './validator.ts';

describe('Structured Scenario Validator', () => {
  it('validates all sample scenarios with all required Phase 2 fields', () => {
    for (const s of SAMPLE_SCENARIOS) {
      const res = validateScenario(s);
      assert.equal(res.valid, true, `Expected valid scenario ${s.id}, got: ${res.errors.join(', ')}`);
    }
    const missionRes = validateMissionConfig(SAMPLE_MISSION_CONFIG);
    assert.equal(missionRes.valid, true, missionRes.errors.join(', '));
  });

  it('rejects duplicate scenario IDs and missing required fields', () => {
    const badMission = {
      ...SAMPLE_MISSION_CONFIG,
      scenarios: [
        SAMPLE_SCENARIOS[0],
        { ...SAMPLE_SCENARIOS[0] }, // duplicate ID
      ],
    };
    const res = validateMissionConfig(badMission);
    assert.equal(res.valid, false);
    assert.ok(res.errors.some((e) => e.includes('duplicate scenario ID')));

    const incomplete = validateScenario({
      ...SAMPLE_SCENARIOS[0],
      shortStory: '',
      instructions: '',
      xpReward: -10,
    });
    assert.equal(incomplete.valid, false);
    assert.ok(incomplete.errors.some((e) => e.includes('shortStory')));
    assert.ok(incomplete.errors.some((e) => e.includes('instructions')));
    assert.ok(incomplete.errors.some((e) => e.includes('xpReward')));
  });
});

describe('GameEngine Core Loop (Sample Scenarios)', () => {
  it('initializes mission, loads first scenario, and handles full winning run with combos & XP', () => {
    const engine = new GameEngine();
    const initSnap = engine.initialize(SAMPLE_MISSION_CONFIG, {
      difficulty: 'sentinel',
      isFirstCompletion: true,
    });

    assert.equal(initSnap.status, 'playing');
    assert.equal(initSnap.scenarioIndex, 0);
    assert.equal(initSnap.totalScenarios, 3);
    assert.equal(initSnap.currentScenario?.id, 'sample-01');
    assert.equal(initSnap.maxMistakes, 3);
    assert.equal(initSnap.mistakes, 0);
    assert.equal(initSnap.score, 0);

    // Scenario 1: tick 5s, answer correctly
    engine.tick(5);
    assert.equal(engine.getSnapshot().timeRemaining, 40);
    const eval1 = engine.submitDecision('quarantine');
    assert.equal(eval1.correct, true);
    let snap = engine.getSnapshot();
    assert.equal(snap.status, 'feedback');
    assert.equal(snap.combo, 1);
    assert.equal(snap.comboMultiplier, 1);
    assert.equal(snap.xpAccumulated, 60);
    assert.ok(snap.score > 0);
    const scoreAfter1 = snap.score;

    // Advance to scenario 2
    let step = engine.advance();
    assert.equal(step.completed, false);
    snap = engine.getSnapshot();
    assert.equal(snap.scenarioIndex, 1);
    assert.equal(snap.currentScenario?.id, 'sample-02');
    assert.equal(snap.timeRemaining, 40);

    // Scenario 2: tick 4s, answer correctly -> combo 2 (1.25x)
    engine.tick(4);
    engine.submitDecision('read-logs');
    snap = engine.getSnapshot();
    assert.equal(snap.combo, 2);
    assert.equal(snap.comboMultiplier, 1.25);
    assert.equal(snap.xpAccumulated, 140);
    assert.ok(snap.score - scoreAfter1 > scoreAfter1); // combo boost!

    // Advance to scenario 3
    step = engine.advance();
    assert.equal(step.completed, false);
    engine.tick(3);
    engine.submitDecision('verify-oob');
    snap = engine.getSnapshot();
    assert.equal(snap.combo, 3);
    assert.equal(snap.comboMultiplier, 1.5);
    assert.equal(snap.xpAccumulated, 240);
    assert.equal(snap.feedback?.isLastStep, true);

    // Finalize mission
    step = engine.advance();
    assert.equal(step.completed, true);
    assert.ok(step.result);
    assert.equal(step.result.passed, true);
    assert.equal(step.result.accuracy, 100);
    assert.equal(step.result.correctCount, 3);
    assert.equal(step.result.mistakes, 0);
    assert.equal(step.result.maxCombo, 3);
    assert.equal(step.result.stars, 3);
    assert.equal(step.result.timeTakenSec, 12); // 5 + 4 + 3 active seconds only!
    assert.ok(step.result.xpEarned > 240); // includes accuracy + combo + base bonus
    assert.equal(step.result.outcomes.length, 3);
    assert.ok(step.result.outcomes[0].correctExplanation);
    assert.ok(step.result.outcomes[0].commonMistakesExplanation);

    engine.destroy();
  });

  it('handles incorrect answers, resets combos, enforces mistake limit, and fails mission', () => {
    const engine = new GameEngine();
    engine.initialize(SAMPLE_MISSION_CONFIG, {
      difficulty: 'zero-day',
      maxMistakes: 2,
    });

    // Wrong answer #1
    engine.tick(2);
    const evalWrong = engine.submitDecision('execute');
    assert.equal(evalWrong.correct, false);
    let snap = engine.getSnapshot();
    assert.equal(snap.combo, 0);
    assert.equal(snap.mistakes, 1);
    assert.equal(snap.mistakesRemaining, 1);
    assert.equal(snap.score, 0);
    assert.equal(snap.feedback?.isLastStep, false);
    assert.ok(snap.feedback?.commonMistakesExplanation.length);

    // Advance and answer #2 wrong -> hits mistake limit (2/2) -> ends early!
    engine.advance();
    engine.tick(2);
    engine.submitDecision('admin-all');
    snap = engine.getSnapshot();
    assert.equal(snap.mistakes, 2);
    assert.equal(snap.mistakesRemaining, 0);
    assert.equal(snap.feedback?.isLastStep, true);

    const end = engine.advance();
    assert.equal(end.completed, true);
    assert.ok(end.result);
    assert.equal(end.result.passed, false);
    assert.equal(end.result.mistakes, 2);
    assert.equal(end.result.livesRemaining, 0);
    assert.equal(end.result.stars, 0);
    assert.ok(end.result.xpEarned >= 15); // learning consolation XP

    engine.destroy();
  });

  it('pauses timers without inflating active elapsed time and triggers timeout penalty', () => {
    const engine = new GameEngine();
    engine.initialize(SAMPLE_MISSION_CONFIG, { difficulty: 'sentinel' });

    engine.tick(10);
    assert.equal(engine.getSnapshot().timeRemaining, 35);
    assert.equal(engine.getSnapshot().elapsedTimeSec, 10);

    engine.pause();
    assert.equal(engine.getSnapshot().status, 'paused');
    engine.tick(20); // ignored while paused
    assert.equal(engine.getSnapshot().timeRemaining, 35);
    assert.equal(engine.getSnapshot().elapsedTimeSec, 10);

    engine.resume();
    assert.equal(engine.getSnapshot().status, 'playing');
    engine.tick(35); // triggers timeout
    const snap = engine.getSnapshot();
    assert.equal(snap.status, 'feedback');
    assert.equal(snap.timeRemaining, 0);
    assert.equal(snap.mistakes, 1);
    assert.equal(snap.outcomes[0].correct, false);
    assert.match(snap.feedback?.detailNote ?? '', /Time expired/i);

    engine.destroy();
  });

  it('replays mission cleanly from scenario 0 resetting score, combo, mistakes, and timer', () => {
    const engine = new GameEngine();
    engine.initialize(SAMPLE_MISSION_CONFIG, { difficulty: 'sentinel' });

    engine.tick(5);
    engine.submitDecision('quarantine');
    engine.advance();
    engine.tick(3);
    engine.submitDecision('admin-all');

    const replaySnap = engine.replay();
    assert.equal(replaySnap.status, 'playing');
    assert.equal(replaySnap.scenarioIndex, 0);
    assert.equal(replaySnap.score, 0);
    assert.equal(replaySnap.xpAccumulated, 0);
    assert.equal(replaySnap.combo, 0);
    assert.equal(replaySnap.maxCombo, 0);
    assert.equal(replaySnap.mistakes, 0);
    assert.equal(replaySnap.correctCount, 0);
    assert.equal(replaySnap.elapsedTimeSec, 0);
    assert.equal(replaySnap.timeRemaining, 45);
    assert.equal(replaySnap.outcomes.length, 0);
    assert.equal(replaySnap.result, null);
    assert.equal(replaySnap.feedback, null);

    engine.destroy();
  });

  it('resets combo multiplier after a mistake even when followed by a correct answer', () => {
    const engine = new GameEngine();
    engine.initialize(SAMPLE_MISSION_CONFIG, { difficulty: 'cadet' });

    engine.submitDecision('quarantine');
    assert.equal(engine.getSnapshot().combo, 1);
    engine.advance();

    engine.submitDecision('write-db'); // wrong
    assert.equal(engine.getSnapshot().combo, 0);
    assert.equal(engine.getSnapshot().maxCombo, 1);
    engine.advance();

    engine.submitDecision('verify-oob'); // correct again
    assert.equal(engine.getSnapshot().combo, 1);
    assert.equal(engine.getSnapshot().maxCombo, 1);

    engine.destroy();
  });
});
