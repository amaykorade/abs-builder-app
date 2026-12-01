/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { EXERCISE_BY_ID } from './exercises.ts';
import {
  buildWorkout,
  dailyTargets,
  sessionInfo,
  streak,
  totalSessions,
  weeksToAbs,
  workoutMinutes,
  workoutPhases,
  type Profile,
} from './plan.ts';

const male: Profile = { sex: 'male', age: 28, heightCm: 178, weightKg: 82, bodyFat: 22, level: 1, daysPerWeek: 3 };

test('every session has 4 valid, level-appropriate exercises', () => {
  for (const level of [1, 2, 3] as const) {
    for (let i = 0; i < totalSessions(4); i++) {
      const w = buildWorkout(level, i, 4);
      assert.equal(w.length, 4);
      assert.equal(new Set(w.map((s) => s.exerciseId)).size, 4, 'no duplicate moves');
      for (const s of w) assert.ok(EXERCISE_BY_ID[s.exerciseId].level <= level);
    }
  }
});

test('workouts get harder over the program', () => {
  const vol = (i: number) => buildWorkout(1, i, 3).reduce((t, s) => t + s.sets * s.target, 0);
  assert.ok(vol(totalSessions(3) - 1) > vol(0));
});

test('sessionInfo maps index to week/day', () => {
  assert.deepEqual(sessionInfo(0, 3), { week: 1, day: 1 });
  assert.deepEqual(sessionInfo(4, 3), { week: 2, day: 2 });
});

test('targets: deficit with safety floor, none when already lean', () => {
  const t = dailyTargets(male);
  assert.ok(t.calories > 1500 && t.calories < 2600);
  assert.equal(t.proteinG, 148);
  assert.equal(dailyTargets({ ...male, sex: 'female', weightKg: 45, heightCm: 150, bodyFat: 30 }).calories, 1200);
  assert.ok(dailyTargets({ ...male, bodyFat: 11 }).calories > t.calories);
});

test('weeksToAbs', () => {
  assert.equal(weeksToAbs({ ...male, bodyFat: 10 }), 0);
  assert.equal(weeksToAbs(male), 19); // 82kg @22% -> ~72.7kg @12% = 9.3kg at 0.5kg/wk
  assert.ok(weeksToAbs(male, 78) < weeksToAbs(male));
});

test('streak counts back from today or yesterday', () => {
  const today = new Date(2026, 10, 20);
  assert.equal(streak(['2026-11-20', '2026-11-19', '2026-11-17'], today), 2);
  assert.equal(streak(['2026-11-19', '2026-11-18'], today), 2);
  assert.equal(streak(['2026-11-17'], today), 0);
});

test('workoutPhases: a form demo before every exercise, rests between its sets, no trailing rest', () => {
  const steps = buildWorkout(2, 0, 3);
  const phases = workoutPhases(steps);
  const work = phases.filter((p) => p.type === 'work');
  assert.equal(work.length, steps.reduce((n, s) => n + s.sets, 0));
  assert.deepEqual(phases[0], { type: 'demo', seconds: 10, exerciseId: steps[0].exerciseId });
  const demos = phases.filter((p) => p.type === 'demo');
  assert.deepEqual(demos.map((d) => d.exerciseId), steps.map((s) => s.exerciseId));
  // each demo comes right before that exercise's first set
  phases.forEach((p, i) => p.type === 'demo' && assert.deepEqual(phases[i + 1], { ...phases[i + 1], type: 'work', exerciseId: p.exerciseId, set: 1 }));
  assert.equal(phases.length, work.length * 2);
  assert.equal(phases.at(-1)?.type, 'work');
  assert.ok(workoutMinutes(steps) >= 5 && workoutMinutes(steps) <= 25);
});
